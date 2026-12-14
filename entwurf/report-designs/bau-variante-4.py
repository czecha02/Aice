#!/usr/bin/env python3
"""Setzt daten-myaice.json als `const DATEN = ...` in vorlage-4.html ein und schreibt variante-4.html."""
import json
from pathlib import Path

hier = Path(__file__).resolve().parent
daten = json.loads((hier / "daten-myaice.json").read_text(encoding="utf-8"))
vorlage = (hier / "vorlage-4.html").read_text(encoding="utf-8")

# </script> im JSON entschärfen, damit der Block nicht vorzeitig endet
roh = json.dumps(daten, ensure_ascii=False).replace("</", "<\\/")
block = "<script>const DATEN = " + roh + ";</script>"
assert "<!--DATEN-->" in vorlage, "Platzhalter <!--DATEN--> fehlt in der Vorlage"
(hier / "variante-4.html").write_text(vorlage.replace("<!--DATEN-->", block, 1), encoding="utf-8")
print("variante-4.html geschrieben")
