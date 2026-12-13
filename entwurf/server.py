#!/usr/bin/env python3
"""Lokaler Server für den AICE-Startseiten-Entwurf.

Nur Python-Standardbibliothek. Lauscht ausschließlich auf 127.0.0.1.

  python3 entwurf/server.py                      # reine Design-Demo (keine API, keine Abrufe)
  python3 entwurf/server.py --pruefmotor         # zusätzlich echter Prüfmotor + Test-Postfach
  python3 entwurf/server.py --pruefmotor --fixtures
                                                 # dazu lokale Test-Seiten (synthetisch)

Andere Pfade (z. B. /blog/...) werden read-only aus ../dist ausgeliefert, damit Links
der bestehenden Seite im Entwurf funktionieren. Vorher einmal `python3 build.py` ausführen.
"""

from __future__ import annotations

import argparse
import json
import mimetypes
import re
import sys
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

from aice_check.engine import STAGES, Check, Limits  # noqa: E402
from aice_check.mailer import Mailer, VersandFehler  # noqa: E402
from aice_check.sink import Sink  # noqa: E402

STATIC = HERE / "static"
DIST = HERE.parent / "dist"
ENTWURF_SEITEN = {"/", "/index.html", "/pruefung.html", "/druck.html"}
NUR_PRUEFMOTOR = {"/pruefung.html"}

CSP = ("default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; "
       "font-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; object-src 'none'")

MAX_LAEUFE = 30
LAUF_TTL = 30 * 60
MAX_PARALLEL = 3


class Lauf:
    def __init__(self, urls, limits, test_ports):
        self.id = uuid.uuid4().hex[:16]
        self.created = time.time()
        self.checks = []
        for i, u in enumerate(urls):
            c = Check(u, limits, test_ports)
            c.rolle = "haupt" if i == 0 else f"vergleich{i}"
            self.checks.append(c)
        self.threads = [threading.Thread(target=c.run, daemon=True) for c in self.checks]

    def start(self):
        for t in self.threads:
            t.start()

    def fertig(self):
        return all(c.report is not None for c in self.checks)

    def cancel(self):
        for c in self.checks:
            c.abort()

    def public(self, mit_report=True):
        out = []
        for c in self.checks:
            d = {"rolle": c.rolle, "eingabe": c.eingabe, "stage": c.stage,
                 "stage_label": STAGES.get(c.stage, {"fehler": "Fehler", "abgebrochen": "Abgebrochen"}.get(c.stage, "Wartet")),
                 "stages_seen": list(c.stages_seen), "validierte_url": c.validated}
            if mit_report and c.report is not None:
                d["report"] = c.report
            out.append(d)
        return {"lauf": self.id, "fertig": self.fertig(), "checks": out}


class App:
    def __init__(self, pruefmotor: bool, test_ports=frozenset(), limits: Limits | None = None):
        self.pruefmotor = pruefmotor
        self.test_ports = frozenset(test_ports)
        self.limits = limits or Limits()
        self.laeufe: dict[str, Lauf] = {}
        self.lock = threading.Lock()
        self.sink = None
        self.mailer = None
        if pruefmotor:
            self.sink = Sink().start()
            self.mailer = Mailer("127.0.0.1", self.sink.port, self.sink.mailbox)

    def aufraeumen(self):
        now = time.time()
        with self.lock:
            for k in [k for k, l in self.laeufe.items() if now - l.created > LAUF_TTL]:
                self.laeufe.pop(k, None)
            while len(self.laeufe) > MAX_LAEUFE:
                oldest = min(self.laeufe.values(), key=lambda l: l.created)
                oldest.cancel()
                self.laeufe.pop(oldest.id, None)

    def aktive(self):
        with self.lock:
            return sum(1 for l in self.laeufe.values() if not l.fertig())


def make_handler(app: App):
    class H(BaseHTTPRequestHandler):
        server_version = "AICE-Entwurf/0.1"
        sys_version = ""

        # Keine Request-Logs mit Inhalten; nur Methode und Pfad ohne Query
        def log_message(self, fmt, *args):
            if getattr(self.server, "quiet", False):
                return
            sys.stderr.write(f"{self.command} {self.path.split('?')[0]}\n")

        # ---- Sicherheit lokaler Server
        def _host_ok(self):
            host = (self.headers.get("Host") or "").split(":")[0]
            return host in ("127.0.0.1", "localhost")

        def _origin_ok(self):
            origin = self.headers.get("Origin")
            if not origin:
                return True
            return re.match(r"^http://(127\.0\.0\.1|localhost)(:\d+)?$", origin) is not None

        def _headers(self, status, ctype, length, extra=None, csp=True):
            self.send_response(status)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(length))
            self.send_header("X-Robots-Tag", "noindex, nofollow")
            self.send_header("Referrer-Policy", "no-referrer")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Cache-Control", "no-store")
            if csp:
                self.send_header("Content-Security-Policy", CSP)
            for k, v in (extra or {}).items():
                self.send_header(k, v)
            self.end_headers()

        def _json(self, status, obj):
            data = json.dumps(obj, ensure_ascii=False).encode()
            self._headers(status, "application/json; charset=utf-8", len(data))
            self.wfile.write(data)

        def _text(self, status, text):
            data = text.encode()
            self._headers(status, "text/plain; charset=utf-8", len(data))
            self.wfile.write(data)

        def _body(self):
            n = int(self.headers.get("Content-Length") or 0)
            if n > 10_000:
                raise ValueError("Anfrage zu groß")
            if "application/json" not in (self.headers.get("Content-Type") or ""):
                raise ValueError("JSON erwartet")
            return json.loads(self.rfile.read(n) or b"{}")

        # ---- Routing
        def do_GET(self):
            if not self._host_ok():
                return self._text(421, "Nur 127.0.0.1/localhost")
            path = self.path.split("?")[0].split("#")[0]
            if path == "/robots.txt":
                return self._text(200, "User-agent: *\nDisallow: /\n")
            if path.startswith("/api/"):
                return self.api_get(path)
            if path == "/js/kontakt-daten.js":
                return self.kontakt_daten()
            if path in NUR_PRUEFMOTOR and not app.pruefmotor:
                return self._text(404, "Der Prüfmotor ist nur mit `python3 entwurf/server.py --pruefmotor` aktiv.")
            return self.static(path)

        def do_POST(self):
            if not self._host_ok() or not self._origin_ok():
                return self._text(403, "Nicht erlaubt")
            path = self.path.split("?")[0]
            if not app.pruefmotor or not path.startswith("/api/"):
                return self._text(404, "Nicht vorhanden")
            try:
                body = self._body()
            except (ValueError, json.JSONDecodeError) as e:
                return self._json(400, {"fehler": str(e)})
            if path == "/api/pruefung":
                return self.start_pruefung(body)
            if path == "/api/versand":
                return self.versand(body)
            return self._text(404, "Nicht vorhanden")

        def do_DELETE(self):
            if not self._host_ok() or not self._origin_ok():
                return self._text(403, "Nicht erlaubt")
            m = re.match(r"^/api/pruefung/([a-f0-9]{16})$", self.path)
            if not app.pruefmotor or not m:
                return self._text(404, "Nicht vorhanden")
            lauf = app.laeufe.get(m.group(1))
            if not lauf:
                return self._json(404, {"fehler": "Unbekannter Lauf"})
            lauf.cancel()
            return self._json(200, {"lauf": lauf.id, "abgebrochen": True})

        # ---- API
        def api_get(self, path):
            if not app.pruefmotor:
                return self._text(404, "Nicht vorhanden")
            if path == "/api/status":
                return self._json(200, {"pruefmotor": True, "test_ports": sorted(app.test_ports)})
            m = re.match(r"^/api/pruefung/([a-f0-9]{16})$", path)
            if m:
                lauf = app.laeufe.get(m.group(1))
                return self._json(200, lauf.public()) if lauf else self._json(404, {"fehler": "Unbekannter Lauf"})
            m = re.match(r"^/api/report/([a-f0-9]{16})$", path)
            if m:
                lauf = app.laeufe.get(m.group(1))
                if not lauf or not lauf.fertig():
                    return self._json(404, {"fehler": "Report nicht vorhanden"})
                return self._json(200, lauf.public())
            m = re.match(r"^/api/versand/([a-f0-9]{10})$", path)
            if m:
                v = app.mailer.get(m.group(1))
                return self._json(200, v.public()) if v else self._json(404, {"fehler": "Unbekannter Versand"})
            if path == "/api/testpostfach":
                return self._json(200, {"nachrichten": app.sink.mailbox.list()})
            return self._text(404, "Nicht vorhanden")

        def start_pruefung(self, body):
            url = body.get("url")
            vergleich = [v for v in (body.get("vergleich") or []) if isinstance(v, str) and v.strip()]
            if not isinstance(url, str):
                return self._json(400, {"fehler": "url fehlt"})
            if len(vergleich) > 2:
                return self._json(400, {"fehler": "Höchstens zwei Vergleichsadressen"})
            app.aufraeumen()
            if app.aktive() >= MAX_PARALLEL:
                return self._json(429, {"fehler": "Gerade laufen zu viele Prüfungen. Bitte kurz warten."})
            lauf = Lauf([url] + vergleich, app.limits, app.test_ports)
            with app.lock:
                app.laeufe[lauf.id] = lauf
            lauf.start()
            return self._json(202, lauf.public(mit_report=False))

        def versand(self, body):
            lauf = app.laeufe.get(str(body.get("lauf", "")))
            if not lauf or not lauf.fertig():
                return self._json(404, {"fehler": "Report nicht vorhanden"})
            report = lauf.checks[0].report
            try:
                v = app.mailer.senden(report, str(body.get("email", "")), body.get("name"),
                                      bool(body.get("rueckmeldung") is True), str(body.get("idem", "")))
            except VersandFehler as e:
                return self._json(422, {"fehler": str(e)})
            return self._json(200, v.public())

        # ---- veröffentlichter Kontakt aus site.json (nur E-Mail und Telefon)
        def kontakt_daten(self):
            try:
                cfg = json.loads((HERE.parent / "site.json").read_text(encoding="utf-8"))
            except (OSError, ValueError):
                cfg = {}
            data = {"email": cfg.get("email", ""), "telefon": cfg.get("telefon", "")}
            js = "window.AICE_KONTAKT = " + json.dumps(data, ensure_ascii=False) + ";\n"
            body = js.encode()
            self._headers(200, "application/javascript; charset=utf-8", len(body))
            self.wfile.write(body)

        # ---- Dateien
        def static(self, path):
            if path in ("/", ""):
                path = "/index.html"
            rel = path.lstrip("/")
            if ".." in rel.split("/"):
                return self._text(400, "Ungültiger Pfad")
            if path in ENTWURF_SEITEN or rel.startswith(("css/", "js/", "img/")) and (STATIC / rel).is_file():
                f = (STATIC / rel).resolve()
                if STATIC.resolve() not in f.parents or not f.is_file():
                    return self._text(404, "Nicht gefunden")
                return self._file(f, csp=True)
            # Fallback: bestehende Seite aus dist/
            base = DIST.resolve()
            cands = [base / rel, base / rel / "index.html", base / (rel.rstrip("/") + ".html")]
            for c in cands:
                c = c.resolve()
                if (c == base or base in c.parents) and c.is_file():
                    return self._file(c, csp=False)
            return self._text(404, "Nicht gefunden (für Unterseiten vorher `python3 build.py` ausführen)")

        def _file(self, f: Path, csp: bool):
            data = f.read_bytes()
            ctype = mimetypes.guess_type(f.name)[0] or "application/octet-stream"
            if ctype.startswith("text/") or ctype in ("application/javascript",):
                ctype += "; charset=utf-8"
            self._headers(200, ctype, len(data), csp=csp)
            self.wfile.write(data)

    return H


def serve(port=5180, pruefmotor=False, test_ports=frozenset(), quiet=False, limits=None):
    app = App(pruefmotor, test_ports, limits)
    httpd = ThreadingHTTPServer(("127.0.0.1", port), make_handler(app))
    httpd.daemon_threads = True
    httpd.quiet = quiet
    return httpd, app


def main():
    ap = argparse.ArgumentParser(description="AICE-Startseiten-Entwurf lokal starten")
    ap.add_argument("--port", type=int, default=5180)
    ap.add_argument("--pruefmotor", action="store_true", help="echten Prüfmotor und Test-Postfach aktivieren")
    ap.add_argument("--fixtures", action="store_true", help="lokale synthetische Test-Seiten starten (impliziert Freigabe ihrer Ports)")
    ap.add_argument("--test-port", type=int, action="append", default=[], help="127.0.0.1:PORT für isolierte Tests freigeben")
    args = ap.parse_args()

    ports = set(args.test_port)
    fixture_info = []
    if args.fixtures:
        if not args.pruefmotor:
            ap.error("--fixtures braucht --pruefmotor")
        sys.path.insert(0, str(HERE / "tests"))
        from fixture_server import start_fixture_servers  # noqa: E402
        for name, srv in start_fixture_servers().items():
            ports.add(srv.port)
            fixture_info.append((name, srv.port))

    httpd, app = serve(args.port, args.pruefmotor, frozenset(ports))
    print(f"AICE-Entwurf: http://127.0.0.1:{args.port}/")
    if args.pruefmotor:
        print(f"Prüfmotor:    http://127.0.0.1:{args.port}/pruefung.html  (Test-Postfach auf 127.0.0.1:{app.sink.port})")
    for name, p in fixture_info:
        print(f"Test-Seiten ({name}): http://127.0.0.1:{p}/  (z. B. /voll, /lueckenhaft, /noindex, /alt, /langsam)")
    print("Nur lokal erreichbar. Beenden mit Ctrl+C.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
