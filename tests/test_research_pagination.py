from contextlib import contextmanager

from fastapi.testclient import TestClient

import app.main as main
from app.job_store import JobStore


def test_simple_research_pages_skip_count_and_match_counted_pages(tmp_path, monkeypatch):
    store = JobStore(tmp_path)
    with store._connect() as connection:
        for i in range(4):
            connection.execute(
                "INSERT INTO jobs(id, status, created_at, updated_at, meta_json) VALUES(?, 'completed', 'now', 'now', ?)",
                (f"job-{i}", '{"name":"sample%_"}'),
            )
            connection.execute("INSERT INTO research_reports VALUES(?)", (f"job-{i}",))
    queries = []
    connect = store._connect

    @contextmanager
    def traced():
        with connect() as connection:
            connection.set_trace_callback(queries.append)
            yield connection

    monkeypatch.setattr(store, "_connect", traced)
    monkeypatch.setattr(main, "STORE", store)
    client = TestClient(main.app)
    for offset, ids, more in [(0, ["job-3", "job-2"], True), (2, ["job-1", "job-0"], False), (8, [], False)]:
        params = {"limit": 2, "offset": offset, "search": "%_"}
        exact = client.get("/api/research/jobs", params=params).json()
        assert exact["total"] == 4
        queries.clear()
        simple = client.get("/api/research/jobs", params={**params, "include_total": "false"}).json()
        selects = [query for query in queries if query.startswith("SELECT")]
        assert len(selects) == 1 and "count(" not in selects[0].lower()
        assert simple == {**exact, "total": None}
        assert [job["id"] for job in simple["jobs"]] == ids
        assert simple["has_more"] is more and simple["truncated"] is more
