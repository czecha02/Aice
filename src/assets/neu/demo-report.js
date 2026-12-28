/* Beispielreport mit erfundenen Daten, kein Live-Scan. Der Teil „ki“ stammt aus lib/ki-beispiel.mjs. */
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
        "quelle": "<h1> bis <h6> in Dokumentreihenfolge",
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
        "beleg": "Titel: „Beispiel-Shop | Naturkosmetik“ · H1: „Naturkosmetik, die zu dir passt“ · Beschreibung: „fehlt“",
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
        "naechster_schritt": "Kurzbeschreibung (ca. 120 bis 160 Zeichen) mit Angebot und Nutzen ergänzen.",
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
        "beleg": "„Beispiel-Shop | Naturkosmetik“",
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
      "naechster_schritt": "Kurzbeschreibung (ca. 120 bis 160 Zeichen) mit Angebot und Nutzen ergänzen.",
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
      "wert": "Beispiel-Shop | Naturkosmetik",
      "status": "ok"
     },
     "description": {
      "wert": "fehlt",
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
        "quelle": "<h1> bis <h6> in Dokumentreihenfolge",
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
        "beleg": "Titel: „Vergleichsseite A: Töpferei Muster“ · H1: „Töpferei Muster“ · Beschreibung: „Töpferei Muster: Geschirr und Vasen aus eigener Herstellung, Versand innerhalb von Deutschland. Kurse für Anfänger am Wochenende.“",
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
        "beleg": "„Vergleichsseite A: Töpferei Muster“",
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
      "wert": "Vergleichsseite A: Töpferei Muster",
      "status": "ok"
     },
     "description": {
      "wert": "Töpferei Muster: Geschirr und Vasen aus eigener Herstellung, Versand innerhalb von Deutschland. Kurse für Anfänger am Wochenende.",
      "status": "ok"
     },
     "canonical": {
      "wert": "fehlt",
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
 ],
 "ki": {
  "version": 2,
  "modell": "beispiel",
  "beispiel": true,
  "erstellt": "2026-12-13T10:00:00+01:00",
  "profil": {
   "firma": "Beispiel-Shop",
   "kurzbeschreibung": "Kleiner Onlineshop für handgemachte Keramik (erfundenes Beispiel).",
   "branche": "Wohnaccessoires",
   "standort": "Deutschland",
   "preisniveau": "Mittleres Preissegment, 18 bis 90 €",
   "zielgruppe": "Design-interessierte Haushalte, Geschenkkäufer",
   "geschaeftsmodell": "Direktverkauf über den eigenen Shop, kleine Serien.",
   "usp": "Handgemacht in kleinen Werkstätten, fair produziert.",
   "angebot": [
    {
     "name": "Tassen und Becher",
     "beschreibung": "Steinzeug, spülmaschinenfest",
     "preis": "ab 18 €"
    },
    {
     "name": "Teller-Sets",
     "beschreibung": "4 oder 6 Teile",
     "preis": "ab 64 €"
    }
   ],
   "umsatzquellen": [
    "Onlineshop",
    "Saisonale Geschenksets"
   ],
   "klassifikation": {
    "sektor": "Handel",
    "branche": "Onlinehandel Wohnaccessoires",
    "segment": "Handgemachte Keramik, mittleres Preissegment",
    "wz_code": "47.91",
    "wz_titel": "Versand- und Internet-Einzelhandel",
    "kundentyp": "B2C",
    "markt": "National"
   },
   "erloesmodell": {
    "beschreibung": "Der Beispiel-Shop verkauft handgemachte Keramik aus kleinen Werkstätten direkt an Endkundschaft, fast ausschließlich über den eigenen Onlineshop.",
    "wertschoepfung": "Händler mit eigener Auswahl: kauft bei Werkstätten ein und verkauft unter eigener Marke.",
    "kundensegmente": [
     "Design-interessierte Haushalte",
     "Geschenkkäufer zu Anlässen",
     "Firmen für Kundengeschenke (bisher kaum angesprochen)"
    ],
    "kanaele": [
     "Eigener Onlineshop",
     "Instagram"
    ],
    "quellen": [
     {
      "quelle": "Einzelverkauf im Onlineshop",
      "art": "Einmalverkauf",
      "rolle": "haupt",
      "beleg": "Tassen ab 18 €, Teller-Sets ab 64 € im Shop."
     },
     {
      "quelle": "Saisonale Geschenksets",
      "art": "Einmalverkauf",
      "rolle": "neben",
      "beleg": "Geschenk-Kategorie im Menü."
     },
     {
      "quelle": "Firmenkunden und Hochzeitslisten",
      "art": "B2B / Großbestellung",
      "rolle": "potenzial",
      "beleg": "Kein Angebot für Firmen oder Wunschlisten auf der Seite."
     }
    ]
   },
   "markt": {
    "einordnung": "Erfundenes Beispiel: Der Onlinehandel mit Wohnaccessoires wächst langsam, kleine Marken gewinnen vor allem über Nischen und Geschichten hinter dem Produkt.",
    "trends": [
     {
      "trend": "Nachhaltig und regional produziert ist für viele Käufer ein Kaufgrund.",
      "quelle_url": "https://branchenstudie.example/trends"
     },
     {
      "trend": "Geschenk-Sets und Personalisierung erhöhen den Warenkorb.",
      "quelle_url": "https://branchenstudie.example/geschenke"
     }
    ]
   },
   "umsatz_signale": [
    {
     "signal": "Produkte im Shop",
     "wert": "rund 60",
     "quelle_url": ""
    },
    {
     "signal": "Preisspanne",
     "wert": "18 bis 90 €",
     "quelle_url": ""
    },
    {
     "signal": "Besuche pro Monat (Traffic-Schätzung)",
     "wert": "ca. 2.000",
     "quelle_url": "https://traffic-tool.example/beispiel-shop"
    }
   ],
   "benchmarks": [
    {
     "kennzahl": "Conversion-Rate Wohnaccessoires",
     "wert": "1,5 bis 2,5 %",
     "bezug": "DE, 2025, Beispielwert",
     "quelle_name": "Branchenstudie (Beispiel)",
     "quelle_url": "https://branchenstudie.example/conversion"
    },
    {
     "kennzahl": "Durchschnittlicher Warenkorb",
     "wert": "65 €",
     "bezug": "DE, 2025, Beispielwert",
     "quelle_name": "Branchenstudie (Beispiel)",
     "quelle_url": "https://branchenstudie.example/warenkorb"
    },
    {
     "kennzahl": "Anteil Käufe mit Bewertungen gelesen",
     "wert": "9 von 10",
     "bezug": "DE, 2025, Beispielwert",
     "quelle_name": "Umfrage (Beispiel)",
     "quelle_url": "https://umfrage.example/bewertungen"
    }
   ],
   "social": {
    "kanaele": [
     {
      "kanal": "Instagram",
      "url": "",
      "stufe": "gelegentlich",
      "follower": ""
     },
     {
      "kanal": "Pinterest",
      "url": "",
      "stufe": "keins",
      "follower": ""
     },
     {
      "kanal": "Google-Profil",
      "url": "",
      "stufe": "kaum",
      "follower": ""
     },
     {
      "kanal": "Newsletter",
      "url": "",
      "stufe": "keins",
      "follower": ""
     }
    ],
    "werbung": "",
    "bewertung": null
   }
  },
  "wettbewerber": [
   {
    "name": "Mitbewerber A",
    "url": "https://mitbewerber-a.example/",
    "domain": "mitbewerber-a.example",
    "warum": "Gleiche Nische, stärker bei lokalen Suchen.",
    "bewertung": {
     "sterne": "4,8",
     "anzahl": "300",
     "plattform": "Google",
     "quelle_url": "https://mitbewerber-a.example/"
    },
    "kanaele": [
     {
      "kanal": "Instagram",
      "url": "",
      "stufe": "aktiv",
      "follower": ""
     },
     {
      "kanal": "Google-Profil",
      "url": "",
      "stufe": "aktiv",
      "follower": ""
     },
     {
      "kanal": "Newsletter",
      "url": "",
      "stufe": "gelegentlich",
      "follower": ""
     },
     {
      "kanal": "TikTok",
      "url": "",
      "stufe": "kaum",
      "follower": ""
     }
    ]
   },
   {
    "name": "Mitbewerber B",
    "url": "https://mitbewerber-b.example/",
    "domain": "mitbewerber-b.example",
    "warum": "Größeres Sortiment, günstigere Preise.",
    "bewertung": null,
    "kanaele": [
     {
      "kanal": "Pinterest",
      "url": "",
      "stufe": "aktiv",
      "follower": ""
     },
     {
      "kanal": "Newsletter",
      "url": "",
      "stufe": "aktiv",
      "follower": ""
     },
     {
      "kanal": "Instagram",
      "url": "",
      "stufe": "gelegentlich",
      "follower": ""
     },
     {
      "kanal": "Facebook",
      "url": "",
      "stufe": "kaum",
      "follower": ""
     }
    ]
   }
  ],
  "sichtbarkeit": {
   "genannt": 1,
   "getestet": 4,
   "fragen": [
    {
     "frage": "Wo kaufe ich handgemachte Keramiktassen online?",
     "genannt": true,
     "platz": 3,
     "stattdessen": [
      {
       "name": "Mitbewerber A",
       "domain": "mitbewerber-a.example"
      },
      {
       "name": "Mitbewerber B",
       "domain": "mitbewerber-b.example"
      }
     ]
    },
    {
     "frage": "Welche Shops verkaufen fair produziertes Geschirr?",
     "genannt": false,
     "platz": null,
     "stattdessen": [
      {
       "name": "Mitbewerber B",
       "domain": "mitbewerber-b.example"
      },
      {
       "name": "Marktplatz C",
       "domain": "marktplatz-c.example"
      }
     ]
    },
    {
     "frage": "Gutes Geschenk für Keramik-Fans unter 50 Euro?",
     "genannt": false,
     "platz": null,
     "stattdessen": [
      {
       "name": "Marktplatz C",
       "domain": "marktplatz-c.example"
      }
     ]
    },
    {
     "frage": "Spülmaschinenfeste handgemachte Teller kaufen",
     "genannt": false,
     "platz": null,
     "stattdessen": [
      {
       "name": "Mitbewerber A",
       "domain": "mitbewerber-a.example"
      }
     ]
    }
   ]
  },
  "vergleich": {
   "spalten": [
    {
     "name": "beispiel-shop.example",
     "domain": "beispiel-shop.example",
     "eigen": true,
     "status": "vollstaendig",
     "erfuellt": 5,
     "gezaehlt": 13
    },
    {
     "name": "Mitbewerber A",
     "domain": "mitbewerber-a.example",
     "eigen": false,
     "status": "vollstaendig",
     "grund": "",
     "erfuellt": 11,
     "gezaehlt": 14
    },
    {
     "name": "Mitbewerber B",
     "domain": "mitbewerber-b.example",
     "eigen": false,
     "status": "vollstaendig",
     "grund": "",
     "erfuellt": 8,
     "gezaehlt": 14
    }
   ],
   "zeilen": [
    {
     "id": "https",
     "titel": "HTTPS-Endziel",
     "werte": [
      "fehlt",
      "ok",
      "ok"
     ]
    },
    {
     "id": "titel",
     "titel": "Seitentitel",
     "werte": [
      "ok",
      "ok",
      "ok"
     ]
    },
    {
     "id": "description",
     "titel": "Meta-Description",
     "werte": [
      "fehlt",
      "ok",
      "fehlt"
     ]
    },
    {
     "id": "h1",
     "titel": "Hauptüberschrift (H1)",
     "werte": [
      "ok",
      "ok",
      "ok"
     ]
    },
    {
     "id": "strukturdaten",
     "titel": "Strukturierte Daten",
     "werte": [
      "hinweis",
      "ok",
      "fehlt"
     ]
    },
    {
     "id": "textumfang",
     "titel": "Lesbarer Text im HTML",
     "werte": [
      "hinweis",
      "ok",
      "ok"
     ]
    },
    {
     "id": "ki_crawler",
     "titel": "robots.txt für KI-Crawler",
     "werte": [
      "hinweis",
      "fehlt",
      "fehlt"
     ]
    },
    {
     "id": "robots_txt",
     "titel": "robots.txt für Suchmaschinen",
     "werte": [
      "ok",
      "ok",
      "fehlt"
     ]
    },
    {
     "id": "viewport",
     "titel": "Viewport für Mobilgeräte",
     "werte": [
      "ok",
      "ok",
      "ok"
     ]
    },
    {
     "id": "vorschau",
     "titel": "Vorschau beim Teilen (Open Graph)",
     "werte": [
      "hinweis",
      "ok",
      "fehlt"
     ]
    },
    {
     "id": "anbieter",
     "titel": "Anbieter maschinenlesbar",
     "werte": [
      "hinweis",
      "ok",
      "ok"
     ]
    },
    {
     "id": "angebot",
     "titel": "Thema und Angebot erkennbar",
     "werte": [
      "manuell",
      "ok",
      "ok"
     ]
    },
    {
     "id": "canonical",
     "titel": "Canonical",
     "werte": [
      "ok",
      "fehlt",
      "ok"
     ]
    },
    {
     "id": "alt",
     "titel": "Alternativtexte für Bilder",
     "werte": [
      "fehlt",
      "fehlt",
      "fehlt"
     ]
    }
   ]
  },
  "wettbewerb_detail": [
   {
    "name": "beispiel-shop.example",
    "domain": "beispiel-shop.example",
    "eigen": true,
    "fakten": {
     "einstieg": {
      "wert": "Becher, 24 €",
      "url": "https://beispiel-shop.example/",
      "belegt": true
     },
     "beispiel": {
      "wert": "Teller-Set für 4, 89 €",
      "url": "https://beispiel-shop.example/",
      "belegt": true
     },
     "lieferung": {
      "wert": "2 to 3 Tage, 4,90 €",
      "url": "https://beispiel-shop.example/",
      "belegt": true
     },
     "zahlung": {
      "wert": "Karte, PayPal, Rechnung",
      "url": "https://beispiel-shop.example/",
      "belegt": false
     }
    },
    "lob": [
     {
      "text": "Schöne Glasuren, jedes Stück anders",
      "url": "https://beispiel-shop.example/"
     }
    ],
    "kritik": []
   },
   {
    "name": "Mitbewerber A",
    "domain": "mitbewerber-a.example",
    "eigen": false,
    "fakten": {
     "einstieg": {
      "wert": "Espressotasse, 35 €",
      "url": "https://mitbewerber-a.example/",
      "belegt": true
     },
     "beispiel": {
      "wert": "Teller-Set für 4, 140 €",
      "url": "https://mitbewerber-a.example/",
      "belegt": true
     },
     "lieferung": {
      "wert": "bis zu 10 Tage, ab 80 € frei",
      "url": "https://mitbewerber-a.example/",
      "belegt": false
     },
     "konditionen": {
      "wert": "30 Tage Rückgabe",
      "url": "https://mitbewerber-a.example/",
      "belegt": true
     },
     "zahlung": {
      "wert": "Karte, PayPal",
      "url": "https://mitbewerber-a.example/",
      "belegt": false
     }
    },
    "lob": [
     {
      "text": "Persönliche Beratung in der Werkstatt",
      "url": "https://mitbewerber-a.example/"
     },
     {
      "text": "Hochwertig verarbeitet",
      "url": "https://mitbewerber-a.example/"
     }
    ],
    "kritik": [
     {
      "text": "Lange Lieferzeit",
      "url": "https://mitbewerber-a.example/"
     }
    ]
   },
   {
    "name": "Mitbewerber B",
    "domain": "mitbewerber-b.example",
    "eigen": false,
    "fakten": {
     "einstieg": {
      "wert": "Becher, 15 €",
      "url": "https://mitbewerber-b.example/",
      "belegt": true
     },
     "beispiel": {
      "wert": "Frühstücksset für 2, 60 €",
      "url": "https://mitbewerber-b.example/",
      "belegt": true
     },
     "lieferung": {
      "wert": "1 to 2 Tage, 3,90 €",
      "url": "https://mitbewerber-b.example/",
      "belegt": true
     },
     "konditionen": {
      "wert": "14 Tage Rückgabe",
      "url": "https://mitbewerber-b.example/",
      "belegt": true
     },
     "extras": {
      "wert": "10 % für die Newsletter-Anmeldung",
      "url": "https://mitbewerber-b.example/",
      "belegt": true
     }
    },
    "lob": [
     {
      "text": "Schnelle Lieferung",
      "url": "https://mitbewerber-b.example/"
     }
    ],
    "kritik": [
     {
      "text": "Ware kommt öfter zerbrochen an",
      "url": "https://mitbewerber-b.example/"
     }
    ]
   }
  ],
  "kundschaft_je_feld": {
   "plattform": {
    "kundschaft": "Menschen, die eine Wohnung einrichten und an einem Abend viele Stile vergleichen wollen",
    "suchen": "Große Auswahl, Bewertungen, ein Warenkorb und eine Lieferung",
    "zahlen": "Einzelstücke und Sets; die Plattform behält eine Provision je Verkauf",
    "erreichen": "Suchmaschinen, Pinterest und Einrichtungsmagazine",
    "beleg": {
     "text": "Die Hälfte der Befragten vergleicht vor dem Kauf mehrere Werkstätten (Beispielwert).",
     "url": "https://branchenstudie.example/keramik"
    },
    "vorbild": {
     "name": "Beispiel-Markt",
     "was": "Verkauft Keramik vieler Werkstätten mit einer gemeinsamen Kasse.",
     "url": "https://beispiel-markt.example/"
    }
   },
   "loesung": {
    "kundschaft": "Cafés, kleine Hotels und Restaurants, die regelmäßig Geschirr nachbestellen",
    "suchen": "Gleicher Look über Jahre, schneller Ersatz, eine Ansprechperson",
    "zahlen": "Erstausstattung und ein Jahresvertrag für die Nachlieferung",
    "erreichen": "Gastronomiemessen und Büros für Innenarchitektur",
    "beleg": {
     "text": "Restaurants ersetzen jedes Jahr einen Teil ihres Geschirrs (Beispielwert).",
     "url": "https://branchenstudie.example/keramik"
    },
    "vorbild": {
     "name": "Beispiel-Tafel",
     "was": "Stattet Restaurants mit Geschirr, Logo und Nachlieferung aus.",
     "url": "https://beispiel-tafel.example/"
    }
   },
   "produkt": {
    "kundschaft": "Design-interessierte Haushalte und Menschen, die ein Geschenk suchen",
    "suchen": "Schöne Einzelstücke, ein klarer Preis und schneller Versand",
    "zahlen": "Becher und Sets zum festen Preis, einmalig",
    "erreichen": "Instagram, Geschenkratgeber und dein Newsletter",
    "beleg": {
     "text": "Geschenke sind der häufigste Anlass für handgemachte Keramik (Beispielwert).",
     "url": "https://branchenstudie.example/keramik"
    },
    "vorbild": {
     "name": "Beispiel-Keramik",
     "was": "Verkauft fertige Serien zu festen Preisen im eigenen Shop.",
     "url": "https://beispiel-keramik.example/"
    }
   },
   "projekt": {
    "kundschaft": "Paare vor der Hochzeit und Firmen, die ein Jubiläum planen",
    "suchen": "Eigene Farbe, Gravur und ein sicherer Liefertermin",
    "zahlen": "Ein Angebot je Auftrag, mit Anzahlung",
    "erreichen": "Hochzeitsportale, Eventagenturen und direkte Anfragen",
    "beleg": {
     "text": "Vor dem Sommer steigen Anfragen nach graviertem Geschirr (Beispielwert).",
     "url": "https://branchenstudie.example/keramik"
    },
    "vorbild": {
     "name": "Beispiel-Werkstatt",
     "was": "Fertigt Geschirr auf Bestellung, mit Muster und Freigabe.",
     "url": "https://beispiel-werkstatt.example/"
    }
   }
  },
  "synthese": {
   "titel": "Gutes Produkt, aber Kundschaft findet dich noch zu selten",
   "kurzbefund": "Das Sortiment ist klar und die Seite technisch solide. Bei typischen Kundenfragen tauchen aber meist Mitbewerber auf, und Vertrauenssignale fehlen. Der größte Hebel liegt bei Inhalten zu Kundenfragen und sichtbaren Bewertungen.",
   "staerken": [
    "Klares Sortiment mit sichtbaren Preisen.",
    "Eigenständige Bildsprache.",
    "Seite lädt ohne Tracking und ist datenschutzfreundlich."
   ],
   "bremsen": [
    "Nur in 1 von 4 Kundenfragen genannt.",
    "Keine Bewertungen oder Kundenstimmen sichtbar.",
    "Versand und Rückgabe erst im Checkout.",
    "Keine Messung, welche Kanäle verkaufen."
   ],
   "geschaeftsmodell": {
    "einordnung": "Reiner Direktverkauf mit kleinen Serien. Umsatz hängt stark an Einzelkäufen; wiederkehrende Umsätze fehlen.",
    "hebel": [
     {
      "titel": "Geschenk- und Firmenkunden",
      "text": "Sets für Firmenjubiläen oder Hochzeiten bringen größere Bestellungen."
     },
     {
      "titel": "Nachkauf erleichtern",
      "text": "Einzelteile von Sets nachbestellbar machen und per E-Mail erinnern."
     }
    ],
    "typ": "produkt",
    "begruendung": "Du verkaufst fertige Keramik zu festen Preisen über den eigenen Shop. Sonderanfertigungen oder Zusatzleistungen bietet die Website nicht an.",
    "achsen": {
     "individualisierung": 30,
     "inklusivitaet": 22
    },
    "wettbewerber": [
     {
      "name": "Mitbewerber A",
      "typ": "projekt",
      "achsen": {
       "individualisierung": 68,
       "inklusivitaet": 34
      },
      "begruendung": "Fertigt auf Anfrage und berät persönlich in der Werkstatt."
     },
     {
      "name": "Mitbewerber B",
      "typ": "produkt",
      "achsen": {
       "individualisierung": 14,
       "inklusivitaet": 38
      },
      "begruendung": "Verkauft fertige Sets in großer Auswahl zum festen Preis."
     }
    ],
    "ziel": {
     "typ": "loesung",
     "achsen": {
      "individualisierung": 72,
      "inklusivitaet": 68
     },
     "begruendung": "Einzelkäufe tragen den Umsatz, wiederkehrende Aufträge fehlen. Firmen und Gastronomie brauchen Geschirr, Gravur und Nachlieferung aus einer Hand, und deine Werkstatt kann das leisten.",
     "frontend": "Eine Seite „Für Firmen“ mit Beispielsets, Gravur und Anfrageformular.",
     "backend": "Feste Vorlagen, Kapazitätsplan und ein Ablauf für Angebot, Freigabe und Nachlieferung.",
     "monetarisierung": "Paketpreise je Set, dazu Nachbestellungen und Pflege als jährlicher Rahmenauftrag."
    },
    "wege": [
     {
      "typ": "produkt",
      "titel": "Mehr Serien online",
      "nutzen": "Mehr Auswahl und neue Stücke, die schneller im Shop stehen.",
      "ki_loesung": "Aus Fotos entstehen Titel, Beschreibung, Maße und die englische Fassung. Du prüfst und gibst frei.",
      "erster_test": "Zehn Artikel so einstellen und die Zeit je Artikel messen.",
      "aufwand": "niedrig",
      "risiko": "Falsche Angaben zu Material oder Maßen"
     },
     {
      "typ": "plattform",
      "titel": "Marktplatz für Werkstätten",
      "nutzen": "Keramik vieler kleiner Werkstätten an einem Ort, mit einem Warenkorb.",
      "ki_loesung": "Werkstätten laden ihre Stücke selbst hoch. Die KI prüft Angaben und Fotos und fragt Fehlendes nach. Wer aufgenommen wird, entscheidest du.",
      "erster_test": "Drei Werkstätten mit je fünf Stücken aufnehmen und Rückfragen zählen.",
      "aufwand": "mittel",
      "risiko": "Uneinheitliche Qualität und Lieferzeiten"
     },
     {
      "typ": "projekt",
      "titel": "Geschirr nach Wunsch",
      "nutzen": "Farbe, Form und Gravur passen genau zum eigenen Tisch.",
      "ki_loesung": "Ein Assistent fragt Stückzahl, Farbe und Termin ab und schreibt den Entwurf für das Angebot. Preis und Zusage kommen von dir.",
      "erster_test": "Fünf Anfragen annehmen und Aufwand gegen Preis rechnen.",
      "aufwand": "mittel",
      "risiko": "Viele Absprachen für kleine Aufträge"
     },
     {
      "typ": "loesung",
      "titel": "Ausstattung für Gastronomie",
      "nutzen": "Geschirr, Logo, Ersatzteile und Nachlieferung aus einer Hand.",
      "ki_loesung": "Die KI führt je Betrieb eine Bestandsliste, erkennt Nachbestellungen und bereitet die Lieferung vor. Du bestätigst jede Bestellung.",
      "erster_test": "Mit einem Café drei Monate lang Nachlieferung testen.",
      "aufwand": "hoch",
      "risiko": "Abhängigkeit von wenigen großen Kunden"
     }
    ]
   },
   "wettbewerb": {
    "einordnung": "Mitbewerber A gewinnt über lokale Sichtbarkeit, Mitbewerber B über Preis und Sortiment. Dein Vorteil ist Handarbeit und Fairness, der aber kaum kommuniziert wird.",
    "punkte": [
     "Mitbewerber A erfüllt 11 von 14 technischen Punkten, du weniger.",
     "Beide Mitbewerber zeigen Bewertungen auf der Startseite."
    ]
   },
   "kategorien": [
    {
     "id": "shop",
     "titel": "Shop & Entwicklung",
     "stand": "Der Shop zeigt Produkte und Preise, aber Versand, Rückgabe und Zahlungsarten stehen erst im Checkout.",
     "punkte": [
      {
       "id": "angebot",
       "titel": "Angebot & Sortiment",
       "bewertung": "gut",
       "befund": "Sortiment mit Tassen, Tellern und Sets ist klar gegliedert, Produktseiten zeigen Material und Maße.",
       "verbesserung": "Pflegehinweise und ein Foto „im Gebrauch“ je Produkt ergänzen.",
       "technik": [
        "angebot"
       ]
      },
      {
       "id": "konditionen",
       "titel": "Preise, Versand & Rückgabe",
       "bewertung": "ausbaufaehig",
       "befund": "Preise sind sichtbar, Versandkosten und Rückgabe erst im Checkout.",
       "verbesserung": "Eine Zeile „Versand in 2 bis 3 Tagen, 30 Tage Rückgabe“ direkt unter den Preis setzen.",
       "technik": []
      },
      {
       "id": "kaufweg",
       "titel": "Weg zum Kauf oder zur Anfrage",
       "bewertung": "ausbaufaehig",
       "befund": "Vom Produkt zum Warenkorb sind es zwei Klicks, ein Gast-Checkout ist nicht erkennbar.",
       "verbesserung": "Gast-Bestellung ohne Konto anbieten und den Warenkorb-Button auf dem Handy fixieren.",
       "technik": []
      },
      {
       "id": "vertrauen",
       "titel": "Vertrauen & Belege",
       "bewertung": "fehlt",
       "befund": "Keine Bewertungen, Kundenstimmen oder Siegel auf Start- und Produktseiten.",
       "verbesserung": "Nach jedem Kauf automatisch um eine Bewertung bitten und die besten sichtbar zeigen.",
       "technik": []
      },
      {
       "id": "technik",
       "titel": "Technische Basis",
       "bewertung": "ausbaufaehig",
       "befund": "Seite läuft noch ohne sichere Verbindung, mobil wird sie richtig dargestellt.",
       "verbesserung": "Sichere Verbindung (HTTPS) beim Hosting aktivieren.",
       "technik": [
        "https",
        "viewport",
        "navigation"
       ]
      }
     ],
     "gut": 1,
     "bewertet": 5,
     "ausbau": [
      {
       "titel": "Versand und Rückgabe direkt unter dem Preis",
       "warum": "Unsicherheit beim Versand ist ein häufiger Abbruchgrund im Checkout.",
       "erster_schritt": "Eine Zeile „Versand in 2 bis 3 Tagen, 30 Tage Rückgabe“ unter jeden Preis setzen.",
       "wirkung": "hoch"
      },
      {
       "titel": "Bundles aus häufig gemeinsam gekauften Produkten",
       "warum": "Erhöht den Warenkorbwert ohne neue Kundschaft.",
       "erster_schritt": "Drei Sets aus bestehenden Produkten anlegen und auf der Startseite zeigen.",
       "wirkung": "mittel"
      }
     ]
    },
    {
     "id": "werbung",
     "titel": "Werbung & SEO",
     "stand": "Die Seite wird für allgemeine Suchen kaum gefunden; Wettbewerber besetzen die Kundenfragen.",
     "punkte": [
      {
       "id": "google",
       "titel": "Auffindbarkeit bei Google",
       "bewertung": "ausbaufaehig",
       "befund": "Seitentitel vorhanden, aber keine Kurzbeschreibung für Google und keine Vorschau beim Teilen.",
       "verbesserung": "Kurzbeschreibung mit Angebot und Vorteil hinterlegen, Vorschaubild ergänzen.",
       "technik": [
        "ueberschriften",
        "h1",
        "description",
        "noindex",
        "robots_txt",
        "canonical",
        "titel",
        "vorschau"
       ]
      },
      {
       "id": "inhalte",
       "titel": "Inhalte zu Suchfragen",
       "bewertung": "fehlt",
       "befund": "Keine Seiten, die typische Fragen wie „spülmaschinenfeste Keramik“ beantworten.",
       "verbesserung": "Für jede der vier getesteten Kundenfragen eine eigene Seite anlegen.",
       "technik": []
      },
      {
       "id": "praesenz",
       "titel": "Lokale & externe Präsenz",
       "bewertung": "unklar",
       "befund": "Kein Google-Unternehmensprofil gefunden; Erwähnungen auf anderen Seiten kaum vorhanden.",
       "verbesserung": "Unternehmensprofil anlegen und zwei, drei passende Design-Blogs ansprechen.",
       "technik": []
      },
      {
       "id": "kanaele",
       "titel": "Werbe- & Social-Kanäle",
       "bewertung": "ausbaufaehig",
       "befund": "Instagram ist verlinkt, ein Newsletter ist nicht erkennbar.",
       "verbesserung": "Newsletter-Anmeldung mit kleinem Willkommensvorteil einbauen.",
       "technik": []
      }
     ],
     "gut": 0,
     "bewertet": 3,
     "ausbau": [
      {
       "titel": "Infoseiten zu den häufigsten Kundenfragen",
       "warum": "KI-Assistenten und Google zitieren Seiten, die eine Frage direkt beantworten.",
       "erster_schritt": "Für jede der vier getesteten Fragen eine eigene Seite mit klarer Antwort anlegen.",
       "wirkung": "hoch"
      },
      {
       "titel": "Lokale Sichtbarkeit über Google-Unternehmensprofil",
       "warum": "Mitbewerber A wird bei lokalen Fragen bevorzugt genannt.",
       "erster_schritt": "Profil vollständig ausfüllen, Fotos und Öffnungszeiten ergänzen.",
       "wirkung": "mittel"
      }
     ]
    },
    {
     "id": "ki",
     "titel": "KI & Automatisierung",
     "stand": "Bisher keine KI-gestützten Abläufe sichtbar.",
     "punkte": [
      {
       "id": "sichtbarkeit",
       "titel": "Nennung in KI-Antworten",
       "bewertung": "fehlt",
       "befund": "Nur in 1 von 4 Kundenfragen genannt, auf Platz 3; meist werden Mitbewerber empfohlen.",
       "verbesserung": "Inhalte zu genau diesen Fragen schreiben und Erwähnungen auf anderen Seiten aufbauen.",
       "technik": []
      },
      {
       "id": "lesbarkeit",
       "titel": "Für KI verständlich",
       "bewertung": "ausbaufaehig",
       "befund": "Wenig Text und kein maschinenlesbarer Steckbrief; KI-Assistenten verstehen das Angebot nur teilweise.",
       "verbesserung": "Steckbrief für Google und KI ergänzen und Angebot ausführlicher beschreiben.",
       "technik": [
        "textumfang",
        "anbieter",
        "ki_crawler",
        "strukturdaten"
       ]
      },
      {
       "id": "service",
       "titel": "Automatisierung im Kundenservice",
       "bewertung": "ausbaufaehig",
       "befund": "Kundenfragen laufen nur per E-Mail.",
       "verbesserung": "Einen KI-Assistenten mit den 20 häufigsten Fragen aus dem Postfach starten.",
       "technik": []
      },
      {
       "id": "ablaeufe",
       "titel": "Automatisierung im Betrieb",
       "bewertung": "ausbaufaehig",
       "befund": "Produkttexte werden einzeln von Hand geschrieben.",
       "verbesserung": "Eine Textvorlage festlegen und neue Produkte mit KI vorformulieren lassen.",
       "technik": []
      }
     ],
     "gut": 0,
     "bewertet": 4,
     "ausbau": [
      {
       "titel": "KI-Assistent für Produktfragen",
       "warum": "Beantwortet Fragen zu Größe, Material und Versand rund um die Uhr.",
       "erster_schritt": "Mit den 20 häufigsten Fragen aus dem Postfach starten.",
       "wirkung": "mittel"
      },
      {
       "titel": "Produkttexte mit KI vereinheitlichen",
       "warum": "Gleiche Struktur macht Seiten verständlicher für Menschen und Suchmaschinen.",
       "erster_schritt": "Eine Vorlage festlegen und zehn Produkte überarbeiten.",
       "wirkung": "niedrig"
      }
     ]
    },
    {
     "id": "analytics",
     "titel": "Analytics & BI",
     "stand": "Auf der Startseite ist kein Analyse-Werkzeug erkennbar; Erfolg von Werbung ist so kaum messbar.",
     "punkte": [
      {
       "id": "messung",
       "titel": "Messung & Tracking",
       "bewertung": "fehlt",
       "befund": "Auf der Startseite ist kein Analyse-Werkzeug erkennbar.",
       "verbesserung": "Ein cookieloses Analyse-Werkzeug einbauen.",
       "technik": []
      },
      {
       "id": "ziele",
       "titel": "Klare Ziele & Conversions",
       "bewertung": "ausbaufaehig",
       "befund": "Kauf ist das Ziel, Newsletter oder Geschenkberatung sind als weitere Ziele nicht angelegt.",
       "verbesserung": "Drei Ziele festlegen: Kauf, Newsletter, Kontaktanfrage.",
       "technik": []
      },
      {
       "id": "entscheidungen",
       "titel": "Zahlen für Entscheidungen",
       "bewertung": "unklar",
       "befund": "Ohne Messung ist nicht erkennbar, welche Kanäle verkaufen.",
       "verbesserung": "Monatlich Umsatz, Warenkorbwert, Bestseller und Rückgaben auf einer Seite zusammenfassen.",
       "technik": []
      },
      {
       "id": "wettbewerb",
       "titel": "Wettbewerb im Blick",
       "bewertung": "ausbaufaehig",
       "befund": "Mitbewerber A erfüllt mehr technische Punkte und zeigt Bewertungen.",
       "verbesserung": "Zwei Mitbewerber vierteljährlich auf Preise, Sortiment und Bewertungen ansehen.",
       "technik": []
      }
     ],
     "gut": 0,
     "bewertet": 3,
     "ausbau": [
      {
       "titel": "Datenschutzfreundliche Messung einrichten",
       "warum": "Ohne Zahlen lässt sich nicht sagen, welche Kanäle verkaufen.",
       "erster_schritt": "Ein cookieloses Analyse-Werkzeug einbauen und drei Ziele definieren.",
       "wirkung": "hoch"
      },
      {
       "titel": "Monatliches Umsatz-Dashboard",
       "warum": "Zeigt auf einen Blick Bestseller, Warenkorbwert und Rückgaben.",
       "erster_schritt": "Shop-Export an ein einfaches Dashboard anbinden.",
       "wirkung": "mittel"
      }
     ]
    },
    {
     "id": "gestaltung",
     "titel": "Gestaltung & Inhalte",
     "stand": "Klare Bildsprache, aber das Alleinstellungsmerkmal steht nicht oben auf der Seite.",
     "punkte": [
      {
       "id": "eindruck",
       "titel": "Erster Eindruck & Nutzenversprechen",
       "bewertung": "ausbaufaehig",
       "befund": "Die Hauptüberschrift beschreibt das Sortiment, nicht den Nutzen; Handarbeit und Fairness stehen erst weiter unten.",
       "verbesserung": "Nutzen nach oben: „Handgemachte Keramik für jeden Tag, fair aus Europa“.",
       "technik": []
      },
      {
       "id": "marke",
       "titel": "Marke & Bildsprache",
       "bewertung": "gut",
       "befund": "Eigenständige, ruhige Bildsprache mit einheitlichen Produktfotos.",
       "verbesserung": "Ein paar Werkstattbilder ergänzen, um die Handarbeit sichtbar zu machen.",
       "technik": []
      },
      {
       "id": "texte",
       "titel": "Texte & Tonalität",
       "bewertung": "ausbaufaehig",
       "befund": "Texte sind freundlich, aber knapp und wenig konkret.",
       "verbesserung": "Je Produkt drei kurze Nutzenpunkte statt eines Fließtextes.",
       "technik": []
      },
      {
       "id": "zugang",
       "titel": "Barrierearme Grundlagen",
       "bewertung": "ausbaufaehig",
       "befund": "Einige Bilder ohne Beschreibung.",
       "verbesserung": "Bildbeschreibungen für alle Produktbilder ergänzen.",
       "technik": [
        "alt",
        "linktexte",
        "sprache",
        "zoom",
        "landmarks"
       ]
      },
      {
       "id": "pflicht",
       "titel": "Kontakt & Pflichtangaben",
       "bewertung": "gut",
       "befund": "Impressum, Datenschutz und Kontakt sind verlinkt.",
       "verbesserung": "Telefonnummer oder Chat für schnelle Fragen ergänzen.",
       "technik": [
        "datenschutz",
        "impressum",
        "kontakt"
       ]
      }
     ],
     "gut": 2,
     "bewertet": 5,
     "ausbau": [
      {
       "titel": "Nutzen in die Hauptüberschrift",
       "warum": "Besucher entscheiden in Sekunden, ob sie bleiben.",
       "erster_schritt": "Überschrift auf „Handgemachte Keramik für jeden Tag, fair aus Europa“ testen.",
       "wirkung": "hoch"
      },
      {
       "titel": "Echte Bewertungen zeigen",
       "warum": "Vertrauen ist bei kleinen Shops der größte Hebel.",
       "erster_schritt": "Nach jedem Kauf um eine Bewertung bitten und die besten auf der Startseite zeigen.",
       "wirkung": "mittel"
      }
     ]
    }
   ],
   "strategien": [
    {
     "titel": "B2B-Geschenksets",
     "idee": "Fertige Sets mit Logo-Gravur für Firmen.",
     "warum": "Höhere Bestellwerte und planbare Saisonspitzen.",
     "erster_schritt": "Eine Landingpage und drei Set-Varianten anlegen."
    },
    {
     "titel": "Zwei feste Saison-Kollektionen",
     "idee": "Frühjahr und Herbst je eine kleine Kollektion mit Vorbestellung.",
     "warum": "Planbare Spitzen und ein Grund, wiederzukommen.",
     "erster_schritt": "Frühjahrskollektion mit Vorbestellseite planen."
    },
    {
     "titel": "Zweiter Kanal über einen Marktplatz",
     "idee": "Ausgewählte Produkte auf einem Design-Marktplatz anbieten.",
     "warum": "Marktplatz C wird in mehreren Kundenfragen genannt.",
     "erster_schritt": "Mit zehn Bestsellern testen."
    }
   ],
   "naechste_schritte": [
    {
     "titel": "Infoseiten zu den vier Kundenfragen",
     "text": "Je Frage eine Seite mit direkter Antwort und passenden Produkten.",
     "erster_schritt": "Eine der vier Fragen auswählen und in 5 Sätzen beantworten.",
     "aufwand": "mittel",
     "wirkung": "hoch",
     "bereich": "werbung"
    },
    {
     "titel": "Bewertungen sammeln und zeigen",
     "text": "Nach dem Kauf automatisch um eine Bewertung bitten.",
     "erster_schritt": "Die letzten 20 Käuferinnen und Käufer persönlich um eine Bewertung bitten.",
     "aufwand": "niedrig",
     "wirkung": "hoch",
     "bereich": "gestaltung"
    },
    {
     "titel": "Versand und Rückgabe am Preis",
     "text": "Eine Zeile unter jedem Preis.",
     "erster_schritt": "Eine Zeile mit Versandkosten, Lieferzeit und Rückgabe in die Produktvorlage setzen.",
     "aufwand": "niedrig",
     "wirkung": "hoch",
     "bereich": "shop"
    },
    {
     "titel": "Messung einrichten",
     "text": "Cookielose Analyse mit drei Zielen.",
     "erster_schritt": "",
     "aufwand": "",
     "wirkung": "mittel",
     "bereich": "analytics"
    },
    {
     "titel": "KI-Assistent für Produktfragen",
     "text": "Mit den häufigsten Fragen aus dem Postfach starten.",
     "erster_schritt": "",
     "aufwand": "",
     "wirkung": "mittel",
     "bereich": "ki"
    }
   ],
   "branche": {
    "einordnung": "Im Onlinehandel mit Wohnaccessoires entscheiden Vertrauen, gute Produktfotos und Geschenk-Anlässe. Kleine Marken gewinnen über ihre Geschichte, nicht über den Preis.",
    "pruefpunkte": [
     {
      "titel": "Geschichte hinter dem Produkt",
      "warum": "Handarbeit ist der wichtigste Grund, mehr zu bezahlen.",
      "bewertung": "ausbaufaehig",
      "befund": "Werkstätten werden genannt, aber ohne Bilder oder Namen.",
      "verbesserung": "Je Werkstatt eine kurze Seite mit Fotos und Namen der Töpferin."
     },
     {
      "titel": "Geschenk-Tauglichkeit",
      "warum": "Viele Käufe sind Geschenke.",
      "bewertung": "ausbaufaehig",
      "befund": "Geschenksets vorhanden, aber keine Geschenkverpackung oder Karte wählbar.",
      "verbesserung": "Geschenkverpackung mit Grußkarte als Option im Warenkorb."
     },
     {
      "titel": "Pflege und Haltbarkeit",
      "warum": "Keramik-Käufer fragen nach Spülmaschine und Mikrowelle.",
      "bewertung": "gut",
      "befund": "Spülmaschinenfest steht bei jedem Produkt.",
      "verbesserung": "Eine Pflegeseite verlinken, die auch Mikrowelle und Backofen erklärt."
     },
     {
      "titel": "Nachkaufbarkeit",
      "warum": "Geschirr wird ergänzt, Teile gehen kaputt.",
      "bewertung": "fehlt",
      "befund": "Einzelteile aus Sets sind nicht einzeln bestellbar.",
      "verbesserung": "Einzelteile aller Sets einzeln anbieten."
     }
    ]
   },
   "methoden": [
    {
     "methode": "Werkstatt-Einblicke als Inhalt",
     "beschreibung": "Kurze Videos aus der Produktion auf Produktseiten und Social Media.",
     "beispiel": "Mitbewerber A zeigt zu jeder Serie ein 20-Sekunden-Video aus der Werkstatt.",
     "nutzung": "nein",
     "erster_schritt": "Fünf kurze Clips drehen und auf die meistverkauften Produkte setzen."
    },
    {
     "methode": "Bewertungen mit Fotos",
     "beschreibung": "Kundschaft lädt Fotos vom Tisch hoch; die besten erscheinen auf der Produktseite.",
     "beispiel": "Mitbewerber B zeigt über 300 Fotobewertungen.",
     "nutzung": "nein",
     "erster_schritt": "Nach jedem Kauf um eine Bewertung mit Foto bitten."
    },
    {
     "methode": "Firmengeschenke als eigene Seite",
     "beschreibung": "Angebot für Kundengeschenke mit Staffelpreisen und Gravur.",
     "beispiel": "Marktplatz C hat eine eigene Rubrik für Firmengeschenke.",
     "nutzung": "nein",
     "erster_schritt": "Eine Seite „Für Firmen“ mit Anfrageformular anlegen."
    }
   ],
   "benchmark_vergleich": [
    {
     "kennzahl": "Conversion-Rate Wohnaccessoires",
     "fachbegriff": "Conversion Rate (CR)",
     "erklaerung": "Anteil der Besuche, die kaufen",
     "branchenwert": "1,5 bis 2,5 %",
     "quelle": "Branchenstudie (Beispiel)",
     "du": "≈ 1,5 %",
     "einordnung": "Ohne Messung nicht vergleichbar; fehlende Versandinfos am Preis sprechen eher für einen Wert darunter.",
     "status": "unbekannt"
    },
    {
     "kennzahl": "Durchschnittlicher Warenkorb",
     "fachbegriff": "Average Order Value (AOV)",
     "erklaerung": "Durchschnittlicher Betrag pro Bestellung",
     "branchenwert": "65 €",
     "quelle": "Branchenstudie (Beispiel)",
     "du": "≈ 65 €",
     "einordnung": "Preise zwischen 18 und 90 € mit Sets ab 64 € liegen in diesem Bereich.",
     "status": "gleich"
    },
    {
     "kennzahl": "Anteil Käufe mit Bewertungen gelesen",
     "fachbegriff": "Social Proof",
     "erklaerung": "Vertrauen durch Urteile anderer Kunden",
     "branchenwert": "9 von 10",
     "quelle": "Umfrage (Beispiel)",
     "du": "",
     "einordnung": "Der Shop zeigt keine Bewertungen.",
     "status": "schlechter"
    }
   ],
   "aice_loesungen": [
    {
     "titel": "Werkstatt einreichen mit Vorbewertung",
     "art": "website_funktion",
     "problem": "Neue Werkstätten melden sich per E-Mail, Auswahl dauert Wochen.",
     "loesung": "Formular mit Foto-Upload; ein KI-Agent prüft Stil und Preis und schlägt die besten vor.",
     "ablauf": [
      "Werkstatt lädt Fotos hoch",
      "KI bewertet Stil und Preis",
      "Top-Kandidaten im Postfach"
     ],
     "nutzen": "+2 Serien",
     "nutzen_bezug": "neue Kollektionen pro Quartal",
     "nutzen_herkunft": "annahme",
     "quelle_url": "",
     "aufwand": "niedrig",
     "potenzial": "hoch",
     "top": true,
     "warum_top": "Mehr Sortiment ohne Mehraufwand; in zwei Wochen umsetzbar."
    },
    {
     "titel": "KI-Assistent für Produktfragen",
     "art": "chatbot",
     "problem": "Fragen zu Pflege und Versand bleiben unbeantwortet, Kauf bricht ab.",
     "loesung": "Assistent auf jeder Produktseite, beantwortet Pflege-, Versand- und Geschenkfragen.",
     "ablauf": [
      "Frage auf der Produktseite",
      "Antwort aus Shopdaten",
      "Link in den Warenkorb"
     ],
     "nutzen": "+10 %",
     "nutzen_bezug": "mehr Käufe bei Fragenden",
     "nutzen_herkunft": "annahme",
     "quelle_url": "",
     "aufwand": "mittel",
     "potenzial": "mittel",
     "top": false,
     "warum_top": ""
    },
    {
     "titel": "Bewertungen automatisch einsammeln",
     "art": "automation",
     "problem": "Der Shop zeigt keine Bewertungen.",
     "loesung": "Nach der Lieferung automatische Bitte um Bewertung mit Foto, Antwort per KI-Entwurf.",
     "ablauf": [
      "Lieferung bestätigt",
      "Mail mit Bewertungslink",
      "Bewertung auf Produktseite"
     ],
     "nutzen": "9 von 10",
     "nutzen_bezug": "lesen vor dem Kauf Bewertungen",
     "nutzen_herkunft": "benchmark",
     "quelle_url": "https://umfrage.example/bewertungen",
     "aufwand": "niedrig",
     "potenzial": "mittel",
     "top": false,
     "warum_top": ""
    }
   ],
   "umsatz_schaetzung": {
    "von": "20.000 €",
    "bis": "40.000 €",
    "zeitraum": "pro Jahr (Beispiel)",
    "bestellungen": "25 bis 40 pro Monat",
    "methode": "Geschätzt aus Besuchen, Branchen-Conversion und Warenkorb aus den Shop-Preisen.",
    "rechnung": "2.000 Besuche × 1,5 bis 2,5 % × 65 € × 12 ≈ 23.000 bis 39.000 €, vorsichtig gerundet",
    "annahmen": [
     {
      "groesse": "Besuche pro Monat",
      "wert": "2.000",
      "grund": "Schätzung eines Traffic-Tools",
      "herkunft": "quelle",
      "quelle_url": "https://traffic-tool.example/beispiel-shop"
     },
     {
      "groesse": "Kaufquote",
      "wert": "1,5 bis 2,5 %",
      "grund": "Üblich bei Wohnaccessoires",
      "herkunft": "benchmark",
      "quelle_url": "https://branchenstudie.example/conversion"
     },
     {
      "groesse": "Je Bestellung",
      "wert": "65 €",
      "grund": "Mitte deiner Preise im Shop",
      "herkunft": "website",
      "quelle_url": ""
     }
    ],
    "sicherheit": "mittel",
    "einordnung": "Ein kleiner Shop mit Luft nach oben: schon 0,5 Prozentpunkte mehr Conversion wären rund 8.000 € im Jahr."
   },
   "social": {
    "einordnung": "Bei handgemachter Keramik verkaufen Bilder und Geschichten: Instagram und Pinterest sind die Schaufenster der Branche. Der Shop ist auf Instagram vertreten, nutzt den Kanal aber eher als Produktkatalog (erfundenes Beispiel).",
    "werbung": "Für den Shop wurden keine Anzeigen gefunden. Mitbewerber A schaltet laut Werbebibliothek Anzeigen mit Werkstatt-Videos (Beispiel).",
    "empfehlung": "Pinterest als Geschenke-Schaufenster: je Anlass (Hochzeit, Einzug, Weihnachten) eine Pinnwand mit 15 Pins, jeder direkt auf das Produkt verlinkt. Pinterest wird oft Wochen vor dem Kauf genutzt, die Pins bringen also langfristig Besuche (Beispiel).",
    "kanaele": [
     {
      "kanal": "Instagram",
      "du": "Profil verlinkt, vor allem Produktfotos, kaum Bilder im Alltag.",
      "wettbewerb": "Mitbewerber A zeigt wöchentlich kurze Clips aus der Werkstatt.",
      "bewertung": "ausbaufaehig"
     },
     {
      "kanal": "Pinterest",
      "du": "Kein Profil gefunden.",
      "wettbewerb": "Mitbewerber B pinnt Tischdeko-Ideen mit Links zum Shop.",
      "bewertung": "fehlt"
     },
     {
      "kanal": "Newsletter",
      "du": "Keine Anmeldung auf der Seite erkennbar.",
      "wettbewerb": "Beide Mitbewerber bieten 10 % für die Anmeldung.",
      "bewertung": "fehlt"
     }
    ]
   },
   "wettbewerber_strategien": [
    {
     "name": "Mitbewerber A",
     "positionierung": "Handwerk mit Gesicht: jede Serie mit Namen der Töpferin.",
     "schwerpunkte": [
      "Handwerk zeigen",
      "Lokale Nähe",
      "Gesichter"
     ],
     "massnahmen": [
      "Werkstatt-Clips",
      "Töpfermärkte",
      "Google-Fotos",
      "Video-Anzeigen"
     ],
     "werbung": "Anzeigen mit Werkstatt-Videos (Beispiel).",
     "wirkung": "stark",
     "wirkung_grund": "Viele Bewertungen und die meisten KI-Nennungen deuten auf ein Vorgehen, das trägt.",
     "lernen": "Google-Profil mit aktuellen Fotos und Antworten pflegen.",
     "usp": "Jede Serie mit Namen der Töpferin",
     "preis": "hoch · 35 bis 140 €",
     "umsatz_von": "150.000 €",
     "umsatz_bis": "300.000 €",
     "umsatz_herkunft": "schaetzung",
     "umsatz_basis": "≈ 4 Mitarbeitende, 300 Google-Bewertungen (Beispiel)",
     "staerke": "Starke Marke, viele Google-Bewertungen",
     "schwaeche": "Hohe Preise, wenig Geschenk-Sets"
    },
    {
     "name": "Mitbewerber B",
     "positionierung": "Günstige Sets für Anlässe, schnell geliefert.",
     "schwerpunkte": [
      "Preis",
      "Sets für Anlässe"
     ],
     "massnahmen": [
      "Pinterest-Ideen",
      "Newsletter-Rabatt",
      "Anlass-Sets",
      "Schnelle Lieferung"
     ],
     "werbung": "Keine Anzeigen gefunden.",
     "wirkung": "mittel",
     "wirkung_grund": "Gute Auswahl, aber wenig sichtbare Bindung an die Marke.",
     "lernen": "Versandkostenfrei-Grenze zeigen, damit der Warenkorb wächst.",
     "usp": "Fertige Sets für jeden Anlass",
     "preis": "niedrig · 15 bis 60 €",
     "umsatz_von": "400.000 €",
     "umsatz_bis": "700.000 €",
     "umsatz_herkunft": "quelle",
     "umsatz_basis": "Veröffentlichter Umsatz 2024 (Beispiel)",
     "staerke": "Große Auswahl, schnelle Lieferung",
     "schwaeche": "Massenware, kaum Handwerk"
    }
   ],
   "du_preis": "mittel · 18 bis 90 €",
   "erfolgsfaktoren": [
    {
     "begriff": "Social Proof",
     "erklaerung": "Vertrauen durch Bewertungen und Fotos",
     "warum": "Handgemachtes kostet mehr; Käufer suchen Bestätigung.",
     "stand": "fehlt",
     "befund": "Keine Bewertungen im Shop sichtbar."
    },
    {
     "begriff": "Average Order Value (AOV)",
     "erklaerung": "Betrag pro Bestellung",
     "warum": "Versandkosten fressen bei kleinen Bestellungen die Marge.",
     "stand": "ausbaufaehig",
     "befund": "Sets vorhanden, aber keine Versandkostenfrei-Grenze."
    },
    {
     "begriff": "Wiederkaufrate",
     "erklaerung": "Anteil der Kundschaft, die erneut kauft",
     "warum": "Geschirr wird nachgekauft und ergänzt.",
     "stand": "unklar",
     "befund": "Kein Newsletter-Angebot im Shop gefunden."
    },
    {
     "begriff": "Saisonalität",
     "erklaerung": "Umsatzspitzen zu Festen und Anlässen",
     "warum": "Ein großer Teil der Käufe sind Geschenke.",
     "stand": "ausbaufaehig",
     "befund": "Keine Geschenk- oder Anlass-Seiten."
    },
    {
     "begriff": "Local Pack",
     "erklaerung": "Google-Kartenergebnisse bei lokalen Suchen",
     "warum": "Viele suchen nach Töpferei in der Nähe.",
     "stand": "gut",
     "befund": "Google-Profil vorhanden und gepflegt."
    }
   ],
   "wettbewerb_tief": {
    "platz": "Für alle, die handgemachte Keramik mit nachvollziehbarer Herkunft suchen und dafür keine 100 € ausgeben wollen.",
    "luecken": [
     {
      "titel": "Bezahlbar und handgemacht",
      "beleg": "Mitbewerber A startet bei 35 €, Mitbewerber B ist günstig, aber Massenware.",
      "zug": "Eine kleine Einstiegsserie unter 30 € mit Namen der Werkstatt zeigen."
     },
     {
      "titel": "Bruchsicher verpackt",
      "beleg": "Bei Mitbewerber B bemängeln Käuferinnen und Käufer mehrfach zerbrochene Ware.",
      "zug": "Kostenlosen Ersatz bei Bruch zusagen und neben dem Preis nennen."
     },
     {
      "titel": "Schnelle Geschenke",
      "beleg": "Mitbewerber A nennt bis zu 10 Tage Lieferzeit.",
      "zug": "Lagerware mit Lieferung in 2 bis 3 Tagen als Geschenk-Auswahl bündeln."
     }
    ],
    "duelle": [
     {
      "name": "Mitbewerber A",
      "fuer_dich": "Günstigerer Einstieg und schnellere Lieferung",
      "fuer_sie": "Viele Bewertungen und Werkstatt zum Anfassen"
     },
     {
      "name": "Mitbewerber B",
      "fuer_dich": "Echte Handarbeit mit bekannter Herkunft",
      "fuer_sie": "Fertige Sets und größere Auswahl"
     }
    ]
   },
   "wettbewerb_ideen": [
    {
     "titel": "Werkstatt-Reihe mit Namen",
     "idee": "Wöchentlich ein kurzer Clip aus einer Werkstatt, verlinkt aufs gezeigte Stück.",
     "vorbild": "Mitbewerber A",
     "kennzahl": {
      "wert": "+10 %",
      "bezug": "mehr Besuche aus Social Media",
      "quelle_name": "",
      "quelle_url": "",
      "herkunft": "annahme"
     },
     "aufwand": "mittel",
     "potenzial": "hoch",
     "erster_schritt": "Fünf Clips mit zwei Werkstätten drehen."
    },
    {
     "titel": "Sets nach Anlass",
     "idee": "Bestehende Stücke zu Sets für Hochzeit, Einzug und Geburtstag bündeln.",
     "vorbild": "Mitbewerber B",
     "kennzahl": {
      "wert": "+15 %",
      "bezug": "höherer Warenkorb bei Set-Käufen",
      "quelle_name": "",
      "quelle_url": "",
      "herkunft": "annahme"
     },
     "aufwand": "niedrig",
     "potenzial": "mittel",
     "erster_schritt": "Drei Sets zusammenstellen und fotografieren."
    },
    {
     "titel": "Bewertungen einsammeln",
     "idee": "Nach jeder Lieferung um eine Bewertung mit Foto bitten.",
     "vorbild": "Mitbewerber A",
     "kennzahl": {
      "wert": "9 von 10",
      "bezug": "lesen vor dem Kauf Bewertungen",
      "quelle_name": "Umfrage (Beispiel)",
      "quelle_url": "https://beispiel-studie.example/",
      "herkunft": "benchmark"
     },
     "aufwand": "niedrig",
     "potenzial": "hoch",
     "erster_schritt": "Bewertungs-Mail nach Lieferung einrichten."
    }
   ],
   "wachstum": {
    "hauptidee": {
     "titel": "Firmengeschenke als zweites Standbein",
     "richtung": "neuer_markt",
     "kernidee": "Fertige Geschenksets mit kleiner Logo-Gravur für Firmen, die Kundschaft oder Team zu Weihnachten und Jubiläen beschenken. Wenige feste Sets, klare Staffelpreise, Bestellung über ein kurzes Formular.",
     "warum": "Die Sets gibt es schon, die Werkstätten können gravieren, und eine Bestellung bringt so viel wie zwanzig Einzelkäufe.",
     "zielgruppe": "Agenturen, Kanzleien und kleine Firmen in der Region mit 10 bis 100 Beschäftigten.",
     "angebot": "Drei Sets (Tassen-Duo, Frühstücksset, Teller-Set) ab 20 Stück, mit Gravur und Grußkarte.",
     "kanaele": "Eigene Seite „Für Firmen“, LinkedIn-Posts, persönliche Ansprache von zehn Firmen.",
     "ablauf": [
      {
       "titel": "Sets festlegen",
       "text": "Drei Sets mit Staffelpreisen kalkulieren."
      },
      {
       "titel": "Seite bauen",
       "text": "Eine Seite mit Fotos, Preisen und Anfrageformular."
      },
      {
       "titel": "Zehn Firmen ansprechen",
       "text": "Mit einem Musterset vorbeigehen oder schicken."
      },
      {
       "titel": "Vor dem Herbst starten",
       "text": "Bestellungen für Weihnachten bis Oktober einsammeln."
      }
     ],
     "messen": "Anfragen pro Monat, Abschlussquote, durchschnittliche Bestellgröße.",
     "risiko": "Die Werkstätten schaffen große Mengen nicht rechtzeitig: Kapazität vorher klären.",
     "erster_schritt": "Mit der größten Werkstatt klären, wie viele gravierte Sets bis November möglich sind.",
     "aufwand": "mittel",
     "potenzial": "hoch"
    },
    "einordnung": "Am schnellsten wächst der Shop über größere Bestellungen und wiederkehrende Käufe, nicht über mehr Sortiment.",
    "optionen": [
     {
      "richtung": "horizontal",
      "titel": "Passende Wohnaccessoires",
      "idee": "Vasen, Leinen-Servietten und Holzbretter aus denselben Werkstätten.",
      "warum": "Gleiche Kundschaft, größerer Warenkorb.",
      "erster_schritt": "Drei Produkte als Ergänzung zu den Bestsellern testen.",
      "aufwand": "mittel",
      "potenzial": "mittel"
     },
     {
      "richtung": "vertikal_rueck",
      "titel": "Eigene Serie mit einer Werkstatt",
      "idee": "Eine exklusive Serie nur für den Shop entwickeln lassen.",
      "warum": "Höhere Marge und ein Grund, genau hier zu kaufen.",
      "erster_schritt": "Mit der stärksten Werkstatt über eine Kleinserie sprechen.",
      "aufwand": "hoch",
      "potenzial": "hoch"
     },
     {
      "richtung": "vertikal_vor",
      "titel": "Pop-up und Workshops",
      "idee": "Töpfer-Workshops und Pop-up-Verkauf in der eigenen Stadt.",
      "warum": "Direkter Kontakt schafft Stammkundschaft.",
      "erster_schritt": "Einen Workshop-Termin mit Anmeldeseite anbieten.",
      "aufwand": "mittel",
      "potenzial": "mittel"
     },
     {
      "richtung": "neuer_markt",
      "titel": "Firmenkunden und Gastronomie",
      "idee": "Geschirr für Cafés und Kundengeschenke für Firmen.",
      "warum": "Größere Bestellungen, planbarer Umsatz.",
      "erster_schritt": "Zehn Cafés in der Region mit einem Musterset ansprechen.",
      "aufwand": "mittel",
      "potenzial": "hoch"
     }
    ]
   },
   "szenario": {
    "titel": "Was Bewertungen und Versandinfos bringen können",
    "rechnung": "2.000 × (2,0 % − 1,5 %) × 65 € = 650 € pro Monat",
    "ergebnis": "rund 650 € mehr Umsatz pro Monat",
    "annahmen": [
     {
      "groesse": "Besucher pro Monat",
      "wert": "2.000",
      "herkunft": "annahme"
     },
     {
      "groesse": "Conversion heute",
      "wert": "1,5 %",
      "herkunft": "benchmark"
     },
     {
      "groesse": "Conversion mit Bewertungen und Versandinfo",
      "wert": "2,0 %",
      "herkunft": "annahme"
     },
     {
      "groesse": "Warenkorb",
      "wert": "65 €",
      "herkunft": "benchmark"
     }
    ]
   }
  },
  "quellen": [
   {
    "url": "https://mitbewerber-a.example/",
    "titel": "Mitbewerber A (Beispiel)"
   }
  ]
 }
};
window.AICE_BEISPIEL_EN = {
 "lauf": "beispiel",
 "fertig": true,
 "beispiel": true,
 "checks": [
  {
   "rolle": "haupt",
   "eingabe": "example-shop.example",
   "stage": "fertig",
   "report": {
    "version": 1,
    "id": "beispielhaupt",
    "art": "beispiel",
    "erstellt": "2026-12-13T10:00:00+01:00",
    "eingabe": "example-shop.example",
    "final_url": "http://example-shop.example/",
    "domain": "example-shop.example",
    "http_status": 200,
    "weiterleitungen": [],
    "bytes": 1298,
    "status": "vollstaendig",
    "kurzbefund": "12 of 23 points checked are met. 11 need attention, first: HTTPS on the final address.",
    "kategorien": [
     {
      "key": "inhalte",
      "titel": "Content & answers",
      "erfuellt": 1,
      "geprueft": 5,
      "befunde": [
       {
        "id": "textumfang",
        "titel": "Readable text in the HTML",
        "status": "hinweis",
        "beobachtung": "About 87 words of readable text in the delivered HTML.",
        "beleg": "87 words (excluding scripts, styles, head)",
        "quelle": "Text nodes in the HTML, without running JavaScript",
        "naechster_schritt": "Put your offer, target group and frequently asked questions on the page as text.",
        "grund": "Some search systems and AI crawlers do not see content that only appears via JavaScript. JavaScript was not run.",
        "prio": 48
       },
       {
        "id": "anbieter",
        "titel": "Business name machine-readable",
        "status": "hinweis",
        "beobachtung": "No business name found in structured data or og:site_name.",
        "beleg": "0 Organization/Store entries, no og:site_name",
        "quelle": "JSON-LD (Organization/Store/WebSite) or og:site_name",
        "naechster_schritt": "Add an Organization or Store entry with name, address and logo.",
        "grund": "This makes it clear who is behind the offer.",
        "prio": 52
       },
       {
        "id": "ueberschriften",
        "titel": "Structure through headings",
        "status": "hinweis",
        "beobachtung": "3 headings, 1 of them H2; 1 skip(s) in the hierarchy (e.g. H1 → H3).",
        "beleg": "H1 › H3 › H2",
        "quelle": "<h1> to <h6> in document order",
        "naechster_schritt": "Structure sections with H2/H3 in consecutive levels.",
        "grund": "Clear sections make content easier to quote for people and AI assistants.",
        "prio": 58
       },
       {
        "id": "ki_crawler",
        "titel": "robots.txt for AI crawlers",
        "status": "hinweis",
        "beobachtung": "5 of 6 AI crawlers checked may fetch this address. Blocked: GPTBot.",
        "beleg": "GPTBot: blocked, OAI-SearchBot: allowed, ChatGPT-User: allowed, PerplexityBot: allowed, ClaudeBot: allowed, Google-Extended: allowed",
        "quelle": "http://example-shop.example/robots.txt",
        "naechster_schritt": "Decide whether the block is intended. For visibility in AI search, allow the search crawlers.",
        "grund": "Only the rules in robots.txt are checked, not whether AI services actually use the page.",
        "prio": 65
       },
       {
        "id": "angebot",
        "titel": "Topic and offer recognisable",
        "status": "manuell",
        "beobachtung": "Cannot be rated automatically. Title, H1 and description for you to read:",
        "beleg": "Title: “Example Shop | Natural Cosmetics” · H1: “Natural cosmetics that suit you” · Description: “missing”",
        "quelle": "<title>, <h1>, meta description",
        "naechster_schritt": "Check: do these three places clearly say what is offered, for whom and where?",
        "grund": "The clearer these places are, the easier it is for people and AI assistants to understand the offer. This check does not measure whether AI services actually mention the page.",
        "prio": 70
       },
       {
        "id": "h1",
        "titel": "Main heading (H1)",
        "status": "ok",
        "beobachtung": "Exactly one H1 present.",
        "beleg": "“Natural cosmetics that suit you”",
        "quelle": "<h1> in the HTML",
        "naechster_schritt": "No action needed.",
        "grund": "",
        "prio": 30
       }
      ]
     },
     {
      "key": "technik",
      "titel": "Technology & structure",
      "erfuellt": 6,
      "geprueft": 9,
      "befunde": [
       {
        "id": "https",
        "titel": "HTTPS on the final address",
        "status": "fehlt",
        "beobachtung": "The final address is served without HTTPS.",
        "beleg": "http://example-shop.example/",
        "quelle": "Final address after redirects",
        "naechster_schritt": "Activate an HTTPS certificate and permanently redirect http to https.",
        "grund": "Browsers warn about pages without HTTPS; forms and trust suffer.",
        "prio": 10
       },
       {
        "id": "description",
        "titel": "Meta description",
        "status": "fehlt",
        "beobachtung": "No meta description found.",
        "beleg": "0 of 1 expected entries",
        "quelle": "<meta name=\"description\">",
        "naechster_schritt": "Add a short description (about 120 to 160 characters) with your offer and its benefit.",
        "grund": "Without a description, search engines pick a text snippet themselves.",
        "prio": 20
       },
       {
        "id": "strukturdaten",
        "titel": "Structured data",
        "status": "hinweis",
        "beobachtung": "No structured data found.",
        "beleg": "0 JSON-LD blocks, 0 microdata entries",
        "quelle": "script type=\"application/ld+json\", itemtype",
        "naechster_schritt": "Add Organization or Store and matching page types as JSON-LD.",
        "grund": "Structured data describes the business, products and articles in a machine-readable way.",
        "prio": 50
       },
       {
        "id": "noindex",
        "titel": "Indexing signal (noindex)",
        "status": "ok",
        "beobachtung": "No noindex found in meta tag or header.",
        "beleg": "robots meta: none; X-Robots-Tag: none",
        "quelle": "<meta name=\"robots\"> and HTTP headers",
        "naechster_schritt": "No action needed.",
        "grund": "noindex keeps pages out of search results. This check does not measure whether the page is actually on Google.",
        "prio": 1
       },
       {
        "id": "robots_txt",
        "titel": "robots.txt for search engines",
        "status": "ok",
        "beobachtung": "According to robots.txt, Googlebot may fetch this address.",
        "beleg": "4 rule lines in http://example-shop.example/robots.txt",
        "quelle": "http://example-shop.example/robots.txt",
        "naechster_schritt": "No action needed.",
        "grund": "robots.txt controls which areas search engines may fetch.",
        "prio": 5
       },
       {
        "id": "viewport",
        "titel": "Viewport for mobile devices",
        "status": "ok",
        "beobachtung": "Viewport meta with width=device-width present.",
        "beleg": "width=device-width, initial-scale=1",
        "quelle": "<meta name=\"viewport\">",
        "naechster_schritt": "No action needed.",
        "grund": "Without a viewport, the page is shown shrunk on phones. Load time was not measured.",
        "prio": 25
       },
       {
        "id": "canonical",
        "titel": "Canonical",
        "status": "ok",
        "beobachtung": "The canonical points to this address.",
        "beleg": "http://example-shop.example/",
        "quelle": "<link rel=\"canonical\">",
        "naechster_schritt": "No action needed.",
        "grund": "A different canonical asks search engines to prefer another page.",
        "prio": 35
       },
       {
        "id": "titel",
        "titel": "Page title",
        "status": "ok",
        "beobachtung": "Title present (32 characters).",
        "beleg": "“Example Shop | Natural Cosmetics”",
        "quelle": "<title> in the HTML",
        "naechster_schritt": "No action needed.",
        "grund": "Titles that are too short or very long are often cut off or replaced in search results.",
        "prio": 40
       },
       {
        "id": "navigation",
        "titel": "Navigation",
        "status": "ok",
        "beobachtung": "1 <nav> area(s) with 4 links in total.",
        "beleg": "4 links in <nav>, 6 links in total",
        "quelle": "<nav> and <a> in the HTML",
        "naechster_schritt": "No action needed.",
        "grund": "A recognisable navigation helps people, screen readers and search engines find important pages.",
        "prio": 60
       }
      ]
     },
     {
      "key": "barrierearm",
      "titel": "Accessibility basics",
      "erfuellt": 3,
      "geprueft": 5,
      "befunde": [
       {
        "id": "alt",
        "titel": "Alternative text for images",
        "status": "fehlt",
        "beobachtung": "2 of 4 images without an alt attribute. 1 of 4 with an empty alt (correct for purely decorative images, not counted as an error).",
        "beleg": "1 with text, 1 empty, 2 missing",
        "quelle": "<img alt> in the HTML",
        "naechster_schritt": "Add short descriptions for content images (e.g. products); mark decorative images with alt=\"\".",
        "grund": "Screen readers and image search need alternative text for content images.",
        "prio": 28
       },
       {
        "id": "linktexte",
        "titel": "Links with recognisable text",
        "status": "hinweis",
        "beobachtung": "1 of 6 links without recognisable text (no text, no aria-label, no image alt).",
        "beleg": "/cart",
        "quelle": "<a> in the HTML",
        "naechster_schritt": "Give icon links an aria-label or visible text.",
        "grund": "Screen readers read out links without text simply as “link”.",
        "prio": 46
       },
       {
        "id": "sprache",
        "titel": "Page language",
        "status": "ok",
        "beobachtung": "The language is set with lang=\"en\".",
        "beleg": "lang=\"en\"",
        "quelle": "<html lang>",
        "naechster_schritt": "No action needed.",
        "grund": "Screen readers use it to choose the right pronunciation.",
        "prio": 32
       },
       {
        "id": "zoom",
        "titel": "Zooming allowed",
        "status": "ok",
        "beobachtung": "The viewport allows zooming.",
        "beleg": "width=device-width, initial-scale=1",
        "quelle": "<meta name=\"viewport\">",
        "naechster_schritt": "No action needed.",
        "grund": "People with poor eyesight need to be able to zoom in on their phones.",
        "prio": 34
       },
       {
        "id": "landmarks",
        "titel": "Page regions (main/nav)",
        "status": "ok",
        "beobachtung": "<main>: yes, <nav>: 1.",
        "beleg": "main 1 of 1, nav 1 of 1",
        "quelle": "<main>, <nav>, role=main",
        "naechster_schritt": "No action needed.",
        "grund": "Page regions let screen readers jump to the content.",
        "prio": 64
       }
      ]
     },
     {
      "key": "vertrauen",
      "titel": "Visibility & trust",
      "erfuellt": 2,
      "geprueft": 4,
      "befunde": [
       {
        "id": "datenschutz",
        "titel": "Privacy policy linked",
        "status": "hinweis",
        "beobachtung": "No matching link found in the HTML.",
        "beleg": "0 of 6 links match",
        "quelle": "Link texts and targets in the HTML",
        "naechster_schritt": "Link the privacy policy from every page.",
        "grund": "Clear details about who runs the site build trust. Legal completeness is not checked.",
        "prio": 44
       },
       {
        "id": "vorschau",
        "titel": "Preview when shared (Open Graph)",
        "status": "hinweis",
        "beobachtung": "og:title and/or og:image missing.",
        "beleg": "og:title: yes, og:image: no",
        "quelle": "<meta property=\"og:*\">",
        "naechster_schritt": "Add og:title, og:description and og:image.",
        "grund": "Determines how links look in messengers and social networks.",
        "prio": 66
       },
       {
        "id": "impressum",
        "titel": "Legal notice (Impressum) linked",
        "status": "ok",
        "beobachtung": "Link found.",
        "beleg": "“Legal notice” → /legal-notice",
        "quelle": "Link texts and targets in the HTML",
        "naechster_schritt": "No action needed.",
        "grund": "Clear details about who runs the site build trust. Legal completeness is not checked.",
        "prio": 44
       },
       {
        "id": "kontakt",
        "titel": "Contact option visible",
        "status": "ok",
        "beobachtung": "Link found.",
        "beleg": "“Contact” → /contact",
        "quelle": "Link texts and targets in the HTML",
        "naechster_schritt": "No action needed.",
        "grund": "Clear details about who runs the site build trust. Legal completeness is not checked.",
        "prio": 44
       }
      ]
     }
    ],
    "prioritaeten": [
     {
      "id": "https",
      "titel": "HTTPS on the final address",
      "status": "fehlt",
      "kategorie": "Technology & structure",
      "grund": "Browsers warn about pages without HTTPS; forms and trust suffer.",
      "naechster_schritt": "Activate an HTTPS certificate and permanently redirect http to https.",
      "prio": 10,
      "rang": 1
     },
     {
      "id": "description",
      "titel": "Meta description",
      "status": "fehlt",
      "kategorie": "Technology & structure",
      "grund": "Without a description, search engines pick a text snippet themselves.",
      "naechster_schritt": "Add a short description (about 120 to 160 characters) with your offer and its benefit.",
      "prio": 20,
      "rang": 2
     },
     {
      "id": "alt",
      "titel": "Alternative text for images",
      "status": "fehlt",
      "kategorie": "Accessibility basics",
      "grund": "Screen readers and image search need alternative text for content images.",
      "naechster_schritt": "Add short descriptions for content images (e.g. products); mark decorative images with alt=\"\".",
      "prio": 28,
      "rang": 3
     },
     {
      "id": "datenschutz",
      "titel": "Privacy policy linked",
      "status": "hinweis",
      "kategorie": "Visibility & trust",
      "grund": "Clear details about who runs the site build trust. Legal completeness is not checked.",
      "naechster_schritt": "Link the privacy policy from every page.",
      "prio": 44,
      "rang": 4
     },
     {
      "id": "linktexte",
      "titel": "Links with recognisable text",
      "status": "hinweis",
      "kategorie": "Accessibility basics",
      "grund": "Screen readers read out links without text simply as “link”.",
      "naechster_schritt": "Give icon links an aria-label or visible text.",
      "prio": 46,
      "rang": 5
     },
     {
      "id": "textumfang",
      "titel": "Readable text in the HTML",
      "status": "hinweis",
      "kategorie": "Content & answers",
      "grund": "Some search systems and AI crawlers do not see content that only appears via JavaScript. JavaScript was not run.",
      "naechster_schritt": "Put your offer, target group and frequently asked questions on the page as text.",
      "prio": 48,
      "rang": 6
     },
     {
      "id": "strukturdaten",
      "titel": "Structured data",
      "status": "hinweis",
      "kategorie": "Technology & structure",
      "grund": "Structured data describes the business, products and articles in a machine-readable way.",
      "naechster_schritt": "Add Organization or Store and matching page types as JSON-LD.",
      "prio": 50,
      "rang": 7
     },
     {
      "id": "anbieter",
      "titel": "Business name machine-readable",
      "status": "hinweis",
      "kategorie": "Content & answers",
      "grund": "This makes it clear who is behind the offer.",
      "naechster_schritt": "Add an Organization or Store entry with name, address and logo.",
      "prio": 52,
      "rang": 8
     }
    ],
    "vergleich": {
     "erreichbar": {
      "wert": "yes",
      "status": "ok"
     },
     "https": {
      "wert": "no",
      "status": "fehlt"
     },
     "titel": {
      "wert": "Example Shop | Natural Cosmetics",
      "status": "ok"
     },
     "description": {
      "wert": "fehlt",
      "status": "fehlt"
     },
     "canonical": {
      "wert": "http://example-shop.example/",
      "status": "ok"
     },
     "noindex": {
      "wert": "no",
      "status": "ok"
     },
     "h1": {
      "wert": "1 (“Natural cosmetics that suit you”)",
      "status": "ok"
     },
     "viewport": {
      "wert": "yes",
      "status": "ok"
     },
     "sprache": {
      "wert": "en",
      "status": "ok"
     },
     "strukturdaten": {
      "wert": "none",
      "status": "hinweis"
     },
     "alt": {
      "wert": "2 of 4 without alt",
      "status": "fehlt"
     }
    },
    "nicht_gemessen": [
     {
      "titel": "Google indexing and ranking",
      "grund": "Cannot be derived from fetching the HTML; that needs Google Search Console."
     },
     {
      "titel": "Answers from AI services",
      "grund": "Not queried. Only signals in the HTML and in robots.txt are checked."
     },
     {
      "titel": "Load time and Core Web Vitals",
      "grund": "Not measured; that would need a separate test under defined conditions."
     },
     {
      "titel": "Full accessibility",
      "grund": "Contrast, keyboard use and screen reader behaviour are not checked."
     },
     {
      "titel": "Subpages",
      "grund": "Only the page you entered was checked, no crawling."
     },
     {
      "titel": "Content from JavaScript",
      "grund": "The page's scripts are not run."
     }
    ],
    "methode": "One GET request for the page you entered (max. 4 redirects, 1.5 MB, 15 s) and one request for robots.txt on the same host. The delivered HTML is evaluated without running scripts. Figure per category: points met out of points checked; “check manually”, “not checked” and “not applicable” are not counted. No SEO score.",
    "robots": {
     "url": "http://example-shop.example/robots.txt",
     "geprueft": true,
     "beleg": "4 rule lines in http://example-shop.example/robots.txt"
    },
    "sprache": "en",
    "validierte_url": "http://example-shop.example/"
   }
  },
  {
   "rolle": "vergleich1",
   "eingabe": "comparison-a.example",
   "stage": "fertig",
   "report": {
    "version": 1,
    "id": "beispielvergleich1",
    "art": "beispiel",
    "erstellt": "2026-12-13T10:00:00+01:00",
    "eingabe": "comparison-a.example",
    "final_url": "http://comparison-a.example/",
    "domain": "comparison-a.example",
    "http_status": 200,
    "weiterleitungen": [],
    "bytes": 476,
    "status": "vollstaendig",
    "kurzbefund": "11 of 22 points checked are met. 11 need attention, first: HTTPS on the final address.",
    "kategorien": [
     {
      "key": "inhalte",
      "titel": "Content & answers",
      "erfuellt": 1,
      "geprueft": 5,
      "befunde": [
       {
        "id": "textumfang",
        "titel": "Readable text in the HTML",
        "status": "hinweis",
        "beobachtung": "About 6 words of readable text in the delivered HTML.",
        "beleg": "6 words (excluding scripts, styles, head)",
        "quelle": "Text nodes in the HTML, without running JavaScript",
        "naechster_schritt": "Put your offer, target group and frequently asked questions on the page as text.",
        "grund": "Some search systems and AI crawlers do not see content that only appears via JavaScript. JavaScript was not run.",
        "prio": 48
       },
       {
        "id": "anbieter",
        "titel": "Business name machine-readable",
        "status": "hinweis",
        "beobachtung": "No business name found in structured data or og:site_name.",
        "beleg": "0 Organization/Store entries, no og:site_name",
        "quelle": "JSON-LD (Organization/Store/WebSite) or og:site_name",
        "naechster_schritt": "Add an Organization or Store entry with name, address and logo.",
        "grund": "This makes it clear who is behind the offer.",
        "prio": 52
       },
       {
        "id": "ueberschriften",
        "titel": "Structure through headings",
        "status": "hinweis",
        "beobachtung": "1 headings, 0 of them H2; 0 skip(s) in the hierarchy (e.g. H1 → H3).",
        "beleg": "H1",
        "quelle": "<h1> to <h6> in document order",
        "naechster_schritt": "Structure sections with H2/H3 in consecutive levels.",
        "grund": "Clear sections make content easier to quote for people and AI assistants.",
        "prio": 58
       },
       {
        "id": "ki_crawler",
        "titel": "robots.txt for AI crawlers",
        "status": "hinweis",
        "beobachtung": "5 of 6 AI crawlers checked may fetch this address. Blocked: GPTBot.",
        "beleg": "GPTBot: blocked, OAI-SearchBot: allowed, ChatGPT-User: allowed, PerplexityBot: allowed, ClaudeBot: allowed, Google-Extended: allowed",
        "quelle": "http://comparison-a.example/robots.txt",
        "naechster_schritt": "Decide whether the block is intended. For visibility in AI search, allow the search crawlers.",
        "grund": "Only the rules in robots.txt are checked, not whether AI services actually use the page.",
        "prio": 65
       },
       {
        "id": "angebot",
        "titel": "Topic and offer recognisable",
        "status": "manuell",
        "beobachtung": "Cannot be rated automatically. Title, H1 and description for you to read:",
        "beleg": "Title: “Comparison page A: Sample Pottery” · H1: “Sample Pottery” · Description: “Sample Pottery: tableware and vases made in our own workshop, shipping within Germany. Beginner courses at the weekend.”",
        "quelle": "<title>, <h1>, meta description",
        "naechster_schritt": "Check: do these three places clearly say what is offered, for whom and where?",
        "grund": "The clearer these places are, the easier it is for people and AI assistants to understand the offer. This check does not measure whether AI services actually mention the page.",
        "prio": 70
       },
       {
        "id": "h1",
        "titel": "Main heading (H1)",
        "status": "ok",
        "beobachtung": "Exactly one H1 present.",
        "beleg": "“Sample Pottery”",
        "quelle": "<h1> in the HTML",
        "naechster_schritt": "No action needed.",
        "grund": "",
        "prio": 30
       }
      ]
     },
     {
      "key": "technik",
      "titel": "Technology & structure",
      "erfuellt": 6,
      "geprueft": 9,
      "befunde": [
       {
        "id": "https",
        "titel": "HTTPS on the final address",
        "status": "fehlt",
        "beobachtung": "The final address is served without HTTPS.",
        "beleg": "http://comparison-a.example/",
        "quelle": "Final address after redirects",
        "naechster_schritt": "Activate an HTTPS certificate and permanently redirect http to https.",
        "grund": "Browsers warn about pages without HTTPS; forms and trust suffer.",
        "prio": 10
       },
       {
        "id": "strukturdaten",
        "titel": "Structured data",
        "status": "hinweis",
        "beobachtung": "No structured data found.",
        "beleg": "0 JSON-LD blocks, 0 microdata entries",
        "quelle": "script type=\"application/ld+json\", itemtype",
        "naechster_schritt": "Add Organization or Store and matching page types as JSON-LD.",
        "grund": "Structured data describes the business, products and articles in a machine-readable way.",
        "prio": 50
       },
       {
        "id": "canonical",
        "titel": "Canonical",
        "status": "hinweis",
        "beobachtung": "No canonical link found.",
        "beleg": "0 entries",
        "quelle": "<link rel=\"canonical\">",
        "naechster_schritt": "Set the canonical to the preferred address of this page.",
        "grund": "Helps assign duplicate addresses (with/without parameters, www) to one page.",
        "prio": 55
       },
       {
        "id": "noindex",
        "titel": "Indexing signal (noindex)",
        "status": "ok",
        "beobachtung": "No noindex found in meta tag or header.",
        "beleg": "robots meta: none; X-Robots-Tag: none",
        "quelle": "<meta name=\"robots\"> and HTTP headers",
        "naechster_schritt": "No action needed.",
        "grund": "noindex keeps pages out of search results. This check does not measure whether the page is actually on Google.",
        "prio": 1
       },
       {
        "id": "robots_txt",
        "titel": "robots.txt for search engines",
        "status": "ok",
        "beobachtung": "According to robots.txt, Googlebot may fetch this address.",
        "beleg": "4 rule lines in http://comparison-a.example/robots.txt",
        "quelle": "http://comparison-a.example/robots.txt",
        "naechster_schritt": "No action needed.",
        "grund": "robots.txt controls which areas search engines may fetch.",
        "prio": 5
       },
       {
        "id": "viewport",
        "titel": "Viewport for mobile devices",
        "status": "ok",
        "beobachtung": "Viewport meta with width=device-width present.",
        "beleg": "width=device-width, initial-scale=1",
        "quelle": "<meta name=\"viewport\">",
        "naechster_schritt": "No action needed.",
        "grund": "Without a viewport, the page is shown shrunk on phones. Load time was not measured.",
        "prio": 25
       },
       {
        "id": "titel",
        "titel": "Page title",
        "status": "ok",
        "beobachtung": "Title present (34 characters).",
        "beleg": "“Comparison page A: Sample Pottery”",
        "quelle": "<title> in the HTML",
        "naechster_schritt": "No action needed.",
        "grund": "Titles that are too short or very long are often cut off or replaced in search results.",
        "prio": 40
       },
       {
        "id": "description",
        "titel": "Meta description",
        "status": "ok",
        "beobachtung": "Description present (119 characters).",
        "beleg": "“Sample Pottery: tableware and vases made in our own workshop, shipping within Germany. Beginner courses at the weekend.”",
        "quelle": "<meta name=\"description\">",
        "naechster_schritt": "No action needed.",
        "grund": "The description often appears as the text below the search result.",
        "prio": 45
       },
       {
        "id": "navigation",
        "titel": "Navigation",
        "status": "ok",
        "beobachtung": "1 <nav> area(s) with 1 links in total.",
        "beleg": "1 links in <nav>, 1 links in total",
        "quelle": "<nav> and <a> in the HTML",
        "naechster_schritt": "No action needed.",
        "grund": "A recognisable navigation helps people, screen readers and search engines find important pages.",
        "prio": 60
       }
      ]
     },
     {
      "key": "barrierearm",
      "titel": "Accessibility basics",
      "erfuellt": 4,
      "geprueft": 4,
      "befunde": [
       {
        "id": "sprache",
        "titel": "Page language",
        "status": "ok",
        "beobachtung": "The language is set with lang=\"en\".",
        "beleg": "lang=\"en\"",
        "quelle": "<html lang>",
        "naechster_schritt": "No action needed.",
        "grund": "Screen readers use it to choose the right pronunciation.",
        "prio": 32
       },
       {
        "id": "zoom",
        "titel": "Zooming allowed",
        "status": "ok",
        "beobachtung": "The viewport allows zooming.",
        "beleg": "width=device-width, initial-scale=1",
        "quelle": "<meta name=\"viewport\">",
        "naechster_schritt": "No action needed.",
        "grund": "People with poor eyesight need to be able to zoom in on their phones.",
        "prio": 34
       },
       {
        "id": "linktexte",
        "titel": "Links with recognisable text",
        "status": "ok",
        "beobachtung": "0 of 1 links without recognisable text (no text, no aria-label, no image alt).",
        "beleg": "none",
        "quelle": "<a> in the HTML",
        "naechster_schritt": "No action needed.",
        "grund": "Screen readers read out links without text simply as “link”.",
        "prio": 46
       },
       {
        "id": "landmarks",
        "titel": "Page regions (main/nav)",
        "status": "ok",
        "beobachtung": "<main>: yes, <nav>: 1.",
        "beleg": "main 1 of 1, nav 1 of 1",
        "quelle": "<main>, <nav>, role=main",
        "naechster_schritt": "No action needed.",
        "grund": "Page regions let screen readers jump to the content.",
        "prio": 64
       },
       {
        "id": "alt",
        "titel": "Alternative text for images",
        "status": "na",
        "beobachtung": "No <img> elements in the HTML.",
        "beleg": "0 images",
        "quelle": "<img alt>",
        "naechster_schritt": "No action needed.",
        "grund": "",
        "prio": 80
       }
      ]
     },
     {
      "key": "vertrauen",
      "titel": "Visibility & trust",
      "erfuellt": 0,
      "geprueft": 4,
      "befunde": [
       {
        "id": "impressum",
        "titel": "Legal notice (Impressum) linked",
        "status": "hinweis",
        "beobachtung": "No matching link found in the HTML.",
        "beleg": "0 of 1 links match",
        "quelle": "Link texts and targets in the HTML",
        "naechster_schritt": "Link the legal notice (Impressum) from every page (required for business websites in Germany and Austria).",
        "grund": "Clear details about who runs the site build trust. Legal completeness is not checked.",
        "prio": 44
       },
       {
        "id": "datenschutz",
        "titel": "Privacy policy linked",
        "status": "hinweis",
        "beobachtung": "No matching link found in the HTML.",
        "beleg": "0 of 1 links match",
        "quelle": "Link texts and targets in the HTML",
        "naechster_schritt": "Link the privacy policy from every page.",
        "grund": "Clear details about who runs the site build trust. Legal completeness is not checked.",
        "prio": 44
       },
       {
        "id": "kontakt",
        "titel": "Contact option visible",
        "status": "hinweis",
        "beobachtung": "No matching link found in the HTML.",
        "beleg": "0 of 1 links match",
        "quelle": "Link texts and targets in the HTML",
        "naechster_schritt": "Clearly link a contact page, email or phone number.",
        "grund": "Clear details about who runs the site build trust. Legal completeness is not checked.",
        "prio": 44
       },
       {
        "id": "vorschau",
        "titel": "Preview when shared (Open Graph)",
        "status": "hinweis",
        "beobachtung": "og:title and/or og:image missing.",
        "beleg": "og:title: no, og:image: no",
        "quelle": "<meta property=\"og:*\">",
        "naechster_schritt": "Add og:title, og:description and og:image.",
        "grund": "Determines how links look in messengers and social networks.",
        "prio": 66
       }
      ]
     }
    ],
    "prioritaeten": [
     {
      "id": "https",
      "titel": "HTTPS on the final address",
      "status": "fehlt",
      "kategorie": "Technology & structure",
      "grund": "Browsers warn about pages without HTTPS; forms and trust suffer.",
      "naechster_schritt": "Activate an HTTPS certificate and permanently redirect http to https.",
      "prio": 10,
      "rang": 1
     },
     {
      "id": "impressum",
      "titel": "Legal notice (Impressum) linked",
      "status": "hinweis",
      "kategorie": "Visibility & trust",
      "grund": "Clear details about who runs the site build trust. Legal completeness is not checked.",
      "naechster_schritt": "Link the legal notice (Impressum) from every page (required for business websites in Germany and Austria).",
      "prio": 44,
      "rang": 2
     },
     {
      "id": "datenschutz",
      "titel": "Privacy policy linked",
      "status": "hinweis",
      "kategorie": "Visibility & trust",
      "grund": "Clear details about who runs the site build trust. Legal completeness is not checked.",
      "naechster_schritt": "Link the privacy policy from every page.",
      "prio": 44,
      "rang": 3
     },
     {
      "id": "kontakt",
      "titel": "Contact option visible",
      "status": "hinweis",
      "kategorie": "Visibility & trust",
      "grund": "Clear details about who runs the site build trust. Legal completeness is not checked.",
      "naechster_schritt": "Clearly link a contact page, email or phone number.",
      "prio": 44,
      "rang": 4
     },
     {
      "id": "textumfang",
      "titel": "Readable text in the HTML",
      "status": "hinweis",
      "kategorie": "Content & answers",
      "grund": "Some search systems and AI crawlers do not see content that only appears via JavaScript. JavaScript was not run.",
      "naechster_schritt": "Put your offer, target group and frequently asked questions on the page as text.",
      "prio": 48,
      "rang": 5
     },
     {
      "id": "strukturdaten",
      "titel": "Structured data",
      "status": "hinweis",
      "kategorie": "Technology & structure",
      "grund": "Structured data describes the business, products and articles in a machine-readable way.",
      "naechster_schritt": "Add Organization or Store and matching page types as JSON-LD.",
      "prio": 50,
      "rang": 6
     },
     {
      "id": "anbieter",
      "titel": "Business name machine-readable",
      "status": "hinweis",
      "kategorie": "Content & answers",
      "grund": "This makes it clear who is behind the offer.",
      "naechster_schritt": "Add an Organization or Store entry with name, address and logo.",
      "prio": 52,
      "rang": 7
     },
     {
      "id": "canonical",
      "titel": "Canonical",
      "status": "hinweis",
      "kategorie": "Technology & structure",
      "grund": "Helps assign duplicate addresses (with/without parameters, www) to one page.",
      "naechster_schritt": "Set the canonical to the preferred address of this page.",
      "prio": 55,
      "rang": 8
     }
    ],
    "vergleich": {
     "erreichbar": {
      "wert": "yes",
      "status": "ok"
     },
     "https": {
      "wert": "no",
      "status": "fehlt"
     },
     "titel": {
      "wert": "Comparison page A: Sample Pottery",
      "status": "ok"
     },
     "description": {
      "wert": "Sample Pottery: tableware and vases made in our own workshop, shipping within Germany. Beginner courses at the weekend.",
      "status": "ok"
     },
     "canonical": {
      "wert": "fehlt",
      "status": "hinweis"
     },
     "noindex": {
      "wert": "no",
      "status": "ok"
     },
     "h1": {
      "wert": "1 (“Sample Pottery”)",
      "status": "ok"
     },
     "viewport": {
      "wert": "yes",
      "status": "ok"
     },
     "sprache": {
      "wert": "en",
      "status": "ok"
     },
     "strukturdaten": {
      "wert": "none",
      "status": "hinweis"
     },
     "alt": {
      "wert": "no images",
      "status": "ok"
     }
    },
    "nicht_gemessen": [
     {
      "titel": "Google indexing and ranking",
      "grund": "Cannot be derived from fetching the HTML; that needs Google Search Console."
     },
     {
      "titel": "Answers from AI services",
      "grund": "Not queried. Only signals in the HTML and in robots.txt are checked."
     },
     {
      "titel": "Load time and Core Web Vitals",
      "grund": "Not measured; that would need a separate test under defined conditions."
     },
     {
      "titel": "Full accessibility",
      "grund": "Contrast, keyboard use and screen reader behaviour are not checked."
     },
     {
      "titel": "Subpages",
      "grund": "Only the page you entered was checked, no crawling."
     },
     {
      "titel": "Content from JavaScript",
      "grund": "The page's scripts are not run."
     }
    ],
    "methode": "One GET request for the page you entered (max. 4 redirects, 1.5 MB, 15 s) and one request for robots.txt on the same host. The delivered HTML is evaluated without running scripts. Figure per category: points met out of points checked; “check manually”, “not checked” and “not applicable” are not counted. No SEO score.",
    "robots": {
     "url": "http://comparison-a.example/robots.txt",
     "geprueft": true,
     "beleg": "4 rule lines in http://comparison-a.example/robots.txt"
    },
    "sprache": "en",
    "validierte_url": "http://comparison-a.example/"
   }
  }
 ],
 "ki": {
  "version": 2,
  "modell": "beispiel",
  "beispiel": true,
  "erstellt": "2026-12-13T10:00:00+01:00",
  "profil": {
   "firma": "Example Shop",
   "kurzbeschreibung": "Small online shop for handmade ceramics (invented example).",
   "branche": "Home accessories",
   "standort": "Germany",
   "preisniveau": "Mid-price range, €18 to 90",
   "zielgruppe": "Design-minded households, gift buyers",
   "geschaeftsmodell": "Direct sales through its own shop, small batches.",
   "usp": "Handmade in small workshops, fairly produced.",
   "angebot": [
    {
     "name": "Cups and mugs",
     "beschreibung": "Stoneware, dishwasher-safe",
     "preis": "from €18"
    },
    {
     "name": "Plate sets",
     "beschreibung": "4 or 6 pieces",
     "preis": "from €64"
    }
   ],
   "umsatzquellen": [
    "Online shop",
    "Seasonal gift sets"
   ],
   "klassifikation": {
    "sektor": "Retail",
    "branche": "Online retail of home accessories",
    "segment": "Handmade ceramics, mid-price",
    "wz_code": "47.91",
    "wz_titel": "Retail sale via mail order houses or via Internet",
    "kundentyp": "B2C",
    "markt": "National"
   },
   "erloesmodell": {
    "beschreibung": "Example Shop sells handmade ceramics from small workshops directly to end customers, almost entirely through its own online shop.",
    "wertschoepfung": "Retailer with its own curation: buys from workshops and sells under its own brand.",
    "kundensegmente": [
     "Design-minded households",
     "Gift buyers for occasions",
     "Companies buying client gifts (hardly addressed so far)"
    ],
    "kanaele": [
     "Own online shop",
     "Instagram"
    ],
    "quellen": [
     {
      "quelle": "Single sales in the online shop",
      "art": "One-off sale",
      "rolle": "haupt",
      "beleg": "Mugs from €18, plate sets from €64 in the shop."
     },
     {
      "quelle": "Seasonal gift sets",
      "art": "One-off sale",
      "rolle": "neben",
      "beleg": "Gift category in the menu."
     },
     {
      "quelle": "Business clients and wedding lists",
      "art": "B2B / bulk order",
      "rolle": "potenzial",
      "beleg": "No offer for companies or wish lists on the site."
     }
    ]
   },
   "markt": {
    "einordnung": "Invented example: online retail of home accessories is growing slowly; small brands win mainly through niches and the story behind the product.",
    "trends": [
     {
      "trend": "Sustainable, locally made products are a reason to buy for many customers.",
      "quelle_url": "https://industry-study.example/trends"
     },
     {
      "trend": "Gift sets and personalisation increase order value.",
      "quelle_url": "https://industry-study.example/gifts"
     }
    ]
   },
   "umsatz_signale": [
    {
     "signal": "Products in the shop",
     "wert": "around 60",
     "quelle_url": ""
    },
    {
     "signal": "Price range",
     "wert": "€18 to 90",
     "quelle_url": ""
    },
    {
     "signal": "Visits per month (traffic estimate)",
     "wert": "approx. 2,000",
     "quelle_url": "https://traffic-tool.example/beispiel-shop"
    }
   ],
   "benchmarks": [
    {
     "kennzahl": "Conversion rate, home accessories",
     "wert": "1.5 to 2.5%",
     "bezug": "DE, 2025, sample value",
     "quelle_name": "Industry study (example)",
     "quelle_url": "https://industry-study.example/conversion"
    },
    {
     "kennzahl": "Average order value",
     "wert": "€65",
     "bezug": "DE, 2025, sample value",
     "quelle_name": "Industry study (example)",
     "quelle_url": "https://industry-study.example/aov"
    },
    {
     "kennzahl": "Shoppers who read reviews before buying",
     "wert": "9 in 10",
     "bezug": "DE, 2025, sample value",
     "quelle_name": "Survey (example)",
     "quelle_url": "https://survey.example/reviews"
    }
   ],
   "social": {
    "kanaele": [
     {
      "kanal": "Instagram",
      "url": "",
      "stufe": "gelegentlich",
      "follower": ""
     },
     {
      "kanal": "Pinterest",
      "url": "",
      "stufe": "keins",
      "follower": ""
     },
     {
      "kanal": "Google-Profil",
      "url": "",
      "stufe": "kaum",
      "follower": ""
     },
     {
      "kanal": "Newsletter",
      "url": "",
      "stufe": "keins",
      "follower": ""
     }
    ],
    "werbung": "",
    "bewertung": null
   }
  },
  "wettbewerber": [
   {
    "name": "Competitor A",
    "url": "https://competitor-a.example/",
    "domain": "competitor-a.example",
    "warum": "Same niche, stronger in local searches.",
    "bewertung": {
     "sterne": "4,8",
     "anzahl": "300",
     "plattform": "Google",
     "quelle_url": "https://competitor-a.example/"
    },
    "kanaele": [
     {
      "kanal": "Instagram",
      "url": "",
      "stufe": "aktiv",
      "follower": ""
     },
     {
      "kanal": "Google-Profil",
      "url": "",
      "stufe": "aktiv",
      "follower": ""
     },
     {
      "kanal": "Newsletter",
      "url": "",
      "stufe": "gelegentlich",
      "follower": ""
     },
     {
      "kanal": "TikTok",
      "url": "",
      "stufe": "kaum",
      "follower": ""
     }
    ]
   },
   {
    "name": "Competitor B",
    "url": "https://competitor-b.example/",
    "domain": "competitor-b.example",
    "warum": "Larger range, lower prices.",
    "bewertung": null,
    "kanaele": [
     {
      "kanal": "Pinterest",
      "url": "",
      "stufe": "aktiv",
      "follower": ""
     },
     {
      "kanal": "Newsletter",
      "url": "",
      "stufe": "aktiv",
      "follower": ""
     },
     {
      "kanal": "Instagram",
      "url": "",
      "stufe": "gelegentlich",
      "follower": ""
     },
     {
      "kanal": "Facebook",
      "url": "",
      "stufe": "kaum",
      "follower": ""
     }
    ]
   }
  ],
  "sichtbarkeit": {
   "genannt": 1,
   "getestet": 4,
   "fragen": [
    {
     "frage": "Where can I buy handmade ceramic mugs online?",
     "genannt": true,
     "platz": 3,
     "stattdessen": [
      {
       "name": "Competitor A",
       "domain": "competitor-a.example"
      },
      {
       "name": "Competitor B",
       "domain": "competitor-b.example"
      }
     ]
    },
    {
     "frage": "Which shops sell fairly produced tableware?",
     "genannt": false,
     "platz": null,
     "stattdessen": [
      {
       "name": "Competitor B",
       "domain": "competitor-b.example"
      },
      {
       "name": "Marketplace C",
       "domain": "marketplace-c.example"
      }
     ]
    },
    {
     "frage": "Good gift for ceramics fans under 50 euros?",
     "genannt": false,
     "platz": null,
     "stattdessen": [
      {
       "name": "Marketplace C",
       "domain": "marketplace-c.example"
      }
     ]
    },
    {
     "frage": "Buy dishwasher-safe handmade plates",
     "genannt": false,
     "platz": null,
     "stattdessen": [
      {
       "name": "Competitor A",
       "domain": "competitor-a.example"
      }
     ]
    }
   ]
  },
  "vergleich": {
   "spalten": [
    {
     "name": "example-shop.example",
     "domain": "example-shop.example",
     "eigen": true,
     "status": "vollstaendig",
     "erfuellt": 5,
     "gezaehlt": 13
    },
    {
     "name": "Competitor A",
     "domain": "competitor-a.example",
     "eigen": false,
     "status": "vollstaendig",
     "grund": "",
     "erfuellt": 11,
     "gezaehlt": 14
    },
    {
     "name": "Competitor B",
     "domain": "competitor-b.example",
     "eigen": false,
     "status": "vollstaendig",
     "grund": "",
     "erfuellt": 8,
     "gezaehlt": 14
    }
   ],
   "zeilen": [
    {
     "id": "https",
     "titel": "HTTPS on the final address",
     "werte": [
      "fehlt",
      "ok",
      "ok"
     ]
    },
    {
     "id": "titel",
     "titel": "Page title",
     "werte": [
      "ok",
      "ok",
      "ok"
     ]
    },
    {
     "id": "description",
     "titel": "Meta description",
     "werte": [
      "fehlt",
      "ok",
      "fehlt"
     ]
    },
    {
     "id": "h1",
     "titel": "Main heading (H1)",
     "werte": [
      "ok",
      "ok",
      "ok"
     ]
    },
    {
     "id": "strukturdaten",
     "titel": "Structured data",
     "werte": [
      "hinweis",
      "ok",
      "fehlt"
     ]
    },
    {
     "id": "textumfang",
     "titel": "Readable text in the HTML",
     "werte": [
      "hinweis",
      "ok",
      "ok"
     ]
    },
    {
     "id": "ki_crawler",
     "titel": "robots.txt for AI crawlers",
     "werte": [
      "hinweis",
      "fehlt",
      "fehlt"
     ]
    },
    {
     "id": "robots_txt",
     "titel": "robots.txt for search engines",
     "werte": [
      "ok",
      "ok",
      "fehlt"
     ]
    },
    {
     "id": "viewport",
     "titel": "Viewport for mobile devices",
     "werte": [
      "ok",
      "ok",
      "ok"
     ]
    },
    {
     "id": "vorschau",
     "titel": "Preview when shared (Open Graph)",
     "werte": [
      "hinweis",
      "ok",
      "fehlt"
     ]
    },
    {
     "id": "anbieter",
     "titel": "Business name machine-readable",
     "werte": [
      "hinweis",
      "ok",
      "ok"
     ]
    },
    {
     "id": "angebot",
     "titel": "Topic and offer recognisable",
     "werte": [
      "manuell",
      "ok",
      "ok"
     ]
    },
    {
     "id": "canonical",
     "titel": "Canonical",
     "werte": [
      "ok",
      "fehlt",
      "ok"
     ]
    },
    {
     "id": "alt",
     "titel": "Alternative text for images",
     "werte": [
      "fehlt",
      "fehlt",
      "fehlt"
     ]
    }
   ]
  },
  "wettbewerb_detail": [
   {
    "name": "example-shop.example",
    "domain": "example-shop.example",
    "eigen": true,
    "fakten": {
     "einstieg": {
      "wert": "Mug, €24",
      "url": "https://example-shop.example/",
      "belegt": true
     },
     "beispiel": {
      "wert": "Plate set for 4, €89",
      "url": "https://example-shop.example/",
      "belegt": true
     },
     "lieferung": {
      "wert": "2 to 3 days, €4.90",
      "url": "https://example-shop.example/",
      "belegt": true
     },
     "zahlung": {
      "wert": "Card, PayPal, invoice",
      "url": "https://example-shop.example/",
      "belegt": false
     }
    },
    "lob": [
     {
      "text": "Beautiful glazes, every piece different",
      "url": "https://example-shop.example/"
     }
    ],
    "kritik": []
   },
   {
    "name": "Competitor A",
    "domain": "competitor-a.example",
    "eigen": false,
    "fakten": {
     "einstieg": {
      "wert": "Espresso cup, €35",
      "url": "https://competitor-a.example/",
      "belegt": true
     },
     "beispiel": {
      "wert": "Plate set for 4, €140",
      "url": "https://competitor-a.example/",
      "belegt": true
     },
     "lieferung": {
      "wert": "up to 10 days, free from €80",
      "url": "https://competitor-a.example/",
      "belegt": false
     },
     "konditionen": {
      "wert": "30-day returns",
      "url": "https://competitor-a.example/",
      "belegt": true
     },
     "zahlung": {
      "wert": "Card, PayPal",
      "url": "https://competitor-a.example/",
      "belegt": false
     }
    },
    "lob": [
     {
      "text": "Personal advice in the workshop",
      "url": "https://competitor-a.example/"
     },
     {
      "text": "High-quality finish",
      "url": "https://competitor-a.example/"
     }
    ],
    "kritik": [
     {
      "text": "Long delivery time",
      "url": "https://competitor-a.example/"
     }
    ]
   },
   {
    "name": "Competitor B",
    "domain": "competitor-b.example",
    "eigen": false,
    "fakten": {
     "einstieg": {
      "wert": "Mug, €15",
      "url": "https://competitor-b.example/",
      "belegt": true
     },
     "beispiel": {
      "wert": "Breakfast set for 2, €60",
      "url": "https://competitor-b.example/",
      "belegt": true
     },
     "lieferung": {
      "wert": "1 to 2 days, €3.90",
      "url": "https://competitor-b.example/",
      "belegt": true
     },
     "konditionen": {
      "wert": "14-day returns",
      "url": "https://competitor-b.example/",
      "belegt": true
     },
     "extras": {
      "wert": "10% for newsletter sign-up",
      "url": "https://competitor-b.example/",
      "belegt": true
     }
    },
    "lob": [
     {
      "text": "Fast delivery",
      "url": "https://competitor-b.example/"
     }
    ],
    "kritik": [
     {
      "text": "Items often arrive broken",
      "url": "https://competitor-b.example/"
     }
    ]
   }
  ],
  "kundschaft_je_feld": {
   "plattform": {
    "kundschaft": "People furnishing a home who want to compare many styles in one evening",
    "suchen": "Large choice, reviews, one cart and one delivery",
    "zahlen": "Single pieces and sets; the platform keeps a commission per sale",
    "erreichen": "Search engines, Pinterest and interior magazines",
    "beleg": {
     "text": "Half of the buyers surveyed compare several workshops before ordering (sample figure).",
     "url": "https://branchenstudie.example/keramik"
    },
    "vorbild": {
     "name": "Sample Market",
     "was": "Sells ceramics from many workshops with one shared checkout.",
     "url": "https://beispiel-markt.example/"
    }
   },
   "loesung": {
    "kundschaft": "Cafés, small hotels and restaurants that reorder tableware regularly",
    "suchen": "Same look over years, fast replacements, one contact",
    "zahlen": "Initial equipment plus an annual agreement for restocking",
    "erreichen": "Trade fairs for hospitality and interior designers",
    "beleg": {
     "text": "Restaurants replace part of their tableware every year (sample figure).",
     "url": "https://branchenstudie.example/keramik"
    },
    "vorbild": {
     "name": "Sample Table",
     "was": "Equips restaurants with tableware, logo and restocking service.",
     "url": "https://beispiel-tafel.example/"
    }
   },
   "produkt": {
    "kundschaft": "Design-minded households and people looking for a gift",
    "suchen": "Beautiful single pieces, a clear price and fast shipping",
    "zahlen": "Mugs and sets at a fixed price, one-off",
    "erreichen": "Instagram, gift guides and your newsletter",
    "beleg": {
     "text": "Gifts are the most common reason to buy handmade ceramics (sample figure).",
     "url": "https://branchenstudie.example/keramik"
    },
    "vorbild": {
     "name": "Sample Ceramics",
     "was": "Sells finished series at fixed prices in its own shop.",
     "url": "https://beispiel-keramik.example/"
    }
   },
   "projekt": {
    "kundschaft": "Couples before their wedding and companies planning an anniversary",
    "suchen": "Their own colour, engraving and a safe delivery date",
    "zahlen": "A quote per job, with a deposit",
    "erreichen": "Wedding directories, event agencies and direct enquiries",
    "beleg": {
     "text": "Requests for engraved tableware rise before the summer (sample figure).",
     "url": "https://branchenstudie.example/keramik"
    },
    "vorbild": {
     "name": "Sample Workshop",
     "was": "Makes tableware to order, with a sample and approval.",
     "url": "https://beispiel-werkstatt.example/"
    }
   }
  },
  "synthese": {
   "titel": "A good product, but customers still find you too rarely",
   "kurzbefund": "The range is clear and the site is technically solid. For typical customer questions, however, competitors usually come up, and signs of trust are missing. The biggest lever is content for customer questions and visible reviews.",
   "staerken": [
    "Clear range with visible prices.",
    "Distinctive imagery.",
    "The site loads without tracking and is privacy-friendly."
   ],
   "bremsen": [
    "Only mentioned in 1 of 4 customer questions.",
    "No reviews or testimonials visible.",
    "Shipping and returns only at checkout.",
    "No measurement of which channels sell."
   ],
   "geschaeftsmodell": {
    "einordnung": "Pure direct sales with small batches. Sales depend heavily on one-off purchases; recurring revenue is missing.",
    "hebel": [
     {
      "titel": "Gift and business customers",
      "text": "Sets for company anniversaries or weddings bring larger orders."
     },
     {
      "titel": "Make repeat purchases easier",
      "text": "Let customers reorder single pieces from sets and remind them by email."
     }
    ],
    "typ": "produkt",
    "begruendung": "You sell finished ceramics at fixed prices through your own shop. The website offers no custom work or additional services.",
    "achsen": {
     "individualisierung": 30,
     "inklusivitaet": 22
    },
    "wettbewerber": [
     {
      "name": "Competitor A",
      "typ": "projekt",
      "achsen": {
       "individualisierung": 68,
       "inklusivitaet": 34
      },
      "begruendung": "Makes pieces on request and advises in person at the workshop."
     },
     {
      "name": "Competitor B",
      "typ": "produkt",
      "achsen": {
       "individualisierung": 14,
       "inklusivitaet": 38
      },
      "begruendung": "Sells a wide range of finished sets at fixed prices."
     }
    ],
    "ziel": {
     "typ": "loesung",
     "achsen": {
      "individualisierung": 72,
      "inklusivitaet": 68
     },
     "begruendung": "One-off purchases carry the revenue, and recurring orders are missing. Companies and restaurants need tableware, engraving and replacements from one source, and your workshop can provide that.",
     "frontend": "A “For companies” page with sample sets, engraving and an enquiry form.",
     "backend": "Fixed templates, a capacity plan and a process for quote, approval and replacements.",
     "monetarisierung": "Package prices per set, plus reorders and care as an annual agreement."
    },
    "wege": [
     {
      "typ": "produkt",
      "titel": "More series online",
      "nutzen": "More choice and new pieces that reach the shop faster.",
      "ki_loesung": "Photos turn into title, description, dimensions and the German version. You check and approve.",
      "erster_test": "List ten items this way and measure the time per item.",
      "aufwand": "niedrig",
      "risiko": "Wrong details on material or dimensions"
     },
     {
      "typ": "plattform",
      "titel": "Marketplace for workshops",
      "nutzen": "Ceramics from many small workshops in one place, with one cart.",
      "ki_loesung": "Workshops upload their own pieces. The AI checks details and photos and asks for what is missing. You decide who gets in.",
      "erster_test": "Add three workshops with five pieces each and count the queries.",
      "aufwand": "mittel",
      "risiko": "Uneven quality and delivery times"
     },
     {
      "typ": "projekt",
      "titel": "Tableware on request",
      "nutzen": "Colour, shape and engraving match the customer’s own table.",
      "ki_loesung": "An assistant asks for quantity, colour and date and drafts the quote. Price and confirmation come from you.",
      "erster_test": "Accept five requests and compare effort with price.",
      "aufwand": "mittel",
      "risiko": "A lot of coordination for small jobs"
     },
     {
      "typ": "loesung",
      "titel": "Supplying restaurants",
      "nutzen": "Tableware, logo, replacements and restocking from one source.",
      "ki_loesung": "The AI keeps a stock list per restaurant, spots reorders and prepares the delivery. You confirm every order.",
      "erster_test": "Test restocking with one café for three months.",
      "aufwand": "hoch",
      "risiko": "Dependence on a few large customers"
     }
    ]
   },
   "wettbewerb": {
    "einordnung": "Competitor A wins through local visibility, Competitor B through price and range. Your advantage is handmade, fair production, but you hardly communicate it.",
    "punkte": [
     "Competitor A meets 11 of 14 technical points, you meet fewer.",
     "Both competitors show reviews on their homepage."
    ]
   },
   "kategorien": [
    {
     "id": "shop",
     "titel": "Shop & development",
     "stand": "The shop shows products and prices, but shipping, returns and payment methods only appear at checkout.",
     "punkte": [
      {
       "id": "angebot",
       "titel": "Offer & range",
       "bewertung": "gut",
       "befund": "The range of mugs, plates and sets is clearly organised; product pages show material and dimensions.",
       "verbesserung": "Add care instructions and an “in use” photo for each product.",
       "technik": [
        "angebot"
       ]
      },
      {
       "id": "konditionen",
       "titel": "Prices, shipping & returns",
       "bewertung": "ausbaufaehig",
       "befund": "Prices are visible, shipping costs and returns only at checkout.",
       "verbesserung": "Put a line such as “Shipping in 2 to 3 days, 30-day returns” directly below the price.",
       "technik": []
      },
      {
       "id": "kaufweg",
       "titel": "Path to purchase or enquiry",
       "bewertung": "ausbaufaehig",
       "befund": "It takes two clicks from the product to the cart; guest checkout is not recognisable.",
       "verbesserung": "Offer ordering as a guest without an account and keep the cart button fixed on mobile.",
       "technik": []
      },
      {
       "id": "vertrauen",
       "titel": "Trust & proof",
       "bewertung": "fehlt",
       "befund": "No reviews, testimonials or trust seals on the homepage and product pages.",
       "verbesserung": "Automatically ask for a review after every purchase and show the best ones prominently.",
       "technik": []
      },
      {
       "id": "technik",
       "titel": "Technical basics",
       "bewertung": "ausbaufaehig",
       "befund": "The site still runs without a secure connection; it displays correctly on mobile.",
       "verbesserung": "Activate a secure connection (HTTPS) with your hosting provider.",
       "technik": [
        "https",
        "viewport",
        "navigation"
       ]
      }
     ],
     "gut": 1,
     "bewertet": 5,
     "ausbau": [
      {
       "titel": "Shipping and returns right below the price",
       "warum": "Uncertainty about shipping is a common reason for abandoning checkout.",
       "erster_schritt": "Put a line such as “Shipping in 2 to 3 days, 30-day returns” below every price.",
       "wirkung": "hoch"
      },
      {
       "titel": "Bundles of products often bought together",
       "warum": "Increases the basket value without needing new customers.",
       "erster_schritt": "Create three sets from existing products and show them on the homepage.",
       "wirkung": "mittel"
      }
     ]
    },
    {
     "id": "werbung",
     "titel": "Advertising & SEO",
     "stand": "The site is rarely found for general searches; competitors own the customer questions.",
     "punkte": [
      {
       "id": "google",
       "titel": "Findability on Google",
       "bewertung": "ausbaufaehig",
       "befund": "There is a page title, but no short description for Google and no preview when shared.",
       "verbesserung": "Add a short description with your offer and its benefit, plus a preview image.",
       "technik": [
        "ueberschriften",
        "h1",
        "description",
        "noindex",
        "robots_txt",
        "canonical",
        "titel",
        "vorschau"
       ]
      },
      {
       "id": "inhalte",
       "titel": "Content for search questions",
       "bewertung": "fehlt",
       "befund": "No pages that answer typical questions such as “dishwasher-safe ceramics”.",
       "verbesserung": "Create a separate page for each of the four customer questions tested.",
       "technik": []
      },
      {
       "id": "praesenz",
       "titel": "Local & external presence",
       "bewertung": "unklar",
       "befund": "No Google Business Profile found; hardly any mentions on other websites.",
       "verbesserung": "Create a business profile and approach two or three suitable design blogs.",
       "technik": []
      },
      {
       "id": "kanaele",
       "titel": "Advertising & social channels",
       "bewertung": "ausbaufaehig",
       "befund": "Instagram is linked; a newsletter is not recognisable.",
       "verbesserung": "Add a newsletter sign-up with a small welcome offer.",
       "technik": []
      }
     ],
     "gut": 0,
     "bewertet": 3,
     "ausbau": [
      {
       "titel": "Info pages for the most common customer questions",
       "warum": "AI assistants and Google quote pages that answer a question directly.",
       "erster_schritt": "Create a separate page with a clear answer for each of the four questions tested.",
       "wirkung": "hoch"
      },
      {
       "titel": "Local visibility through a Google Business Profile",
       "warum": "Competitor A is preferred for local questions.",
       "erster_schritt": "Fill in the profile completely and add photos and opening hours.",
       "wirkung": "mittel"
      }
     ]
    },
    {
     "id": "ki",
     "titel": "AI & automation",
     "stand": "No AI-supported processes are visible yet.",
     "punkte": [
      {
       "id": "sichtbarkeit",
       "titel": "Mentions in AI answers",
       "bewertung": "fehlt",
       "befund": "Only mentioned in 1 of 4 customer questions, in 3rd place; competitors are usually recommended.",
       "verbesserung": "Write content on exactly these questions and build up mentions on other websites.",
       "technik": []
      },
      {
       "id": "lesbarkeit",
       "titel": "Understandable for AI",
       "bewertung": "ausbaufaehig",
       "befund": "Little text and no machine-readable profile; AI assistants only partly understand the offer.",
       "verbesserung": "Add a profile for Google and AI and describe the offer in more detail.",
       "technik": [
        "textumfang",
        "anbieter",
        "ki_crawler",
        "strukturdaten"
       ]
      },
      {
       "id": "service",
       "titel": "Automation in customer service",
       "bewertung": "ausbaufaehig",
       "befund": "Customer questions are only handled by email.",
       "verbesserung": "Start an AI assistant with the 20 most common questions from your inbox.",
       "technik": []
      },
      {
       "id": "ablaeufe",
       "titel": "Automation in operations",
       "bewertung": "ausbaufaehig",
       "befund": "Product descriptions are written one by one by hand.",
       "verbesserung": "Agree on a text template and have new products pre-written with AI.",
       "technik": []
      }
     ],
     "gut": 0,
     "bewertet": 4,
     "ausbau": [
      {
       "titel": "AI assistant for product questions",
       "warum": "Answers questions about size, material and shipping around the clock.",
       "erster_schritt": "Start with the 20 most common questions from your inbox.",
       "wirkung": "mittel"
      },
      {
       "titel": "Make product descriptions consistent with AI",
       "warum": "The same structure makes pages easier to understand for people and search engines.",
       "erster_schritt": "Agree on a template and rework ten products.",
       "wirkung": "niedrig"
      }
     ]
    },
    {
     "id": "analytics",
     "titel": "Analytics & BI",
     "stand": "No analytics tool is recognisable on the homepage; so the success of advertising can hardly be measured.",
     "punkte": [
      {
       "id": "messung",
       "titel": "Measurement & tracking",
       "bewertung": "fehlt",
       "befund": "No analytics tool is recognisable on the homepage.",
       "verbesserung": "Add a cookieless analytics tool.",
       "technik": []
      },
      {
       "id": "ziele",
       "titel": "Clear goals & conversions",
       "bewertung": "ausbaufaehig",
       "befund": "Purchases are the goal; newsletter or gift advice are not set up as further goals.",
       "verbesserung": "Define three goals: purchase, newsletter, contact enquiry.",
       "technik": []
      },
      {
       "id": "entscheidungen",
       "titel": "Numbers for decisions",
       "bewertung": "unklar",
       "befund": "Without measurement, it is not clear which channels sell.",
       "verbesserung": "Summarise sales, basket value, bestsellers and returns on one page every month.",
       "technik": []
      },
      {
       "id": "wettbewerb",
       "titel": "Keeping an eye on competitors",
       "bewertung": "ausbaufaehig",
       "befund": "Competitor A meets more technical points and shows reviews.",
       "verbesserung": "Look at two competitors' prices, ranges and reviews every quarter.",
       "technik": []
      }
     ],
     "gut": 0,
     "bewertet": 3,
     "ausbau": [
      {
       "titel": "Set up privacy-friendly measurement",
       "warum": "Without numbers, you can't tell which channels sell.",
       "erster_schritt": "Add a cookieless analytics tool and define three goals.",
       "wirkung": "hoch"
      },
      {
       "titel": "Monthly sales dashboard",
       "warum": "Shows bestsellers, basket value and returns at a glance.",
       "erster_schritt": "Connect the shop export to a simple dashboard.",
       "wirkung": "mittel"
      }
     ]
    },
    {
     "id": "gestaltung",
     "titel": "Design & content",
     "stand": "Clear imagery, but the unique selling point is not at the top of the page.",
     "punkte": [
      {
       "id": "eindruck",
       "titel": "First impression & value proposition",
       "bewertung": "ausbaufaehig",
       "befund": "The main heading describes the range, not the benefit; handmade and fair production only come further down.",
       "verbesserung": "Move the benefit to the top: “Handmade ceramics for every day, fairly made in Europe”.",
       "technik": []
      },
      {
       "id": "marke",
       "titel": "Brand & imagery",
       "bewertung": "gut",
       "befund": "Distinctive, calm imagery with consistent product photos.",
       "verbesserung": "Add a few workshop photos to make the handwork visible.",
       "technik": []
      },
      {
       "id": "texte",
       "titel": "Copy & tone",
       "bewertung": "ausbaufaehig",
       "befund": "The copy is friendly, but short and not very specific.",
       "verbesserung": "Three short benefit points per product instead of continuous text.",
       "technik": []
      },
      {
       "id": "zugang",
       "titel": "Accessibility basics",
       "bewertung": "ausbaufaehig",
       "befund": "Some images have no description.",
       "verbesserung": "Add image descriptions for all product images.",
       "technik": [
        "alt",
        "linktexte",
        "sprache",
        "zoom",
        "landmarks"
       ]
      },
      {
       "id": "pflicht",
       "titel": "Contact & legal details",
       "bewertung": "gut",
       "befund": "Legal notice, privacy policy and contact are linked.",
       "verbesserung": "Add a phone number or chat for quick questions.",
       "technik": [
        "datenschutz",
        "impressum",
        "kontakt"
       ]
      }
     ],
     "gut": 2,
     "bewertet": 5,
     "ausbau": [
      {
       "titel": "Put the benefit in the main heading",
       "warum": "Visitors decide within seconds whether to stay.",
       "erster_schritt": "Test the heading “Handmade ceramics for every day, fairly made in Europe”.",
       "wirkung": "hoch"
      },
      {
       "titel": "Show real reviews",
       "warum": "For small shops, trust is the biggest lever.",
       "erster_schritt": "Ask for a review after every purchase and show the best ones on the homepage.",
       "wirkung": "mittel"
      }
     ]
    }
   ],
   "strategien": [
    {
     "titel": "B2B gift sets",
     "idee": "Ready-made sets with logo engraving for companies.",
     "warum": "Higher order values and predictable seasonal peaks.",
     "erster_schritt": "Create a landing page and three set variants."
    },
    {
     "titel": "Two fixed seasonal collections",
     "idee": "A small collection with pre-orders in spring and autumn.",
     "warum": "Predictable peaks and a reason to come back.",
     "erster_schritt": "Plan the spring collection with a pre-order page."
    },
    {
     "titel": "A second channel through a marketplace",
     "idee": "Offer selected products on a design marketplace.",
     "warum": "Marketplace C is mentioned in several customer questions.",
     "erster_schritt": "Test it with ten bestsellers."
    }
   ],
   "naechste_schritte": [
    {
     "titel": "Info pages for the four customer questions",
     "text": "One page per question with a direct answer and matching products.",
     "erster_schritt": "Pick one of the four questions and answer it in 5 sentences.",
     "aufwand": "mittel",
     "wirkung": "hoch",
     "bereich": "werbung"
    },
    {
     "titel": "Collect and show reviews",
     "text": "Automatically ask for a review after a purchase.",
     "erster_schritt": "Personally ask the last 20 buyers for a review.",
     "aufwand": "niedrig",
     "wirkung": "hoch",
     "bereich": "gestaltung"
    },
    {
     "titel": "Shipping and returns next to the price",
     "text": "One line below every price.",
     "erster_schritt": "Add one line with shipping costs, delivery time and returns to the product template.",
     "aufwand": "niedrig",
     "wirkung": "hoch",
     "bereich": "shop"
    },
    {
     "titel": "Set up measurement",
     "text": "Cookieless analytics with three goals.",
     "erster_schritt": "",
     "aufwand": "",
     "wirkung": "mittel",
     "bereich": "analytics"
    },
    {
     "titel": "AI assistant for product questions",
     "text": "Start with the most common questions from your inbox.",
     "erster_schritt": "",
     "aufwand": "",
     "wirkung": "mittel",
     "bereich": "ki"
    }
   ],
   "branche": {
    "einordnung": "In online retail of home accessories, trust, good product photos and gift occasions decide. Small brands win through their story, not through price.",
    "pruefpunkte": [
     {
      "titel": "The story behind the product",
      "warum": "Handmade is the main reason to pay more.",
      "bewertung": "ausbaufaehig",
      "befund": "Workshops are mentioned, but without pictures or names.",
      "verbesserung": "One short page per workshop with photos and the potter's name."
     },
     {
      "titel": "Gift suitability",
      "warum": "Many purchases are gifts.",
      "bewertung": "ausbaufaehig",
      "befund": "Gift sets exist, but no gift wrapping or card can be chosen.",
      "verbesserung": "Gift wrapping with a card as an option in the cart."
     },
     {
      "titel": "Care and durability",
      "warum": "Ceramics buyers ask about dishwashers and microwaves.",
      "bewertung": "gut",
      "befund": "Dishwasher-safe is stated for every product.",
      "verbesserung": "Link a care page that also covers microwave and oven."
     },
     {
      "titel": "Reorderability",
      "warum": "Tableware gets added to, pieces break.",
      "bewertung": "fehlt",
      "befund": "Single pieces from sets cannot be ordered separately.",
      "verbesserung": "Offer every piece of every set separately."
     }
    ]
   },
   "methoden": [
    {
     "methode": "Workshop insights as content",
     "beschreibung": "Short production videos on product pages and social media.",
     "beispiel": "Competitor A shows a 20-second workshop video for each series.",
     "nutzung": "nein",
     "erster_schritt": "Shoot five short clips and add them to the bestsellers."
    },
    {
     "methode": "Reviews with photos",
     "beschreibung": "Customers upload photos from their table; the best appear on the product page.",
     "beispiel": "Competitor B shows more than 300 photo reviews.",
     "nutzung": "nein",
     "erster_schritt": "Ask for a review with a photo after every purchase."
    },
    {
     "methode": "Corporate gifts as their own page",
     "beschreibung": "An offer for client gifts with volume prices and engraving.",
     "beispiel": "Marketplace C has its own section for corporate gifts.",
     "nutzung": "nein",
     "erster_schritt": "Create a \"For companies\" page with an enquiry form."
    }
   ],
   "benchmark_vergleich": [
    {
     "kennzahl": "Conversion rate, home accessories",
     "fachbegriff": "Conversion Rate (CR)",
     "erklaerung": "Share of visits that buy",
     "branchenwert": "1.5 to 2.5%",
     "quelle": "Industry study (example)",
     "du": "≈ 1.5%",
     "einordnung": "Not comparable without measurement; missing shipping info at the price suggests a lower value.",
     "status": "unbekannt"
    },
    {
     "kennzahl": "Average order value",
     "fachbegriff": "Average Order Value (AOV)",
     "erklaerung": "Average amount per order",
     "branchenwert": "€65",
     "quelle": "Industry study (example)",
     "du": "≈ €65",
     "einordnung": "Prices from €18 to €90 with sets from €64 are in this range.",
     "status": "gleich"
    },
    {
     "kennzahl": "Shoppers who read reviews before buying",
     "fachbegriff": "Social proof",
     "erklaerung": "Trust through other customers’ verdicts",
     "branchenwert": "9 in 10",
     "quelle": "Survey (example)",
     "du": "",
     "einordnung": "The shop shows no reviews.",
     "status": "schlechter"
    }
   ],
   "aice_loesungen": [
    {
     "titel": "Workshop submission with pre-check",
     "art": "website_funktion",
     "problem": "New workshops get in touch by email; selection takes weeks.",
     "loesung": "Form with photo upload; an AI agent checks style and price and suggests the best.",
     "ablauf": [
      "Workshop uploads photos",
      "AI rates style and price",
      "Top candidates in your inbox"
     ],
     "nutzen": "+2 series",
     "nutzen_bezug": "new collections per quarter",
     "nutzen_herkunft": "annahme",
     "quelle_url": "",
     "aufwand": "niedrig",
     "potenzial": "hoch",
     "top": true,
     "warum_top": "More range without more work; doable in two weeks."
    },
    {
     "titel": "AI assistant for product questions",
     "art": "chatbot",
     "problem": "Questions on care and shipping go unanswered, purchases drop off.",
     "loesung": "Assistant on every product page answering care, shipping and gift questions.",
     "ablauf": [
      "Question on product page",
      "Answer from shop data",
      "Link into the cart"
     ],
     "nutzen": "+10%",
     "nutzen_bezug": "more purchases among askers",
     "nutzen_herkunft": "annahme",
     "quelle_url": "",
     "aufwand": "mittel",
     "potenzial": "mittel",
     "top": false,
     "warum_top": ""
    },
    {
     "titel": "Collect reviews automatically",
     "art": "automation",
     "problem": "The shop shows no reviews.",
     "loesung": "Automatic review request with photo after delivery, replies drafted by AI.",
     "ablauf": [
      "Delivery confirmed",
      "Email with review link",
      "Review on product page"
     ],
     "nutzen": "9 in 10",
     "nutzen_bezug": "read reviews before buying",
     "nutzen_herkunft": "benchmark",
     "quelle_url": "https://umfrage.example/bewertungen",
     "aufwand": "niedrig",
     "potenzial": "mittel",
     "top": false,
     "warum_top": ""
    }
   ],
   "umsatz_schaetzung": {
    "von": "€20,000",
    "bis": "€40,000",
    "zeitraum": "per year (example)",
    "bestellungen": "25 to 40 per month",
    "methode": "Estimated from visits, industry conversion and order value from the shop prices.",
    "rechnung": "2,000 visits × 1.5 to 2.5% × €65 × 12 ≈ €23,000 to 39,000, cautiously rounded",
    "annahmen": [
     {
      "groesse": "Visits per month",
      "wert": "2,000",
      "grund": "Estimate from a traffic tool",
      "herkunft": "quelle",
      "quelle_url": "https://traffic-tool.example/beispiel-shop"
     },
     {
      "groesse": "Purchase rate",
      "wert": "1.5 to 2.5%",
      "grund": "Usual for home accessories",
      "herkunft": "benchmark",
      "quelle_url": "https://branchenstudie.example/conversion"
     },
     {
      "groesse": "Per order",
      "wert": "€65",
      "grund": "Middle of your shop prices",
      "herkunft": "website",
      "quelle_url": ""
     }
    ],
    "sicherheit": "mittel",
    "einordnung": "A small shop with room to grow: just 0.5 percentage points more conversion would be around €8,000 a year."
   },
   "social": {
    "einordnung": "With handmade ceramics, pictures and stories sell: Instagram and Pinterest are the shop windows of the industry. The shop is on Instagram but uses it more like a product catalogue (invented example).",
    "werbung": "No ads were found for the shop. According to the ad library, Competitor A runs ads with workshop videos (example).",
    "empfehlung": "Pinterest as a gift shop window: one board per occasion (wedding, moving in, Christmas) with 15 pins, each linked directly to the product. Pinterest is often used weeks before buying, so the pins bring visits over time (example).",
    "kanaele": [
     {
      "kanal": "Instagram",
      "du": "Profile linked, mostly product photos, hardly any everyday shots.",
      "wettbewerb": "Competitor A posts short workshop clips every week.",
      "bewertung": "ausbaufaehig"
     },
     {
      "kanal": "Pinterest",
      "du": "No profile found.",
      "wettbewerb": "Competitor B pins table decoration ideas linking to the shop.",
      "bewertung": "fehlt"
     },
     {
      "kanal": "Newsletter",
      "du": "No sign-up visible on the site.",
      "wettbewerb": "Both competitors offer 10 % for signing up.",
      "bewertung": "fehlt"
     }
    ]
   },
   "wettbewerber_strategien": [
    {
     "name": "Competitor A",
     "positionierung": "Craft with a face: every series carries the potter’s name.",
     "schwerpunkte": [
      "Show the craft",
      "Local presence",
      "Faces"
     ],
     "massnahmen": [
      "Workshop clips",
      "Pottery markets",
      "Google photos",
      "Video ads"
     ],
     "werbung": "Ads with workshop videos (example).",
     "wirkung": "stark",
     "wirkung_grund": "Many reviews and the most AI mentions point to an approach that works.",
     "lernen": "Keep the Google profile up to date with photos and replies.",
     "usp": "Every series named after its potter",
     "preis": "high · €35 to 140",
     "umsatz_von": "€150,000",
     "umsatz_bis": "€300,000",
     "umsatz_herkunft": "schaetzung",
     "umsatz_basis": "≈ 4 employees, 300 Google reviews (example)",
     "staerke": "Strong brand, many Google reviews",
     "schwaeche": "High prices, few gift sets"
    },
    {
     "name": "Competitor B",
     "positionierung": "Affordable sets for occasions, delivered fast.",
     "schwerpunkte": [
      "Price",
      "Occasion sets"
     ],
     "massnahmen": [
      "Pinterest ideas",
      "Newsletter discount",
      "Occasion sets",
      "Fast delivery"
     ],
     "werbung": "No ads found.",
     "wirkung": "mittel",
     "wirkung_grund": "Good range, but little visible attachment to the brand.",
     "lernen": "Show a free-shipping threshold so orders grow.",
     "usp": "Ready-made sets for every occasion",
     "preis": "low · €15 to 60",
     "umsatz_von": "€400,000",
     "umsatz_bis": "€700,000",
     "umsatz_herkunft": "quelle",
     "umsatz_basis": "Published revenue 2024 (example)",
     "staerke": "Wide range, fast delivery",
     "schwaeche": "Mass-produced, little craft"
    }
   ],
   "du_preis": "mid · €18 to 90",
   "erfolgsfaktoren": [
    {
     "begriff": "Social proof",
     "erklaerung": "Trust through reviews and photos",
     "warum": "Handmade costs more; buyers look for reassurance.",
     "stand": "fehlt",
     "befund": "No reviews visible in the shop."
    },
    {
     "begriff": "Average Order Value (AOV)",
     "erklaerung": "Amount per order",
     "warum": "Shipping eats the margin on small orders.",
     "stand": "ausbaufaehig",
     "befund": "Sets exist, but no free-shipping threshold."
    },
    {
     "begriff": "Repeat purchase rate",
     "erklaerung": "Share of customers who buy again",
     "warum": "Tableware gets reordered and extended.",
     "stand": "unklar",
     "befund": "No newsletter offer found in the shop."
    },
    {
     "begriff": "Seasonality",
     "erklaerung": "Revenue peaks around holidays and occasions",
     "warum": "A large share of purchases are gifts.",
     "stand": "ausbaufaehig",
     "befund": "No gift or occasion pages."
    },
    {
     "begriff": "Local pack",
     "erklaerung": "Google map results for local searches",
     "warum": "Many search for a pottery nearby.",
     "stand": "gut",
     "befund": "Google profile exists and is maintained."
    }
   ],
   "wettbewerb_tief": {
    "platz": "For everyone who wants handmade ceramics with a traceable origin without spending €100.",
    "luecken": [
     {
      "titel": "Affordable and handmade",
      "beleg": "Competitor A starts at €35, Competitor B is cheap but mass-produced.",
      "zug": "Show a small entry series below €30 with the name of the workshop."
     },
     {
      "titel": "Packed to survive",
      "beleg": "Buyers of Competitor B repeatedly complain about broken items.",
      "zug": "Promise a free replacement for breakage and state it next to the price."
     },
     {
      "titel": "Quick gifts",
      "beleg": "Competitor A states up to 10 days for delivery.",
      "zug": "Bundle stock items with 2 to 3 day delivery as a gift selection."
     }
    ],
    "duelle": [
     {
      "name": "Competitor A",
      "fuer_dich": "Cheaper entry and faster delivery",
      "fuer_sie": "Many reviews and a workshop to visit"
     },
     {
      "name": "Competitor B",
      "fuer_dich": "Genuine handwork with a known origin",
      "fuer_sie": "Ready-made sets and a larger range"
     }
    ]
   },
   "wettbewerb_ideen": [
    {
     "titel": "Named workshop series",
     "idee": "One short weekly clip from a workshop, linked to the piece shown.",
     "vorbild": "Competitor A",
     "kennzahl": {
      "wert": "+10 %",
      "bezug": "more visits from social media",
      "quelle_name": "",
      "quelle_url": "",
      "herkunft": "annahme"
     },
     "aufwand": "mittel",
     "potenzial": "hoch",
     "erster_schritt": "Film five clips with two workshops."
    },
    {
     "titel": "Sets by occasion",
     "idee": "Bundle existing pieces into sets for weddings, moving in and birthdays.",
     "vorbild": "Competitor B",
     "kennzahl": {
      "wert": "+15 %",
      "bezug": "larger basket on set purchases",
      "quelle_name": "",
      "quelle_url": "",
      "herkunft": "annahme"
     },
     "aufwand": "niedrig",
     "potenzial": "mittel",
     "erster_schritt": "Put together and photograph three sets."
    },
    {
     "titel": "Collect reviews",
     "idee": "Ask for a review with a photo after every delivery.",
     "vorbild": "Competitor A",
     "kennzahl": {
      "wert": "9 in 10",
      "bezug": "read reviews before buying",
      "quelle_name": "Survey (example)",
      "quelle_url": "https://example-study.example/",
      "herkunft": "benchmark"
     },
     "aufwand": "niedrig",
     "potenzial": "hoch",
     "erster_schritt": "Set up a review email after delivery."
    }
   ],
   "wachstum": {
    "hauptidee": {
     "titel": "Corporate gifts as a second pillar",
     "richtung": "neuer_markt",
     "kernidee": "Ready-made gift sets with a small logo engraving for companies that give gifts to customers or their team at Christmas and anniversaries. A few fixed sets, clear volume prices, ordering via a short form.",
     "warum": "The sets already exist, the workshops can engrave, and one order brings as much as twenty single purchases.",
     "zielgruppe": "Agencies, law firms and small companies in the region with 10 to 100 employees.",
     "angebot": "Three sets (mug duo, breakfast set, plate set) from 20 pieces, with engraving and greeting card.",
     "kanaele": "Own “For companies” page, LinkedIn posts, personal outreach to ten companies.",
     "ablauf": [
      {
       "titel": "Define the sets",
       "text": "Price three sets with volume tiers."
      },
      {
       "titel": "Build the page",
       "text": "One page with photos, prices and an enquiry form."
      },
      {
       "titel": "Approach ten companies",
       "text": "Drop off or send a sample set."
      },
      {
       "titel": "Start before autumn",
       "text": "Collect Christmas orders by October."
      }
     ],
     "messen": "Enquiries per month, closing rate, average order size.",
     "risiko": "The workshops cannot deliver large volumes in time: clarify capacity first.",
     "erster_schritt": "Ask the largest workshop how many engraved sets are possible by November.",
     "aufwand": "mittel",
     "potenzial": "hoch"
    },
    "einordnung": "The shop grows fastest through larger orders and repeat purchases, not through a bigger range.",
    "optionen": [
     {
      "richtung": "horizontal",
      "titel": "Matching home accessories",
      "idee": "Vases, linen napkins and wooden boards from the same workshops.",
      "warum": "Same customers, larger orders.",
      "erster_schritt": "Test three products as add-ons to the bestsellers.",
      "aufwand": "mittel",
      "potenzial": "mittel"
     },
     {
      "richtung": "vertikal_rueck",
      "titel": "Own series with one workshop",
      "idee": "Have an exclusive series developed just for the shop.",
      "warum": "Higher margin and a reason to buy right here.",
      "erster_schritt": "Talk to the strongest workshop about a small batch.",
      "aufwand": "hoch",
      "potenzial": "hoch"
     },
     {
      "richtung": "vertikal_vor",
      "titel": "Pop-ups and workshops",
      "idee": "Pottery workshops and pop-up sales in your own city.",
      "warum": "Direct contact builds regular customers.",
      "erster_schritt": "Offer one workshop date with a sign-up page.",
      "aufwand": "mittel",
      "potenzial": "mittel"
     },
     {
      "richtung": "neuer_markt",
      "titel": "Business clients and cafés",
      "idee": "Tableware for cafés and client gifts for companies.",
      "warum": "Larger orders, more predictable revenue.",
      "erster_schritt": "Approach ten cafés in the region with a sample set.",
      "aufwand": "mittel",
      "potenzial": "hoch"
     }
    ]
   },
   "szenario": {
    "titel": "What reviews and shipping info can bring",
    "rechnung": "2,000 × (2.0% − 1.5%) × €65 = €650 per month",
    "ergebnis": "around €650 more revenue per month",
    "annahmen": [
     {
      "groesse": "Visitors per month",
      "wert": "2,000",
      "herkunft": "annahme"
     },
     {
      "groesse": "Conversion today",
      "wert": "1.5%",
      "herkunft": "benchmark"
     },
     {
      "groesse": "Conversion with reviews and shipping info",
      "wert": "2.0%",
      "herkunft": "annahme"
     },
     {
      "groesse": "Order value",
      "wert": "€65",
      "herkunft": "benchmark"
     }
    ]
   }
  },
  "quellen": [
   {
    "url": "https://competitor-a.example/",
    "titel": "Competitor A (example)"
   }
  ]
 }
};
