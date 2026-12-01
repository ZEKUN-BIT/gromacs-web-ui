import asyncio
import json
import sqlite3
from pathlib import Path
from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app import main
from app.gromacs import Step
from app.job_store import JobStore
from app.job_store_schema import JOBS_SCHEMA_SQL


def test_migration_backfills_once_and_old_writers_maintain_history(tmp_path):
    old_meta = {
        "id": "old",
        "created_at": "t",
        "name": "A%_",
        "project": "one",
        "notes": "隐藏备注",
        "tags": ["WT"],
        "pinned": True,
        "params": {"large": "x" * 65536},
    }
    with sqlite3.connect(tmp_path / "jobs.sqlite3") as db:
        db.executescript(JOBS_SCHEMA_SQL)
        db.execute("INSERT INTO jobs(id,status,created_at,updated_at,meta_json) VALUES('old','failed','t','t',?)", (json.dumps(old_meta),))
    store = JobStore(tmp_path)
    options = {"limit": 50, "offset": 0, "project": "one", "job_id": "old"}
    first = store.workspace_snapshot(**options)
    page = store.list_page(search="%_", project="one")
    assert page["jobs"] == [store.summarize(store.get("old"))]
    assert page["jobs"][0]["pinned"] is True
    assert store.list_page(search="隐藏")["total"] == 1
    assert "params" not in page["jobs"][0] and "notes" not in page["jobs"][0]
    # Reopening must not rebuild or replace row tokens.
    assert JobStore(tmp_path).workspace_snapshot(**options, known_token=first.token).changed_job is None
    with store._connect() as db:
        plan = db.execute(
            "EXPLAIN QUERY PLAN SELECT summary FROM job_history WHERE project='one' ORDER BY pinned DESC,created_at DESC,id DESC LIMIT 50"
        ).fetchall()
        assert any("job_history_project_order" in r["detail"] for r in plan)
        # A legacy writer does not have to know about the projection or bump version.
        db.execute("BEGIN")
        db.execute("UPDATE jobs SET meta_json=json_set(meta_json,'$.project','two') WHERE id='old'")
        assert store.workspace_snapshot(**options).signature == first.signature
        db.commit()
    changed = store.workspace_snapshot(**options, known_token=first.token)
    assert changed.changed_job["project"] == "two" and json.loads(changed.page)["total"] == 0
    with store._connect() as db:
        db.execute("BEGIN")
        db.execute("DELETE FROM jobs WHERE id='old'")
        db.rollback()
    assert store.workspace_snapshot(**options, known_token=changed.token).changed_job is None
    with sqlite3.connect(store.db_path) as old_writer:
        old_writer.execute("DELETE FROM jobs WHERE id='old'")
    assert store.list_page(project="two")["total"] == 0
    with pytest.raises(FileNotFoundError):
        store.workspace_snapshot(**options)


def test_negotiated_stream_handles_log_only_changes_and_deleted_fields(tmp_path, monkeypatch):
    store = JobStore(tmp_path)
    monkeypatch.setattr(main, "STORE", store)
    step = Step("production", ["gmx", "mdrun", "-deffnm", "native"])
    job_id = store.create("large job", {"large": "x" * 65536}, [], [step])["id"]
    store.start(job_id, [step])
    store.claim_next("worker")
    store.update(job_id, step_index=1, transient="remove-me")
    native = Path(store.get(job_id)["workdir"]) / "native.log"
    native.write_text("dt = 0.002\nnsteps = 100\nStep Time\n10 0.02\n")
    page = main.list_jobs()
    initial = main.job_document(job_id)
    base = json.loads(initial.body)
    assert base["progress_percent"] == 10

    class Request:
        ticks = 0

        async def is_disconnected(self):
            self.ticks += 1
            if self.ticks == 2:
                native.write_text(native.read_text() + "Step Time\n20 0.04\n")
                store.append_log(job_id, "增长")
            if self.ticks == 3:
                with store._connect() as db:
                    db.execute("UPDATE jobs SET meta_json=json_remove(meta_json,'$.transient') WHERE id=?", (job_id,))
            return self.ticks > 4

    async def no_delay(_):
        pass

    async def collect(**kwargs):
        response = await main.job_events(Request(), job_id=job_id, **kwargs)
        return [(s.splitlines()[0][7:], json.loads(s.split("data: ", 1)[1])) async for s in response.body_iterator]

    with (
        patch.object(main.asyncio, "sleep", no_delay),
        patch.object(main, "worker_status", return_value={}),
        patch.object(store, "_decode", wraps=store._decode) as decode,
    ):
        events = asyncio.run(
            collect(jobs_snapshot=page.headers["X-Jobs-Snapshot"], detail_snapshot=initial.headers["X-Job-Snapshot"], detail_delta=True)
        )
        assert decode.call_count == 2
    assert [name for name, _ in events] == ["worker", "ping", "job-patch", "log", "job-patch"]
    patches = [p for name, p in events if name == "job-patch"]
    assert patches[0]["set"]["progress_percent"] == 20 and patches[1]["remove"] == ["transient"]
    assert next(p["text"] for name, p in events if name == "log").endswith("增长")
    for seq, patch_data in enumerate(patches):
        assert patch_data["base"] == seq and "params" not in patch_data["set"]
        base.update(patch_data["set"])
        for field in patch_data["remove"]:
            del base[field]
    assert base == main.get_job(job_id)


@pytest.mark.parametrize("delta", [False, True])
def test_stream_falls_back_to_full_on_mismatch_and_reports_offline_deletion(tmp_path, monkeypatch, delta):
    store = JobStore(tmp_path)
    monkeypatch.setattr(main, "STORE", store)
    job_id = store.create("selected", {}, [], [])["id"]

    class Request:
        async def is_disconnected(self):
            return False

    async def first_events():
        response = await main.job_events(Request(), job_id=job_id, detail_delta=delta, detail_snapshot="outdated", jobs_snapshot="outdated")
        try:
            assert (await anext(response.body_iterator)).startswith("event: jobs\n")
            assert (await anext(response.body_iterator)).startswith("event: job\n")
        finally:
            await response.body_iterator.aclose()
        store.update(job_id, status="failed")
        store.delete(job_id)
        if delta:
            response = await main.job_events(Request(), job_id=job_id, detail_delta=True)
            assert [s async for s in response.body_iterator] == [main._sse_event("deleted", {"id": job_id})]
        else:
            with pytest.raises(HTTPException) as error:
                await main.job_events(Request(), job_id=job_id)
            assert error.value.status_code == 404

    asyncio.run(first_events())


def test_list_only_stream_tracks_jobs_and_worker_without_opening_logs(tmp_path, monkeypatch):
    store = JobStore(tmp_path)
    monkeypatch.setattr(main, "STORE", store)
    store.create("previous task", {}, [], [])

    class Request:
        async def is_disconnected(self):
            return False

    async def collect():
        response = await main.job_events(Request(), detail_delta=True)
        try:
            return [await anext(response.body_iterator) for _ in range(3)]
        finally:
            await response.body_iterator.aclose()

    with (
        patch.object(store, "_job_detail", side_effect=AssertionError("unrequested detail")),
        patch.object(store, "log_path", side_effect=AssertionError("unrequested log")),
        patch.object(main, "worker_status", return_value={"available": True}),
    ):
        jobs, worker, ping = asyncio.run(collect())
    assert jobs.startswith("event: jobs\n") and json.loads(jobs.split("data: ", 1)[1])["jobs"][0]["name"] == "previous task"
    assert worker == main._sse_event("worker", {"available": True})
    assert ping.startswith("event: ping\n")
