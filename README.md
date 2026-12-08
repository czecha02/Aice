# AICE – Website

Mehrseitige, SEO-optimierte Website für AICE (Shopify-Shops, Werbung, SEO).
Design und Struktur basieren auf `aice-website-v2/` (lokale Vorlage, nicht im Repo).

## Aufbau

```
build.py                  Seiten-Generator (nur Python-Standardbibliothek)
src/pages/*.html          Inhalte der Seiten (je mit Meta-Kommentar oben)
src/pages/ratgeber/*.html Ratgeber-Artikel
src/partials/             wiederverwendbare Bausteine (Kontaktformular)
src/assets/               style.css, main.js, logo.jpg, Fotos
dist/                     fertige Website (wird erzeugt, nicht committen)
```

Navigation, Footer, SEO-Tags, strukturierte Daten (Schema.org), Breadcrumbs,
`sitemap.xml` und `robots.txt` erzeugt `build.py` automatisch.
Menü und Footer-Links werden oben in `build.py` gepflegt (`NAV`, `FOOTER`).

## Lokal ansehen

```bash
python3 build.py && python3 -m http.server 5173 --directory dist
```

Dann http://localhost:5173 öffnen. Das Skript warnt bei toten Links und zu langen Titeln/Descriptions.
`STATS=1 python3 build.py` zeigt pro Seite Wortzahl und interne Links.

## Neue Seite anlegen

1. Datei in `src/pages/` anlegen, z. B. `src/pages/neue-seite.html`.
2. Oben den Meta-Kommentar einfügen (Vorlage: `src/pages/online-stores.html`):
   `title`, `description`, `nav`, `crumbs`, `type` (`page` | `service` | `article`).
3. Ratgeber-Artikel in `src/pages/ratgeber/` erscheinen automatisch in der Ratgeber-Übersicht.
4. `python3 build.py` ausführen.

## Platzhalter vor dem Livegang

| Was | Wo |
|---|---|
| Team-Namen, Fotos, Texte | `src/pages/ueber-uns.html`, Abschnitt „Über uns“ in `src/pages/index.html` |
| Eure Geschichte | `src/pages/ueber-uns.html` |
| Kalender-Buchungslink | `cal-ph` in `index.html` und `kontakt.html` |
| Impressum, Datenschutz | `src/pages/impressum.html`, `src/pages/datenschutz.html` (Pflicht, rechtlich prüfen lassen) |
| Eigene Domain | Netlify-Umgebungsvariable `SITE_URL` (für Canonical-URLs und Sitemap) |

Preise werden bewusst nicht angezeigt („Festpreis nach Erstgespräch“).

## Hosting auf Netlify

1. Auf netlify.com mit GitHub anmelden → **Add new site → Import an existing project → GitHub → `czecha02/Aice`**.
2. Build-Einstellungen kommen aus `netlify.toml` (`python3 build.py`, Ordner `dist`) → **Deploy**.
3. **Site configuration → Environment variables**: `SITE_URL` = deine Domain (z. B. `https://www.aice.at`), danach neu deployen.
4. Formular: **Forms → Enable form detection**, dann **Form notifications → Email** einrichten.
5. Domain: **Domain management → Add a domain**, DNS-Einträge beim Domain-Anbieter setzen.
6. Nach dem Livegang: Domain in der **Google Search Console** anmelden und `sitemap.xml` einreichen.

Jeder Push auf `main` wird automatisch gebaut und veröffentlicht.
