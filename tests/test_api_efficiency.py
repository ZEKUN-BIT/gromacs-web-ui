import io
import json
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import Mock, patch

from fastapi.testclient import TestClient

import app.main as main


class EfficientApiTests(unittest.TestCase):
    def test_list_endpoint_delegates_bounded_pagination(self) -> None:
        store = Mock()
        store.list_page_snapshot.return_value = ('{"jobs": [], "limit": 50, "offset": 0, "total": 0, "has_more": false}', "hash")
        with patch.object(main, "STORE", store):
            payload = main.list_jobs(limit=50, offset=0)
        self.assertEqual(json.loads(payload.body)["jobs"], [])
        store.list_page_snapshot.assert_called_once_with(limit=50, offset=0, project="")

    def test_history_search_keeps_original_text_and_translates_chinese_status(self) -> None:
        store = Mock()
        store.list_page_snapshot.return_value = ('{"jobs": [], "search": "已完成"}', "hash")
        with patch.object(main, "STORE", store):
            payload = main.list_jobs(limit=50, offset=50, search=" 已完成 ")
        store.list_page_snapshot.assert_called_once_with(limit=50, offset=50, search="已完成", search_aliases=("completed",), project="")
        self.assertEqual(json.loads(payload.body)["search"], "已完成")

    def test_history_search_can_match_multiple_workflow_labels(self) -> None:
        store = Mock()
        store.list_page_snapshot.return_value = ('{"jobs": []}', "hash")
        with patch.object(main, "STORE", store):
            main.list_jobs(search="MD")
        store.list_page_snapshot.assert_called_once_with(
            limit=50, offset=0, search="MD", search_aliases=("protein_md", "protein_ligand_md"), project=""
        )

    def test_log_endpoint_returns_incremental_offset_payload(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "run.log"
            path.write_text("first\nsecond\n", encoding="utf-8")
            store = Mock()
            store.get.return_value = {"id": "job-1"}
            store.log_path.return_value = path
            with patch.object(main, "STORE", store):
                first = main.job_log("job-1", offset=0, limit=6)
                second = main.job_log("job-1", offset=first["offset"], limit=64)
            self.assertEqual(first["text"] + second["text"], "first\nsecond\n")
            self.assertEqual(second["offset"], path.stat().st_size)

    def test_sse_payload_is_single_json_data_line(self) -> None:
        encoded = main._sse_event("log", {"text": "line 1\nline 2"})
        lines = encoded.splitlines()
        self.assertEqual(lines[0], "event: log")
        self.assertEqual(json.loads(lines[1].removeprefix("data: "))["text"], "line 1\nline 2")

    def test_plot_archive_download_contains_bounded_xvg_files(self) -> None:
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "rmsd.xvg").write_text("0 0\n1 1\n", encoding="utf-8")
            (root / "ignore.txt").write_text("not plot data", encoding="utf-8")
            store = Mock()
            store.get.return_value = {"id": "job-1", "directory_name": "job-1", "workdir": str(root)}
            with patch.object(main, "STORE", store):
                response = TestClient(main.app).get("/api/jobs/job-1/plots/download")
            self.assertEqual(response.headers["content-type"], "application/zip")
            with zipfile.ZipFile(io.BytesIO(response.content)) as archive:
                self.assertEqual(archive.namelist(), ["rmsd.xvg"])


def test_health_reuses_capabilities_and_reads_worker_live(tmp_path, monkeypatch):
    from app import diagnostics

    monkeypatch.setattr(main, "BASE_DIR", tmp_path)
    monkeypatch.setattr(main, "HEALTH_DIAGNOSTICS", diagnostics.HealthDiagnostics())
    monkeypatch.setattr(main, "STORE", Mock())
    clock = Mock()
    clock.monotonic.return_value = 100.0
    monkeypatch.setattr(diagnostics, "time", clock)
    worker = Mock(side_effect=range(10))
    monkeypatch.setattr(main, "worker_status", worker)
    probe = Mock(
        return_value={
            "binary": "gmx",
            "resolved": "/bin/gmx",
            "available": True,
            "returncode": 0,
            "version": "GROMACS\nGPU support: disabled",
        }
    )
    monkeypatch.setattr(diagnostics, "_probe", probe)
    monkeypatch.setattr(diagnostics, "gpu_information", dict)
    monkeypatch.setattr(diagnostics, "host_information", lambda: {"cpu_count": 1, "physical_core_count": 1})

    def version_calls():
        return [args[0] for args, _ in probe.call_args_list if args[0] == ["gmx", "--version"]]

    monkeypatch.setenv("GMX_BIN", "gmx")
    first = main.health()
    assert first["gromacs"] == {"binary": "gmx", "available": True, "version": "GROMACS", "message": "GROMACS"}
    assert main.health()["worker"] != first["worker"]
    assert len(version_calls()) == 1
    clock.monotonic.return_value += diagnostics.HealthDiagnostics.TTL_SECONDS
    main.health()
    assert len(version_calls()) == 2
    main.patch_settings(main.SettingsPatch(gmx_bin="gmx"))
    main.health()
    assert len(version_calls()) == 3


if __name__ == "__main__":
    unittest.main()
