"""Versand-Schnittstelle und lokaler End-to-End-Test über die HTTP-API.

Ablauf: Test-URL (lokales Fixture) → tatsächliche Prüfschritte → Report → optionale E-Mail
an den lokalen Test-Sink → bestätigter Empfang. Nur synthetische Daten.
"""

import json
import sys
import threading
import time
import unittest
import urllib.request
import urllib.error
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

from aice_check.engine import Limits  # noqa: E402
from fixture_server import FixtureServer  # noqa: E402
import server as srv  # noqa: E402


def call(base, method, path, body=None, headers=None):
    data = json.dumps(body).encode() if body is not None else None
    h = {"Content-Type": "application/json"} if body is not None else {}
    h.update(headers or {})
    req = urllib.request.Request(base + path, data=data, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=10) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            return e.code, json.loads(raw)
        except ValueError:
            return e.code, {"text": raw.decode()}


class E2E(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fx = FixtureServer("haupt")
        cls.fx_b = FixtureServer("robots500")
        lim = Limits(connect_timeout=1.5, read_timeout=1.5, total_timeout=4.0)
        cls.httpd, cls.app = srv.serve(0, True, frozenset({cls.fx.port, cls.fx_b.port}), quiet=True, limits=lim)
        cls.base = f"http://127.0.0.1:{cls.httpd.server_address[1]}"
        threading.Thread(target=cls.httpd.serve_forever, daemon=True).start()
        # Demo-Server ohne Prüfmotor
        cls.demo, _ = srv.serve(0, False, quiet=True)
        cls.demo_base = f"http://127.0.0.1:{cls.demo.server_address[1]}"
        threading.Thread(target=cls.demo.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.httpd.shutdown(); cls.demo.shutdown()
        cls.app.sink.stop()
        cls.fx.stop(); cls.fx_b.stop()

    def warte(self, lauf, timeout=10):
        stages = []
        t0 = time.time()
        while time.time() - t0 < timeout:
            st, d = call(self.base, "GET", f"/api/pruefung/{lauf}")
            self.assertEqual(st, 200)
            s = d["checks"][0]["stage"]
            if not stages or stages[-1] != s:
                stages.append(s)
            if d["fertig"]:
                return d, stages
            time.sleep(0.05)
        self.fail("Lauf wurde nicht fertig")

    def starte(self, url, vergleich=None):
        st, d = call(self.base, "POST", "/api/pruefung", {"url": url, "vergleich": vergleich or []})
        self.assertEqual(st, 202, d)
        return d["lauf"]

    def test_end_to_end_mit_versand(self):
        self.app.sink.mailbox.clear()
        lauf = self.starte(self.fx.url("/voll"))
        d, stages = self.warte(lauf)
        rep = d["checks"][0]["report"]
        self.assertEqual(rep["status"], "vollstaendig")
        self.assertEqual(d["checks"][0]["stages_seen"], ["adresse", "laden", "auswerten", "fertig"])
        # Report ohne Versandwunsch: keine Nachricht
        self.assertEqual(self.app.sink.mailbox.list(), [])
        self.assertEqual(self.app.mailer.versuche, 0)
        # Report für Druck ohne erneuten Scan
        hits = len(self.fx.hits)
        st, again = call(self.base, "GET", f"/api/report/{lauf}")
        self.assertEqual(st, 200)
        self.assertEqual(again["checks"][0]["report"]["id"], rep["id"])
        self.assertEqual(len(self.fx.hits), hits, "Druckansicht darf nicht neu prüfen")
        # Versand: zweimal mit gleichem Schlüssel (Doppelklick) → eine Nachricht
        body = {"lauf": lauf, "email": "test@example.com", "name": "Test Person", "rueckmeldung": False, "idem": "klick-1"}
        st1, v1 = call(self.base, "POST", "/api/versand", body)
        st2, v2 = call(self.base, "POST", "/api/versand", body)
        self.assertEqual((st1, st2), (200, 200))
        self.assertEqual(v1["id"], v2["id"])
        self.assertEqual(v1["status"], "zugestellt", v1)
        self.assertEqual([x["status"] for x in v1["verlauf"]], ["versucht", "angenommen", "zugestellt"])
        # anderer Schlüssel, gleicher Report+Empfänger (Retry nach Erfolg) → kein zweiter Versand
        st3, v3 = call(self.base, "POST", "/api/versand", dict(body, idem="klick-2"))
        self.assertEqual(v3["id"], v1["id"])
        msgs = self.app.sink.mailbox.list()
        self.assertEqual(len(msgs), 1)
        m = msgs[0]
        self.assertEqual(m["an"], ["test@example.com"])
        self.assertEqual(m["report_id"], rep["id"])
        self.assertIn(rep["domain"], m["betreff"])
        self.assertIn(rep["kurzbefund"], m["text"])
        self.assertIn("Hallo Test Person", m["text"])
        self.assertNotIn("melden dürfen", m["text"])  # keine Zustimmung erteilt
        self.assertEqual(self.app.mailer.versuche, 1)

    def test_versandfehler_wird_nicht_als_erfolg_gezeigt(self):
        lauf = self.starte(self.fx.url("/voll"))
        d, _ = self.warte(lauf)
        hits = len(self.fx.hits)
        st, v = call(self.base, "POST", "/api/versand",
                     {"lauf": lauf, "email": "fehler@example.com", "rueckmeldung": True, "idem": "f-1"})
        self.assertEqual(st, 200)
        self.assertEqual(v["status"], "fehlgeschlagen")
        self.assertNotIn("zugestellt", [x["status"] for x in v["verlauf"]])
        self.assertEqual(self.app.sink.mailbox.find("x"), [])
        # erneuter Versuch an korrigierte Adresse ohne neuen Scan
        st, v2 = call(self.base, "POST", "/api/versand",
                      {"lauf": lauf, "email": "korrigiert@example.com", "rueckmeldung": True, "idem": "f-2"})
        self.assertEqual(v2["status"], "zugestellt")
        self.assertEqual(len(self.fx.hits), hits, "Retry darf keinen neuen Scan auslösen")
        m = [x for x in self.app.sink.mailbox.list() if x["an"] == ["korrigiert@example.com"]][0]
        self.assertIn("melden dürfen", m["text"])  # Zustimmung erteilt → Hinweis im Text

    def test_nur_testadressen(self):
        lauf = self.starte(self.fx.url("/voll"))
        self.warte(lauf)
        st, d = call(self.base, "POST", "/api/versand",
                     {"lauf": lauf, "email": "jemand@gmail.com", "idem": "x-1"})
        self.assertEqual(st, 422)
        self.assertIn("Testadressen", d["fehler"])

    def test_vergleich_mit_nicht_abrufbarem_ziel(self):
        lauf = self.starte(self.fx.url("/voll"), [self.fx.url("/vergleich-a"), self.fx.url("/gesperrt")])
        d, _ = self.warte(lauf)
        roles = [c["rolle"] for c in d["checks"]]
        self.assertEqual(roles, ["haupt", "vergleich1", "vergleich2"])
        a = d["checks"][1]["report"]
        self.assertEqual(a["final_url"], self.fx.url("/vergleich-a"))
        self.assertEqual(a["vergleich"]["description"]["status"], "ok")
        self.assertEqual(a["vergleich"]["canonical"]["status"], "hinweis")
        b = d["checks"][2]["report"]
        self.assertEqual(b["status"], "fehler")
        self.assertEqual(b["code"], "gesperrt")
        self.assertEqual(b["vergleich"]["erreichbar"]["status"], "fehler")

    def test_neuer_start_waehrend_laufendem_check(self):
        slow = self.starte(self.fx.url("/langsam"))
        fast = self.starte(self.fx.url("/voll"))
        st, _ = call(self.base, "DELETE", f"/api/pruefung/{slow}")
        self.assertEqual(st, 200)
        d, _ = self.warte(fast)
        self.assertEqual(d["lauf"], fast)
        self.assertEqual(d["checks"][0]["report"]["final_url"], self.fx.url("/voll"))
        ds, _ = self.warte(slow)
        self.assertEqual(ds["checks"][0]["report"]["code"], "abgebrochen")

    def test_ungueltige_und_private_eingaben_ueber_api(self):
        for url, code in [("kein url", "ungueltige_url"), ("http://192.168.1.1/", "privates_ziel"),
                          ("http://localhost:5180/", "ungueltige_url")]:
            lauf = self.starte(url)
            d, _ = self.warte(lauf)
            self.assertEqual(d["checks"][0]["report"]["code"], code, url)

    def test_fremde_origin_und_host_abgelehnt(self):
        st, _ = call(self.base, "POST", "/api/pruefung", {"url": "https://example.com"},
                     headers={"Origin": "https://boese.example"})
        self.assertEqual(st, 403)
        st, _ = call(self.base, "GET", "/api/status", headers={"Host": "rebind.example"})
        self.assertEqual(st, 421)

    def test_demo_modus_hat_keine_api(self):
        st, _ = call(self.demo_base, "POST", "/api/pruefung", {"url": self.fx.url("/voll")})
        self.assertEqual(st, 404)
        st, _ = call(self.demo_base, "GET", "/api/status")
        self.assertEqual(st, 404)
        with urllib.request.urlopen(self.demo_base + "/") as r:
            html = r.read().decode()
            self.assertIn("noindex", r.headers["X-Robots-Tag"])
            self.assertIn("default-src 'self'", r.headers["Content-Security-Policy"])
        self.assertIn("Beispielreport", html)


if __name__ == "__main__":
    unittest.main()
