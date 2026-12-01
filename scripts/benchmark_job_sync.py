"""Time real history reads and count real stream payloads on a disposable database.

Run from the project root with python -m scripts.benchmark_job_sync.
"""

import asyncio
import inspect
import json
import statistics
import tempfile
import time
from pathlib import Path
from unittest.mock import patch

from app.gromacs import default_settings
from app.job_store import JobStore


def main():
    with tempfile.TemporaryDirectory() as directory:
        root = Path(directory)
        with patch("app.gromacs.load_settings", return_value={**default_settings(root), "runtime_root": directory}):
            from app import main as api
        store = JobStore(root)
        with patch.object(api, "STORE", store):
            benchmark(api, store, root)


def benchmark(api, store, root):
    with store._connect() as db:
        db.execute("BEGIN")
        for i in range(1000):
            job_id = f"sample-{i:04d}"
            meta = {
                "id": job_id,
                "name": job_id,
                "status": "running",
                "project": f"study-{i % 10}",
                "notes": "reference" if i % 3 == 0 else "",
                "params": {"input": "x" * 65536},
                "workdir": str(root / "jobs" / job_id),
            }
            db.execute(
                "INSERT INTO jobs(id,status,created_at,updated_at,meta_json) VALUES(?, 'running','now','now',?)",
                (job_id, json.dumps(meta)),
            )
        pages = db.execute("PRAGMA page_count").fetchone()[0]
        page_size = db.execute("PRAGMA page_size").fetchone()[0]
    print(f"Seeded SQLite database: {pages * page_size / 1024**2:.2f} MiB")
    timings = []
    for _ in range(7):
        start = time.perf_counter()
        page = store.list_page(search="reference", project="study-0")
        timings.append(1000 * (time.perf_counter() - start))
    assert page["total"] == 34
    print(f"1000 jobs, 64 KiB params, 34 matches: uncached search median {statistics.median(timings):.2f} ms")
    for active in (False, True):
        asyncio.run(measure_stream(api, active))


async def measure_stream(api, active):
    store = api.STORE
    job_id = "sample-0000"

    class Request:
        ticks = 0

        async def is_disconnected(self):
            self.ticks += 1
            if active and self.ticks in (4, 8):
                store.update(job_id, simulation_progress={"step": self.ticks})
            return self.ticks > 12

    async def no_delay(_):
        pass

    options = {"detail_delta": True} if "detail_delta" in inspect.signature(api.job_events).parameters else {}
    with (
        patch.object(store, "_decode", wraps=store._decode) as decode,
        patch.object(api.asyncio, "sleep", no_delay),
        patch.object(api, "worker_status", return_value={}),
    ):
        response = await api.job_events(Request(), job_id=job_id, **options)
        frames = [frame.encode() async for frame in response.body_iterator if frame.startswith(("event: job\n", "event: job-patch\n"))]
    # Each synthetic update decodes its row for the write and the returned job.
    print(
        f"{'2 updates' if active else 'idle'}, 12 polls: {decode.call_count - (4 if active else 0)} detail decodes, "
        f"{len(frames)} detail events, {sum(map(len, frames))} bytes ({sum(map(len, frames[1:]))} after initial detail)"
    )


if __name__ == "__main__":
    main()
