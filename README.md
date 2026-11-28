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
| Formular-Versand | `CONFIG.formEndpoint` (z. B. Formspree-URL). Leer = Demo-Modus, es wird nichts gesendet |
| Preise | Sektion `#preise` (aktuell Beispielwerte) |
| Impressum / Datenschutz | Links im Footer – Pflicht in DE/AT vor dem Livegang |
| Akzentfarbe | `--accent` in `:root` (aktuell `#2B59FF`, "Ice Blue") |

## Hosting

Statische Seite – läuft kostenlos auf GitHub Pages, Netlify, Vercel oder Cloudflare Pages.
