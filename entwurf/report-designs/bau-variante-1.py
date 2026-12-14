#!/usr/bin/env python3
"""Baut variante-1.html: setzt daten-myaice.json als DATEN in vorlage-1.html ein."""
import json, pathlib, sys

hier = pathlib.Path(__file__).resolve().parent
daten_pfad = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else hier / "daten-myaice.json"
daten = json.loads(daten_pfad.read_text(encoding="utf-8"))
js = json.dumps(daten, ensure_ascii=False).replace("</", "<\\/").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
vorlage = (hier / "vorlage-1.html").read_text(encoding="utf-8")
assert "<!--DATEN-->" in vorlage, "Platzhalter <!--DATEN--> fehlt"
ausgabe = vorlage.replace("<!--DATEN-->", "<script>const DATEN = " + js + ";</script>", 1)
(hier / "variante-1.html").write_text(ausgabe, encoding="utf-8")
print("geschrieben:", hier / "variante-1.html")
