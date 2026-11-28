# AICE – Website

One-Page-Funnel-Website für AICE (Shopify-Shops, Werbeanzeigen, Branding).
Eine einzige Datei: `index.html` (inline CSS/JS, nur Google Fonts extern).

## Lokal ansehen

```bash
python3 -m http.server 5173
```

Dann http://localhost:5173 öffnen (oder `index.html` per Doppelklick).

## Platzhalter ersetzen

| Was | Wo in `index.html` |
|---|---|
| Case Study (Texte + 3 Kennzahlen) | Kommentar `PLATZHALTER CASE STUDY` (`#case-study`) |
| Vorstellungsvideo | Kommentar `PLATZHALTER VIDEO` (`#intro-video`) – YouTube-iframe oder `<video>` einsetzen |
| Kalender-Buchungslink | `CONFIG.calendarUrl` im `<script>` am Ende |
| Formular-Versand | Läuft über Netlify Forms (siehe unten). Lokal wird nichts gesendet (Demo-Modus) |
| Über mich (Foto, Name, Text) | Kommentar `PLATZHALTER ÜBER MICH` (`#ueber-mich`) und Hero-Notiz `PLATZHALTER FOTO` |
| Kundenstimmen | Kommentar `PLATZHALTER KUNDENSTIMMEN` |
| Preise | Sektion `#preise` (aktuell Beispielwerte) |
| Impressum / Datenschutz | Links im Footer – Pflicht in DE/AT vor dem Livegang |
| Akzentfarbe | `--accent` in `:root` (aktuell `#2B59FF`, "Ice Blue") |

## Hosting auf Netlify

1. Auf netlify.com mit GitHub anmelden → **Add new site → Import an existing project → GitHub → `czecha02/Aice`**.
2. Build-Einstellungen leer lassen (kommen aus `netlify.toml`) → **Deploy**.
3. Formular aktivieren: **Site configuration → Forms → Enable form detection**, danach einmal neu deployen.
4. E-Mail-Benachrichtigung: **Forms → kontakt → Form notifications → Add notification → Email**.
5. Eigene Domain: **Domain management → Add a domain** und die angezeigten DNS-Einträge beim Domain-Anbieter setzen.

Jeder Push auf `main` wird automatisch veröffentlicht.
