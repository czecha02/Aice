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

**Website-Check: fertigen Report als PDF an hallo@myaice.de (einmalig):**
Nach der KI-Analyse erzeugt `/api/website-check/report-mail` das PDF (Cloudflare Browser Rendering) und verschickt es über Resend.
Die prüfende Person steht als „Antworten an“ in der Mail. Solange `RESEND_API_KEY` fehlt, geht wie bisher eine Mail über FormSubmit raus (ohne PDF).
1. resend.com: Konto anlegen → **Domains → Add Domain** `myaice.de` → die angezeigten DNS-Einträge (DKIM/SPF) in der DNS-Verwaltung setzen und verifizieren.
2. resend.com → **API Keys → Create** (Berechtigung „Sending access“).
3. Cloudflare → **My Profile → API Tokens → Create Token → Custom**: Berechtigung *Account → Browser Rendering → Edit*. Die Account-ID steht im Dashboard rechts unten auf der Übersichtsseite.
4. Cloudflare → Pages-Projekt → **Settings → Variables and Secrets** (Production), jeweils als *Secret*:
   `RESEND_API_KEY`, `CF_ACCOUNT_ID`, `CF_API_TOKEN`. Optional: `REPORT_MAIL_AN` (Standard `hallo@myaice.de`),
   `REPORT_MAIL_VON` (Standard `AICE Website-Check <report@myaice.de>`).
5. Neu deployen. Ohne `CF_ACCOUNT_ID`/`CF_API_TOKEN` hängt die Mail die HTML-Druckfassung statt des PDFs an.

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

## AICE Monitor (KI-Sichtbarkeit im Abo) einrichten

Der Monitor läuft unter `https://www.myaice.de/app/`. Kunden melden sich per E-Mail-Link an. Neue Konten warten, bis du sie im Admin-Bereich (`/app/#admin`) freischaltest. Pro Projekt werden die Kundenfragen regelmäßig ChatGPT (und Claude, falls ein Anthropic-Schlüssel hinterlegt ist) gestellt. Dabei wird gespeichert, ob die Firma genannt wird und wer stattdessen.

Code: `lib/monitor.mjs` (Logik), `functions/api/monitor/[[pfad]].js` (API), `src/static/app/` (Oberfläche), `monitor/schema.sql` (Datenbank), `.github/workflows/monitor-cron.yml` (Zeitplan).

**1. Datenbank anlegen (einmalig)**
- Cloudflare-Dashboard → Storage & Databases → D1 → *Create* → Name `aice-monitor`.
- In der Datenbank unter *Console* den Inhalt von `monitor/schema.sql` einfügen und ausführen. Alternativ im Terminal: `npx wrangler d1 execute aice-monitor --remote --file=monitor/schema.sql`.
- Workers & Pages → Projekt → Settings → Bindings → *Add* → D1 database: Variablenname **`DB`**, Datenbank `aice-monitor`. Das gilt für Production und, falls genutzt, für Preview.
- Wichtig: keine `wrangler.toml` ins Repo legen. Sonst übernimmt die Datei die Bindings, und die Einstellungen im Dashboard gelten nicht mehr.

**2. Secrets** (Settings → Variables and Secrets)
- `MONITOR_ADMINS`: deine E-Mail-Adresse(n), durch Komma getrennt. Diese Konten sind sofort aktiv und sehen den Admin-Bereich.
- `MONITOR_CRON_KEY`: ein langer Zufallswert, z. B. aus einem Passwortmanager.
- `RESEND_API_KEY` und `OPENAI_API_KEY`: sind schon für den Website-Check nötig.
- Optional: `MONITOR_MAX_PROJEKTE` (Projekte pro Kunde, Standard 1), `MONITOR_MAIL_VON` (Absender, Standard wie der Report), `MONITOR_MAIL_AN` (wer über neue Anmeldungen informiert wird, Standard hallo@myaice.de), `MONITOR_CRON_MAX` (Antworten pro Cron-Aufruf, Standard 6).
- Danach einmal neu deployen, damit Bindings und Secrets greifen.

**3. Zeitplan** (GitHub → Repository → Settings → Secrets and variables → Actions)
- Secret `MONITOR_CRON_KEY` mit demselben Wert wie in Cloudflare anlegen.
- Der Workflow „Monitor-Cron“ ruft dann alle 15 Minuten `/api/monitor/cron` auf. Er startet fällige Läufe und arbeitet offene Fragen ab. Unter *Actions* kannst du ihn auch von Hand starten.

**Kosten:** Pro Lauf fällt ein KI-Aufruf mit Websuche je Frage und Anbieter an. Bei 15 Fragen, einem Anbieter und monatlichem Rhythmus sind das 15 Aufrufe pro Kunde und Monat. Den Verbrauch siehst du im OpenAI-Konto. Dort am besten ein Monatslimit setzen.

## Bezahltes Advanced Business Screening (Stripe)

Bestellformular (`/screening`, Bestellfenster) → Stripe Payment Link → `/check-danke`. Der Webhook `/api/stripe/webhook` legt die Bestellung in KV an, `.github/workflows/orders-cron.yml` ruft `/api/stripe/verarbeiten` Schritt für Schritt auf. Der fertige Report wartet unter `/intern/bestellung` auf die Freigabe und geht erst danach an die Kundschaft. Logik: `lib/bestellung.mjs`, Tests: `node --test tests/*.mjs`.

| Wo | Name | Zweck |
|---|---|---|
| Cloudflare (Secret) | `STRIPE_WEBHOOK_SECRET` | Signatur des Webhooks |
| Cloudflare (Secret) und GitHub Actions | `ORDER_CRON_KEY` | derselbe Wert an beiden Orten |
| Cloudflare (Secret, empfohlen) | `GITHUB_DISPATCH_TOKEN` | startet die Bearbeitung sofort statt erst mit dem nächsten Zeitplan-Lauf |

Speicher ist `ORDER_KV`, falls gebunden, sonst `CHECK_ARCHIVE_KV`.
