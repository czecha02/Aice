"""Lokale Test-Seiten (synthetisch) für den Prüfmotor. Nur 127.0.0.1.

Instanzen:
  haupt      – robots.txt in Ordnung (GPTBot gesperrt, /intern gesperrt)
  robots500  – robots.txt antwortet 500 (für Teilreport)
"""

from __future__ import annotations

import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

FIX = Path(__file__).resolve().parent / "fixtures"

ROBOTS_OK = "User-agent: *\nDisallow: /intern\n\nUser-agent: GPTBot\nDisallow: /\n"


def make_handler(mode: str, other_port_ref: dict):
    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def _send(self, status, body: bytes, ctype="text/html; charset=utf-8", extra=None):
            self.send_response(status)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()
            try:
                self.wfile.write(body)
            except (BrokenPipeError, ConnectionResetError):
                pass

        def _redirect(self, loc, code=302):
            self._send(code, b"", extra={"Location": loc})

        def do_GET(self):
            self.server.hits.append(self.path)  # type: ignore[attr-defined]
            p = self.path.split("?")[0]
            port = self.server.server_address[1]
            if p == "/robots.txt":
                if mode == "robots500":
                    return self._send(500, b"Fehler", "text/plain")
                return self._send(200, ROBOTS_OK.encode(), "text/plain")
            if p in ("/", "/voll"):
                return self._send(200, (FIX / "voll.html").read_bytes())
            if p == "/lueckenhaft":
                return self._send(200, (FIX / "lueckenhaft.html").read_bytes())
            if p == "/noindex":
                return self._send(200, (FIX / "noindex.html").read_bytes())
            if p == "/noindex-header":
                return self._send(200, (FIX / "voll.html").read_bytes(), extra={"X-Robots-Tag": "noindex"})
            if p == "/alt":
                return self._send(200, (FIX / "alt.html").read_bytes())
            if p == "/beispiel":
                return self._send(200, (FIX / "beispiel.html").read_bytes())
            if p == "/vergleich-a":
                return self._send(200, (FIX / "vergleich_a.html").read_bytes())
            if p == "/weiterleitung":
                return self._redirect("/voll", 301)
            if p == "/redirect-privat":
                return self._redirect("http://10.0.0.5/intern")
            if p == "/redirect-metadata":
                return self._redirect("http://169.254.169.254/latest/meta-data/")
            if p == "/redirect-localhost":
                return self._redirect("http://localhost/")
            if p == "/redirect-anderer-port":
                return self._redirect(f"http://127.0.0.1:{other_port_ref.get('closed', 1)}/")
            if p == "/schleife":
                return self._redirect("/schleife")
            if p == "/langsam":
                time.sleep(30)
                return self._send(200, (FIX / "voll.html").read_bytes())
            if p == "/gesperrt":
                return self._send(403, b"<html><body>Zugriff verweigert</body></html>")
            if p == "/zu-oft":
                return self._send(429, b"<html><body>Zu viele Anfragen</body></html>")
            if p == "/pdf":
                return self._send(200, b"%PDF-1.4\n%synthetisch\n", "application/pdf")
            if p == "/fehler500":
                return self._send(500, b"<html><body>Serverfehler</body></html>")
            if p == "/riesig":
                filler = b"<p>" + b"Testtext " * 2000 + b"</p>\n"
                body = b"<!doctype html><html lang='de'><head><title>Sehr grosse Testseite mit viel Text</title></head><body><main><h1>Gross</h1>" + filler * 200 + b"</main></body></html>"
                return self._send(200, body)
            if p == "/gzip":
                import gzip
                body = gzip.compress((FIX / "voll.html").read_bytes())
                return self._send(200, body, extra={"Content-Encoding": "gzip"})
            return self._send(404, b"<html><body>Nicht gefunden</body></html>")

    return H


class FixtureServer:
    def __init__(self, mode="haupt"):
        self.ref = {}
        self.httpd = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(mode, self.ref))
        self.httpd.daemon_threads = True
        self.httpd.hits = []
        self.port = self.httpd.server_address[1]
        self.mode = mode
        threading.Thread(target=self.httpd.serve_forever, daemon=True).start()

    @property
    def hits(self):
        return self.httpd.hits

    def url(self, path):
        return f"http://127.0.0.1:{self.port}{path}"

    def stop(self):
        self.httpd.shutdown()
        self.httpd.server_close()


def start_fixture_servers():
    return {"haupt": FixtureServer("haupt"), "robots500": FixtureServer("robots500")}
