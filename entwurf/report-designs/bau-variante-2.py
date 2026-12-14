#!/usr/bin/env python3
"""Setzt daten-myaice.json als <script>const DATEN = ...</script> in vorlage-2.html ein -> variante-2.html."""
import json, pathlib, sys

hier = pathlib.Path(__file__).resolve().parent
daten_pfad = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else hier / "daten-myaice.json"
daten = json.loads(daten_pfad.read_text(encoding="utf-8"))
js = json.dumps(daten, ensure_ascii=False).replace("</", "<\\/").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
vorlage = (hier / "vorlage-2.html").read_text(encoding="utf-8")
if "<!--DATEN-->" not in vorlage:
    sys.exit("Platzhalter <!--DATEN--> fehlt in vorlage-2.html")
(hier / "variante-2.html").write_text(vorlage.replace("<!--DATEN-->", "<script>const DATEN = " + js + ";</script>", 1), encoding="utf-8")
print("variante-2.html geschrieben")
