"""Erzeugt static/js/demo-report.js: fest definierter Beispielreport für die Design-Vorschau.

Die Werte stammen aus einem echten Lauf des Prüfmotors gegen synthetische lokale Fixtures
(tests/fixtures/beispiel.html und vergleich_a.html). Danach werden die lokalen Adressen durch
Beispiel-Domains (.example, nicht registrierbar) ersetzt und der Report als Beispiel markiert.
"""
import json, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent)); sys.path.insert(0, str(HERE))
from aice_check.engine import Check, Limits
from fixture_server import FixtureServer

fx = FixtureServer("haupt")
ports = frozenset({fx.port})
checks = []
for rolle, path, dom in [("haupt", "/beispiel", "beispiel-shop.example"), ("vergleich1", "/vergleich-a", "vergleich-a.example")]:
    c = Check(fx.url(path), Limits(), ports)
    r = c.run()
    s = json.dumps(r, ensure_ascii=False)
    s = s.replace(f"http://127.0.0.1:{fx.port}{path}", f"http://{dom}/").replace(f"http://127.0.0.1:{fx.port}", f"http://{dom}")
    s = s.replace("127.0.0.1", dom)
    r = json.loads(s)
    r["art"] = "beispiel"
    r["id"] = "beispiel" + rolle
    r["erstellt"] = "2026-12-13T10:00:00+01:00"
    r["eingabe"] = dom
    checks.append({"rolle": rolle, "eingabe": dom, "stage": "fertig", "report": r})
fx.stop()
data = {"lauf": "beispiel", "fertig": True, "beispiel": True, "checks": checks}
out = HERE.parent / "static" / "js" / "demo-report.js"
out.write_text("/* Automatisch erzeugt von tests/make_demo_report.py – Beispielreport, kein Live-Scan. */\n"
               "window.AICE_BEISPIEL = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n", encoding="utf-8")
print(out, checks[0]["report"]["kurzbefund"])
