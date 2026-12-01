"""Transactional read model for the task history, also maintained by older workers."""

import sqlite3

SUMMARY_FIELDS = (
    "id",
    "name",
    "status",
    "created_at",
    "updated_at",
    "workflow",
    "directory_name",
    "current_step",
    "step_index",
    "step_count",
    "exit_code",
    "error",
    "progress_percent",
    "simulation_progress",
    "performance_ns_per_day",
    "benchmark_results",
    "project",
    "tags",
    "pinned",
    "is_example",
)


def _values(prefix: str) -> str:
    meta = prefix + "meta_json"
    fields = []
    for field in SUMMARY_FIELDS:
        value = prefix + field if field in {"id", "status", "created_at", "updated_at"} else f"json_extract({meta},'$.{field}')"
        if field in {"pinned", "is_example"}:
            value = f"CASE json_type({meta},'$.{field}') WHEN 'true' THEN json('true') WHEN 'false' THEN json('false') ELSE {value} END"
        fields.extend((f"'{field}'", value))
    summary = "json_object(" + ",".join(fields) + ")"
    return (
        f"{prefix}id, {prefix}created_at, coalesce(json_extract({meta},'$.pinned'),0), "
        f"json_extract({meta},'$.project'), json_extract({meta},'$.notes'), {summary}, randomblob(16)"
    )


def initialize_history(connection: sqlite3.Connection) -> None:
    # Install triggers, backfill, and publish the marker in one write transaction.
    # No window in which a concurrent worker can create an unindexed job.
    connection.execute("BEGIN IMMEDIATE")
    if connection.execute("SELECT 1 FROM store_migrations WHERE name='job_history_v1'").fetchone():
        return
    connection.execute("""CREATE TABLE job_history (
        id TEXT PRIMARY KEY REFERENCES jobs(id) ON DELETE CASCADE,
        created_at TEXT NOT NULL, pinned, project, notes, summary TEXT NOT NULL, change_token BLOB NOT NULL
    )""")
    connection.execute(f"INSERT INTO job_history SELECT {_values('')} FROM jobs")
    order = "pinned DESC, created_at DESC, id DESC"
    connection.execute(f"CREATE INDEX job_history_order ON job_history({order})")
    connection.execute(f"CREATE INDEX job_history_project_order ON job_history(project, {order})")
    for action in ("INSERT", "UPDATE"):
        connection.execute(f"""CREATE TRIGGER job_history_{action} AFTER {action} ON jobs BEGIN
            INSERT INTO job_history VALUES({_values("NEW.")}) ON CONFLICT(id) DO UPDATE SET
            created_at=excluded.created_at, pinned=excluded.pinned, project=excluded.project,
            notes=excluded.notes, summary=excluded.summary, change_token=excluded.change_token;
        END""")
    connection.execute("CREATE TRIGGER job_history_delete AFTER DELETE ON jobs BEGIN DELETE FROM job_history WHERE id=OLD.id; END")
    connection.execute("INSERT INTO store_migrations VALUES('job_history_v1', CURRENT_TIMESTAMP)")
