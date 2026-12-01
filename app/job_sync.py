"""Selected-task events. Each connection starts with a complete job document."""

import hashlib
import json

from .api_errors import error_advice
from .progress import enrich_progress


def document(payload: dict) -> str:
    return json.dumps(payload, ensure_ascii=False, separators=(",", ":"))


def fingerprint(payload: str) -> str:
    return hashlib.sha256(payload.encode()).hexdigest()


def sse_event(event: str, payload: dict) -> str:
    return f"event: {event}\ndata: {document(payload)}\n\n"


def public_detail(meta: dict) -> dict:
    detail = enrich_progress(meta)
    if detail.get("error"):
        detail["failure_advice"] = error_advice(detail["error"])
    return detail


class SelectedJobStream:
    def __init__(self, *, delta: bool, known_detail: str = ""):
        self.known_detail = known_detail
        self.delta = delta
        self.base: dict = {}
        self.previous: dict | None = None
        self.sequence = 0

    def event(self, changed: dict | None) -> str | None:
        if changed is not None:
            self.base = changed
        elif self.base.get("status") != "running":
            return None
        # Native logs and stale-progress deadlines can change independently of SQLite.
        detail = public_detail(self.base)
        previous = self.previous
        if previous == detail:
            return None
        self.previous = detail
        if previous is None or not self.delta:
            payload = document(detail)
            if previous is None and self.delta and self.known_detail and fingerprint(payload) == self.known_detail:
                return None
            return f"event: job\ndata: {payload}\n\n"
        patch = {
            "id": detail["id"],
            "base": self.sequence,
            "set": {k: v for k, v in detail.items() if k not in previous or previous[k] != v},
            "remove": sorted(previous.keys() - detail.keys()),
        }
        self.sequence += 1
        return sse_event("job-patch", patch)
