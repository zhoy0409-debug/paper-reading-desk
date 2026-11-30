"""Check the HTTP cache contract across a portable reader upgrade."""
import http.client
import os
import sys
import tempfile
import threading
from email.utils import formatdate
from functools import partial
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from preview import LocalPreviewServer, ReadingHandler


def get(server, method, path, headers=None):
    conn = http.client.HTTPConnection("127.0.0.1", server.server_port, timeout=5)
    try:
        conn.request(method, path, headers=headers or {})
        reply = conn.getresponse()
        return reply.status, reply.getheader("Cache-Control"), reply.read()
    finally:
        conn.close()


with tempfile.TemporaryDirectory() as directory:
    folder = Path(directory)
    index = folder / "index.html"
    index.write_bytes(b"old bundle")
    (folder / "VERSION").write_bytes(b"old")
    (folder / "stable.js").write_bytes(b"same bytes")
    modified = int(index.stat().st_mtime)
    cached = {"If-Modified-Since": formatdate(modified, usegmt=True)}
    handler = partial(ReadingHandler, directory=directory)
    with LocalPreviewServer(("127.0.0.1", 0), handler) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            assert get(server, "GET", "/?lang=zh") == (200, "no-store", b"old bundle")
            index.write_bytes(b"new bundle")
            (folder / "VERSION").write_bytes(b"new")
            for item in folder.iterdir():
                os.utime(item, (modified, modified))
            for path in ["/", "/?lang=zh", "/index.html", "/?lang=en&build=previous"]:
                assert get(server, "GET", path, cached) == (200, "no-store", b"new bundle")
                assert get(server, "HEAD", path, cached) == (200, "no-store", b"")
            assert get(server, "GET", "/VERSION", cached) == (200, "no-store", b"new")
            assert get(server, "GET", "/stable.js", cached)[0] == 304
        finally:
            server.shutdown()
            thread.join()
print("PASS portable entry and version revalidation with identical timestamps")
