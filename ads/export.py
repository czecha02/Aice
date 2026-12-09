"""Exportiert die Ad-Vorlagen als PNG (Feed 1080x1080, Story 1080x1920).
Aufruf aus dem Projektordner: python3 ads/export.py
Braucht Google Chrome unter /Applications."""
import pathlib
import subprocess

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
DIR = pathlib.Path(__file__).resolve().parent
OUT = DIR / "png"
OUT.mkdir(exist_ok=True)
NAMEN = {"1": "problem", "2": "laden-online", "3": "erst-sehen"}
FORMATE = {"feed": "1080,1080", "story": "1080,1920"}

for ad, name in NAMEN.items():
    for f, size in FORMATE.items():
        ziel = OUT / f"aice-{name}-{f}.png"
        url = (DIR / "vorlage.html").as_uri() + f"?ad={ad}&f={f}"
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                        f"--window-size={size}", "--virtual-time-budget=5000",
                        f"--screenshot={ziel}", url],
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
        print("gespeichert:", ziel.relative_to(DIR.parent))
