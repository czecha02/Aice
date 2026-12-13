#!/usr/bin/env python3
"""
AICE – statischer Seiten-Generator (nur Python-Standardbibliothek).

  python3 build.py            -> baut alles nach dist/
  SITE_URL=https://www.myaice.de python3 build.py

Jede Seite liegt in src/pages/**.html und beginnt mit einem Meta-Kommentar:

<!--
title: Seitentitel | AICE                (Pflicht, max. ~60 Zeichen)
description: Meta-Description            (Pflicht, max. ~155 Zeichen)
nav: leistungen                          (aktiver Menüpunkt: starten|entwicklung|ads|blog|ratgeber|ueber-uns)
crumbs: Leistungen=/leistungen.html; Online Stores
type: page | service | article           (steuert strukturierte Daten)
date: 2026-11-28                         (nur Artikel)
cta: no                                  (Standard-CTA-Band am Ende weglassen)
noindex: yes                             (nicht in Sitemap, robots noindex)
header: minimal | none                   (schlanker Kopf / gar kein Menü)
style: funnel | neu                      (funnel: alter Funnel-Look; neu: Startseite im neuen Look, lädt assets/neu/)
-->

Platzhalter im Seiteninhalt:
  {{crumbs}}            Breadcrumb-Navigation
  {{kontaktformular}}   Kontaktformular (Netlify Forms)
  {{cta}}               CTA-Band an eigener Stelle
  {{ratgeber_liste}}    automatisch erzeugte Liste aller Ratgeber-Artikel
  {{blog_liste}}        Liste aller Blogartikel (src/pages/blog/, mit date und kicker)
  {{neu_im_blog}}       die drei neuesten Blogartikel (Startseite)
  {{logo}}              Wortmarke ΛICE
  {{kalender}}          Termin-Box (Link aus site.json)
  {{team_karten}}       Team kompakt (Startseite)
  {{team_personen}}     Team ausführlich (Über uns)
  {{geschichte}}        Eure Geschichte (Über uns)
  {{impressum}}         Impressums-Angaben

Persönliche Angaben (Kalender, Team, Kontakt, Impressum) stehen in site.json.
"""
import html
import json
import os
import re
import shutil
from datetime import date
from pathlib import Path

ROOT = Path(__file__).parent
SRC = ROOT / "src"
DIST = ROOT / "dist"
SITE_URL = os.environ.get("SITE_URL", "https://www.myaice.de").rstrip("/")
TODAY = date.today().isoformat()
SITE = json.loads((ROOT / "site.json").read_text(encoding="utf-8"))

# ---------------------------------------------------------------------------
# Navigation & Footer – nur hier pflegen
# ---------------------------------------------------------------------------
NAV = [
    ("starten", "Shop starten", "/shop-starten.html"),
    ("entwicklung", "Entwicklung", "/entwicklung.html"),
    ("ads", "Ads & SEO", "/paid-ads.html"),
    ("blog", "Blog", "/blog/"),
    ("ratgeber", "Ratgeber", "/ratgeber/"),
    ("ueber-uns", "Über uns", "/ueber-uns.html"),
]

FOOTER = [
    ("Produkte", [
        ("Online-Store aufsetzen", "/shop-starten.html"),
        ("Store-Entwicklung", "/entwicklung.html"),
        ("Paid Ads & SEO", "/paid-ads.html"),
        ("Shopify an Website anbinden", "/shopify-an-website-anbinden.html"),
        ("Angebot & Ablauf", "/angebot.html"),
    ]),
    ("Leistungen", [
        ("Online Stores", "/online-stores.html"),
        ("Webseiten", "/webseiten.html"),
        ("Google Ads", "/google-ads.html"),
        ("Meta Ads", "/meta-ads.html"),
        ("SEO für Shops", "/seo.html"),
        ("Shop-Optimierung", "/shop-optimierung.html"),
        ("Shopify-Umzug", "/shopify-umzug.html"),
        ("Branding", "/branding.html"),
        ("Blogs", "/blogs.html"),
    ]),
    ("KI für Shops", [
        ("KI für Online-Shops", "/ki-fuer-online-shops.html"),
        ("KI-Produkttexte", "/ki-produkttexte.html"),
        ("KI-Produktbilder", "/ki-produktbilder.html"),
        ("KI-Chatbot", "/ki-chatbot.html"),
        ("KI in der Werbung", "/ki-werbeanzeigen.html"),
        ("In ChatGPT gefunden werden", "/ki-sichtbarkeit.html"),
        ("KI-Automatisierung", "/ki-automatisierung.html"),
        ("KI-Agenten", "/ki-agenten.html"),
        ("KI-Workshop", "/ki-workshop.html"),
    ]),
    ("Branchen", [
        ("Kunstgalerien", "/kunstgalerien.html"),
        ("Künstler:innen", "/kuenstler.html"),
        ("Mode", "/mode.html"),
        ("Kosmetik", "/kosmetik.html"),
        ("Manufakturen", "/manufakturen.html"),
        ("Feinkost", "/feinkost.html"),
    ]),
    ("Standorte", [
        ("Shopify-Agentur Wien", "/shopify-agentur-wien.html"),
        ("Shopify-Agentur Mainz", "/shopify-agentur-mainz.html"),
    ]),
    ("AICE", [
        ("Über uns", "/ueber-uns.html"),
        ("Blog", "/blog/"),
        ("Ratgeber", "/ratgeber/"),
        ("FAQ", "/faq.html"),
        ("Kontakt", "/kontakt.html"),
    ]),
]

ORG = {
    "@type": "ProfessionalService",
    "@id": SITE_URL + "/#org",
    "name": "AICE",
    "url": SITE_URL + "/",
    "logo": SITE_URL + "/assets/logo-512.png",
    "image": SITE_URL + "/assets/logo-512.png",
    "description": "AICE baut Shopify-Online-Shops und betreut Werbung auf Google und Meta für Selbstständige und kleine Marken in Österreich und Deutschland.",
    "areaServed": ["AT", "DE", "CH"],
    "address": [
        {"@type": "PostalAddress", "addressLocality": "Wien", "addressCountry": "AT"},
        {"@type": "PostalAddress", "addressLocality": "Mainz", "addressCountry": "DE"},
    ],
    "knowsAbout": ["Shopify", "E-Commerce", "Google Ads", "Meta Ads", "SEO", "Webdesign"],
}

if SITE.get("email"):
    ORG["email"] = SITE["email"]
if SITE.get("telefon"):
    ORG["telephone"] = SITE["telefon"]
_founders = [t["name"] for t in SITE.get("team", []) if t.get("name")]
if _founders:
    ORG["founder"] = [{"@type": "Person", "name": n} for n in _founders]

MENU_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'

# ---------------------------------------------------------------------------


def parse_page(path):
    raw = path.read_text(encoding="utf-8")
    m = re.match(r"\s*<!--(.*?)-->", raw, re.S)
    if not m:
        raise SystemExit(f"{path}: Meta-Kommentar fehlt")
    meta = {}
    for line in m.group(1).strip().splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip()
    for req in ("title", "description"):
        if req not in meta:
            raise SystemExit(f"{path}: '{req}' fehlt")
    meta["body"] = raw[m.end():].strip()
    rel = path.relative_to(SRC / "pages").as_posix()
    meta["rel"] = rel
    meta["url_path"] = "/" + (rel[:-len("index.html")] if rel.endswith("index.html") else rel)
    return meta


def canonical(p):
    return SITE_URL + p["url_path"]


def crumbs_list(p):
    items = [("Start", "/")]
    for part in [c.strip() for c in p.get("crumbs", "").split(";") if c.strip()]:
        if "=" in part:
            name, href = part.split("=", 1)
            items.append((name.strip(), href.strip()))
        else:
            items.append((part, None))
    return items


def crumbs_html(p):
    items = crumbs_list(p)
    lis = []
    for name, href in items:
        if href:
            lis.append(f'<li><a href="{href}">{html.escape(name)}</a></li>')
        else:
            lis.append(f'<li aria-current="page">{html.escape(name)}</li>')
    return f'<nav class="crumbs" aria-label="Brotkrumen"><ol>{"".join(lis)}</ol></nav>'


def strip_tags(s):
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def json_ld(p, body):
    graph = [ORG]
    if p["url_path"] != "/":
        items = crumbs_list(p)
        graph.append({
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": i + 1, "name": n,
                 "item": SITE_URL + (h if h else p["url_path"])}
                for i, (n, h) in enumerate(items)
            ],
        })
    t = p.get("type", "page")
    h1 = strip_tags((re.search(r"<h1[^>]*>(.*?)</h1>", body, re.S) or [None, p["title"]])[1])
    if t == "service":
        graph.append({
            "@type": "Service", "name": h1, "description": p["description"],
            "provider": {"@id": SITE_URL + "/#org"}, "areaServed": ["AT", "DE", "CH"],
            "url": canonical(p),
        })
    if t == "article":
        graph.append({
            "@type": "Article", "headline": h1, "description": p["description"],
            "datePublished": p.get("date", TODAY), "dateModified": p.get("updated", p.get("date", TODAY)),
            "author": {"@type": "Organization", "name": "AICE", "url": SITE_URL + "/"},
            "publisher": {"@id": SITE_URL + "/#org"},
            "mainEntityOfPage": canonical(p), "inLanguage": "de",
        })
    faqs = re.findall(r"<details[^>]*>\s*<summary>(.*?)</summary>(.*?)</details>", body, re.S)
    if faqs:
        graph.append({
            "@type": "FAQPage",
            "mainEntity": [
                {"@type": "Question", "name": strip_tags(q),
                 "acceptedAnswer": {"@type": "Answer", "text": strip_tags(a)}}
                for q, a in faqs
            ],
        })
    data = {"@context": "https://schema.org", "@graph": graph}
    return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False) + "</script>"


# Wortmarke wie im Logo: Λ als Vektor (A ohne Querstrich), dahinter ICE in Cinzel
LAMBDA_SVG = ('<svg class="lm-a" viewBox="0 0 76 100" aria-hidden="true">'
              '<path d="M33 0h9.5L76 100H58.5L36.2 30.5 12.5 100H0z" fill="currentColor"/></svg>')
LOGO = f'<span class="lm" aria-label="AICE">{LAMBDA_SVG}<span class="lm-t" aria-hidden="true">ICE</span></span>'


def nav_html(active, minimal=False):
    if minimal:
        return f'''<header class="nav nav-min"><div class="wrap">
<a class="nav-logo wordmark" href="/" aria-label="AICE Startseite">{LOGO}</a>
<a class="btn btn-primary" href="#termin">Kostenlose Einschätzung</a>
</div></header>'''
    act = ' class="active" aria-current="page"'
    links = "".join(
        f'<a href="{href}"{act if key == active else ""}>{label}</a>'
        for key, label, href in NAV
    )
    return f'''<header class="nav"><div class="wrap">
<a class="nav-logo wordmark" href="/" aria-label="AICE Startseite">{LOGO}</a>
<nav class="nav-links" id="nav-links" aria-label="Hauptmenü">{links}<a class="btn btn-primary" href="/#termin">15 Min buchen</a></nav>
<a class="btn btn-primary nav-cta" href="/#termin">15 Min buchen</a>
<button class="nav-toggle" aria-label="Menü öffnen" aria-expanded="false" aria-controls="nav-links">{MENU_ICON}</button>
</div></header>'''


def kontakt_zeile():
    teile = []
    if SITE.get("email"):
        teile.append(f'<a href="mailto:{html.escape(SITE["email"])}">{html.escape(SITE["email"])}</a>')
    if SITE.get("telefon"):
        tel = re.sub(r"[^+0-9]", "", SITE["telefon"])
        teile.append(f'<a href="tel:{tel}">{html.escape(SITE["telefon"])}</a>')
    return (" · " + " · ".join(teile)) if teile else ""


def footer_html():
    cols = "".join(
        f'<div class="foot-col"><h4>{title}</h4>' + "".join(f'<a href="{h}">{n}</a>' for n, h in links) + "</div>"
        for title, links in FOOTER
    )
    return f'''<footer><div class="wrap">
<div class="foot-top">
  <div class="foot-col">
    <a class="nav-logo wordmark" href="/" aria-label="AICE Startseite">{LOGO}</a>
    <p style="max-width:260px;font-size:14.5px;margin-top:16px;color:#9cb6bc">Ein kleines Team aus Wien und Mainz: Online-Stores, KI-Integration, Paid Ads und SEO für Marken und Betriebe in Deutschland, Österreich und der Schweiz.</p>
  </div>
  {cols}
</div>
<div class="foot-bottom"><span>© {date.today().year} AICE · Wien und Mainz{kontakt_zeile()}</span><span><a href="/impressum.html">Impressum</a> · <a href="/datenschutz.html">Datenschutz</a></span></div>
</div></footer>'''


CTA = '''<section class="section"><div class="wrap">
<div class="cta-band reveal">
  <h2>Erst sehen, dann entscheiden.</h2>
  <p>Buch dir 15 Minuten. Passt es, bauen wir dir eine kostenlose Vorschau deines Shops. Du zahlst erst, wenn du zufrieden bist.</p>
  <a class="btn btn-primary" href="/#termin">15 Min buchen →</a>
</div>
</div></section>'''


def artikel(pages, ordner):
    return sorted(
        [p for p in pages if p["rel"].startswith(ordner + "/") and not p["rel"].endswith("index.html")],
        key=lambda p: (p.get("date", ""), p.get("order", "0")), reverse=True,
    )


def artikel_karten(arts, cls="cards"):
    cards = []
    for p in arts:
        h = p.get("card_title") or p["title"].split(" | ")[0]
        art = "Blog" if p["rel"].startswith("blog/") else "Ratgeber"
        cards.append(
            f'<a class="branche-card reveal" href="{p["url_path"]}"><div class="kicker">{art} · {html.escape(p.get("kicker", ""))}</div>'
            f'<h3>{html.escape(h)}</h3><p>{html.escape(p["description"])}</p><span>Weiterlesen →</span></a>'
        )
    return f'<div class="{cls}">' + "".join(cards) + "</div>"


def ratgeber_liste(pages):
    return artikel_karten(artikel(pages, "ratgeber"))


def blog_liste(pages):
    return artikel_karten(artikel(pages, "blog"))


def neu_im_blog(pages, n=3):
    return artikel_karten(artikel(pages, "blog")[:n], "pz-posts")


# Leistungsseiten: passende Artikel automatisch unten einblenden (nach Kicker der Artikel)
THEMEN = [
    ("ki-", ["KI", "Plug & Play"]),
    ("entwicklung", ["KI", "Plug & Play", "Shop-Aufbau"]),
    ("google-ads", ["Werbung", "Mehr Umsatz"]), ("meta-ads", ["Werbung", "Mehr Umsatz"]),
    ("paid-ads", ["Werbung", "Mehr Umsatz", "KI"]), ("seo", ["KI", "Content", "Werbung"]),
    ("blogs", ["Content", "KI"]), ("shop-optimierung", ["Optimierung", "Mehr Umsatz", "Plug & Play"]),
    ("shop", ["Shop-Aufbau", "Shop starten", "Plattformen", "Kosten"]),
    ("online-stores", ["Shop-Aufbau", "Shop starten", "Plattformen", "Kosten"]),
    ("webseiten", ["Shop-Aufbau", "Content"]),
]


def passend_block(p, pages):
    if p.get("type") != "service":
        return ""
    name = p["rel"]
    themen = next((t for pre, t in THEMEN if name.startswith(pre)), ["Shop starten", "Mehr Umsatz", "Plug & Play", "Shop-Aufbau"])
    pool = artikel(pages, "blog") + artikel(pages, "ratgeber")
    treffer = [a for a in pool if a.get("kicker") in themen and a["url_path"] not in p["body"]][:3]
    if not treffer:
        return ""
    return ('<section class="section alt passend"><div class="wrap"><div class="eyebrow">Wissen</div>'
            '<h2>Passend dazu: Ratgeber und Lösungen.</h2>' + artikel_karten(treffer) +
            '<p class="passend-more"><a href="/blog/">Alle Blogartikel →</a> <a href="/ratgeber/">Alle Ratgeber →</a></p></div></section>')


def erzeuge_laien():
    """Einfache Erklärungen aus lib/laien.mjs für die Webansicht bereitstellen (eine Quelle für Web und PDF)."""
    import re
    q = (ROOT / "lib" / "laien.mjs").read_text(encoding="utf-8")
    laien = re.search(r"export const LAIEN = (\{.*?\n\});", q, re.S).group(1)
    status = re.search(r"export const STATUS_EINFACH = (\{.*?\});", q, re.S).group(1)
    ziel = SRC / "assets" / "neu" / "laien.js"
    inhalt = ("/* Automatisch erzeugt von build.py aus lib/laien.mjs – nicht von Hand ändern. */\n"
              f"window.AICE_LAIEN = {laien};\nwindow.AICE_STATUS_EINFACH = {status};\n")
    if not ziel.exists() or ziel.read_text(encoding="utf-8") != inhalt:
        ziel.write_text(inhalt, encoding="utf-8")


def asset_v(name):
    import hashlib
    return hashlib.md5((SRC / "assets" / name).read_bytes()).hexdigest()[:8]


# ---------------------------------------------------------------------------
# Bausteine aus site.json

PERSON_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.8-4.4 4.3-7 8.5-7s7.7 2.6 8.5 7z"/></svg>'
E = html.escape


def _foto(t):
    if t.get("foto"):
        return f'<img src="/assets/{E(t["foto"])}" alt="{E(t.get("name") or "Team")}" loading="lazy">'
    return PERSON_SVG


def kalender_html():
    url = SITE.get("kalender_url", "").strip()
    if url:
        return ('<div class="cal-box"><b>Termin wählen</b><p>Such dir direkt einen freien 15-Minuten-Termin aus. '
                'Der Kalender öffnet sich in einem neuen Tab.</p>'
                f'<a class="btn btn-primary" href="{E(url)}" target="_blank" rel="noopener">Kalender öffnen →</a></div>')
    mail = E(SITE.get("email", ""))
    if mail:
        return ('<div class="cal-box"><b>Termin anfragen</b><p>Schreib uns kurz, wann es dir passt. '
                'Wir melden uns innerhalb von 24 Stunden mit Terminvorschlägen.</p>'
                f'<a class="btn btn-primary" href="{E(mailto("Terminanfrage 15-Minuten-Call"))}">E-Mail an {mail}</a></div>')
    return '<div class="cal-ph"><b>Termin wählen</b>[ PLATZHALTER: Kalender-Link in site.json eintragen ]</div>'


def formular_ziel(part):
    """Wohin Formulare senden:
    - formular_endpoint gesetzt (Formspree oder FormSubmit): direkter Versand an die E-Mail, ohne E-Mail-Programm.
    - leer: Die Antworten werden beim Absenden als fertige E-Mail an site.json/email vorbereitet (mailto),
      damit keine Anfrage verloren geht, solange kein getesteter Dienst eingerichtet ist."""
    url = SITE.get("formular_endpoint", "").strip()
    mail = SITE.get("email", "")
    if url:
        honey = "_honey" if "formsubmit.co" in url else "_gotcha"
        part = (part.replace('action="/danke.html" data-netlify="true"', f'action="{E(url)}" data-endpoint="{E(url)}"')
                    .replace('name="bot-field"', f'name="{honey}"'))
        if "formsubmit.co" in url:
            # FormSubmit: E-Mail als Tabelle, kein Captcha-Zwischenschritt
            part = part.replace('<input type="hidden" name="_subject"',
                                '<input type="hidden" name="_template" value="table">\n    <input type="hidden" name="_captcha" value="false">\n    <input type="hidden" name="_subject"')
        submit, hint, done = ("Kostenlose Einschätzung anfordern",
                              "Kostenlos und unverbindlich. Deine Angaben gehen direkt an uns.",
                              "Deine Anfrage ist bei uns. Wir melden uns innerhalb von 24 Stunden persönlich.")
    else:
        part = part.replace('action="/danke.html" data-netlify="true"', f'action="mailto:{E(mail)}" data-mailto="{E(mail)}"')
        submit, hint, done = ("Anfrage per E-Mail senden",
                              f"Beim Absenden öffnet sich dein E-Mail-Programm mit deinen Antworten an {E(mail)}. Du musst nur noch auf Senden klicken.",
                              "Dein E-Mail-Programm hat sich mit deinen Antworten geöffnet. Bitte dort noch auf Senden klicken. Wir melden uns innerhalb von 24 Stunden.")
    check_done = ("Wir prüfen deine Seite und schicken dir das Ergebnis innerhalb von 48 Stunden." if url else
                  "Dein E-Mail-Programm hat sich geöffnet. Bitte dort noch auf Senden klicken.")
    return (part.replace(' netlify-honeypot="bot-field"', "").replace("{{check_done}}", check_done)
                .replace("{{quiz_submit}}", submit).replace("{{quiz_hint}}", hint).replace("{{quiz_done}}", done))


def mailto(betreff, text=""):
    from urllib.parse import quote
    q = "subject=" + quote(betreff)
    if text:
        q += "&body=" + quote(text)
    return f'mailto:{SITE.get("email", "")}?{q}'


def kalender_button():
    url = SITE.get("kalender_url", "").strip()
    if url:
        return f'<a class="btn btn-primary quiz-cal" href="{E(url)}" target="_blank" rel="noopener">Termin im Kalender wählen →</a>'
    return '<p class="quiz-hint">Wir melden uns innerhalb von 24 Stunden persönlich bei dir mit Terminvorschlägen.</p>'


def plaetze_html():
    t = SITE.get("freie_plaetze", "").strip()
    return f'<div class="hero-badge"><span class="dot"></span> {E(t)}</div>' if t else ""


def stimmen_html():
    st = [x for x in SITE.get("stimmen", []) if x.get("text") and x.get("name")]
    if not st:
        return ""
    karten = "".join(
        f'<figure class="fx-quote reveal"><blockquote>„{E(x["text"])}“</blockquote>'
        f'<figcaption><b>{E(x["name"])}</b>{(" · " + E(x["firma"])) if x.get("firma") else ""}</figcaption></figure>'
        for x in st)
    return ('<section class="fn-section"><div class="wrap"><div class="fn-head"><div class="fn-eyebrow">Stimmen</div>'
            '<h2>Was Kund:innen sagen.</h2></div><div class="fx-quotes">' + karten + '</div></div></section>')


def team_karten():
    out = []
    for t in SITE.get("team", []):
        out.append(f'<div class="fn-face reveal"><div class="fn-avatar">{_foto(t)}</div>'
                   f'<b>{E(t.get("name") or "[Name]")}</b><span>{E(t.get("stadt", ""))} · {E(t.get("rolle", ""))}</span></div>')
    return '<div class="fn-faces">' + "".join(out) + "</div>"


def team_personen():
    out = []
    for t in SITE.get("team", []):
        text = E(t["text"]) if t.get("text") else (
            "[2–3 Sätze: Wer du bist, wie du zu E-Commerce gekommen bist und was du bei AICE machst.]"
            '</p><p style="margin-top:12px"><span class="ph">Platzhalter: Text in site.json</span>')
        out.append(f'<div class="person reveal"><div class="photo">{_foto(t)}</div><div class="body">'
                   f'<h3>{E(t.get("name") or "[Name]")}</h3><div class="role">{E(t.get("rolle", ""))} · {E(t.get("stadt", ""))}</div>'
                   f'<p>{text}</p></div></div>')
    return '<div class="team">' + "".join(out) + "</div>"


def geschichte_html():
    g = SITE.get("geschichte", "").strip()
    if not g:
        return ("<p>[Eure Geschichte in zwei, drei Absätzen: wie ihr euch kennengelernt habt, welcher erste eigene Shop "
                "der Auslöser war und warum ihr daraus AICE gemacht habt. Eintragen in site.json.]</p>")
    return "".join(f"<p>{E(a.strip())}</p>" for a in re.split(r"\n\s*\n", g) if a.strip())


def impressum_html():
    """Angaben nach § 5 DDG. Optionale Felder erscheinen nur, wenn sie ausgefüllt sind."""
    i = SITE.get("impressum", {})
    v = lambda k, ph: E(i[k]) if i.get(k) else ph
    zeilen = [
        f'<h2>Angaben gemäß § 5 DDG</h2>',
        f'<p><strong>{v("firma", "[Firmenname / Name]")}</strong><br>{v("strasse", "[Straße Nr.]")}<br>{v("plz_ort", "[PLZ Ort]")}<br>{v("land", "[Land]")}</p>',
        f'<h2>Kontakt</h2>',
        '<p>E-Mail: '
        + (f'<a href="mailto:{E(SITE["email"])}">{E(SITE["email"])}</a>' if SITE.get("email") else "[E-Mail]")
        + (f'<br>Telefon: {E(SITE["telefon"])}' if SITE.get("telefon") else "")
        + "</p>",
    ]
    extra = []
    if i.get("w_idnr"):
        extra.append(f'Wirtschafts-Identifikationsnummer: {E(i["w_idnr"])}')
    if i.get("uid"):
        extra.append(f'Umsatzsteuer-Identifikationsnummer: {E(i["uid"])}')
    if i.get("unternehmensgegenstand"):
        extra.append(f'Unternehmensgegenstand: {E(i["unternehmensgegenstand"])}')
    if i.get("firmenbuch"):
        extra.append(f'Register: {E(i["firmenbuch"])}')
    if i.get("gewerbebehoerde"):
        extra.append(f'Zuständige Behörde: {E(i["gewerbebehoerde"])}')
    if extra:
        zeilen.append("<p>" + "<br>".join(extra) + "</p>")
    zeilen.append(f'<h2>Verantwortlich für den Inhalt</h2><p>{v("verantwortlich", "[Name]")}</p>')
    return "\n".join(zeilen)


def offene_angaben():
    fehlt = []
    if not SITE.get("kalender_url"):
        fehlt.append("Kalender-Link")
    if not SITE.get("email"):
        fehlt.append("E-Mail")
    for n, t in enumerate(SITE.get("team", []), 1):
        for k in ("name", "text", "foto"):
            if not t.get(k):
                fehlt.append(f"Team {n}: {k}")
    if not SITE.get("geschichte"):
        fehlt.append("Geschichte")
    for k in ("firma", "strasse", "plz_ort", "land", "verantwortlich"):
        if not SITE.get("impressum", {}).get(k):
            fehlt.append(f"Impressum: {k}")
    return fehlt


# ---------------------------------------------------------------------------
# Startseite im neuen Look (style: neu): eigener Kopf im Seiteninhalt, eigene Styles,
# Footer mit denselben Links wie überall (FOOTER).

def kontakt_email_html():
    m = SITE.get("email", "")
    return f'<a href="mailto:{E(m)}">{E(m)}</a>' if m else ""


def kontakt_telefon_html():
    t = SITE.get("telefon", "")
    return f'<a href="tel:{re.sub(r"[^+0-9]", "", t)}">{E(t)}</a>' if t else ""


def blog_posts_neu(pages, n=4):
    lis = "".join(
        f'<li><a href="{p["url_path"]}"><span class="kicker">{E(p.get("kicker", "Blog"))}</span>'
        f'<span class="post-titel">{E(p.get("card_title") or p["title"].split(" | ")[0])}</span></a></li>'
        for p in artikel(pages, "blog")[:n])
    return f'<ul class="posts zeige-gruppe">{lis}</ul>'


def fuss_neu_html():
    spalten = "".join(
        f'<div class="fuss-spalte"><h4>{E(t)}</h4><ul>' + "".join(f'<li><a href="{h}">{E(n)}</a></li>' for n, h in links) + "</ul></div>"
        for t, links in FOOTER)
    return f'''<footer class="fuss fuss-gross"><div class="wrap">
<div class="fuss-oben">
  <div class="fuss-marke"><a href="/"><img src="/assets/neu/img/wortmarke-weiss.png" width="100" height="28" alt="AICE Startseite" loading="lazy"></a>
  <p>Ein kleines Team aus Wien und Mainz: Online-Stores, KI-Integration, Paid Ads und SEO für Marken und Betriebe in Deutschland, Österreich und der Schweiz.</p></div>
  <nav class="fuss-spalten" aria-label="Alle Seiten">{spalten}</nav>
</div>
<div class="fuss-unten"><span>© {date.today().year} AICE · Wien und Mainz{kontakt_zeile()}</span><span><a href="/impressum.html">Impressum</a> · <a href="/datenschutz.html">Datenschutz</a></span></div>
</div></footer>'''


def render(p, pages, partials):
    body = p["body"]
    body = body.replace("{{crumbs}}", crumbs_html(p))
    for name, part in partials.items():
        body = body.replace("{{" + name + "}}", part)
    body = body.replace("{{cta}}", CTA)
    body = (body.replace("{{kalender}}", kalender_html())
                .replace("{{team_karten}}", team_karten())
                .replace("{{team_personen}}", team_personen())
                .replace("{{geschichte}}", geschichte_html())
                .replace("{{impressum}}", impressum_html())
                .replace("{{kalender_button}}", kalender_button())
                .replace("{{plaetze}}", plaetze_html())
                .replace("{{stimmen}}", stimmen_html())
                .replace("{{logo}}", LOGO))
    if "{{ratgeber_liste}}" in body:
        body = body.replace("{{ratgeber_liste}}", ratgeber_liste(pages))
    body = body.replace("{{blog_liste}}", blog_liste(pages)).replace("{{neu_im_blog}}", neu_im_blog(pages))
    neu_look = p.get("style") == "neu"
    if neu_look:
        body = formular_ziel(body)
        body = (body.replace("{{kontakt_email}}", kontakt_email_html())
                    .replace("{{kontakt_telefon}}", kontakt_telefon_html())
                    .replace("{{blog_posts_neu}}", blog_posts_neu(pages)))
    body += passend_block(p, pages)
    if p.get("cta", "yes") != "no" and "cta-band" not in body:
        body += "\n" + CTA
    robots = "noindex, follow" if p.get("noindex") == "yes" else "index, follow"
    title = html.escape(p["title"])
    desc = html.escape(p["description"])
    og_type = "article" if p.get("type") == "article" else "website"
    funnel = p.get("style") == "funnel"
    body_cls = ' class="pz"' if funnel else ""
    funnel_head = (
        '<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">\n'
        f'<link rel="stylesheet" href="/assets/funnel.css?v={asset_v("funnel.css")}">'
    ) if funnel else ""
    alt_head = (
        '<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400..700;1,400..700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">\n'
        '<link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500&text=ICE&display=block" rel="stylesheet">\n'
        f'<link rel="stylesheet" href="/assets/style.css?v={asset_v("style.css")}">\n{funnel_head}')
    neu_head = (
        '<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">\n'
        f'<link rel="stylesheet" href="/assets/neu/neu.css?v={asset_v("neu/neu.css")}">')
    alt_scripts = f'<script src="/assets/main.js?v={asset_v("main.js")}" defer></script>'
    neu_scripts = "\n".join(
        f'<script src="/assets/neu/{n}?v={asset_v("neu/" + n)}" defer></script>' for n in ("demo-report.js", "laien.js", "report.js", "neu.js", "check.js"))
    return f'''<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="{robots}">
<link rel="canonical" href="{canonical(p)}">
<meta property="og:type" content="{og_type}">
<meta property="og:locale" content="de_AT">
<meta property="og:site_name" content="AICE">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{canonical(p)}">
<meta property="og:image" content="{SITE_URL}/assets/og.png">
<meta name="theme-color" content="#0f2a52">
<link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/assets/logo-512.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{neu_head if neu_look else alt_head}
{json_ld(p, body)}
</head>
<body{body_cls}>
<a class="skip" href="#inhalt">Zum Inhalt springen</a>
{"" if p.get("header") == "none" else nav_html(p.get("nav", ""), p.get("header") == "minimal")}
<main id="inhalt">
{body}
</main>
{fuss_neu_html() if neu_look else footer_html()}
{neu_scripts if neu_look else alt_scripts}
</body>
</html>
'''


def main():
    erzeuge_laien()
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(SRC / "assets", DIST / "assets")
    statisch = SRC / "static"
    if statisch.exists():
        for f in statisch.iterdir():
            if f.is_file():
                shutil.copy2(f, DIST / f.name)
    partials = {f.stem: formular_ziel(f.read_text(encoding="utf-8")) for f in (SRC / "partials").glob("*.html")}
    pages = [parse_page(f) for f in sorted((SRC / "pages").rglob("*.html"))]

    warnings = []
    for p in pages:
        out = DIST / p["rel"]
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(render(p, pages, partials), encoding="utf-8")
        if len(p["title"]) > 65:
            warnings.append(f'Titel zu lang ({len(p["title"])}): {p["rel"]}')
        if len(p["description"]) > 160:
            warnings.append(f'Description zu lang ({len(p["description"])}): {p["rel"]}')

    fehlt = offene_angaben()
    if fehlt:
        print("  Noch offen in site.json: " + ", ".join(fehlt))

    # Wortzahl (für SEO-Umfang): STATS=1 python3 build.py
    if os.environ.get("STATS"):
        for p in sorted(pages, key=lambda x: x["rel"]):
            txt = re.sub(r"<[^>]+>", " ", re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", p["body"], flags=re.S))
            words = len(re.findall(r"\w+", txt))
            links = len(set(re.findall(r'href="(/[^"#?]*)', p["body"])))
            print(f"{words:6d} Wörter  {links:3d} int. Links  {p['rel']}")

    # Interne Links prüfen
    known = {p["url_path"] for p in pages} | {"/"} | {"/" + f.name for f in (SRC / "static").glob("*")}
    for p in pages:
        for href in re.findall(r'href="(/[^"#?]*)', p["body"]):
            if href.startswith("/assets/"):
                continue
            if href not in known:
                warnings.append(f"Toter Link in {p['rel']}: {href}")
    for _, links in FOOTER:
        for _, href in links:
            if href not in known:
                warnings.append(f"Toter Footer-Link: {href}")

    # Cloudflare Pages: Weiterleitungen und Header (Netlify nutzt netlify.toml)
    (DIST / "_redirects").write_text("/umsatz-sprint.html /entwicklung.html 301\n", encoding="utf-8")
    (DIST / "_headers").write_text(
        "/*\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n"
        "/assets/*\n  Cache-Control: public, max-age=604800\n", encoding="utf-8")

    # Sitemap & robots.txt
    urls = "".join(
        f"<url><loc>{canonical(p)}</loc><lastmod>{p.get('updated', p.get('date', TODAY))}</lastmod></url>"
        for p in pages if p.get("noindex") != "yes"
    )
    (DIST / "sitemap.xml").write_text(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{urls}</urlset>\n',
        encoding="utf-8")
    (DIST / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}/sitemap.xml\n", encoding="utf-8")

    print(f"{len(pages)} Seiten nach dist/ gebaut (SITE_URL={SITE_URL})")
    for w in warnings:
        print("  WARNUNG:", w)


if __name__ == "__main__":
    main()
