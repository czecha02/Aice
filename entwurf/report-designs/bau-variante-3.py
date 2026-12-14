#!/usr/bin/env python3
"""Baut variante-3.html: setzt daten-myaice.json als `const DATEN = …` in vorlage-3.html ein.

Aufruf: python3 bau-variante-3.py [daten.json]
"""
import json
import pathlib
import sys

HIER = pathlib.Path(__file__).resolve().parent
daten_pfad = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else HIER / "daten-myaice.json"

vorlage = (HIER / "vorlage-3.html").read_text(encoding="utf-8")
daten = json.loads(daten_pfad.read_text(encoding="utf-8"))

# "</" maskieren, damit kein Text im JSON das <script> vorzeitig beendet.
json_text = json.dumps(daten, ensure_ascii=False).replace("</", "<\\/")
MARKE = "<!--DATEN-->"
if MARKE not in vorlage:
    sys.exit("Marke <!--DATEN--> fehlt in vorlage-3.html")

ergebnis = vorlage.replace(MARKE, "<script>const DATEN = " + json_text + ";</script>", 1)
(HIER / "variante-3.html").write_text(ergebnis, encoding="utf-8")
print("geschrieben:", HIER / "variante-3.html")
