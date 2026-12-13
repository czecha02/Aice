/* Automatisch erzeugt von tests/make_demo_report.py – Beispielreport, kein Live-Scan. */
window.AICE_BEISPIEL = {
 "lauf": "beispiel",
 "fertig": true,
 "beispiel": true,
 "checks": [
  {
   "rolle": "haupt",
   "eingabe": "beispiel-shop.example",
   "stage": "fertig",
   "report": {
    "version": 1,
    "id": "beispielhaupt",
    "art": "beispiel",
    "erstellt": "2026-12-13T10:00:00+01:00",
    "eingabe": "beispiel-shop.example",
    "final_url": "http://beispiel-shop.example/",
    "domain": "beispiel-shop.example",
    "http_status": 200,
    "weiterleitungen": [],
    "bytes": 1298,
    "status": "vollstaendig",
    "kurzbefund": "12 von 23 geprüften Punkten sind erfüllt. 11 brauchen Aufmerksamkeit, zuerst: HTTPS-Endziel.",
    "kategorien": [
     {
      "key": "inhalte",
      "titel": "Inhalte & Antworten",
      "erfuellt": 1,
      "geprueft": 5,
      "befunde": [
       {
        "id": "textumfang",
        "titel": "Lesbarer Text im HTML",
        "status": "hinweis",
        "beobachtung": "Etwa 87 Wörter lesbarer Text im ausgelieferten HTML.",
        "beleg": "87 Wörter (ohne Skripte, Stile, Head)",
        "quelle": "Textknoten im HTML, ohne Ausführung von JavaScript",
        "naechster_schritt": "Angebot, Zielgruppe und häufige Fragen als Text auf die Seite bringen.",
        "grund": "Inhalte, die erst per JavaScript erscheinen, sehen manche Suchsysteme und KI-Crawler nicht. JavaScript wurde nicht ausgeführt.",
        "prio": 48
       },
       {
        "id": "anbieter",
        "titel": "Anbieter maschinenlesbar",
        "status": "hinweis",
        "beobachtung": "Kein Anbietername in strukturierten Daten oder og:site_name gefunden.",
        "beleg": "0 Organization/Store-Angaben, kein og:site_name",
        "quelle": "JSON-LD (Organization/Store/WebSite) bzw. og:site_name",
        "naechster_schritt": "Organization- oder Store-Angabe mit Name, Adresse und Logo ergänzen.",
        "grund": "So lässt sich eindeutig zuordnen, wer hinter dem Angebot steht.",
        "prio": 52
       },
       {
        "id": "ueberschriften",
        "titel": "Gliederung durch Überschriften",
        "status": "hinweis",
        "beobachtung": "3 Überschriften, davon 1 H2; 1 Sprung/Sprünge in der Hierarchie (z. B. H1 → H3).",
        "beleg": "H1 › H3 › H2",
        "quelle": "<h1>–<h6> in Dokumentreihenfolge",
        "naechster_schritt": "Abschnitte mit H2/H3 in fortlaufender Ebene gliedern.",
        "grund": "Klare Abschnitte machen Inhalte für Menschen und KI-Assistenten leichter zitierbar.",
        "prio": 58
       },
       {
        "id": "ki_crawler",
        "titel": "robots.txt für KI-Crawler",
        "status": "hinweis",
        "beobachtung": "5 von 6 geprüften KI-Crawlern dürfen diese Adresse abrufen. Gesperrt: GPTBot.",
        "beleg": "GPTBot: gesperrt, OAI-SearchBot: erlaubt, ChatGPT-User: erlaubt, PerplexityBot: erlaubt, ClaudeBot: erlaubt, Google-Extended: erlaubt",
        "quelle": "http://beispiel-shop.example/robots.txt",
        "naechster_schritt": "Entscheiden, ob die Sperre gewollt ist. Für Sichtbarkeit in KI-Suchen die Such-Crawler zulassen.",
        "grund": "Nur die Regeln in robots.txt sind geprüft, nicht ob KI-Dienste die Seite tatsächlich verwenden.",
        "prio": 65
       },
       {
        "id": "angebot",
        "titel": "Thema und Angebot erkennbar",
        "status": "manuell",
        "beobachtung": "Automatisch nicht bewertbar. Titel, H1 und Beschreibung zum Gegenlesen:",
        "beleg": "Titel: „Beispiel-Shop – Naturkosmetik“ · H1: „Naturkosmetik, die zu dir passt“ · Beschreibung: „–“",
        "quelle": "<title>, <h1>, Meta-Description",
        "naechster_schritt": "Prüfen: Nennen diese drei Stellen konkret, was angeboten wird, für wen und wo?",
        "grund": "Je klarer diese Stellen sind, desto eher können Menschen und KI-Assistenten das Angebot zuordnen. Ob KI-Dienste die Seite tatsächlich nennen, misst dieser Check nicht.",
        "prio": 70
       },
       {
        "id": "h1",
        "titel": "Hauptüberschrift (H1)",
        "status": "ok",
        "beobachtung": "Genau eine H1 vorhanden.",
        "beleg": "„Naturkosmetik, die zu dir passt“",
        "quelle": "<h1> im HTML",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "",
        "prio": 30
       }
      ]
     },
     {
      "key": "technik",
      "titel": "Technik & Struktur",
      "erfuellt": 6,
      "geprueft": 9,
      "befunde": [
       {
        "id": "https",
        "titel": "HTTPS-Endziel",
        "status": "fehlt",
        "beobachtung": "Die Endadresse wird ohne HTTPS ausgeliefert.",
        "beleg": "http://beispiel-shop.example/",
        "quelle": "Endadresse nach Weiterleitungen",
        "naechster_schritt": "HTTPS-Zertifikat aktivieren und http dauerhaft auf https weiterleiten.",
        "grund": "Browser warnen bei Seiten ohne HTTPS; Formulare und Vertrauen leiden.",
        "prio": 10
       },
       {
        "id": "description",
        "titel": "Meta-Description",
        "status": "fehlt",
        "beobachtung": "Keine Meta-Description gefunden.",
        "beleg": "0 von 1 erwarteten Angaben",
        "quelle": "<meta name=\"description\">",
        "naechster_schritt": "Kurzbeschreibung (ca. 120–160 Zeichen) mit Angebot und Nutzen ergänzen.",
        "grund": "Ohne Beschreibung wählen Suchmaschinen selbst einen Textausschnitt.",
        "prio": 20
       },
       {
        "id": "strukturdaten",
        "titel": "Strukturierte Daten",
        "status": "hinweis",
        "beobachtung": "Keine strukturierten Daten gefunden.",
        "beleg": "0 JSON-LD-Blöcke, 0 Microdata-Angaben",
        "quelle": "script type=\"application/ld+json\", itemtype",
        "naechster_schritt": "Organization bzw. Store und passende Seitentypen als JSON-LD ergänzen.",
        "grund": "Strukturierte Daten beschreiben Anbieter, Produkte und Artikel maschinenlesbar.",
        "prio": 50
       },
       {
        "id": "noindex",
        "titel": "Indexierungs-Signal (noindex)",
        "status": "ok",
        "beobachtung": "Kein noindex in Meta-Tag oder Header gefunden.",
        "beleg": "robots-Meta: keine; X-Robots-Tag: keiner",
        "quelle": "<meta name=\"robots\"> und HTTP-Header",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "noindex hält Seiten aus Suchergebnissen fern. Ob die Seite tatsächlich bei Google ist, misst dieser Check nicht.",
        "prio": 1
       },
       {
        "id": "robots_txt",
        "titel": "robots.txt für Suchmaschinen",
        "status": "ok",
        "beobachtung": "Googlebot darf diese Adresse laut robots.txt abrufen.",
        "beleg": "4 Regelzeilen in http://beispiel-shop.example/robots.txt",
        "quelle": "http://beispiel-shop.example/robots.txt",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "robots.txt steuert, welche Bereiche Suchmaschinen abrufen dürfen.",
        "prio": 5
       },
       {
        "id": "viewport",
        "titel": "Viewport für Mobilgeräte",
        "status": "ok",
        "beobachtung": "Viewport-Meta mit width=device-width vorhanden.",
        "beleg": "width=device-width, initial-scale=1",
        "quelle": "<meta name=\"viewport\">",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Ohne Viewport wird die Seite auf dem Handy verkleinert dargestellt. Ladezeit wurde nicht gemessen.",
        "prio": 25
       },
       {
        "id": "canonical",
        "titel": "Canonical",
        "status": "ok",
        "beobachtung": "Canonical zeigt auf diese Adresse.",
        "beleg": "http://beispiel-shop.example/",
        "quelle": "<link rel=\"canonical\">",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Ein abweichender Canonical bittet Suchmaschinen, eine andere Seite zu bevorzugen.",
        "prio": 35
       },
       {
        "id": "titel",
        "titel": "Seitentitel",
        "status": "ok",
        "beobachtung": "Titel vorhanden (29 Zeichen).",
        "beleg": "„Beispiel-Shop – Naturkosmetik“",
        "quelle": "<title> im HTML",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Zu kurze oder sehr lange Titel werden in Suchergebnissen oft gekürzt oder ersetzt.",
        "prio": 40
       },
       {
        "id": "navigation",
        "titel": "Navigation",
        "status": "ok",
        "beobachtung": "1 <nav>-Bereich(e) mit zusammen 4 Links.",
        "beleg": "4 Links in <nav>, 6 Links insgesamt",
        "quelle": "<nav> und <a> im HTML",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Eine erkennbare Navigation hilft Menschen, Screenreadern und Suchmaschinen, wichtige Seiten zu finden.",
        "prio": 60
       }
      ]
     },
     {
      "key": "barrierearm",
      "titel": "Barrierearme Grundlagen",
      "erfuellt": 3,
      "geprueft": 5,
      "befunde": [
       {
        "id": "alt",
        "titel": "Alternativtexte für Bilder",
        "status": "fehlt",
        "beobachtung": "2 von 4 Bildern ohne alt-Attribut. 1 von 4 mit leerem alt (bei rein dekorativen Bildern korrekt, keine Fehlwertung).",
        "beleg": "1 mit Text, 1 leer, 2 fehlend",
        "quelle": "<img alt> im HTML",
        "naechster_schritt": "Für inhaltliche Bilder (z. B. Produkte) kurze Beschreibungen ergänzen; dekorative Bilder mit alt=\"\" markieren.",
        "grund": "Screenreader und Bildersuche brauchen Alternativtexte für inhaltliche Bilder.",
        "prio": 28
       },
       {
        "id": "linktexte",
        "titel": "Links mit erkennbarem Text",
        "status": "hinweis",
        "beobachtung": "1 von 6 Links ohne erkennbaren Text (kein Text, kein aria-label, kein Bild-Alt).",
        "beleg": "/warenkorb",
        "quelle": "<a> im HTML",
        "naechster_schritt": "Icon-Links mit aria-label oder sichtbarem Text versehen.",
        "grund": "Links ohne Text werden von Screenreadern nur als „Link“ vorgelesen.",
        "prio": 46
       },
       {
        "id": "sprache",
        "titel": "Sprache der Seite",
        "status": "ok",
        "beobachtung": "Sprache ist mit lang=\"de\" angegeben.",
        "beleg": "lang=\"de\"",
        "quelle": "<html lang>",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Screenreader wählen damit die richtige Aussprache.",
        "prio": 32
       },
       {
        "id": "zoom",
        "titel": "Zoomen erlaubt",
        "status": "ok",
        "beobachtung": "Viewport erlaubt das Zoomen.",
        "beleg": "width=device-width, initial-scale=1",
        "quelle": "<meta name=\"viewport\">",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Menschen mit Sehschwäche müssen auf dem Handy vergrößern können.",
        "prio": 34
       },
       {
        "id": "landmarks",
        "titel": "Seitenbereiche (main/nav)",
        "status": "ok",
        "beobachtung": "<main>: ja, <nav>: 1.",
        "beleg": "main 1 von 1, nav 1 von 1",
        "quelle": "<main>, <nav>, role=main",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Seitenbereiche erlauben Screenreadern das Springen zum Inhalt.",
        "prio": 64
       }
      ]
     },
     {
      "key": "vertrauen",
      "titel": "Sichtbarkeit & Vertrauen",
      "erfuellt": 2,
      "geprueft": 4,
      "befunde": [
       {
        "id": "datenschutz",
        "titel": "Datenschutz verlinkt",
        "status": "hinweis",
        "beobachtung": "Kein passender Link im HTML gefunden.",
        "beleg": "0 von 6 Links passen",
        "quelle": "Linktexte und Ziele im HTML",
        "naechster_schritt": "Datenschutzerklärung von jeder Seite aus verlinken.",
        "grund": "Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.",
        "prio": 44
       },
       {
        "id": "vorschau",
        "titel": "Vorschau beim Teilen (Open Graph)",
        "status": "hinweis",
        "beobachtung": "og:title und/oder og:image fehlen.",
        "beleg": "og:title: ja, og:image: nein",
        "quelle": "<meta property=\"og:*\">",
        "naechster_schritt": "og:title, og:description und og:image ergänzen.",
        "grund": "Bestimmt, wie Links in Messengern und sozialen Netzwerken aussehen.",
        "prio": 66
       },
       {
        "id": "impressum",
        "titel": "Impressum verlinkt",
        "status": "ok",
        "beobachtung": "Link gefunden.",
        "beleg": "„Impressum“ → /impressum",
        "quelle": "Linktexte und Ziele im HTML",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.",
        "prio": 44
       },
       {
        "id": "kontakt",
        "titel": "Kontaktweg erkennbar",
        "status": "ok",
        "beobachtung": "Link gefunden.",
        "beleg": "„Kontakt“ → /kontakt",
        "quelle": "Linktexte und Ziele im HTML",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.",
        "prio": 44
       }
      ]
     }
    ],
    "prioritaeten": [
     {
      "id": "https",
      "titel": "HTTPS-Endziel",
      "status": "fehlt",
      "kategorie": "Technik & Struktur",
      "grund": "Browser warnen bei Seiten ohne HTTPS; Formulare und Vertrauen leiden.",
      "naechster_schritt": "HTTPS-Zertifikat aktivieren und http dauerhaft auf https weiterleiten.",
      "prio": 10,
      "rang": 1
     },
     {
      "id": "description",
      "titel": "Meta-Description",
      "status": "fehlt",
      "kategorie": "Technik & Struktur",
      "grund": "Ohne Beschreibung wählen Suchmaschinen selbst einen Textausschnitt.",
      "naechster_schritt": "Kurzbeschreibung (ca. 120–160 Zeichen) mit Angebot und Nutzen ergänzen.",
      "prio": 20,
      "rang": 2
     },
     {
      "id": "alt",
      "titel": "Alternativtexte für Bilder",
      "status": "fehlt",
      "kategorie": "Barrierearme Grundlagen",
      "grund": "Screenreader und Bildersuche brauchen Alternativtexte für inhaltliche Bilder.",
      "naechster_schritt": "Für inhaltliche Bilder (z. B. Produkte) kurze Beschreibungen ergänzen; dekorative Bilder mit alt=\"\" markieren.",
      "prio": 28,
      "rang": 3
     },
     {
      "id": "datenschutz",
      "titel": "Datenschutz verlinkt",
      "status": "hinweis",
      "kategorie": "Sichtbarkeit & Vertrauen",
      "grund": "Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.",
      "naechster_schritt": "Datenschutzerklärung von jeder Seite aus verlinken.",
      "prio": 44,
      "rang": 4
     },
     {
      "id": "linktexte",
      "titel": "Links mit erkennbarem Text",
      "status": "hinweis",
      "kategorie": "Barrierearme Grundlagen",
      "grund": "Links ohne Text werden von Screenreadern nur als „Link“ vorgelesen.",
      "naechster_schritt": "Icon-Links mit aria-label oder sichtbarem Text versehen.",
      "prio": 46,
      "rang": 5
     },
     {
      "id": "textumfang",
      "titel": "Lesbarer Text im HTML",
      "status": "hinweis",
      "kategorie": "Inhalte & Antworten",
      "grund": "Inhalte, die erst per JavaScript erscheinen, sehen manche Suchsysteme und KI-Crawler nicht. JavaScript wurde nicht ausgeführt.",
      "naechster_schritt": "Angebot, Zielgruppe und häufige Fragen als Text auf die Seite bringen.",
      "prio": 48,
      "rang": 6
     },
     {
      "id": "strukturdaten",
      "titel": "Strukturierte Daten",
      "status": "hinweis",
      "kategorie": "Technik & Struktur",
      "grund": "Strukturierte Daten beschreiben Anbieter, Produkte und Artikel maschinenlesbar.",
      "naechster_schritt": "Organization bzw. Store und passende Seitentypen als JSON-LD ergänzen.",
      "prio": 50,
      "rang": 7
     },
     {
      "id": "anbieter",
      "titel": "Anbieter maschinenlesbar",
      "status": "hinweis",
      "kategorie": "Inhalte & Antworten",
      "grund": "So lässt sich eindeutig zuordnen, wer hinter dem Angebot steht.",
      "naechster_schritt": "Organization- oder Store-Angabe mit Name, Adresse und Logo ergänzen.",
      "prio": 52,
      "rang": 8
     }
    ],
    "vergleich": {
     "erreichbar": {
      "wert": "ja",
      "status": "ok"
     },
     "https": {
      "wert": "nein",
      "status": "fehlt"
     },
     "titel": {
      "wert": "Beispiel-Shop – Naturkosmetik",
      "status": "ok"
     },
     "description": {
      "wert": "–",
      "status": "fehlt"
     },
     "canonical": {
      "wert": "http://beispiel-shop.example/",
      "status": "ok"
     },
     "noindex": {
      "wert": "nein",
      "status": "ok"
     },
     "h1": {
      "wert": "1 („Naturkosmetik, die zu dir passt“)",
      "status": "ok"
     },
     "viewport": {
      "wert": "ja",
      "status": "ok"
     },
     "sprache": {
      "wert": "de",
      "status": "ok"
     },
     "strukturdaten": {
      "wert": "keine",
      "status": "hinweis"
     },
     "alt": {
      "wert": "2 von 4 ohne alt",
      "status": "fehlt"
     }
    },
    "nicht_gemessen": [
     {
      "titel": "Google-Indexierung und Ranking",
      "grund": "Aus einem HTML-Abruf nicht ableitbar; dafür braucht es die Google Search Console."
     },
     {
      "titel": "Antworten von KI-Diensten",
      "grund": "Nicht abgefragt. Geprüft sind nur Signale im HTML und in robots.txt."
     },
     {
      "titel": "Ladezeit und Core Web Vitals",
      "grund": "Nicht gemessen; dafür wäre ein getrennter Test mit definierten Bedingungen nötig."
     },
     {
      "titel": "Vollständige Barrierefreiheit",
      "grund": "Kontrast, Tastaturbedienung und Screenreader-Verhalten sind nicht geprüft."
     },
     {
      "titel": "Unterseiten",
      "grund": "Geprüft wurde nur die eingegebene Seite, kein Crawling."
     },
     {
      "titel": "Inhalte aus JavaScript",
      "grund": "Skripte der Seite werden nicht ausgeführt."
     }
    ],
    "methode": "Ein GET-Abruf der eingegebenen Seite (max. 4 Weiterleitungen, 2 MB, 15 s) und ein Abruf von robots.txt desselben Hosts. Auswertung des ausgelieferten HTML ohne Ausführung von Skripten. Kennzahl je Kategorie: erfüllte von geprüften Punkten; „manuell prüfen“, „nicht geprüft“ und „nicht anwendbar“ zählen nicht mit. Keine SEO-Punktzahl.",
    "robots": {
     "url": "http://beispiel-shop.example/robots.txt",
     "geprueft": true,
     "beleg": "4 Regelzeilen in http://beispiel-shop.example/robots.txt"
    },
    "validierte_url": "http://beispiel-shop.example/"
   }
  },
  {
   "rolle": "vergleich1",
   "eingabe": "vergleich-a.example",
   "stage": "fertig",
   "report": {
    "version": 1,
    "id": "beispielvergleich1",
    "art": "beispiel",
    "erstellt": "2026-12-13T10:00:00+01:00",
    "eingabe": "vergleich-a.example",
    "final_url": "http://vergleich-a.example/",
    "domain": "vergleich-a.example",
    "http_status": 200,
    "weiterleitungen": [],
    "bytes": 476,
    "status": "vollstaendig",
    "kurzbefund": "11 von 22 geprüften Punkten sind erfüllt. 11 brauchen Aufmerksamkeit, zuerst: HTTPS-Endziel.",
    "kategorien": [
     {
      "key": "inhalte",
      "titel": "Inhalte & Antworten",
      "erfuellt": 1,
      "geprueft": 5,
      "befunde": [
       {
        "id": "textumfang",
        "titel": "Lesbarer Text im HTML",
        "status": "hinweis",
        "beobachtung": "Etwa 6 Wörter lesbarer Text im ausgelieferten HTML.",
        "beleg": "6 Wörter (ohne Skripte, Stile, Head)",
        "quelle": "Textknoten im HTML, ohne Ausführung von JavaScript",
        "naechster_schritt": "Angebot, Zielgruppe und häufige Fragen als Text auf die Seite bringen.",
        "grund": "Inhalte, die erst per JavaScript erscheinen, sehen manche Suchsysteme und KI-Crawler nicht. JavaScript wurde nicht ausgeführt.",
        "prio": 48
       },
       {
        "id": "anbieter",
        "titel": "Anbieter maschinenlesbar",
        "status": "hinweis",
        "beobachtung": "Kein Anbietername in strukturierten Daten oder og:site_name gefunden.",
        "beleg": "0 Organization/Store-Angaben, kein og:site_name",
        "quelle": "JSON-LD (Organization/Store/WebSite) bzw. og:site_name",
        "naechster_schritt": "Organization- oder Store-Angabe mit Name, Adresse und Logo ergänzen.",
        "grund": "So lässt sich eindeutig zuordnen, wer hinter dem Angebot steht.",
        "prio": 52
       },
       {
        "id": "ueberschriften",
        "titel": "Gliederung durch Überschriften",
        "status": "hinweis",
        "beobachtung": "1 Überschriften, davon 0 H2; 0 Sprung/Sprünge in der Hierarchie (z. B. H1 → H3).",
        "beleg": "H1",
        "quelle": "<h1>–<h6> in Dokumentreihenfolge",
        "naechster_schritt": "Abschnitte mit H2/H3 in fortlaufender Ebene gliedern.",
        "grund": "Klare Abschnitte machen Inhalte für Menschen und KI-Assistenten leichter zitierbar.",
        "prio": 58
       },
       {
        "id": "ki_crawler",
        "titel": "robots.txt für KI-Crawler",
        "status": "hinweis",
        "beobachtung": "5 von 6 geprüften KI-Crawlern dürfen diese Adresse abrufen. Gesperrt: GPTBot.",
        "beleg": "GPTBot: gesperrt, OAI-SearchBot: erlaubt, ChatGPT-User: erlaubt, PerplexityBot: erlaubt, ClaudeBot: erlaubt, Google-Extended: erlaubt",
        "quelle": "http://vergleich-a.example/robots.txt",
        "naechster_schritt": "Entscheiden, ob die Sperre gewollt ist. Für Sichtbarkeit in KI-Suchen die Such-Crawler zulassen.",
        "grund": "Nur die Regeln in robots.txt sind geprüft, nicht ob KI-Dienste die Seite tatsächlich verwenden.",
        "prio": 65
       },
       {
        "id": "angebot",
        "titel": "Thema und Angebot erkennbar",
        "status": "manuell",
        "beobachtung": "Automatisch nicht bewertbar. Titel, H1 und Beschreibung zum Gegenlesen:",
        "beleg": "Titel: „Vergleichsseite A – Töpferei Muster“ · H1: „Töpferei Muster“ · Beschreibung: „Töpferei Muster: Geschirr und Vasen aus eigener Herstellung, Versand innerhalb von Deutschland. Kurse für Anfänger am Wochenende.“",
        "quelle": "<title>, <h1>, Meta-Description",
        "naechster_schritt": "Prüfen: Nennen diese drei Stellen konkret, was angeboten wird, für wen und wo?",
        "grund": "Je klarer diese Stellen sind, desto eher können Menschen und KI-Assistenten das Angebot zuordnen. Ob KI-Dienste die Seite tatsächlich nennen, misst dieser Check nicht.",
        "prio": 70
       },
       {
        "id": "h1",
        "titel": "Hauptüberschrift (H1)",
        "status": "ok",
        "beobachtung": "Genau eine H1 vorhanden.",
        "beleg": "„Töpferei Muster“",
        "quelle": "<h1> im HTML",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "",
        "prio": 30
       }
      ]
     },
     {
      "key": "technik",
      "titel": "Technik & Struktur",
      "erfuellt": 6,
      "geprueft": 9,
      "befunde": [
       {
        "id": "https",
        "titel": "HTTPS-Endziel",
        "status": "fehlt",
        "beobachtung": "Die Endadresse wird ohne HTTPS ausgeliefert.",
        "beleg": "http://vergleich-a.example/",
        "quelle": "Endadresse nach Weiterleitungen",
        "naechster_schritt": "HTTPS-Zertifikat aktivieren und http dauerhaft auf https weiterleiten.",
        "grund": "Browser warnen bei Seiten ohne HTTPS; Formulare und Vertrauen leiden.",
        "prio": 10
       },
       {
        "id": "strukturdaten",
        "titel": "Strukturierte Daten",
        "status": "hinweis",
        "beobachtung": "Keine strukturierten Daten gefunden.",
        "beleg": "0 JSON-LD-Blöcke, 0 Microdata-Angaben",
        "quelle": "script type=\"application/ld+json\", itemtype",
        "naechster_schritt": "Organization bzw. Store und passende Seitentypen als JSON-LD ergänzen.",
        "grund": "Strukturierte Daten beschreiben Anbieter, Produkte und Artikel maschinenlesbar.",
        "prio": 50
       },
       {
        "id": "canonical",
        "titel": "Canonical",
        "status": "hinweis",
        "beobachtung": "Kein Canonical-Link gefunden.",
        "beleg": "0 Angaben",
        "quelle": "<link rel=\"canonical\">",
        "naechster_schritt": "Canonical auf die bevorzugte Adresse dieser Seite setzen.",
        "grund": "Hilft, doppelte Adressen (mit/ohne Parameter, www) einer Seite zuzuordnen.",
        "prio": 55
       },
       {
        "id": "noindex",
        "titel": "Indexierungs-Signal (noindex)",
        "status": "ok",
        "beobachtung": "Kein noindex in Meta-Tag oder Header gefunden.",
        "beleg": "robots-Meta: keine; X-Robots-Tag: keiner",
        "quelle": "<meta name=\"robots\"> und HTTP-Header",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "noindex hält Seiten aus Suchergebnissen fern. Ob die Seite tatsächlich bei Google ist, misst dieser Check nicht.",
        "prio": 1
       },
       {
        "id": "robots_txt",
        "titel": "robots.txt für Suchmaschinen",
        "status": "ok",
        "beobachtung": "Googlebot darf diese Adresse laut robots.txt abrufen.",
        "beleg": "4 Regelzeilen in http://vergleich-a.example/robots.txt",
        "quelle": "http://vergleich-a.example/robots.txt",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "robots.txt steuert, welche Bereiche Suchmaschinen abrufen dürfen.",
        "prio": 5
       },
       {
        "id": "viewport",
        "titel": "Viewport für Mobilgeräte",
        "status": "ok",
        "beobachtung": "Viewport-Meta mit width=device-width vorhanden.",
        "beleg": "width=device-width, initial-scale=1",
        "quelle": "<meta name=\"viewport\">",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Ohne Viewport wird die Seite auf dem Handy verkleinert dargestellt. Ladezeit wurde nicht gemessen.",
        "prio": 25
       },
       {
        "id": "titel",
        "titel": "Seitentitel",
        "status": "ok",
        "beobachtung": "Titel vorhanden (35 Zeichen).",
        "beleg": "„Vergleichsseite A – Töpferei Muster“",
        "quelle": "<title> im HTML",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Zu kurze oder sehr lange Titel werden in Suchergebnissen oft gekürzt oder ersetzt.",
        "prio": 40
       },
       {
        "id": "description",
        "titel": "Meta-Description",
        "status": "ok",
        "beobachtung": "Beschreibung vorhanden (129 Zeichen).",
        "beleg": "„Töpferei Muster: Geschirr und Vasen aus eigener Herstellung, Versand innerhalb von Deutschland. Kurse für Anfänger am Wochenende.“",
        "quelle": "<meta name=\"description\">",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Die Beschreibung erscheint häufig als Text unter dem Suchergebnis.",
        "prio": 45
       },
       {
        "id": "navigation",
        "titel": "Navigation",
        "status": "ok",
        "beobachtung": "1 <nav>-Bereich(e) mit zusammen 1 Links.",
        "beleg": "1 Links in <nav>, 1 Links insgesamt",
        "quelle": "<nav> und <a> im HTML",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Eine erkennbare Navigation hilft Menschen, Screenreadern und Suchmaschinen, wichtige Seiten zu finden.",
        "prio": 60
       }
      ]
     },
     {
      "key": "barrierearm",
      "titel": "Barrierearme Grundlagen",
      "erfuellt": 4,
      "geprueft": 4,
      "befunde": [
       {
        "id": "sprache",
        "titel": "Sprache der Seite",
        "status": "ok",
        "beobachtung": "Sprache ist mit lang=\"de\" angegeben.",
        "beleg": "lang=\"de\"",
        "quelle": "<html lang>",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Screenreader wählen damit die richtige Aussprache.",
        "prio": 32
       },
       {
        "id": "zoom",
        "titel": "Zoomen erlaubt",
        "status": "ok",
        "beobachtung": "Viewport erlaubt das Zoomen.",
        "beleg": "width=device-width, initial-scale=1",
        "quelle": "<meta name=\"viewport\">",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Menschen mit Sehschwäche müssen auf dem Handy vergrößern können.",
        "prio": 34
       },
       {
        "id": "linktexte",
        "titel": "Links mit erkennbarem Text",
        "status": "ok",
        "beobachtung": "0 von 1 Links ohne erkennbaren Text (kein Text, kein aria-label, kein Bild-Alt).",
        "beleg": "keine",
        "quelle": "<a> im HTML",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Links ohne Text werden von Screenreadern nur als „Link“ vorgelesen.",
        "prio": 46
       },
       {
        "id": "landmarks",
        "titel": "Seitenbereiche (main/nav)",
        "status": "ok",
        "beobachtung": "<main>: ja, <nav>: 1.",
        "beleg": "main 1 von 1, nav 1 von 1",
        "quelle": "<main>, <nav>, role=main",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "Seitenbereiche erlauben Screenreadern das Springen zum Inhalt.",
        "prio": 64
       },
       {
        "id": "alt",
        "titel": "Alternativtexte für Bilder",
        "status": "na",
        "beobachtung": "Keine <img>-Elemente im HTML.",
        "beleg": "0 Bilder",
        "quelle": "<img alt>",
        "naechster_schritt": "Keine Aktion nötig.",
        "grund": "",
        "prio": 80
       }
      ]
     },
     {
      "key": "vertrauen",
      "titel": "Sichtbarkeit & Vertrauen",
      "erfuellt": 0,
      "geprueft": 4,
      "befunde": [
       {
        "id": "impressum",
        "titel": "Impressum verlinkt",
        "status": "hinweis",
        "beobachtung": "Kein passender Link im HTML gefunden.",
        "beleg": "0 von 1 Links passen",
        "quelle": "Linktexte und Ziele im HTML",
        "naechster_schritt": "Impressum von jeder Seite aus verlinken (in DE/AT Pflicht für geschäftliche Seiten).",
        "grund": "Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.",
        "prio": 44
       },
       {
        "id": "datenschutz",
        "titel": "Datenschutz verlinkt",
        "status": "hinweis",
        "beobachtung": "Kein passender Link im HTML gefunden.",
        "beleg": "0 von 1 Links passen",
        "quelle": "Linktexte und Ziele im HTML",
        "naechster_schritt": "Datenschutzerklärung von jeder Seite aus verlinken.",
        "grund": "Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.",
        "prio": 44
       },
       {
        "id": "kontakt",
        "titel": "Kontaktweg erkennbar",
        "status": "hinweis",
        "beobachtung": "Kein passender Link im HTML gefunden.",
        "beleg": "0 von 1 Links passen",
        "quelle": "Linktexte und Ziele im HTML",
        "naechster_schritt": "Kontaktseite, E-Mail oder Telefon sichtbar verlinken.",
        "grund": "Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.",
        "prio": 44
       },
       {
        "id": "vorschau",
        "titel": "Vorschau beim Teilen (Open Graph)",
        "status": "hinweis",
        "beobachtung": "og:title und/oder og:image fehlen.",
        "beleg": "og:title: nein, og:image: nein",
        "quelle": "<meta property=\"og:*\">",
        "naechster_schritt": "og:title, og:description und og:image ergänzen.",
        "grund": "Bestimmt, wie Links in Messengern und sozialen Netzwerken aussehen.",
        "prio": 66
       }
      ]
     }
    ],
    "prioritaeten": [
     {
      "id": "https",
      "titel": "HTTPS-Endziel",
      "status": "fehlt",
      "kategorie": "Technik & Struktur",
      "grund": "Browser warnen bei Seiten ohne HTTPS; Formulare und Vertrauen leiden.",
      "naechster_schritt": "HTTPS-Zertifikat aktivieren und http dauerhaft auf https weiterleiten.",
      "prio": 10,
      "rang": 1
     },
     {
      "id": "impressum",
      "titel": "Impressum verlinkt",
      "status": "hinweis",
      "kategorie": "Sichtbarkeit & Vertrauen",
      "grund": "Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.",
      "naechster_schritt": "Impressum von jeder Seite aus verlinken (in DE/AT Pflicht für geschäftliche Seiten).",
      "prio": 44,
      "rang": 2
     },
     {
      "id": "datenschutz",
      "titel": "Datenschutz verlinkt",
      "status": "hinweis",
      "kategorie": "Sichtbarkeit & Vertrauen",
      "grund": "Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.",
      "naechster_schritt": "Datenschutzerklärung von jeder Seite aus verlinken.",
      "prio": 44,
      "rang": 3
     },
     {
      "id": "kontakt",
      "titel": "Kontaktweg erkennbar",
      "status": "hinweis",
      "kategorie": "Sichtbarkeit & Vertrauen",
      "grund": "Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.",
      "naechster_schritt": "Kontaktseite, E-Mail oder Telefon sichtbar verlinken.",
      "prio": 44,
      "rang": 4
     },
     {
      "id": "textumfang",
      "titel": "Lesbarer Text im HTML",
      "status": "hinweis",
      "kategorie": "Inhalte & Antworten",
      "grund": "Inhalte, die erst per JavaScript erscheinen, sehen manche Suchsysteme und KI-Crawler nicht. JavaScript wurde nicht ausgeführt.",
      "naechster_schritt": "Angebot, Zielgruppe und häufige Fragen als Text auf die Seite bringen.",
      "prio": 48,
      "rang": 5
     },
     {
      "id": "strukturdaten",
      "titel": "Strukturierte Daten",
      "status": "hinweis",
      "kategorie": "Technik & Struktur",
      "grund": "Strukturierte Daten beschreiben Anbieter, Produkte und Artikel maschinenlesbar.",
      "naechster_schritt": "Organization bzw. Store und passende Seitentypen als JSON-LD ergänzen.",
      "prio": 50,
      "rang": 6
     },
     {
      "id": "anbieter",
      "titel": "Anbieter maschinenlesbar",
      "status": "hinweis",
      "kategorie": "Inhalte & Antworten",
      "grund": "So lässt sich eindeutig zuordnen, wer hinter dem Angebot steht.",
      "naechster_schritt": "Organization- oder Store-Angabe mit Name, Adresse und Logo ergänzen.",
      "prio": 52,
      "rang": 7
     },
     {
      "id": "canonical",
      "titel": "Canonical",
      "status": "hinweis",
      "kategorie": "Technik & Struktur",
      "grund": "Hilft, doppelte Adressen (mit/ohne Parameter, www) einer Seite zuzuordnen.",
      "naechster_schritt": "Canonical auf die bevorzugte Adresse dieser Seite setzen.",
      "prio": 55,
      "rang": 8
     }
    ],
    "vergleich": {
     "erreichbar": {
      "wert": "ja",
      "status": "ok"
     },
     "https": {
      "wert": "nein",
      "status": "fehlt"
     },
     "titel": {
      "wert": "Vergleichsseite A – Töpferei Muster",
      "status": "ok"
     },
     "description": {
      "wert": "Töpferei Muster: Geschirr und Vasen aus eigener Herstellung, Versand innerhalb von Deutschland. Kurse für Anfänger am Wochenende.",
      "status": "ok"
     },
     "canonical": {
      "wert": "–",
      "status": "hinweis"
     },
     "noindex": {
      "wert": "nein",
      "status": "ok"
     },
     "h1": {
      "wert": "1 („Töpferei Muster“)",
      "status": "ok"
     },
     "viewport": {
      "wert": "ja",
      "status": "ok"
     },
     "sprache": {
      "wert": "de",
      "status": "ok"
     },
     "strukturdaten": {
      "wert": "keine",
      "status": "hinweis"
     },
     "alt": {
      "wert": "keine Bilder",
      "status": "ok"
     }
    },
    "nicht_gemessen": [
     {
      "titel": "Google-Indexierung und Ranking",
      "grund": "Aus einem HTML-Abruf nicht ableitbar; dafür braucht es die Google Search Console."
     },
     {
      "titel": "Antworten von KI-Diensten",
      "grund": "Nicht abgefragt. Geprüft sind nur Signale im HTML und in robots.txt."
     },
     {
      "titel": "Ladezeit und Core Web Vitals",
      "grund": "Nicht gemessen; dafür wäre ein getrennter Test mit definierten Bedingungen nötig."
     },
     {
      "titel": "Vollständige Barrierefreiheit",
      "grund": "Kontrast, Tastaturbedienung und Screenreader-Verhalten sind nicht geprüft."
     },
     {
      "titel": "Unterseiten",
      "grund": "Geprüft wurde nur die eingegebene Seite, kein Crawling."
     },
     {
      "titel": "Inhalte aus JavaScript",
      "grund": "Skripte der Seite werden nicht ausgeführt."
     }
    ],
    "methode": "Ein GET-Abruf der eingegebenen Seite (max. 4 Weiterleitungen, 2 MB, 15 s) und ein Abruf von robots.txt desselben Hosts. Auswertung des ausgelieferten HTML ohne Ausführung von Skripten. Kennzahl je Kategorie: erfüllte von geprüften Punkten; „manuell prüfen“, „nicht geprüft“ und „nicht anwendbar“ zählen nicht mit. Keine SEO-Punktzahl.",
    "robots": {
     "url": "http://vergleich-a.example/robots.txt",
     "geprueft": true,
     "beleg": "4 Regelzeilen in http://vergleich-a.example/robots.txt"
    },
    "validierte_url": "http://vergleich-a.example/"
   }
  }
 ]
};

/* KI-Deep-Dive-Beispiel (erfunden, aus lib/ki-beispiel.mjs erzeugt) */
window.AICE_BEISPIEL.ki = {"version":2,"modell":"beispiel","beispiel":true,"erstellt":"2026-12-13T10:00:00+01:00","profil":{"firma":"Beispiel-Shop","kurzbeschreibung":"Kleiner Onlineshop für handgemachte Keramik (erfundenes Beispiel).","branche":"Wohnaccessoires","standort":"Deutschland","preisniveau":"Mittleres Preissegment, 18–90 €","zielgruppe":"Design-interessierte Haushalte, Geschenkkäufer","geschaeftsmodell":"Direktverkauf über den eigenen Shop, kleine Serien.","usp":"Handgemacht in kleinen Werkstätten, fair produziert.","angebot":[{"name":"Tassen und Becher","beschreibung":"Steinzeug, spülmaschinenfest","preis":"ab 18 €"},{"name":"Teller-Sets","beschreibung":"4 oder 6 Teile","preis":"ab 64 €"}],"umsatzquellen":["Onlineshop","Saisonale Geschenksets"]},"wettbewerber":[{"name":"Mitbewerber A","url":"https://mitbewerber-a.example/","domain":"mitbewerber-a.example","warum":"Gleiche Nische, stärker bei lokalen Suchen."},{"name":"Mitbewerber B","url":"https://mitbewerber-b.example/","domain":"mitbewerber-b.example","warum":"Größeres Sortiment, günstigere Preise."}],"sichtbarkeit":{"genannt":1,"getestet":4,"fragen":[{"frage":"Wo kaufe ich handgemachte Keramiktassen online?","genannt":true,"platz":3,"stattdessen":[{"name":"Mitbewerber A","domain":"mitbewerber-a.example"},{"name":"Mitbewerber B","domain":"mitbewerber-b.example"}]},{"frage":"Welche Shops verkaufen fair produziertes Geschirr?","genannt":false,"platz":null,"stattdessen":[{"name":"Mitbewerber B","domain":"mitbewerber-b.example"},{"name":"Marktplatz C","domain":"marktplatz-c.example"}]},{"frage":"Gutes Geschenk für Keramik-Fans unter 50 Euro?","genannt":false,"platz":null,"stattdessen":[{"name":"Marktplatz C","domain":"marktplatz-c.example"}]},{"frage":"Spülmaschinenfeste handgemachte Teller kaufen","genannt":false,"platz":null,"stattdessen":[{"name":"Mitbewerber A","domain":"mitbewerber-a.example"}]}]},"vergleich":{"spalten":[{"name":"beispiel-shop.example","domain":"beispiel-shop.example","eigen":true,"status":"vollstaendig","erfuellt":5,"gezaehlt":13},{"name":"Mitbewerber A","domain":"mitbewerber-a.example","eigen":false,"status":"vollstaendig","grund":"","erfuellt":11,"gezaehlt":14},{"name":"Mitbewerber B","domain":"mitbewerber-b.example","eigen":false,"status":"vollstaendig","grund":"","erfuellt":8,"gezaehlt":14}],"zeilen":[{"id":"https","titel":"HTTPS-Endziel","werte":["fehlt","ok","ok"]},{"id":"titel","titel":"Seitentitel","werte":["ok","ok","ok"]},{"id":"description","titel":"Meta-Description","werte":["fehlt","ok","fehlt"]},{"id":"h1","titel":"Hauptüberschrift (H1)","werte":["ok","ok","ok"]},{"id":"strukturdaten","titel":"Strukturierte Daten","werte":["hinweis","ok","fehlt"]},{"id":"textumfang","titel":"Lesbarer Text im HTML","werte":["hinweis","ok","ok"]},{"id":"ki_crawler","titel":"robots.txt für KI-Crawler","werte":["hinweis","fehlt","fehlt"]},{"id":"robots_txt","titel":"robots.txt für Suchmaschinen","werte":["ok","ok","fehlt"]},{"id":"viewport","titel":"Viewport für Mobilgeräte","werte":["ok","ok","ok"]},{"id":"vorschau","titel":"Vorschau beim Teilen (Open Graph)","werte":["hinweis","ok","fehlt"]},{"id":"anbieter","titel":"Anbieter maschinenlesbar","werte":["hinweis","ok","ok"]},{"id":"angebot","titel":"Thema und Angebot erkennbar","werte":["manuell","ok","ok"]},{"id":"canonical","titel":"Canonical","werte":["ok","fehlt","ok"]},{"id":"alt","titel":"Alternativtexte für Bilder","werte":["fehlt","fehlt","fehlt"]}]},"synthese":{"titel":"Gutes Produkt, aber Kundschaft findet dich noch zu selten","kurzbefund":"Das Sortiment ist klar und die Seite technisch solide. Bei typischen Kundenfragen tauchen aber meist Mitbewerber auf, und Vertrauenssignale fehlen. Der größte Hebel liegt bei Inhalten zu Kundenfragen und sichtbaren Bewertungen.","staerken":["Klares Sortiment mit sichtbaren Preisen.","Eigenständige Bildsprache.","Seite lädt ohne Tracking und ist datenschutzfreundlich."],"bremsen":["Nur in 1 von 4 Kundenfragen genannt.","Keine Bewertungen oder Kundenstimmen sichtbar.","Versand und Rückgabe erst im Checkout.","Keine Messung, welche Kanäle verkaufen."],"geschaeftsmodell":{"einordnung":"Reiner Direktverkauf mit kleinen Serien. Umsatz hängt stark an Einzelkäufen; wiederkehrende Umsätze fehlen.","hebel":[{"titel":"Geschenk- und Firmenkunden","text":"Sets für Firmenjubiläen oder Hochzeiten bringen größere Bestellungen."},{"titel":"Nachkauf erleichtern","text":"Einzelteile von Sets nachbestellbar machen und per E-Mail erinnern."}]},"wettbewerb":{"einordnung":"Mitbewerber A gewinnt über lokale Sichtbarkeit, Mitbewerber B über Preis und Sortiment. Dein Vorteil ist Handarbeit und Fairness, der aber kaum kommuniziert wird.","punkte":["Mitbewerber A erfüllt 11 von 14 technischen Punkten, du weniger.","Beide Mitbewerber zeigen Bewertungen auf der Startseite."]},"kategorien":[{"id":"shop","titel":"Shop & Entwicklung","stand":"Der Shop zeigt Produkte und Preise, aber Versand, Rückgabe und Zahlungsarten stehen erst im Checkout.","punkte":[{"id":"angebot","titel":"Angebot & Sortiment","bewertung":"gut","befund":"Sortiment mit Tassen, Tellern und Sets ist klar gegliedert, Produktseiten zeigen Material und Maße.","verbesserung":"Pflegehinweise und ein Foto „im Gebrauch“ je Produkt ergänzen.","technik":["angebot"]},{"id":"konditionen","titel":"Preise, Versand & Rückgabe","bewertung":"ausbaufaehig","befund":"Preise sind sichtbar, Versandkosten und Rückgabe erst im Checkout.","verbesserung":"Eine Zeile „Versand in 2–3 Tagen, 30 Tage Rückgabe“ direkt unter den Preis setzen.","technik":[]},{"id":"kaufweg","titel":"Weg zum Kauf oder zur Anfrage","bewertung":"ausbaufaehig","befund":"Vom Produkt zum Warenkorb sind es zwei Klicks, ein Gast-Checkout ist nicht erkennbar.","verbesserung":"Gast-Bestellung ohne Konto anbieten und den Warenkorb-Button auf dem Handy fixieren.","technik":[]},{"id":"vertrauen","titel":"Vertrauen & Belege","bewertung":"fehlt","befund":"Keine Bewertungen, Kundenstimmen oder Siegel auf Start- und Produktseiten.","verbesserung":"Nach jedem Kauf automatisch um eine Bewertung bitten und die besten sichtbar zeigen.","technik":[]},{"id":"technik","titel":"Technische Basis","bewertung":"ausbaufaehig","befund":"Seite läuft noch ohne sichere Verbindung, mobil wird sie richtig dargestellt.","verbesserung":"Sichere Verbindung (HTTPS) beim Hosting aktivieren.","technik":["https","viewport","navigation"]}],"gut":1,"bewertet":5,"ausbau":[{"titel":"Versand und Rückgabe direkt unter dem Preis","warum":"Unsicherheit beim Versand ist ein häufiger Abbruchgrund im Checkout.","erster_schritt":"Eine Zeile „Versand in 2–3 Tagen, 30 Tage Rückgabe“ unter jeden Preis setzen.","wirkung":"hoch"},{"titel":"Bundles aus häufig gemeinsam gekauften Produkten","warum":"Erhöht den Warenkorbwert ohne neue Kundschaft.","erster_schritt":"Drei Sets aus bestehenden Produkten anlegen und auf der Startseite zeigen.","wirkung":"mittel"}]},{"id":"werbung","titel":"Werbung & SEO","stand":"Die Seite wird für allgemeine Suchen kaum gefunden; Wettbewerber besetzen die Kundenfragen.","punkte":[{"id":"google","titel":"Auffindbarkeit bei Google","bewertung":"ausbaufaehig","befund":"Seitentitel vorhanden, aber keine Kurzbeschreibung für Google und keine Vorschau beim Teilen.","verbesserung":"Kurzbeschreibung mit Angebot und Vorteil hinterlegen, Vorschaubild ergänzen.","technik":["ueberschriften","h1","description","noindex","robots_txt","canonical","titel","vorschau"]},{"id":"inhalte","titel":"Inhalte zu Suchfragen","bewertung":"fehlt","befund":"Keine Seiten, die typische Fragen wie „spülmaschinenfeste Keramik“ beantworten.","verbesserung":"Für jede der vier getesteten Kundenfragen eine eigene Seite anlegen.","technik":[]},{"id":"praesenz","titel":"Lokale & externe Präsenz","bewertung":"unklar","befund":"Kein Google-Unternehmensprofil gefunden; Erwähnungen auf anderen Seiten kaum vorhanden.","verbesserung":"Unternehmensprofil anlegen und zwei, drei passende Design-Blogs ansprechen.","technik":[]},{"id":"kanaele","titel":"Werbe- & Social-Kanäle","bewertung":"ausbaufaehig","befund":"Instagram ist verlinkt, ein Newsletter ist nicht erkennbar.","verbesserung":"Newsletter-Anmeldung mit kleinem Willkommensvorteil einbauen.","technik":[]}],"gut":0,"bewertet":3,"ausbau":[{"titel":"Infoseiten zu den häufigsten Kundenfragen","warum":"KI-Assistenten und Google zitieren Seiten, die eine Frage direkt beantworten.","erster_schritt":"Für jede der vier getesteten Fragen eine eigene Seite mit klarer Antwort anlegen.","wirkung":"hoch"},{"titel":"Lokale Sichtbarkeit über Google-Unternehmensprofil","warum":"Mitbewerber A wird bei lokalen Fragen bevorzugt genannt.","erster_schritt":"Profil vollständig ausfüllen, Fotos und Öffnungszeiten ergänzen.","wirkung":"mittel"}]},{"id":"ki","titel":"KI & Automatisierung","stand":"Bisher keine KI-gestützten Abläufe sichtbar.","punkte":[{"id":"sichtbarkeit","titel":"Nennung in KI-Antworten","bewertung":"fehlt","befund":"Nur in 1 von 4 Kundenfragen genannt, auf Platz 3; meist werden Mitbewerber empfohlen.","verbesserung":"Inhalte zu genau diesen Fragen schreiben und Erwähnungen auf anderen Seiten aufbauen.","technik":[]},{"id":"lesbarkeit","titel":"Für KI verständlich","bewertung":"ausbaufaehig","befund":"Wenig Text und kein maschinenlesbarer Steckbrief; KI-Assistenten verstehen das Angebot nur teilweise.","verbesserung":"Steckbrief für Google und KI ergänzen und Angebot ausführlicher beschreiben.","technik":["textumfang","anbieter","ki_crawler","strukturdaten"]},{"id":"service","titel":"Automatisierung im Kundenservice","bewertung":"ausbaufaehig","befund":"Kundenfragen laufen nur per E-Mail.","verbesserung":"Einen KI-Assistenten mit den 20 häufigsten Fragen aus dem Postfach starten.","technik":[]},{"id":"ablaeufe","titel":"Automatisierung im Betrieb","bewertung":"ausbaufaehig","befund":"Produkttexte werden einzeln von Hand geschrieben.","verbesserung":"Eine Textvorlage festlegen und neue Produkte mit KI vorformulieren lassen.","technik":[]}],"gut":0,"bewertet":4,"ausbau":[{"titel":"KI-Assistent für Produktfragen","warum":"Beantwortet Fragen zu Größe, Material und Versand rund um die Uhr.","erster_schritt":"Mit den 20 häufigsten Fragen aus dem Postfach starten.","wirkung":"mittel"},{"titel":"Produkttexte mit KI vereinheitlichen","warum":"Gleiche Struktur macht Seiten verständlicher für Menschen und Suchmaschinen.","erster_schritt":"Eine Vorlage festlegen und zehn Produkte überarbeiten.","wirkung":"niedrig"}]},{"id":"analytics","titel":"Analytics & BI","stand":"Auf der Startseite ist kein Analyse-Werkzeug erkennbar; Erfolg von Werbung ist so kaum messbar.","punkte":[{"id":"messung","titel":"Messung & Tracking","bewertung":"fehlt","befund":"Auf der Startseite ist kein Analyse-Werkzeug erkennbar.","verbesserung":"Ein cookieloses Analyse-Werkzeug einbauen.","technik":[]},{"id":"ziele","titel":"Klare Ziele & Conversions","bewertung":"ausbaufaehig","befund":"Kauf ist das Ziel, Newsletter oder Geschenkberatung sind als weitere Ziele nicht angelegt.","verbesserung":"Drei Ziele festlegen: Kauf, Newsletter, Kontaktanfrage.","technik":[]},{"id":"entscheidungen","titel":"Zahlen für Entscheidungen","bewertung":"unklar","befund":"Ohne Messung ist nicht erkennbar, welche Kanäle verkaufen.","verbesserung":"Monatlich Umsatz, Warenkorbwert, Bestseller und Rückgaben auf einer Seite zusammenfassen.","technik":[]},{"id":"wettbewerb","titel":"Wettbewerb im Blick","bewertung":"ausbaufaehig","befund":"Mitbewerber A erfüllt mehr technische Punkte und zeigt Bewertungen.","verbesserung":"Zwei Mitbewerber vierteljährlich auf Preise, Sortiment und Bewertungen ansehen.","technik":[]}],"gut":0,"bewertet":3,"ausbau":[{"titel":"Datenschutzfreundliche Messung einrichten","warum":"Ohne Zahlen lässt sich nicht sagen, welche Kanäle verkaufen.","erster_schritt":"Ein cookieloses Analyse-Werkzeug einbauen und drei Ziele definieren.","wirkung":"hoch"},{"titel":"Monatliches Umsatz-Dashboard","warum":"Zeigt auf einen Blick Bestseller, Warenkorbwert und Rückgaben.","erster_schritt":"Shop-Export an ein einfaches Dashboard anbinden.","wirkung":"mittel"}]},{"id":"gestaltung","titel":"Gestaltung & Inhalte","stand":"Klare Bildsprache, aber das Alleinstellungsmerkmal steht nicht oben auf der Seite.","punkte":[{"id":"eindruck","titel":"Erster Eindruck & Nutzenversprechen","bewertung":"ausbaufaehig","befund":"Die Hauptüberschrift beschreibt das Sortiment, nicht den Nutzen; Handarbeit und Fairness stehen erst weiter unten.","verbesserung":"Nutzen nach oben: „Handgemachte Keramik für jeden Tag – fair aus Europa“.","technik":[]},{"id":"marke","titel":"Marke & Bildsprache","bewertung":"gut","befund":"Eigenständige, ruhige Bildsprache mit einheitlichen Produktfotos.","verbesserung":"Ein paar Werkstattbilder ergänzen, um die Handarbeit sichtbar zu machen.","technik":[]},{"id":"texte","titel":"Texte & Tonalität","bewertung":"ausbaufaehig","befund":"Texte sind freundlich, aber knapp und wenig konkret.","verbesserung":"Je Produkt drei kurze Nutzenpunkte statt eines Fließtextes.","technik":[]},{"id":"zugang","titel":"Barrierearme Grundlagen","bewertung":"ausbaufaehig","befund":"Einige Bilder ohne Beschreibung.","verbesserung":"Bildbeschreibungen für alle Produktbilder ergänzen.","technik":["alt","linktexte","sprache","zoom","landmarks"]},{"id":"pflicht","titel":"Kontakt & Pflichtangaben","bewertung":"gut","befund":"Impressum, Datenschutz und Kontakt sind verlinkt.","verbesserung":"Telefonnummer oder Chat für schnelle Fragen ergänzen.","technik":["datenschutz","impressum","kontakt"]}],"gut":2,"bewertet":5,"ausbau":[{"titel":"Nutzen in die Hauptüberschrift","warum":"Besucher entscheiden in Sekunden, ob sie bleiben.","erster_schritt":"Überschrift auf „Handgemachte Keramik für jeden Tag – fair aus Europa“ testen.","wirkung":"hoch"},{"titel":"Echte Bewertungen zeigen","warum":"Vertrauen ist bei kleinen Shops der größte Hebel.","erster_schritt":"Nach jedem Kauf um eine Bewertung bitten und die besten auf der Startseite zeigen.","wirkung":"mittel"}]}],"strategien":[{"titel":"B2B-Geschenksets","idee":"Fertige Sets mit Logo-Gravur für Firmen.","warum":"Höhere Bestellwerte und planbare Saisonspitzen.","erster_schritt":"Eine Landingpage und drei Set-Varianten anlegen."},{"titel":"Werkstatt-Geschichten als Content","idee":"Kurze Videos aus der Werkstatt für Instagram und die Produktseiten.","warum":"Macht den Unterschied zu Massenware sichtbar.","erster_schritt":"Fünf 30-Sekunden-Clips drehen."},{"titel":"Zweiter Kanal über einen Marktplatz","idee":"Ausgewählte Produkte auf einem Design-Marktplatz anbieten.","warum":"Marktplatz C wird in mehreren Kundenfragen genannt.","erster_schritt":"Mit zehn Bestsellern testen."}],"naechste_schritte":[{"titel":"Infoseiten zu den vier Kundenfragen","text":"Je Frage eine Seite mit direkter Antwort und passenden Produkten.","wirkung":"hoch","bereich":"werbung"},{"titel":"Bewertungen sammeln und zeigen","text":"Nach dem Kauf automatisch um eine Bewertung bitten.","wirkung":"hoch","bereich":"gestaltung"},{"titel":"Versand und Rückgabe am Preis","text":"Eine Zeile unter jedem Preis.","wirkung":"hoch","bereich":"shop"},{"titel":"Messung einrichten","text":"Cookielose Analyse mit drei Zielen.","wirkung":"mittel","bereich":"analytics"},{"titel":"KI-Assistent für Produktfragen","text":"Mit den häufigsten Fragen aus dem Postfach starten.","wirkung":"mittel","bereich":"ki"}]},"quellen":[{"url":"https://mitbewerber-a.example/","titel":"Mitbewerber A (Beispiel)"}]};
