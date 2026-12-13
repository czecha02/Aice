"""Prüfmotor gegen synthetische lokale Fixtures. Kein Fremdziel, keine echten Daten.

Start:  python3 -m unittest discover -s entwurf/tests -v
"""

import sys
import threading
import time
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
sys.path.insert(0, str(HERE))

from aice_check.engine import Check, CheckError, Limits, validate_url, resolve_public, Target  # noqa: E402
from fixture_server import FixtureServer  # noqa: E402

LIM = Limits(connect_timeout=1.5, read_timeout=1.5, total_timeout=4.0)


def befund(report, fid):
    for k in report["kategorien"]:
        for b in k["befunde"]:
            if b["id"] == fid:
                return b
    raise KeyError(fid)


def kat(report, key):
    return next(k for k in report["kategorien"] if k["key"] == key)


class FixtureTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fx = FixtureServer("haupt")
        cls.fx500 = FixtureServer("robots500")
        cls.ports = frozenset({cls.fx.port, cls.fx500.port})

    @classmethod
    def tearDownClass(cls):
        cls.fx.stop()
        cls.fx500.stop()

    def run_check(self, url, ports=None, limits=LIM):
        c = Check(url, limits, self.ports if ports is None else ports)
        return c, c.run()

    # ---------------------------------------------------------- vollständige Seite
    def test_vollstaendige_seite(self):
        c, r = self.run_check(self.fx.url("/voll"))
        self.assertEqual(r["status"], "vollstaendig", r.get("kurzbefund"))
        self.assertEqual(c.stages_seen, ["adresse", "laden", "auswerten", "fertig"])
        self.assertEqual(r["final_url"], self.fx.url("/voll"))
        t = befund(r, "titel")
        self.assertEqual(t["status"], "ok")
        self.assertIn("Keramikwerkstatt Beispiel – Handgemachte Tassen aus Testdorf", t["beleg"])
        self.assertEqual(befund(r, "description")["status"], "ok")
        self.assertEqual(befund(r, "canonical")["status"], "ok")          # /voll relativ → gleiche Adresse
        self.assertEqual(befund(r, "noindex")["status"], "ok")
        self.assertEqual(befund(r, "h1")["beleg"], "„Handgemachte Keramik aus Testdorf“")
        self.assertEqual(befund(r, "sprache")["beleg"], 'lang="de"')
        self.assertIn("Store", befund(r, "strukturdaten")["beleg"])
        self.assertEqual(befund(r, "anbieter")["status"], "ok")
        self.assertEqual(befund(r, "impressum")["status"], "ok")
        self.assertEqual(befund(r, "datenschutz")["status"], "ok")
        # alt: 2 mit Text, 1 leer (dekorativ), 0 fehlend
        a = befund(r, "alt")
        self.assertEqual(a["status"], "ok")
        self.assertIn("0 von 3 Bildern ohne alt-Attribut", a["beobachtung"])
        self.assertIn("1 von 3 mit leerem alt", a["beobachtung"])
        # robots.txt: Googlebot erlaubt, GPTBot gesperrt
        self.assertEqual(befund(r, "robots_txt")["status"], "ok")
        k = befund(r, "ki_crawler")
        self.assertEqual(k["status"], "hinweis")
        self.assertIn("GPTBot: gesperrt", k["beleg"])
        self.assertIn("5 von 6", k["beobachtung"])
        # Skript wurde nicht ausgeführt / nicht in Text übernommen
        self.assertNotIn("darf nie ausgeführt", str(r))
        # manuell zu prüfender Punkt zählt nicht mit
        self.assertEqual(befund(r, "angebot")["status"], "manuell")
        for k in r["kategorien"]:
            gez = [b for b in k["befunde"] if b["status"] in ("ok", "fehlt", "hinweis")]
            self.assertEqual(k["geprueft"], len(gez))
            self.assertEqual(k["erfuellt"], sum(1 for b in gez if b["status"] == "ok"))
        # robots.txt und Seite: genau 2 Anfragen
        self.assertIn("/robots.txt", self.fx.hits)

    def test_gzip_wird_dekodiert(self):
        _, r = self.run_check(self.fx.url("/gzip"))
        self.assertEqual(befund(r, "titel")["status"], "ok")

    # ---------------------------------------------------------- lückenhafte Seite
    def test_lueckenhafte_seite(self):
        _, r = self.run_check(self.fx.url("/lueckenhaft"))
        self.assertEqual(befund(r, "titel")["status"], "hinweis")        # „Shop“ = 4 Zeichen
        self.assertIn("4 Zeichen", befund(r, "titel")["beobachtung"])
        self.assertEqual(befund(r, "description")["status"], "fehlt")
        self.assertEqual(befund(r, "h1")["status"], "fehlt")
        self.assertEqual(befund(r, "sprache")["status"], "fehlt")
        self.assertEqual(befund(r, "viewport")["status"], "fehlt")
        self.assertEqual(befund(r, "strukturdaten")["status"], "hinweis")
        self.assertEqual(befund(r, "ueberschriften")["status"], "hinweis")
        self.assertIn("davon 1 H2; 1 Sprung", befund(r, "ueberschriften")["beobachtung"])  # H2 → H4
        a = befund(r, "alt")
        self.assertEqual(a["status"], "fehlt")
        # 4 Bilder: logo, a, b ohne alt; c mit leerem alt
        self.assertIn("3 von 4 Bildern ohne alt-Attribut", a["beobachtung"])
        self.assertIn("1 von 4 mit leerem alt", a["beobachtung"])
        lt = befund(r, "linktexte")
        # Logo-Link (Bild ohne alt) und Warenkorb-Link (nur SVG) haben beide keinen erkennbaren Text
        self.assertIn("2 von 2 Links ohne erkennbaren Text", lt["beobachtung"])
        self.assertTrue(r["prioritaeten"])
        self.assertEqual(r["prioritaeten"][0]["status"], "fehlt")

    # ---------------------------------------------------------- noindex
    def test_noindex_meta(self):
        _, r = self.run_check(self.fx.url("/noindex"))
        n = befund(r, "noindex")
        self.assertEqual(n["status"], "fehlt")
        self.assertIn('<meta name="robots"> enthält noindex', n["beleg"])
        self.assertEqual(r["prioritaeten"][0]["id"], "noindex")
        self.assertEqual(befund(r, "zoom")["status"], "fehlt")
        self.assertEqual(befund(r, "canonical")["status"], "hinweis")
        self.assertEqual(befund(r, "h1")["status"], "hinweis")
        self.assertIn("2 H1", befund(r, "h1")["beobachtung"])

    def test_noindex_header(self):
        _, r = self.run_check(self.fx.url("/noindex-header"))
        self.assertIn("X-Robots-Tag", befund(r, "noindex")["beleg"])

    # ---------------------------------------------------------- Alt-Texte
    def test_alt_fehlend_vs_leer(self):
        _, r = self.run_check(self.fx.url("/alt"))
        a = befund(r, "alt")
        self.assertEqual(a["status"], "fehlt")
        self.assertIn("2 von 6 Bildern ohne alt-Attribut", a["beobachtung"])
        self.assertIn("1 von 6 mit leerem alt", a["beobachtung"])
        self.assertIn("keine Fehlwertung", a["beobachtung"])
        self.assertEqual(a["beleg"], "3 mit Text, 1 leer, 2 fehlend")

    # ---------------------------------------------------------- Weiterleitungen
    def test_normale_weiterleitung(self):
        _, r = self.run_check(self.fx.url("/weiterleitung"))
        self.assertEqual(r["final_url"], self.fx.url("/voll"))
        self.assertEqual(r["weiterleitungen"][0]["status"], 301)

    def test_redirect_auf_privates_ziel(self):
        hits_before = len(self.fx.hits)
        _, r = self.run_check(self.fx.url("/redirect-privat"))
        self.assertEqual(r["status"], "fehler")
        self.assertEqual(r["code"], "privates_ziel")
        self.assertIn("10.0.0.5", r["detail"])

    def test_redirect_auf_metadaten_dienst(self):
        _, r = self.run_check(self.fx.url("/redirect-metadata"))
        self.assertEqual(r["code"], "privates_ziel")

    def test_redirect_auf_localhost(self):
        _, r = self.run_check(self.fx.url("/redirect-localhost"))
        self.assertEqual(r["code"], "privates_ziel")

    def test_redirect_auf_nicht_freigegebenen_port(self):
        _, r = self.run_check(self.fx.url("/redirect-anderer-port"))
        self.assertEqual(r["code"], "ungueltige_url")
        self.assertIn("Port", r["detail"])

    def test_weiterleitungsschleife(self):
        _, r = self.run_check(self.fx.url("/schleife"))
        self.assertEqual(r["code"], "zu_viele_weiterleitungen")

    # ---------------------------------------------------------- Fehlerzustände
    def test_timeout(self):
        t0 = time.monotonic()
        _, r = self.run_check(self.fx.url("/langsam"))
        self.assertEqual(r["code"], "zeitueberschreitung")
        self.assertLess(time.monotonic() - t0, 6)

    def test_gesperrt(self):
        _, r = self.run_check(self.fx.url("/gesperrt"))
        self.assertEqual(r["code"], "gesperrt")
        self.assertIn("403", r["detail"])
        _, r = self.run_check(self.fx.url("/zu-oft"))
        self.assertEqual(r["code"], "gesperrt")

    def test_kein_html(self):
        _, r = self.run_check(self.fx.url("/pdf"))
        self.assertEqual(r["code"], "kein_html")
        self.assertIn("application/pdf", r["detail"])

    def test_nicht_erreichbar(self):
        # freigegebener, aber geschlossener lokaler Port
        import socket
        s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close()
        _, r = self.run_check(f"http://127.0.0.1:{port}/", ports=frozenset({port}))
        self.assertEqual(r["code"], "nicht_erreichbar")

    def test_teilreport_bei_robots_fehler(self):
        _, r = self.run_check(self.fx500.url("/voll"))
        self.assertEqual(r["status"], "teilreport")
        self.assertEqual(befund(r, "robots_txt")["status"], "nicht_geprueft")
        self.assertIn("500", befund(r, "robots_txt")["beleg"])
        self.assertEqual(befund(r, "ki_crawler")["status"], "nicht_geprueft")
        self.assertIn("Teilreport", r["kurzbefund"])
        self.assertEqual(befund(r, "titel")["status"], "ok")  # Rest ist geprüft

    def test_gekuerzte_grosse_seite(self):
        lim = Limits(connect_timeout=1.5, read_timeout=2, total_timeout=6, max_bytes=200_000)
        _, r = self.run_check(self.fx.url("/riesig"), limits=lim)
        self.assertEqual(r["status"], "teilreport")
        self.assertLessEqual(r["bytes"], 200_000)

    # ---------------------------------------------------------- Abbruch / neuer Start
    def test_abbruch(self):
        c = Check(self.fx.url("/langsam"), Limits(read_timeout=20, total_timeout=25), self.ports)
        t = threading.Thread(target=c.run); t.start()
        time.sleep(0.6)
        t0 = time.monotonic()
        c.abort()
        t.join(timeout=25)
        self.assertLess(time.monotonic() - t0, 2, "Abbruch muss sofort greifen")
        self.assertEqual(c.report["code"], "abgebrochen")

    def test_zwei_laeufe_getrennt(self):
        slow = Check(self.fx.url("/langsam"), LIM, self.ports)
        fast = Check(self.fx.url("/voll"), LIM, self.ports)
        ts = threading.Thread(target=slow.run); ts.start()
        fast.run()
        slow.abort(); ts.join()
        self.assertNotEqual(slow.id, fast.id)
        self.assertEqual(fast.report["id"], fast.id)
        self.assertEqual(fast.report["status"], "vollstaendig")


class AdressTests(unittest.TestCase):
    """Formale Prüfung und Auflösung ohne Netzwerk (Resolver wird ersetzt)."""

    def bad(self, raw, code):
        with self.assertRaises(CheckError) as cm:
            t = validate_url(raw, Limits())
            resolve_public(t, resolver=lambda *a, **k: [(0, 0, 0, "", ("8.8.8.8", 0))])
        self.assertEqual(cm.exception.code, code, raw)

    def test_ungueltig(self):
        for raw in ["", "   ", "ftp://example.com", "javascript:alert(1)", "mailto:a@b.de",
                    "http://user:pw@example.com/", "https://example.com:8080/", "http://exa mple.com",
                    "http://nohostdot/", "x" * 3000]:
            self.bad(raw, "ungueltige_url")

    def test_privat(self):
        for raw in ["http://127.0.0.1/", "http://localhost/", "http://10.1.2.3/", "http://192.168.0.1/",
                    "http://172.16.5.4/", "http://169.254.169.254/", "http://[::1]/", "http://0.0.0.0/",
                    "http://[::ffff:127.0.0.1]/", "http://intranet.local/", "http://dienst.internal/",
                    "http://100.64.0.1/", "http://seite.test/"]:
            self.bad(raw, "privates_ziel")

    def test_dns_auf_privat(self):
        t = validate_url("https://rebinding.beispiel.de/", Limits())
        with self.assertRaises(CheckError) as cm:
            resolve_public(t, resolver=lambda *a, **k: [(0, 0, 0, "", ("93.184.216.34", 0)), (0, 0, 0, "", ("10.0.0.1", 0))])
        self.assertEqual(cm.exception.code, "privates_ziel")

    def test_normalisierung(self):
        t = validate_url("Beispiel-Shop.DE/pfad?x=1#anker", Limits())
        self.assertEqual(t.url, "https://beispiel-shop.de/pfad?x=1")
        self.assertEqual(t.port, 443)
        t = validate_url("http://bücher.example.com/", Limits())
        self.assertTrue(t.host.startswith("xn--"))


if __name__ == "__main__":
    unittest.main()
