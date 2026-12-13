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
