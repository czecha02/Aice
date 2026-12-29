#!/usr/bin/env python3
"""
AICE – statischer Seiten-Generator (nur Python-Standardbibliothek).

  python3 build.py            -> baut alles nach dist/
  SITE_URL=https://www.myaice.de python3 build.py

Jede Seite liegt in src/pages/**.html und beginnt mit einem Meta-Kommentar:

<!--
title: Seitentitel | AICE                (Pflicht, max. ~60 Zeichen)
description: Meta-Description            (Pflicht, max. ~155 Zeichen)
nav: businesses                         (aktiver Menüpunkt: businesses|unternehmen|check|vorlagen|ueber-uns)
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
# Zweisprachig: deutsche Seiten in src/pages/, englische in src/pages/en/.
# sprachen.json ordnet jede deutsche Adresse ihrer englischen zu (Sprachumschalter, hreflang).
SPRACHEN = {k: v for k, v in json.loads((ROOT / "sprachen.json").read_text(encoding="utf-8")).items() if not k.startswith("_")}
DE_VON_EN = {v: k for k, v in SPRACHEN.items()}
SP = "de"  # Sprache der Seite, die gerade gebaut wird


def nach_en(pfad):
    basis, _, anker = pfad.partition("#")
    return SPRACHEN.get(basis or "/", basis) + ("#" + anker if anker else "")


def L(pfad):
    """Interner Link in der aktuellen Sprache."""
    return nach_en(pfad) if SP == "en" else pfad


TEXTE = {
    "de": {
        "start": "Start", "brotkrumen": "Brotkrumen", "startseite": "AICE Startseite", "hauptmenue": "Hauptmenü",
        "buchen": "Erstgespräch buchen", "einschaetzung": "Kostenlose Einschätzung", "menue_auf": "Menü öffnen",
        "skip": "Zum Inhalt springen", "fuss_text": "Beratung und fertige Lösungen aus Wien und Mainz: Online-Stores, Software, KI, Paid Ads und SEO für Marken und Betriebe in Deutschland, Österreich und der Schweiz.",
        "orte": "Wien und Mainz", "impressum": "Impressum", "datenschutz": "Datenschutz", "agb": "AGB", "cookies": "Cookie-Einstellungen", "alle_seiten": "Alle Seiten",
        "cta_h": "Was hast du vor?", "cta_p": "15 Minuten am Telefon, kostenlos. Danach weißt du, was der nächste Schritt ist.",
        "cta_btn": "Erstgespräch buchen", "weiter": "Weiterlesen →", "blog": "Blog", "ratgeber": "Ratgeber",
        "wissen": "Wissen", "passend": "Passend dazu: Ratgeber und Lösungen.", "alle_blog": "Alle Blogartikel →", "alle_ratgeber": "Alle Ratgeber →",
        "sprache_kurz": "EN", "sprache_name": "English", "sprache_label": "Switch to English",
    },
    "en": {
        "start": "Home", "brotkrumen": "Breadcrumb", "startseite": "AICE home", "hauptmenue": "Main menu",
        "buchen": "Book a call", "einschaetzung": "Free assessment", "menue_auf": "Open menu",
        "skip": "Skip to content", "fuss_text": "Advice and finished solutions from Vienna and Mainz: online stores, software, AI, paid ads and SEO for brands and businesses in Germany, Austria and Switzerland.",
        "orte": "Vienna and Mainz", "impressum": "Legal notice", "datenschutz": "Privacy", "agb": "Terms", "cookies": "Cookie settings", "alle_seiten": "All pages",
        "cta_h": "What are you planning?", "cta_p": "15 minutes on the phone, free. Afterwards you’ll know what the next step is.",
        "cta_btn": "Book a call", "weiter": "Read more →", "blog": "Blog", "ratgeber": "Guide",
        "wissen": "Knowledge", "passend": "Related guides and solutions.", "alle_blog": "All blog posts →", "alle_ratgeber": "All guides →",
        "sprache_kurz": "DE", "sprache_name": "Deutsch", "sprache_label": "Auf Deutsch wechseln",
    },
}


def T(k):
    return TEXTE[SP][k]


# Englische Beschriftungen für Navigation und Footer (Links kommen aus sprachen.json)
LABEL_EN = {
    "Shop starten": "Start a shop", "Entwicklung": "Development", "Ads & SEO": "Ads & SEO", "Blog": "Blog",
    "Ratgeber": "Guides", "Über uns": "About us", "Produkte": "Products", "Online-Store aufsetzen": "Set up an online store",
    "Store-Entwicklung": "Store development", "Paid Ads & SEO": "Paid ads & SEO", "Shopify an Website anbinden": "Connect Shopify to your website",
    "Angebot & Ablauf": "Offer & process", "Leistungen": "Services", "Online Stores": "Online stores", "Webseiten": "Websites",
    "Google Ads": "Google Ads", "Meta Ads": "Meta Ads", "SEO für Shops": "SEO for shops", "Shop-Optimierung": "Shop optimisation",
    "Shopify-Umzug": "Shopify migration", "Branding": "Branding", "Blogs": "Blogs", "KI für Shops": "AI for shops",
    "KI für Online-Shops": "AI for online shops", "KI-Produkttexte": "AI product descriptions", "KI-Produktbilder": "AI product images",
    "KI-Chatbot": "AI chatbot", "KI in der Werbung": "AI in advertising", "In ChatGPT gefunden werden": "Get found in ChatGPT",
    "KI-Automatisierung": "AI automation", "KI-Agenten": "AI agents", "KI-Sparring": "AI sparring", "KI-Beratung": "AI consulting", "Branchen": "Industries",
    "Kunstgalerien": "Art galleries", "Künstler:innen": "Artists", "Mode": "Fashion", "Kosmetik": "Cosmetics",
    "Manufakturen": "Makers & manufacturers", "Feinkost": "Fine food", "Standorte": "Locations",
    "Shopify-Agentur Wien": "Shopify agency Vienna", "Shopify-Agentur Mainz": "Shopify agency Mainz", "AICE": "AICE",
    "FAQ": "FAQ", "Kontakt": "Contact", "Website-Check": "Website check",
    "Für Businesses": "For businesses", "Für Unternehmen": "For companies", "Vorlagen": "Templates",
    "Shop & Website": "Shop & website", "Gefunden werden": "Get found", "Branchen & Orte": "Industries & locations",
    "Gratis & AICE": "Free & AICE", "Übersicht für Businesses": "Overview for businesses", "Übersicht für Unternehmen": "Overview for companies",
    "Individuelle Software": "Custom software", "Paid Ads": "Paid ads",
    "Analytics": "Analytics", "Business-Check": "Business check", "Abos": "Subscriptions", "Tools": "Tools",
    "Analyse & Tools": "Analysis & tools", "Monitor-Abos": "Monitor subscriptions",
    "Umsatz-Potenzial-Rechner": "Revenue potential calculator", "Analysen & Analytics": "Analysis & analytics",
}
KICKER_EN = {"KI": "AI", "Plug & Play": "Plug & Play", "Shop-Aufbau": "Shop setup", "Werbung": "Advertising",
             "Mehr Umsatz": "More revenue", "Content": "Content", "Optimierung": "Optimization",
             "Shop starten": "Starting a shop", "Plattformen": "Platforms", "Kosten": "Costs", "Recht": "Legal"}


def nav_liste():
    return [(k, LABEL_EN.get(n, n) if SP == "en" else n, L(h)) for k, n, h in NAV]


def footer_liste():
    if SP == "de":
        return FOOTER
    return [(LABEL_EN.get(t, t), [(LABEL_EN.get(n, n), nach_en(h)) for n, h in links]) for t, links in FOOTER]


def gegenstueck(p):
    """Adresse derselben Seite in der anderen Sprache (oder None)."""
    return SPRACHEN.get(p["url_path"]) if p["lang"] == "de" else DE_VON_EN.get(p["url_path"])


def sprachwahl_html(p, cls="sprachwahl"):
    ziel = gegenstueck(p) or ("/en/" if SP == "de" else "/")
    andere = "en" if SP == "de" else "de"
    return (f'<a class="{cls}" href="{ziel}" hreflang="{andere}" lang="{andere}" '
            f'aria-label="{T("sprache_label")}" title="{T("sprache_name")}">{T("sprache_kurz")}</a>')

def sprachwahl_kopf_html(p):
    """Kopfzeile: beide Sprachen sichtbar, die aktuelle markiert; Klick wechselt zur anderen."""
    ziel = gegenstueck(p) or ("/en/" if SP == "de" else "/")
    andere = "en" if SP == "de" else "de"
    return (f'<a class="sprachwahl sprachwahl-kopf" href="{ziel}" hreflang="{andere}" '
            f'aria-label="{T("sprache_label")}" title="{T("sprache_name")}">'
            f'<b aria-hidden="true">{SP.upper()}</b><span class="sw-tr" aria-hidden="true">&nbsp;/&nbsp;</span><span class="sw-and" aria-hidden="true">{andere.upper()}</span></a>')

# ---------------------------------------------------------------------------
# Navigation & Footer – nur hier pflegen
# ---------------------------------------------------------------------------
NAV = [
    ("businesses", "Für Businesses", "/fuer-businesses.html"),
    ("unternehmen", "Für Unternehmen", "/fuer-unternehmen.html"),
    ("check", "Website-Check", "/#check"),
    ("vorlagen", "Vorlagen", "/vorlagen.html"),
    ("ueber-uns", "Über uns", "/ueber-uns.html"),
]

# Footer nach den zwei Zielgruppen gruppiert; alle Detailseiten bleiben verlinkt (für Google).
FOOTER = [
    ("Shop & Website", [
        ("Übersicht für Businesses", "/fuer-businesses.html"),
        ("Shop starten", "/shop-starten.html"),
        ("Online Stores", "/online-stores.html"),
        ("Webseiten", "/webseiten.html"),
        ("Shopify-Umzug", "/shopify-umzug.html"),
        ("Shop-Optimierung", "/shop-optimierung.html"),
        ("Shopify an Website anbinden", "/shopify-an-website-anbinden.html"),
        ("Branding", "/branding.html"),
    ]),
    ("Gefunden werden", [
        ("SEO für Shops", "/seo.html"),
        ("In ChatGPT gefunden werden", "/ki-sichtbarkeit.html"),
        ("Paid Ads", "/paid-ads.html"),
        ("Google Ads", "/google-ads.html"),
        ("Meta Ads", "/meta-ads.html"),
        ("KI in der Werbung", "/ki-werbeanzeigen.html"),
        ("Blogs", "/blogs.html"),
    ]),
    ("KI für Shops", [
        ("KI für Online-Shops", "/ki-fuer-online-shops.html"),
        ("KI-Produkttexte", "/ki-produkttexte.html"),
        ("KI-Produktbilder", "/ki-produktbilder.html"),
        ("KI-Chatbot", "/ki-chatbot.html"),
    ]),
    ("Für Unternehmen", [
        ("Übersicht für Unternehmen", "/fuer-unternehmen.html"),
        ("KI-Automatisierung", "/ki-automatisierung.html"),
        ("KI-Agenten", "/ki-agenten.html"),
        ("Individuelle Software", "/entwicklung.html"),
        ("KI-Beratung", "/ki-beratung.html"),
        ("KI-Sparring", "/ki-sparring.html"),
    ]),
    ("Branchen & Orte", [
        ("Branchen", "/branchen.html"),
        ("Kunstgalerien", "/kunstgalerien.html"),
        ("Künstler:innen", "/kuenstler.html"),
        ("Mode", "/mode.html"),
        ("Kosmetik", "/kosmetik.html"),
        ("Manufakturen", "/manufakturen.html"),
        ("Feinkost", "/feinkost.html"),
        ("Shopify-Agentur Wien", "/shopify-agentur-wien.html"),
        ("Shopify-Agentur Mainz", "/shopify-agentur-mainz.html"),
    ]),
    ("Analyse & Tools", [
        ("Business-Check", "/business-check.html"),
        ("Monitor-Abos", "/abos.html"),
        ("Umsatz-Potenzial-Rechner", "/tools.html"),
        ("Analysen & Analytics", "/analytics.html"),
    ]),
    ("Gratis & AICE", [
        ("Vorlagen", "/vorlagen.html"),
        ("Angebot & Ablauf", "/angebot.html"),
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
    meta["lang"] = "en" if rel.startswith("en/") else "de"
    return meta


def canonical(p):
    return SITE_URL + p["url_path"]


def crumbs_list(p):
    items = [(T("start"), L("/"))]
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
    return f'<nav class="crumbs" aria-label="{T('brotkrumen')}"><ol>{"".join(lis)}</ol></nav>'


def strip_tags(s):
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def json_ld(p, body):
    graph = [dict(ORG, description="AICE builds Shopify online shops and runs Google and Meta advertising for independents and small brands in Austria and Germany.") if p["lang"] == "en" else ORG]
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
            "mainEntityOfPage": canonical(p), "inLanguage": p["lang"],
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


def nav_html(active, minimal=False, wahl=""):
    if minimal:
        return f'''<header class="nav nav-min"><div class="wrap">
<a class="nav-logo wordmark" href="{L("/")}" aria-label="{T("startseite")}">{LOGO}</a>
<span class="nav-rechts">{wahl}<a class="btn btn-primary" href="#termin">{T("einschaetzung")}</a></span>
</div></header>'''
    act = ' class="active" aria-current="page"'
    links = "".join(
        f'<a href="{href}"{act if key == active else ""}>{label}</a>'
        for key, label, href in nav_liste()
    )
    return f'''<header class="nav"><div class="wrap">
<a class="nav-logo wordmark" href="{L("/")}" aria-label="{T("startseite")}">{LOGO}</a>
<nav class="nav-links" id="nav-links" aria-label="{T("hauptmenue")}">{links}{wahl}<a class="btn btn-primary" href="{L("/#termin")}">{T("buchen")}</a></nav>
<a class="btn btn-primary nav-cta" href="{L("/#termin")}">{T("buchen")}</a>
<button class="nav-toggle" aria-label="{T("menue_auf")}" aria-expanded="false" aria-controls="nav-links">{MENU_ICON}</button>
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
        for title, links in footer_liste()
    )
    return f'''<footer><div class="wrap">
<div class="foot-top">
  <div class="foot-col">
    <a class="nav-logo wordmark" href="{L("/")}" aria-label="{T("startseite")}">{LOGO}</a>
    <p style="max-width:260px;font-size:14.5px;margin-top:16px;color:#9cb6bc">{T("fuss_text")}</p>
  </div>
  {cols}
</div>
<div class="foot-bottom"><span>© {date.today().year} AICE · {T("orte")}{kontakt_zeile()}</span><span><a href="{L("/impressum.html")}">{T("impressum")}</a> · <a href="{L("/datenschutz.html")}">{T("datenschutz")}</a> · <a href="{L("/agb.html")}">{T("agb")}</a>{consent_link()}</span></div>
</div></footer>'''


def cta_html():
    return f'''<section class="section"><div class="wrap">
<div class="cta-band reveal">
  <h2>{T("cta_h")}</h2>
  <p>{T("cta_p")}</p>
  <a class="btn btn-primary" href="{L("/#termin")}">{T("cta_btn")}</a>
</div>
</div></section>'''


def artikel(pages, ordner):
    if SP == "en":
        ordner = "en/" + {"ratgeber": "guides"}.get(ordner, ordner)
    return sorted(
        [p for p in pages if p["rel"].startswith(ordner + "/") and not p["rel"].endswith("index.html")],
        key=lambda p: (p.get("date", ""), p.get("order", "0")), reverse=True,
    )


def artikel_karten(arts, cls="cards"):
    cards = []
    for p in arts:
        h = p.get("card_title") or p["title"].split(" | ")[0]
        art = T("blog") if "blog/" in p["rel"] else T("ratgeber")
        cards.append(
            f'<a class="branche-card reveal" href="{p["url_path"]}"><div class="kicker">{art} · {html.escape(p.get("kicker", ""))}</div>'
            f'<h3>{html.escape(h)}</h3><p>{html.escape(p["description"])}</p><span>{T("weiter")}</span></a>'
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
    name = (DE_VON_EN.get(p["url_path"], p["url_path"]) if SP == "en" else p["url_path"]).lstrip("/")
    themen = next((t for pre, t in THEMEN if name.startswith(pre)), ["Shop starten", "Mehr Umsatz", "Plug & Play", "Shop-Aufbau"])
    if SP == "en":
        themen = [KICKER_EN.get(t, t) for t in themen]
    pool = artikel(pages, "blog") + artikel(pages, "ratgeber")
    treffer = [a for a in pool if a.get("kicker") in themen and a["url_path"] not in p["body"]][:3]
    if not treffer:
        return ""
    return (f'<section class="section alt passend"><div class="wrap"><div class="eyebrow">{T("wissen")}</div>'
            f'<h2>{T("passend")}</h2>' + artikel_karten(treffer) +
            f'<p class="passend-more"><a href="{L("/blog/")}">{T("alle_blog")}</a> <a href="{L("/ratgeber/")}">{T("alle_ratgeber")}</a></p></div></section>')


def erzeuge_laien():
    """Einfache Erklärungen aus lib/laien.mjs für die Webansicht bereitstellen (eine Quelle für Web und PDF)."""
    import re
    q = (ROOT / "lib" / "laien.mjs").read_text(encoding="utf-8")
    laien = re.search(r"export const LAIEN = (\{.*?\n\});", q, re.S).group(1)
    status = re.search(r"export const STATUS_EINFACH = (\{.*?\});", q, re.S).group(1)
    # Englische Fassung für Seiten mit <html lang="en"> (check.js wählt anhand der Seitensprache)
    laien_en = re.search(r"export const LAIEN_EN = (\{.*?\n\});", q, re.S).group(1)
    status_en = re.search(r"export const STATUS_EINFACH_EN = (\{.*?\});", q, re.S).group(1)
    striche = re.search(r"export const ohneStriche = (.*?\n\});", q, re.S).group(1)
    ziel = SRC / "assets" / "neu" / "laien.js"
    inhalt = ("/* Automatisch erzeugt von build.py aus lib/laien.mjs – nicht von Hand ändern. */\n"
              f"window.AICE_LAIEN = {laien};\nwindow.AICE_STATUS_EINFACH = {status};\n"
              f"window.AICE_LAIEN_EN = {laien_en};\nwindow.AICE_STATUS_EINFACH_EN = {status_en};\nwindow.AICE_OHNE_STRICHE = {striche};\n")
    if not ziel.exists() or ziel.read_text(encoding="utf-8") != inhalt:
        ziel.write_text(inhalt, encoding="utf-8")


def erzeuge_slides():
    """Slides-Ansicht aus lib/report-slides.mjs: klassisches Script (window.AICE_SLIDES) und CSS, ohne Importe."""
    import re
    q = (ROOT / "lib" / "report-slides.mjs").read_text(encoding="utf-8")
    m = re.search(r"export const SLIDES_CSS = `(.*?)`;", q, re.S)
    if not m or "${" in m.group(1) or "\\" in m.group(1):
        raise SystemExit("report-slides.mjs: SLIDES_CSS nicht gefunden oder nicht rein statisch")
    css = m.group(1).strip() + "\n"
    js = re.sub(r"^export ", "", q[:m.start()] + q[m.end():], flags=re.M)
    js = js.replace("import { swissHtml } from './report-swiss.mjs';\n", "const swissHtml = (d, o) => window.AICE_SWISS.html(d, o);\n")
    if re.search(r"^\s*(import|export)\b", js, re.M):
        raise SystemExit("report-slides.mjs: unerwartetes import/export")
    kopf = "/* Automatisch erzeugt von build.py aus lib/report-slides.mjs – nicht von Hand ändern. */\n"
    dateien = {
        SRC / "assets" / "neu" / "report-slides.js": kopf + "(function () {\n'use strict';\n" + js.strip() + "\nwindow.AICE_SLIDES = { html: slidesHtml };\n})();\n",
        SRC / "assets" / "neu" / "report-slides.css": kopf + css,
    }
    for ziel, inhalt in dateien.items():
        if not ziel.exists() or ziel.read_text(encoding="utf-8") != inhalt:
            ziel.write_text(inhalt, encoding="utf-8")


def erzeuge_kurz():
    """Kurzreport des kostenlosen Screenings aus lib/report-kurz.mjs (window.AICE_KURZ) und CSS, eine Quelle für Web und PDF."""
    import re
    q = (ROOT / "lib" / "report-kurz.mjs").read_text(encoding="utf-8")
    m = re.search(r"export const KURZ_CSS = `(.*?)`;", q, re.S)
    if not m or "${" in m.group(1) or "\\" in m.group(1):
        raise SystemExit("report-kurz.mjs: KURZ_CSS nicht gefunden oder nicht rein statisch")
    js = q[:m.start()] + q[m.end():]
    js = re.sub(r"^import \{[^}]*\} from './laien\.mjs';\n", "", js, count=1, flags=re.M).replace("export { kurzHtml };", "")
    if re.search(r"^\s*(import|export)\b", js, re.M):
        raise SystemExit("report-kurz.mjs: unerwartetes import/export")
    kopf = "/* Automatisch erzeugt von build.py aus lib/report-kurz.mjs – nicht von Hand ändern. */\n"
    laien = ("const LAIEN_DE = window.AICE_LAIEN || {}, LAIEN_EN = window.AICE_LAIEN_EN || {},\n"
             "  STATUS_EINFACH_DE = window.AICE_STATUS_EINFACH || {}, STATUS_EINFACH_EN = window.AICE_STATUS_EINFACH_EN || {}, ohneStriche = window.AICE_OHNE_STRICHE || (h => h);\n")
    for ziel, inhalt in {
        SRC / "assets" / "neu" / "report-kurz.js": kopf + "(function () {\n'use strict';\n" + laien + js.strip() + "\nwindow.AICE_KURZ = { html: kurzHtml };\n})();\n",
        SRC / "assets" / "neu" / "report-kurz.css": kopf + m.group(1).strip() + "\n",
    }.items():
        if not ziel.exists() or ziel.read_text(encoding="utf-8") != inhalt:
            ziel.write_text(inhalt, encoding="utf-8")


def erzeuge_swiss():
    """Swiss-Poster-Renderer aus lib/report-swiss.mjs für die Webansicht: klassisches Script (window.AICE_SWISS) und CSS.
    Eine Quelle für Web und PDF; die Laien-Texte kommen im Browser aus laien.js (window.AICE_LAIEN…)."""
    import re
    q = (ROOT / "lib" / "report-swiss.mjs").read_text(encoding="utf-8")
    m = re.search(r"export const SWISS_CSS = `(.*?)`;", q, re.S)
    if not m or "${" in m.group(1) or "\\" in m.group(1):
        raise SystemExit("report-swiss.mjs: SWISS_CSS nicht gefunden oder nicht rein statisch")
    css = m.group(1).strip() + "\n"
    js = q[:m.start()] + q[m.end():]
    imp = re.search(r"^import \{[^}]*\} from './laien\.mjs';\n", js, re.M)
    if not imp:
        raise SystemExit("report-swiss.mjs: Import von laien.mjs nicht gefunden")
    js = js.replace(imp.group(0), "const LAIEN_DE = window.AICE_LAIEN || {}, LAIEN_EN = window.AICE_LAIEN_EN || {},\n"
                    "  STATUS_EINFACH_DE = window.AICE_STATUS_EINFACH || {}, STATUS_EINFACH_EN = window.AICE_STATUS_EINFACH_EN || {}, ohneStriche = window.AICE_OHNE_STRICHE || (h => h);\n")
    # Schaubild des Geschäftsmodell-Kompasses mit einbetten
    gm = (ROOT / "lib" / "geschaeftsmodell.mjs").read_text(encoding="utf-8")
    js, n = re.subn(r"^import \{[^}]*\} from './geschaeftsmodell\.mjs';\n", lambda _: re.sub(r"^export \{[^}]*\};\n?", "", gm, flags=re.M), js, count=1, flags=re.M)
    if n != 1:
        raise SystemExit("report-swiss.mjs: Import von geschaeftsmodell.mjs nicht gefunden")
    js = re.sub(r"^export ", "", js, flags=re.M)
    if re.search(r"^\s*(import|export)\b", js, re.M):
        raise SystemExit("report-swiss.mjs: unerwartetes import/export")
    kopf = "/* Automatisch erzeugt von build.py aus lib/report-swiss.mjs – nicht von Hand ändern. */\n"
    dateien = {
        SRC / "assets" / "neu" / "report-swiss.js": kopf + "(function () {\n'use strict';\n" + js.strip() + "\nwindow.AICE_SWISS = { html: swissHtml };\n})();\n",
        SRC / "assets" / "neu" / "report-swiss.css": kopf + css,
    }
    for ziel, inhalt in dateien.items():
        if not ziel.exists() or ziel.read_text(encoding="utf-8") != inhalt:
            ziel.write_text(inhalt, encoding="utf-8")


def asset_v(name):
    import hashlib
    return hashlib.md5((SRC / "assets" / name).read_bytes()).hexdigest()[:8]


def vorlagen_version(seite):
    """Hängt ?v=<hash> an Vorlagen-Links, weil Cloudflare /assets/ bis zu sieben Tage zwischenspeichert."""
    return re.sub(r'"/assets/vorlagen/([\w-]+\.(?:pdf|html))"',
                  lambda m: f'"/assets/vorlagen/{m[1]}?v={asset_v("vorlagen/" + m[1])}"', seite)


# ---------------------------------------------------------------------------
# Bausteine aus site.json

PERSON_SVG = '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="8" r="4.2"/><path d="M3.5 21c.8-4.4 4.3-7 8.5-7s7.7 2.6 8.5 7z"/></svg>'
E = html.escape


def _foto(t):
    if t.get("foto"):
        return f'<img src="/assets/{E(t["foto"])}" alt="{E(t.get("name") or "Team")}" loading="lazy">'
    return PERSON_SVG


def D(de, en):
    """Text in der Sprache der aktuellen Seite."""
    return en if SP == "en" else de


ROLLE_EN = {"Shop-Aufbau & Design": "Shop setup & design", "Werbung & Umsatz": "Advertising & revenue", "Wien": "Vienna"}


def kalender_html():
    url = SITE.get("kalender_url", "").strip()
    if url:
        return (f'<div class="cal-box"><b>{D("Termin wählen", "Pick a time")}</b><p>'
                + D("Such dir direkt einen freien 15-Minuten-Termin aus. Der Kalender öffnet sich in einem neuen Tab.",
                    "Pick a free 15-minute slot right away. The calendar opens in a new tab.") + '</p>'
                f'<a class="btn btn-primary" href="{E(url)}" target="_blank" rel="noopener">{D("Kalender öffnen →", "Open calendar →")}</a></div>')
    mail = E(SITE.get("email", ""))
    if mail:
        return (f'<div class="cal-box"><b>{D("Termin anfragen", "Request a call")}</b><p>'
                + D("Schreib kurz, wann es dir passt. Terminvorschläge kommen innerhalb von 24 Stunden.",
                    "Write briefly when suits you. Suggested times follow within 24 hours.") + '</p>'
                f'<a class="btn btn-primary" href="{E(mailto(D("Terminanfrage 15-Minuten-Call", "15-minute call request")))}">{D("E-Mail an", "Email")} {mail}</a></div>')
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
        submit, hint, done = (D("Kostenlose Einschätzung anfordern", "Request a free assessment"),
                              D("Kostenlos und unverbindlich. Deine Angaben gehen direkt an uns.", "Free and without obligation. Your details come straight to us."),
                              D("Deine Anfrage ist angekommen. Innerhalb von 24 Stunden bekommst du eine persönliche Antwort.", "Your request has arrived. You will get a personal reply within 24 hours."))
    else:
        part = part.replace('action="/danke.html" data-netlify="true"', f'action="mailto:{E(mail)}" data-mailto="{E(mail)}"')
        submit, hint, done = (D("Anfrage per E-Mail senden", "Send request by email"),
                              D(f"Beim Absenden öffnet sich dein E-Mail-Programm mit deinen Antworten an {E(mail)}. Du musst nur noch auf Senden klicken.",
                                f"When you submit, your email app opens with your answers addressed to {E(mail)}. Just press send."),
                              D("Dein E-Mail-Programm hat sich mit deinen Antworten geöffnet. Bitte dort noch auf Senden klicken. Die Antwort kommt innerhalb von 24 Stunden.",
                                "Your email app has opened with your answers. Please press send there. The reply follows within 24 hours."))
    check_done = (D("Deine Seite wird geprüft. Das Ergebnis bekommst du innerhalb von 48 Stunden.", "Your site is being checked. You will get the result within 48 hours.") if url else
                  D("Dein E-Mail-Programm hat sich geöffnet. Bitte dort noch auf Senden klicken.", "Your email app has opened. Please press send there."))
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
        return f'<a class="btn btn-primary quiz-cal" href="{E(url)}" target="_blank" rel="noopener">{D("Termin im Kalender wählen →", "Pick a time in the calendar →")}</a>'
    return f'<p class="quiz-hint">{D("Terminvorschläge bekommst du innerhalb von 24 Stunden.", "You’ll get suggested times within 24 hours.")}</p>'


def stripe_link():
    """Stripe-Zahlungslink für das Advanced Business Screening. Ohne Link erscheint nirgends ein Kaufbutton."""
    url = os.environ.get("STRIPE_SCREENING_URL", SITE.get("stripe_screening_url", "")).strip()
    if url and not re.fullmatch(r"https://buy\.stripe\.com/[A-Za-z0-9_]+", url):
        raise SystemExit("stripe_screening_url muss ein Link der Form https://buy.stripe.com/... sein")
    return url


def advanced_html(ort="kopf"):
    """Hinweis mit Button: ort 'kopf' (Startseite oben) oder 'mail' (E-Mail-Schritt im Check)."""
    if not stripe_link():
        return ""
    text = D("Tiefgehende Marktforschung, Strategien und die 3 wichtigsten Maßnahmen. Startet sofort, persönlich geprüft.",
             "In-depth market research, strategies and the 3 most important actions. Starts right away, checked by a person.")
    if ort == "mail":
        punkte = D(["Marktforschung und Strategien", "Die 3 wichtigsten Maßnahmen", "Startet sofort, persönlich geprüft"],
                   ["Market research and strategies", "The 3 most important actions", "Starts right away, checked by a person"])
        return (f'<div class="adv-band"><div class="adv-text"><p class="adv-marke">{D("Mehr Tiefe", "More depth")}</p>'
                f'<p class="adv-titel">Advanced Business Screening</p>'
                f'<ul>{"".join(f"<li>{E(x)}</li>" for x in punkte)}</ul></div>'
                f'<div class="adv-kauf"><p class="adv-preis"><b>{D("49 €", "€49")}</b><span>{D("einmalig, für Unternehmen und Selbstständige", "one-off, for businesses and the self-employed")}</span></p>'
                f'<button type="button" class="wc-btn" data-oeffnet="advanced" aria-haspopup="dialog">Get it</button></div></div>')
    return (f'<div class="advanced"><p><b>Advanced Business Screening · {D("49 €", "€49")}</b><span>{text}</span></p>'
            f'<button type="button" class="btn btn-gross btn-hell" data-oeffnet="advanced" aria-haspopup="dialog">Get it</button></div>')


def fragen_html():
    """Fragen vor dem Advanced Report aus lib/fragen.mjs: ein Bogen je Art des Geschäfts, der Browser zeigt den passenden.
    Ohne JavaScript bleiben sie verborgen und das Formular geht direkt. Logik: fragen() in src/assets/neu/bestellung.js"""
    import json, re
    m = re.search(r"export const FRAGEBOEGEN = (\{.*?^\});", (ROOT / "lib" / "fragen.mjs").read_text(encoding="utf-8"), re.S | re.M)
    if not m:
        raise SystemExit("fragen.mjs: FRAGEBOEGEN nicht gefunden")
    boegen = json.loads(m.group(1))
    name = f'<span data-name>{D("deine Website", "your website")}</span>'
    optionen = "".join(f'<option value="{typ}">{E(D(*b["name"]))}</option>' for typ, b in boegen.items())
    teile = []
    for typ, b in boegen.items():
        n = len(b["fragen"])
        seiten = []
        for i, f in enumerate(b["fragen"]):
            knoepfe = "".join(f'<button type="button" data-wahl="{j}" aria-pressed="false"><span class="fs-ziffer" aria-hidden="true">{j}</span><span>{E(D(*a))}</span></button>'
                              for j, a in enumerate(f["antworten"], 1))
            text = E(D(*f["frage"])).replace("{name}", name)
            feld = 'inputmode="numeric" maxlength="9" data-menge' if f.get("menge") else 'maxlength="160"'
            wahl = f'<div class="frage-wahl">{knoepfe}</div>'
            # Bei der Menge steht die genaue Zahl zuerst: Sie macht die Umsatzschätzung am genauesten
            eigen = (f'<label class="fs-eigen"><span>{D("Genaue Zahl eingeben, dann wird die Schätzung am besten", "Enter the exact number for the best estimate") if f.get("menge") else D("Oder schreib es selbst", "Or write it yourself")}</span>'
                     f'<input type="text" class="js-fs-text" autocomplete="off" placeholder="{E(D(*f["text"]))}" {feld}></label>')
            label = E(D(*f["frage"]).replace("{name}", D("deine Website", "your website")))
            seiten.append(f'<div class="frage" role="group" aria-label="{label}"{" hidden" if i else ""}>'
                          f'<p class="fs-nr"><span class="fs-vh">{D("Frage", "Question")} </span><b>{i + 1:02d}</b> / {n:02d}</p>'
                          f'<p class="frage-text" tabindex="-1">{text}</p>{eigen + wahl if f.get("menge") else wahl + eigen}</div>')
        teile.append(f'<div class="fs-bogen" data-typ="{typ}" hidden><ol class="fs-balken" aria-hidden="true">{"<li></li>" * n}</ol>{"".join(seiten)}</div>')
    return (f'<link rel="stylesheet" href="/assets/neu/fragen.css?v={asset_v("neu/fragen.css")}">'
            f'<div class="fs js-fragen" hidden><div class="fs-kopf"><p class="fs-marke js-fs-domain"></p>'
            f'<label class="fs-art"><span>{D("Art", "Type")}</span><select class="js-fs-typ" aria-label="{D("Art des Geschäfts", "Type of business")}">{optionen}</select></label></div>'
            f'<p class="fs-lade js-fs-lade" role="status"></p>{"".join(teile)}'
            f'<div class="frage-nav" hidden><button type="button" class="fs-link js-frage-zurueck" hidden><span aria-hidden="true">←</span> {D("Zurück", "Back")}</button>'
            f'<button type="button" class="fs-link js-frage-weiter">{D("Überspringen", "Skip")} <span aria-hidden="true">→</span></button></div></div>')


def bestellformular():
    """Bestellung des Advanced Screenings (Bestellfenster und /screening). Ablauf: Domain → passende Fragen → E-Mail und Zahlung.
    Logik: src/assets/neu/bestellung.js"""
    agb = f'<a href="{D("/agb.html", "/en/terms.html")}" target="_blank" rel="noopener">{D("AGB", "terms and conditions")}</a>'
    ds = f'<a href="{D("/datenschutz.html", "/en/privacy.html")}" target="_blank" rel="noopener">{D("Datenschutzerklärung", "privacy policy")}</a>'
    return f'''<form class="js-advanced" data-stripe="{E(stripe_link())}">
      <div class="fs-domain">
        <label class="feld"><span>{D("Domain deiner Website", "Your website’s domain")}</span><input type="text" name="Website" inputmode="url" autocomplete="url" autocapitalize="none" spellcheck="false" maxlength="300" placeholder="{D("dein-shop.de", "your-shop.com")}" required></label>
        <button type="button" class="fs-los js-domain-los" hidden>{D("Weiter", "Next")} <span aria-hidden="true">→</span></button>
      </div>
      {fragen_html()}
      <div class="js-bestellfelder"><p class="fs-fertig js-frage-fertig" hidden><span></span> <button type="button" class="fs-link js-frage-aendern">{D("Antworten ändern", "Change answers")}</button></p>
      <div class="felder">
        <label class="feld"><span>{D("E-Mail für den Report", "Email for the report")}</span><input type="email" name="Email" autocomplete="email" maxlength="254" placeholder="{D("name@firma.de", "name@company.com")}" required></label>
      </div>
      <label class="advanced-haken"><input type="checkbox" name="Bestaetigung" required><span>{D(f"Ich bestelle für mein Unternehmen oder meine selbstständige Tätigkeit, nicht als Verbraucher, und akzeptiere die {agb}.", f"I am ordering for my business or self-employed work, not as a consumer, and accept the {agb}.")}</span></label>
      <label class="advanced-haken"><input type="checkbox" name="Widerruf" required><span>{D("Ich stimme der sofortigen Ausführung zu und weiß, dass mein Widerrufsrecht mit Beginn der Ausführung erlischt.", "I agree to immediate performance and know that my right of withdrawal expires once performance begins.")}</span></label>
      <div class="schritt-nav"><button type="submit" class="btn btn-primary btn-gross btn-navy">{D("49 € bezahlen", "Pay €49")} <span aria-hidden="true">→</span></button></div>
      <p class="mini">{D(f"Du zahlst auf der sicheren Seite von Stripe. Erst dort bestellst du verbindlich. Mehr in der {ds}.", f"You pay on Stripe’s secure page. Your order only becomes binding there. More in the {ds}.")}</p></div>
    </form>'''


def advanced_dialog():
    url = stripe_link()
    if not url:
        return ""
    punkte = D(["Tiefgehende Marktforschung: Mitbewerber, Preise und Lücken im Markt",
                "Strategien für dein Wachstum, passend zu deiner Branche",
                "Die 3 wichtigsten Maßnahmen, mit Aufwand und erstem Schritt",
                "Startet sofort nach der Zahlung, persönlich geprüft, als PDF per E-Mail"],
               ["In-depth market research: competitors, prices and gaps in the market",
                "Growth strategies that fit your industry",
                "The 3 most important actions, with effort and first step",
                "Starts right after payment, checked by a person, as a PDF by email"])
    return f'''<dialog id="advanced" class="panel panel-projekt panel-funnel panel-advanced" aria-labelledby="advanced-titel">
  <div class="panel-in">
    <div class="panel-kopf">
      <h2 id="advanced-titel" class="panel-titel">Advanced Business Screening</h2>
      <button type="button" class="x" data-schliesst aria-label="{D("Schließen", "Close")}"><span aria-hidden="true">×</span></button>
    </div>
    <p class="advanced-preis"><b>{D("49 €", "€49")}</b> {D("einmalig, kein Abo", "one-off, no subscription")} <button type="button" class="wc-link js-advanced-beispiel">{D("Beispiel ansehen", "See a sample")}</button></p>
    <ul class="advanced-liste">{"".join(f"<li>{E(x)}</li>" for x in punkte)}</ul>
    {bestellformular()}
  </div>
</dialog>'''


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
    return (f'<section class="fn-section"><div class="wrap"><div class="fn-head"><div class="fn-eyebrow">{D("Stimmen", "Testimonials")}</div>'
            f'<h2>{D("Was Kund:innen sagen.", "What clients say.")}</h2></div><div class="fx-quotes">' + karten + '</div></div></section>')


def team_karten():
    out = []
    for t in SITE.get("team", []):
        out.append(f'<div class="fn-face reveal"><div class="fn-avatar">{_foto(t)}</div>'
                   f'<b>{E(t.get("name") or "[Name]")}</b><span>{E(D(t.get("stadt", ""), ROLLE_EN.get(t.get("stadt", ""), t.get("stadt", ""))))} · {E(D(t.get("rolle", ""), ROLLE_EN.get(t.get("rolle", ""), t.get("rolle", ""))))}</span></div>')
    return '<div class="fn-faces">' + "".join(out) + "</div>"


def team_personen():
    out = []
    for t in SITE.get("team", []):
        text = E(t.get("text_en") if SP == "en" and t.get("text_en") else t["text"]) if t.get("text") else (
            D("[2 bis 3 Sätze: Wer du bist, wie du zu E-Commerce gekommen bist und was du bei AICE machst.]",
              "[2 to 3 sentences: who you are, how you got into e-commerce and what you do at AICE.]")
            + '</p><p style="margin-top:12px"><span class="ph">' + D("Platzhalter: Text in site.json", "Placeholder: text in site.json") + '</span>')
        out.append(f'<div class="person reveal"><div class="photo">{_foto(t)}</div><div class="body">'
                   f'<h3>{E(t.get("name") or "[Name]")}</h3><div class="role">{E(D(t.get("rolle", ""), ROLLE_EN.get(t.get("rolle", ""), t.get("rolle", ""))))} · {E(D(t.get("stadt", ""), ROLLE_EN.get(t.get("stadt", ""), t.get("stadt", ""))))}</div>'
                   f'<p>{text}</p></div></div>')
    return '<div class="team">' + "".join(out) + "</div>"


def geschichte_html():
    g = (SITE.get("geschichte_en", "") if SP == "en" else "").strip() or SITE.get("geschichte", "").strip()
    if not g:
        return ("<p>[Eure Geschichte in zwei, drei Absätzen: wie ihr euch kennengelernt habt, welcher erste eigene Shop "
                "der Auslöser war und warum ihr daraus AICE gemacht habt. Eintragen in site.json.]</p>")
    return "".join(f"<p>{E(a.strip())}</p>" for a in re.split(r"\n\s*\n", g) if a.strip())


def impressum_html():
    """Angaben nach § 5 DDG. Optionale Felder erscheinen nur, wenn sie ausgefüllt sind."""
    i = SITE.get("impressum", {})
    v = lambda k, ph: E(i[k]) if i.get(k) else ph
    zeilen = [
        f'<h2>{D("Angaben gemäß § 5 DDG", "Information pursuant to § 5 DDG (German Digital Services Act)")}</h2>',
        f'<p><strong>{v("firma", "[Firmenname / Name]")}</strong><br>{v("strasse", "[Straße Nr.]")}<br>{v("plz_ort", "[PLZ Ort]")}<br>{D(v("land", "[Land]"), {"Deutschland": "Germany", "Österreich": "Austria"}.get(i.get("land", ""), v("land", "[Land]")))}</p>',
        f'<h2>{D("Kontakt", "Contact")}</h2>',
        '<p>' + D('E-Mail: ', 'Email: ')
        + (f'<a href="mailto:{E(SITE["email"])}">{E(SITE["email"])}</a>' if SITE.get("email") else "[E-Mail]")
        + (f'<br>{D("Telefon", "Phone")}: {E(SITE["telefon"])}' if SITE.get("telefon") else "")
        + "</p>",
    ]
    extra = []
    if i.get("w_idnr"):
        extra.append(f'{D("Wirtschafts-Identifikationsnummer", "Business identification number")}: {E(i["w_idnr"])}')
    if i.get("uid"):
        extra.append(f'{D("Umsatzsteuer-Identifikationsnummer", "VAT ID")}: {E(i["uid"])}')
    if i.get("unternehmensgegenstand"):
        extra.append(f'{D("Unternehmensgegenstand", "Business purpose")}: {E(i["unternehmensgegenstand"])}')
    if i.get("firmenbuch"):
        extra.append(f'Register: {E(i["firmenbuch"])}')
    if i.get("gewerbebehoerde"):
        extra.append(f'{D("Zuständige Behörde", "Competent authority")}: {E(i["gewerbebehoerde"])}')
    if extra:
        zeilen.append("<p>" + "<br>".join(extra) + "</p>")
    zeilen.append(f'<h2>{D("Verantwortlich für den Inhalt", "Responsible for content")}</h2><p>{v("verantwortlich", "[Name]")}</p>')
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
        for t, links in footer_liste())
    return f'''<footer class="fuss fuss-gross"><div class="wrap">
<div class="fuss-oben">
  <div class="fuss-marke"><a href="{L("/")}"><img src="/assets/neu/img/wortmarke-weiss.png" width="100" height="28" alt="{T("startseite")}" loading="lazy"></a>
  <p>{T("fuss_text")}</p></div>
  <nav class="fuss-spalten" aria-label="{T("alle_seiten")}">{spalten}</nav>
</div>
<div class="fuss-unten"><span>© {date.today().year} AICE · {T("orte")}{kontakt_zeile()}</span><span><a href="{L("/impressum.html")}">{T("impressum")}</a> · <a href="{L("/datenschutz.html")}">{T("datenschutz")}</a> · <a href="{L("/agb.html")}">{T("agb")}</a>{consent_link()}</span></div>
</div></footer>'''


def google_ads_tag():
    """Google-Ads-Kennung aus site.json. Leer: kein Tag, kein Banner, kein Link im Footer."""
    tag = SITE.get("google_ads_tag", "").strip()
    if tag and not re.fullmatch(r"AW-\d+", tag):
        raise SystemExit("google_ads_tag muss die Form AW-123456789 haben")
    return tag


def google_ads_labels():
    """Conversion-Labels aus site.json. Leer: das Ereignis wird nicht gesendet.
    Form AW-123456789/Kurzform; das Tag muss zum google_ads_tag passen."""
    tag = google_ads_tag()
    labels = {}
    for feld in ("kauf", "klick_check", "klick_kontakt"):
        wert = SITE.get("google_ads_label_" + feld, "").strip()
        if not wert:
            continue
        if not tag:
            raise SystemExit(f"google_ads_label_{feld} gesetzt, aber kein google_ads_tag")
        if not re.fullmatch(r"AW-\d+/[A-Za-z0-9_-]+", wert):
            raise SystemExit(f"google_ads_label_{feld} muss die Form AW-123456789/AbC-d_ef haben")
        if not wert.startswith(tag + "/"):
            raise SystemExit(f"google_ads_label_{feld} gehoert nicht zum Tag {tag}")
        labels[feld] = wert
    return labels


def consent_head():
    """Consent Mode v2: Standardwerte vor jedem anderen Skript. Das Tag selbst lädt erst assets/consent.js nach der Einwilligung."""
    if not google_ads_tag():
        return ""
    labels = google_ads_labels()
    label_js = ("window.AICE_ADS_LABELS=" + json.dumps(labels, ensure_ascii=False, sort_keys=True) + ";") if labels else ""
    return ("<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}"
            "gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});"
            f"window.AICE_ADS='{google_ads_tag()}';{label_js}</script>\n"
            f'<script defer src="/assets/neu/ads-events.js?v={asset_v("neu/ads-events.js")}"></script>\n'
            f'<link rel="stylesheet" href="/assets/consent.css?v={asset_v("consent.css")}">\n')


def consent_link():
    return f' · <button type="button" class="consent-link js-consent">{T("cookies")}</button>' if google_ads_tag() else ""


def hreflang_html(p):
    andere = gegenstueck(p)
    if not andere or p.get("noindex") == "yes":
        return ""
    de, en = (p["url_path"], andere) if p["lang"] == "de" else (andere, p["url_path"])
    return (f'<link rel="alternate" hreflang="de" href="{SITE_URL + de}">\n'
            f'<link rel="alternate" hreflang="en" href="{SITE_URL + en}">\n'
            f'<link rel="alternate" hreflang="x-default" href="{SITE_URL + de}">')


def render(p, pages, partials_je):
    global SP
    SP = p["lang"]
    partials = partials_je[SP]
    body = p["body"]
    body = body.replace("{{crumbs}}", crumbs_html(p))
    for name, part in partials.items():
        body = body.replace("{{" + name + "}}", part)
    body = body.replace("{{cta}}", cta_html())
    body = (body.replace("{{kalender}}", kalender_html())
                .replace("{{team_karten}}", team_karten())
                .replace("{{team_personen}}", team_personen())
                .replace("{{geschichte}}", geschichte_html())
                .replace("{{impressum}}", impressum_html())
                .replace("{{kalender_button}}", kalender_button())
                .replace("{{plaetze}}", plaetze_html())
                .replace("{{advanced}}", advanced_html())
                .replace("{{advanced_mail}}", advanced_html("mail"))
                .replace("{{advanced_dialog}}", advanced_dialog())
                .replace("{{bestellformular}}", bestellformular())
                .replace("{{bestellung_js}}", f'<script src="/assets/neu/bestellung.js?v={asset_v("neu/bestellung.js")}" defer></script>')
                .replace("{{stimmen}}", stimmen_html())
                .replace("{{logo}}", LOGO))
    if "{{ratgeber_liste}}" in body:
        body = body.replace("{{ratgeber_liste}}", ratgeber_liste(pages))
    body = body.replace("{{blog_liste}}", blog_liste(pages)).replace("{{neu_im_blog}}", neu_im_blog(pages))
    neu_look = p.get("style") == "neu"
    wahl = sprachwahl_html(p)
    if neu_look:
        body = body.replace('<div class="kopf-aktionen">', '<div class="kopf-aktionen">' + sprachwahl_kopf_html(p), 1)
        body = formular_ziel(body)
        body = (body.replace("{{kontakt_email}}", kontakt_email_html())
                    .replace("{{kontakt_telefon}}", kontakt_telefon_html())
                    .replace("{{blog_posts_neu}}", blog_posts_neu(pages)))
    body += passend_block(p, pages)
    if p.get("cta", "yes") != "no" and "cta-band" not in body:
        body += "\n" + cta_html()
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
        '<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;600;700;800;900&family=Instrument+Serif:ital@0;1&display=swap" rel="stylesheet">\n'
        f'<link rel="stylesheet" href="/assets/neu/neu.css?v={asset_v("neu/neu.css")}">\n'
        f'<link rel="stylesheet" href="/assets/neu/report-swiss.css?v={asset_v("neu/report-swiss.css")}">\n'
        f'<link rel="stylesheet" href="/assets/neu/report-kurz.css?v={asset_v("neu/report-kurz.css")}">\n'
        f'<link rel="stylesheet" href="/assets/neu/report-slides.css?v={asset_v("neu/report-slides.css")}">')
    alt_scripts = f'<script src="/assets/main.js?v={asset_v("main.js")}" defer></script>'
    neu_scripts = "\n".join(
        f'<script src="/assets/neu/{n}?v={asset_v("neu/" + n)}" defer></script>' for n in ("demo-report.js", "laien.js", "report-swiss.js", "report-kurz.js", "report-slides.js", "report.js", "neu.js", "bestellung.js", "check.js"))
    consent_script = f'<script src="/assets/consent.js?v={asset_v("consent.js")}" defer></script>\n' if google_ads_tag() else ""
    return f'''<!DOCTYPE html>
<html lang="{p["lang"]}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
{consent_head()}<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="robots" content="{robots}">
<link rel="canonical" href="{canonical(p)}">
<meta property="og:type" content="{og_type}">
<meta property="og:locale" content="{"en_GB" if p["lang"] == "en" else "de_AT"}">
{hreflang_html(p)}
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
<a class="skip" href="#inhalt">{T("skip")}</a>
{partials["consent"] if google_ads_tag() else ""}{"" if p.get("header") == "none" else nav_html(p.get("nav", ""), p.get("header") == "minimal", wahl)}
<main id="inhalt">
{body}
</main>
{fuss_neu_html() if neu_look else footer_html()}
{neu_scripts if neu_look else alt_scripts}
{consent_script}</body>
</html>
'''


ADS_EVENTS_JS = """/* Google Ads: Klick- und Kauf-Conversions, die nicht schon in den Formularen stecken.
   Feuert nur nach Einwilligung ("Alle akzeptieren"); die Labels schreibt build.py aus site.json als window.AICE_ADS_LABELS.
   Gesendet wird über window.aiceConversion aus assets/consent.js - dieselbe Stelle wie bei den bestehenden Conversions. */
(function () {
  'use strict';
  var L = window.AICE_ADS_LABELS || {};

  function erlaubt() { try { return localStorage.getItem('aice-consent-v1') === 'alle'; } catch (e) { return false; } }
  function zaehle(ziel) { if (ziel && window.aiceConversion && erlaubt()) window.aiceConversion(ziel); }

  /* 1) Klick auf "Website prüfen" - der Start des Website-Checks */
  document.addEventListener('click', function (e) {
    if (e.target.closest('.js-wc-start-btn')) zaehle(L.klick_check);
  }, true);

  /* 2) Klick auf einen Link zum Kontaktformular (die Übergabe des Formulars zählt weiter separat) */
  document.addEventListener('click', function (e) {
    if (e.target.closest('a[href$="kontakt.html"]')) zaehle(L.klick_kontakt);
  }, true);

  /* 3) Kauf auf /check-danke: erst wenn der Server die Stripe-Session kennt, einmal je Session */
  var status = document.querySelector('.js-bestellstatus');
  var id = '';
  try { id = new URLSearchParams(location.search).get('session_id') || ''; } catch (e) { id = ''; }
  if (status && L.kauf && /^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) {
    var merker = 'aice-kauf-' + id, schon = false;
    try { schon = !!sessionStorage.getItem(merker); } catch (e) { /* gesperrter Speicher: dann zählt jeder Aufruf einmal */ }
    if (!schon) {
      fetch('/api/stripe/status?session_id=' + encodeURIComponent(id), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || !d.status) return;
          zaehle(L.kauf);
          try { sessionStorage.setItem(merker, '1'); } catch (e) { /* siehe oben */ }
        })
        .catch(function () { /* nächster Seitenaufruf versucht es erneut */ });
    }
  }
})();
"""


def erzeuge_ads_events():
    """Schreibt assets/neu/ads-events.js (Google Ads: Klick- und Kauf-Conversions) aus dem Code oben.
    Liegt hier, damit die Datei nicht von Hand gepflegt werden muss; build.py bindet sie im Kopf ein."""
    ziel = SRC / "assets" / "neu" / "ads-events.js"
    if not ziel.exists() or ziel.read_text(encoding="utf-8") != ADS_EVENTS_JS:
        ziel.write_text(ADS_EVENTS_JS, encoding="utf-8")


def main():
    erzeuge_ads_events()
    erzeuge_laien()
    erzeuge_kurz()
    erzeuge_swiss()
    erzeuge_slides()
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(SRC / "assets", DIST / "assets")
    statisch = SRC / "static"
    if statisch.exists():
        for f in statisch.iterdir():
            if f.is_file():
                shutil.copy2(f, DIST / f.name)
            elif f.is_dir():
                shutil.copytree(f, DIST / f.name)  # z. B. static/app/ (AICE Monitor)
    global SP
    partials = {}
    for sp in ("de", "en"):
        SP = sp
        ordner = SRC / "partials" / ("en" if sp == "en" else "")
        de_parts = {f.stem: f for f in (SRC / "partials").glob("*.html")}
        partials[sp] = {name: formular_ziel(((ordner / f.name) if (ordner / f.name).exists() else f).read_text(encoding="utf-8"))
                        for name, f in de_parts.items()}
    pages = [parse_page(f) for f in sorted((SRC / "pages").rglob("*.html"))]

    warnings = []
    for p in pages:
        out = DIST / p["rel"]
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(vorlagen_version(render(p, pages, partials)), encoding="utf-8")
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
    for sp in ("de", "en"):
        SP = sp
        for _, links in footer_liste():
            for _, href in links:
                if href not in known:
                    warnings.append(f"Toter Footer-Link ({sp}): {href}")
    fehlend_en = [de for de, en in SPRACHEN.items() if en not in known]
    if fehlend_en:
        warnings.append(f"{len(fehlend_en)} englische Seiten fehlen noch (Sprachumschalter führt dort zur englischen Startseite)")

    # Cloudflare Pages: Weiterleitungen und Header (Netlify nutzt netlify.toml)
    (DIST / "_redirects").write_text("/umsatz-sprint.html /entwicklung.html 301\n"
        "/ki-workshop /ki-sparring 301\n/ki-workshop.html /ki-sparring 301\n"
        "/en/ai-workshop /en/ai-sparring 301\n/en/ai-workshop.html /en/ai-sparring 301\n", encoding="utf-8")
    (DIST / "_headers").write_text(
        "/*\n  X-Frame-Options: DENY\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n"
        "/assets/*\n  Cache-Control: public, max-age=604800\n"
        # Skripte und Stile kurz halten: Direkt nach einem Deploy kann Cloudflare unter der neuen ?v=-Adresse noch die alte Datei liefern
        "/assets/neu/*\n  ! Cache-Control\n  Cache-Control: public, max-age=600\n", encoding="utf-8")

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
