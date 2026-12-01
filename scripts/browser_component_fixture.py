"""Build the browser checks' JSX entry point with the project's locked Vite."""

import subprocess
from functools import cache
from pathlib import Path


@cache
def component_bundle() -> str:
    return subprocess.check_output(
        ["node", "scripts/build_browser_fixture.mjs"], cwd=Path(__file__).resolve().parents[1], text=True
    )
