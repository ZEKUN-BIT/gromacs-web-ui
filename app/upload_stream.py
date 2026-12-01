"""Stage multipart file parts on the job volume as Starlette receives them."""

from contextlib import ExitStack, asynccontextmanager
from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi import HTTPException, Request
from starlette.formparsers import MultiPartException, MultiPartParser

from .files import MAX_UPLOAD_FILES, MAX_UPLOAD_TOTAL_BYTES, StagedUpload


class StagingParser(MultiPartParser):
    def __init__(self, request, directory, handles):
        super().__init__(request.headers, request.stream(), max_files=MAX_UPLOAD_FILES)
        self.directory = directory
        self.handles = handles
        self.total_bytes = 0
        self.complete = False

    def on_headers_finished(self):
        super().on_headers_finished()
        part = self._current_part
        if part.file is not None:
            # Starlette has parsed the part headers. Replace its still-empty spool
            # before any data arrives. Never use a client name to open this file.
            part.file.file.close()
            handle = self.handles.enter_context((self.directory / f"part-{self._current_files}").open("xb+"))
            part.file = StagedUpload(handle, filename=part.file.filename, headers=part.file.headers)

    def on_part_data(self, data, start, end):
        if self._current_part.file is not None:
            self.total_bytes += end - start
            if self.total_bytes > MAX_UPLOAD_TOTAL_BYTES:
                raise HTTPException(413, "Total upload size exceeds the request limit.")
        super().on_part_data(data, start, end)

    def on_end(self):
        self.complete = True


@asynccontextmanager
async def staged_multipart(request: Request, incoming: Path):
    if request.headers.get("content-type", "").partition(";")[0].strip().lower() != "multipart/form-data":
        yield
        return
    incoming.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=incoming, prefix="pending-multipart-") as folder, ExitStack() as handles:
        parser = StagingParser(request, Path(folder), handles)
        try:
            # FastAPI consumes this same Request.form() cache for its normal
            # field validation, OpenAPI contract, and UploadFile cleanup.
            request._form = await parser.parse()
        except MultiPartException as exc:
            raise HTTPException(413 if parser._current_files > MAX_UPLOAD_FILES else 400, exc.message) from exc
        except ValueError as exc:
            raise HTTPException(400, "Invalid multipart form.") from exc
        if not parser.complete:
            raise HTTPException(400, "Incomplete multipart form.")
        yield
