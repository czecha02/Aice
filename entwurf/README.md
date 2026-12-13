# AICE – Startseiten-Entwurf (lokal, nicht veröffentlicht)

Separat startbarer Entwurf der Startseite plus lokal testbarer Prüfmotor für den Website-Check.
Nichts davon ist Teil von `dist/` oder der Live-Seite. Kein Push, kein Deploy, keine Änderung an
Cloudflare, Live-Formularen, `site.json`, Datenschutzerklärung oder Versand.

## Starten

Nur Python 3 (Standardbibliothek). Alles lauscht ausschließlich auf `127.0.0.1`.

```bash
python3 build.py                                   # einmalig, damit Blog-/Unterseiten-Links im Entwurf funktionieren
python3 entwurf/server.py                          # reine Design-Demo: http://127.0.0.1:5180/
```

Prüfmotor, Test-Postfach und synthetische Test-Seiten dazuschalten:

```bash
python3 entwurf/server.py --pruefmotor --fixtures  # Prüfmotor: http://127.0.0.1:5180/pruefung.html
```

Die Konsole zeigt die Ports der Test-Seiten (z. B. `http://127.0.0.1:PORT/voll`, `/lueckenhaft`, `/noindex`,
`/alt`, `/langsam`, `/gesperrt`, `/pdf`, `/redirect-privat`, `/vergleich-a`). Testversand nur an
`name@example.com` oder `name@postfach.test`; `fehler@example.com` simuliert einen abgelehnten Versand.

## Tests

```bash
python3 -m unittest discover -s entwurf/tests -v   # Prüfmotor, Versand, API, End-to-End (32 Tests)
node entwurf/tests/abnahme.mjs                     # Browser-Abnahme mit headless Chrome (174 Prüfungen)
python3 entwurf/tests/make_demo_report.py          # Beispielreport neu erzeugen
```

`abnahme.mjs` startet eigene lokale Server, prüft 320/390/1280 px und legt Nachweise in
`entwurf/nachweise/` ab (Screenshots, `bewegung.webp`, `report.pdf`, `report-vergleich.pdf`,
`abnahme-ergebnis.json`). Voraussetzung: Google Chrome und Node 22+.

## Aufbau

```
entwurf/server.py            lokaler Server (Demo-Modus ohne API; --pruefmotor aktiviert /api/*)
entwurf/aice_check/engine.py URL-Prüfung, SSRF-Schutz, Einzelabruf, HTML-Auswertung, Report
entwurf/aice_check/mailer.py Versand-Schnittstelle (nur lokaler Sink, Idempotenz, getrennte Zustände)
entwurf/aice_check/sink.py   SMTP-Test-Postfach im Arbeitsspeicher
entwurf/static/              index.html (Entwurf), pruefung.html (Prüfmotor), druck.html (PDF)
entwurf/tests/               Fixtures, Unit-/E2E-Tests, Chrome-Abnahme (cdp.mjs, abnahme.mjs)
```

## Was der Entwurf bewusst nicht tut

- Die Design-Demo (`/`) sendet nichts: kein fetch, keine Formulardaten, keine Abrufe fremder Seiten,
  kein Browser-Speicher, keine Tracker, keine externen Schriften. Der Website-Check zeigt dort nur einen
  gekennzeichneten Beispielreport (erzeugt aus einem echten Lauf gegen synthetische Fixtures).
- Anfragewege sind Demos ohne Eingabefelder für persönliche Daten.
- Das Gesprächs-Pop-up erscheint nur über den Testschalter. Die vorgeschlagene Automatik ist im Code
  vorbereitet (`AUTOMATIK = false` in `static/js/entwurf.js`).
- Der Prüfmotor ruft nur die eingegebene Seite und robots.txt ab, lehnt interne/lokale/reservierte Ziele
  bei Auflösung und jeder Weiterleitung ab, erlaubt nur Port 80/443, führt kein fremdes JavaScript aus und
  übernimmt kein fremdes HTML in die Oberfläche. Reports liegen nur im Arbeitsspeicher (30 Minuten).

## Website-Check ohne KI

Der Check braucht weder einen KI-Agenten noch einen API-Key: Ein Backend-Endpunkt (`POST /api/pruefung`)
ruft die eingegebene Seite ab, führt feste Prüfungen aus und gibt das Ergebnis an die Website zurück; daraus
entstehen Report und PDF (`druck.html`, ohne erneuten Scan). Ein KI-Schlüssel wäre erst nötig, wenn der
Report z. B. Antworten von KI-Assistenten tatsächlich testen oder Rückfragen beantworten soll. Dann liegt der
Key ausschließlich als Secret auf dem Server, nie im Browser und nie in GitHub.

## Effekte

Lese-Fortschritt oben, Terminal mit Tipp-Effekt, Hero-Intro, Licht folgt der Maus, driftendes Glühen,
Einblenden beim Scrollen, Glanzrahmen am Check, Ladebalken für den (gekennzeichneten) Beispiel-Ablauf.
Alles pausierbar über „Bewegung pausieren“ und bei `prefers-reduced-motion` aus; Inhalte sind ohne JS sichtbar.

## Vor einer Live-Schaltung zu entscheiden (nicht aktiviert)

1. **Kontakt- und Reportversand:** Versanddienst, Absender, Empfänger, Zustellnachweis. Bis dahin nur Test-Sink.
2. **Datenschutz:** Hinweistexte, Rechtsgrundlage, Speicherfrist, Auftragsverarbeitung, Freigabe durch
   Verantwortliche bzw. Anwalt. Gilt für Anfragewege, Report-Versand und „Bitte meldet euch“-Zustimmung.
3. **Hosting des Prüfmotors:** eigener Dienst mit Rate-Limit, Missbrauchsschutz, Logging-Regeln
   (keine Inhalte), Egress-Filter auf Netzwerkebene zusätzlich zur Prüfung im Code.
4. **Team und Referenzen:** echte Personen nur nach Bestätigung; Rolle von AICE je Referenz bestätigen
   (Platzhalter sind sichtbar markiert). Nutzungsrecht für die Referenz-Screenshots klären.
5. **Pop-up-Regel:** Vorschlag: einmal pro Sitzung beim Erreichen des Kontaktbereichs, nie beim Laden,
   nicht während eines offenen Dialogs oder einer laufenden Anfrage, nach Schließen nicht erneut.
6. **Budget-Spannen** im Anfrageweg (aktuell Vorschlag, keine Preiszusage) und Schriften (Entwurf nutzt
   Systemschriften, damit keine Drittanfragen entstehen).
7. **Texte prüfen und KI-Kennzeichnung** gemäß interner Richtlinie vor externer Verwendung.
