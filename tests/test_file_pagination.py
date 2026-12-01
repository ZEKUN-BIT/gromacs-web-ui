from types import SimpleNamespace

from fastapi.testclient import TestClient

import app.job_file_listing as job_file_listing
import app.main as main
from app.files import relative_file_page


def test_search_and_pages_cover_files_beyond_the_legacy_limit(tmp_path):
    for number in range(2505):
        (tmp_path / f"result-{number:04}.xtc").write_bytes(b"frame")
    (tmp_path / "metadata.json").write_text("private")
    first = relative_file_page(tmp_path, search="", offset=0, limit=100)
    second = relative_file_page(tmp_path, search="", offset=100, limit=100)
    last = relative_file_page(tmp_path, search="RESULT-2504", offset=0, limit=100)
    assert first["total"] == 2505 and first["has_more"]
    assert not {item["path"] for item in first["files"]} & {item["path"] for item in second["files"]}
    assert last["files"] == [{"path": "result-2504.xtc", "size": 5, "modified": last["files"][0]["modified"]}]
    assert last["total"] == 1 and not last["has_more"]


def test_file_page_ignores_symlinks_and_special_files(tmp_path):
    import os

    outside = tmp_path / "outside"
    outside.mkdir()
    (outside / "secret").write_bytes(b"secret")
    root = tmp_path / "job"
    root.mkdir()
    (root / "link").symlink_to(outside, target_is_directory=True)
    (root / "secret-link").symlink_to(outside / "secret")
    os.mkfifo(root / "pipe")
    (root / "safe.txt").write_text("safe")
    result = relative_file_page(root, search="", offset=0, limit=100)
    assert [item["path"] for item in result["files"]] == ["safe.txt"]


def test_page_api_validates_options_and_refreshes_active_files(tmp_path, monkeypatch):
    meta = {"id": "paged", "workdir": str(tmp_path), "status": "running", "step_index": 0}
    monkeypatch.setattr(main, "STORE", SimpleNamespace(get=lambda _: meta))
    main.FILE_PAGE_CACHE.clear()
    clock = [10.0]
    monkeypatch.setattr(job_file_listing.time, "monotonic", lambda: clock[0])
    (tmp_path / "one.xtc").write_text("one")
    client = TestClient(main.app)
    url = "/api/jobs/paged/files"
    for query in ("limit=0", "limit=501", "limit=100&offset=-1", "limit=100&search=" + "a" * 257):
        assert client.get(url + "?" + query).status_code == 422
    assert client.get(url + "?limit=1").json()["total"] == 1
    (tmp_path / "two.xtc").write_text("two")
    assert client.get(url + "?limit=1").json()["total"] == 1
    clock[0] += main.ACTIVE_FILE_CACHE_SECONDS
    page = client.get(url + "?limit=1&offset=1").json()
    assert page["total"] == 2 and page["files"][0]["path"] == "two.xtc"
    assert client.get(url).json()["truncated"] is False


def test_structure_filter_prioritizes_results_before_paginating(tmp_path, monkeypatch):
    meta = {"workdir": str(tmp_path), "status": "completed"}
    monkeypatch.setattr(main, "STORE", SimpleNamespace(get=lambda _: meta))
    for number in range(220):
        (tmp_path / f"a{number:03d}.pdb").touch()
        (tmp_path / f"a{number:03d}.pdb.bak").touch()
    (tmp_path / "z").mkdir()
    (tmp_path / "z/final.PDB").touch()
    (tmp_path / "z/CONFOUT.Gro").touch()
    client = TestClient(main.app)
    url = "/api/jobs/paged/files"
    assert client.get(url + "?limit=200").json()["total"] == 442
    page = client.get(url + "?structures_only=true").json()
    names = [f["path"] for f in page["files"]]
    assert page["total"] == 222 and page["has_more"] and len(names) == 200
    assert names[:2] == ["z/CONFOUT.Gro", "z/final.PDB"]
    assert not any(name.endswith(".bak") for name in names)
    assert client.get(url + "?structures_only=true&search=FINAL").json()["total"] == 1
    assert client.get(url + "?limit=200").json()["total"] == 442


def test_report_discovery_counts_reports_only(tmp_path):
    for n in range(1100):
        (tmp_path / f"output-{n}").touch()
    for n in range(14):
        (tmp_path / f"quality-{n:02d}.json").write_text("{}")
    (tmp_path / "quality-link.json").symlink_to(tmp_path / "quality-01.json")
    reports = job_file_listing.quality_file_list(tmp_path)
    assert reports["report_count"] == 14 and reports["truncated"]
    assert [row["path"] for row in reports["files"]] == [f"quality-{n:02d}.json" for n in range(12)]


def test_terminal_index_reused_across_pages_until_revision_changes(tmp_path, monkeypatch):
    from unittest.mock import Mock

    scan = Mock(wraps=job_file_listing.relative_file_page)
    monkeypatch.setattr(job_file_listing, "relative_file_page", scan)
    meta = {"workdir": str(tmp_path), "status": "completed"}
    store = object()
    (tmp_path / "one.xvg").touch()
    for offset, search in [(0, ""), (1, ""), (0, "XVG")]:
        assert job_file_listing.list_job_files(store, "j", meta, limit=1, offset=offset, search=search)["total"] == 1
    assert scan.call_count == 1
    (tmp_path / "two.xvg").touch()
    meta["storage_revision"] = 1
    assert job_file_listing.list_job_files(store, "j", meta, limit=1, offset=1, search="")["total"] == 2
    assert scan.call_count == 2
