"""Serve only the local BYU site with production relay and external connection blocked."""
import argparse
import http.server
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
POLICY = (
    "default-src 'self'; script-src 'self' 'unsafe-inline'; "
    "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
    "media-src 'self' blob: data:; connect-src 'self'; frame-src 'self' blob:; "
    "worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'"
)


class Rehearsal(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def end_headers(self):
        self.send_header("Content-Security-Policy", POLICY)
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def send_head(self):
        route = urlsplit(self.path).path
        if route == "/":
            self.send_response(302)
            self.send_header("Location", "/byu/")
            self.end_headers()
            return None
        if route.rstrip("/") == "/byu/relay-config.js":
            payload = b"window.BYU_RELAY_CONFIG=Object.freeze({enabled:false});"
            self.send_response(200)
            self.send_header("Content-Type", "text/javascript")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            from io import BytesIO
            return BytesIO(payload)
        candidate = Path(self.translate_path(self.path)).resolve()
        if not candidate.is_relative_to(ROOT / "byu"):
            self.send_error(404)
            return None
        return super().send_head()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=8742)
    opts = parser.parse_args()
    with http.server.ThreadingHTTPServer(("127.0.0.1", opts.port), Rehearsal) as server:
        print(f"Local rehearsal: http://127.0.0.1:{opts.port}/byu/ (no production relay)", flush=True)
        server.serve_forever()
