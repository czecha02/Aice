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

## Persönliche Angaben (site.json)

Kalender-Link, E-Mail, Telefon, Team (Name, Stadt, Rolle, Text, Foto), eure Geschichte und die
Impressums-Angaben stehen gesammelt in `site.json`. Fotos nach `src/assets/` legen und nur den
Dateinamen eintragen (z. B. `"foto": "team-1.jpg"`). Leere Felder bleiben als Platzhalter sichtbar,
`python3 build.py` listet, was noch fehlt.

Außerdem vor dem Livegang: `src/pages/datenschutz.html` erstellen und Impressum rechtlich prüfen lassen.

Preise werden bewusst nicht angezeigt („Festpreis nach Erstgespräch“).

## Hosting auf Cloudflare Pages (aktuell für myaice.de)

**Formulare (einmalig):** Cloudflare hat keine eingebauten Formulare. Darum laufen Umfrage und Kontaktformular über Formspree.
1. Auf formspree.io ein Konto anlegen → **New Form** (z. B. „AICE Anfragen“) → die Adresse kopieren, z. B. `https://formspree.io/f/abcdwxyz`.
2. In `site.json` eintragen: `"formular_endpoint": "https://formspree.io/f/abcdwxyz"`, committen und pushen.
3. Formspree schickt jede Anfrage per E-Mail. Beim ersten Test die Bestätigungs-Mail von Formspree annehmen.

Ohne Eintrag in `formular_endpoint` nutzen die Formulare weiterhin Netlify Forms.

**Mit GitHub verbinden:** dann geht jeder Push automatisch live.
1. Cloudflare-Dashboard → **Workers & Pages → Create → Pages → Connect to Git** → Repo `czecha02/Aice`.
2. Build command: `python3 build.py` · Build output directory: `dist` · Umgebungsvariable `SITE_URL` = `https://www.myaice.de`.
3. Unter **Custom domains** `www.myaice.de` hinzufügen (die bisherige, von Hand hochgeladene Seite dort vorher entfernen).
4. Bei Hostinger `myaice.de` (ohne www) auf `https://www.myaice.de` weiterleiten.

Weiterleitungen und Sicherheits-Header erzeugt `build.py` automatisch als `dist/_redirects` und `dist/_headers`.

## Hosting auf Netlify (Alternative)

1. Auf netlify.com mit GitHub anmelden → **Add new site → Import an existing project → GitHub → `czecha02/Aice`**.
2. Build-Einstellungen kommen aus `netlify.toml` (`python3 build.py`, Ordner `dist`) → **Deploy**.
3. **Site configuration → Environment variables**: `SITE_URL` = deine Domain (z. B. `https://www.myaice.de`), danach neu deployen.
4. Formular: **Forms → Enable form detection**, dann **Form notifications → Email** einrichten.
5. Domain: **Domain management → Add a domain**, DNS-Einträge beim Domain-Anbieter setzen.
6. Nach dem Livegang: Domain in der **Google Search Console** anmelden und `sitemap.xml` einreichen.

Jeder Push auf `main` wird automatisch gebaut und veröffentlicht.
