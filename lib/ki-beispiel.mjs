/* Erfundene KI-Deep-Dive-Daten für den Beispielreport und die lokalen Testseiten (*.aice.test).
   Kein echtes Unternehmen, keine echten Wettbewerber; alle Namen enden auf .example. */
import { BEREICHE, STRUKTUR, baueVergleich, bereinigeSynthese } from './ki-analyse.mjs';
/* sprache 'en' liefert dieselben Beispieldaten auf Englisch (Seiten mit <html lang="en">). */

function fremd(name, domain, ok) {
  const ids = ['https', 'titel', 'description', 'h1', 'strukturdaten', 'textumfang', 'ki_crawler', 'robots_txt', 'viewport', 'vorschau', 'anbieter', 'angebot', 'canonical', 'alt'];
  return { name, domain, report: { status: 'vollstaendig', kategorien: [{ befunde: ids.map((id, i) => ({ id, titel: id, status: ok.includes(i) ? 'ok' : 'fehlt' })) }] } };
}

/* Deutsche Texte des Beispiels */
function textDe() {
  const kat = {
    shop: ['Der Shop zeigt Produkte und Preise, aber Versand, Rückgabe und Zahlungsarten stehen erst im Checkout.', ['Produktseiten nennen Material und Maße, aber keine Pflegehinweise.', 'Kein Hinweis auf Lieferzeit auf der Startseite.'], [
      ['Versand und Rückgabe direkt unter dem Preis', 'Unsicherheit beim Versand ist ein häufiger Abbruchgrund im Checkout.', 'Eine Zeile „Versand in 2 bis 3 Tagen, 30 Tage Rückgabe“ unter jeden Preis setzen.', 'hoch'],
      ['Bundles aus häufig gemeinsam gekauften Produkten', 'Erhöht den Warenkorbwert ohne neue Kundschaft.', 'Drei Sets aus bestehenden Produkten anlegen und auf der Startseite zeigen.', 'mittel']]],
    werbung: ['Die Seite wird für allgemeine Suchen kaum gefunden; Wettbewerber besetzen die Kundenfragen.', ['In 1 von 4 Kundenfragen genannt, nie auf Platz 1.', 'Keine Meta-Beschreibung, dadurch schwächere Vorschau in Google.'], [
      ['Infoseiten zu den häufigsten Kundenfragen', 'KI-Assistenten und Google zitieren Seiten, die eine Frage direkt beantworten.', 'Für jede der vier getesteten Fragen eine eigene Seite mit klarer Antwort anlegen.', 'hoch'],
      ['Lokale Sichtbarkeit über Google-Unternehmensprofil', 'Mitbewerber A wird bei lokalen Fragen bevorzugt genannt.', 'Profil vollständig ausfüllen, Fotos und Öffnungszeiten ergänzen.', 'mittel']]],
    ki: ['Bisher keine KI-gestützten Abläufe sichtbar.', ['Kundenfragen werden nur per E-Mail beantwortet.'], [
      ['KI-Assistent für Produktfragen', 'Beantwortet Fragen zu Größe, Material und Versand rund um die Uhr.', 'Mit den 20 häufigsten Fragen aus dem Postfach starten.', 'mittel'],
      ['Produkttexte mit KI vereinheitlichen', 'Gleiche Struktur macht Seiten verständlicher für Menschen und Suchmaschinen.', 'Eine Vorlage festlegen und zehn Produkte überarbeiten.', 'niedrig']]],
    analytics: ['Auf der Startseite ist kein Analyse-Werkzeug erkennbar; Erfolg von Werbung ist so kaum messbar.', ['Kein Tracking gefunden (gut für Datenschutz, schlecht für Steuerung).'], [
      ['Datenschutzfreundliche Messung einrichten', 'Ohne Zahlen lässt sich nicht sagen, welche Kanäle verkaufen.', 'Ein cookieloses Analyse-Werkzeug einbauen und drei Ziele definieren.', 'hoch'],
      ['Monatliches Umsatz-Dashboard', 'Zeigt auf einen Blick Bestseller, Warenkorbwert und Rückgaben.', 'Shop-Export an ein einfaches Dashboard anbinden.', 'mittel']]],
    gestaltung: ['Klare Bildsprache, aber das Alleinstellungsmerkmal steht nicht oben auf der Seite.', ['Die Hauptüberschrift beschreibt das Sortiment, nicht den Nutzen.', 'Keine Kundenstimmen sichtbar.'], [
      ['Nutzen in die Hauptüberschrift', 'Besucher entscheiden in Sekunden, ob sie bleiben.', 'Überschrift auf „Handgemachte Keramik für jeden Tag, fair aus Europa“ testen.', 'hoch'],
      ['Echte Bewertungen zeigen', 'Vertrauen ist bei kleinen Shops der größte Hebel.', 'Nach jedem Kauf um eine Bewertung bitten und die besten auf der Startseite zeigen.', 'mittel']]],
  };

  // Prüfpunkte je Bereich in der Reihenfolge von STRUKTUR: [bewertung, befund, verbesserung]
  const pk = {
    shop: [
      ['gut', 'Sortiment mit Tassen, Tellern und Sets ist klar gegliedert, Produktseiten zeigen Material und Maße.', 'Pflegehinweise und ein Foto „im Gebrauch“ je Produkt ergänzen.'],
      ['ausbaufaehig', 'Preise sind sichtbar, Versandkosten und Rückgabe erst im Checkout.', 'Eine Zeile „Versand in 2 bis 3 Tagen, 30 Tage Rückgabe“ direkt unter den Preis setzen.'],
      ['ausbaufaehig', 'Vom Produkt zum Warenkorb sind es zwei Klicks, ein Gast-Checkout ist nicht erkennbar.', 'Gast-Bestellung ohne Konto anbieten und den Warenkorb-Button auf dem Handy fixieren.'],
      ['fehlt', 'Keine Bewertungen, Kundenstimmen oder Siegel auf Start- und Produktseiten.', 'Nach jedem Kauf automatisch um eine Bewertung bitten und die besten sichtbar zeigen.'],
      ['ausbaufaehig', 'Seite läuft noch ohne sichere Verbindung, mobil wird sie richtig dargestellt.', 'Sichere Verbindung (HTTPS) beim Hosting aktivieren.'],
    ],
    werbung: [
      ['ausbaufaehig', 'Seitentitel vorhanden, aber keine Kurzbeschreibung für Google und keine Vorschau beim Teilen.', 'Kurzbeschreibung mit Angebot und Vorteil hinterlegen, Vorschaubild ergänzen.'],
      ['fehlt', 'Keine Seiten, die typische Fragen wie „spülmaschinenfeste Keramik“ beantworten.', 'Für jede der vier getesteten Kundenfragen eine eigene Seite anlegen.'],
      ['unklar', 'Kein Google-Unternehmensprofil gefunden; Erwähnungen auf anderen Seiten kaum vorhanden.', 'Unternehmensprofil anlegen und zwei, drei passende Design-Blogs ansprechen.'],
      ['ausbaufaehig', 'Instagram ist verlinkt, ein Newsletter ist nicht erkennbar.', 'Newsletter-Anmeldung mit kleinem Willkommensvorteil einbauen.'],
    ],
    ki: [
      ['fehlt', 'Nur in 1 von 4 Kundenfragen genannt, auf Platz 3; meist werden Mitbewerber empfohlen.', 'Inhalte zu genau diesen Fragen schreiben und Erwähnungen auf anderen Seiten aufbauen.'],
      ['ausbaufaehig', 'Wenig Text und kein maschinenlesbarer Steckbrief; KI-Assistenten verstehen das Angebot nur teilweise.', 'Steckbrief für Google und KI ergänzen und Angebot ausführlicher beschreiben.'],
      ['ausbaufaehig', 'Kundenfragen laufen nur per E-Mail.', 'Einen KI-Assistenten mit den 20 häufigsten Fragen aus dem Postfach starten.'],
      ['ausbaufaehig', 'Produkttexte werden einzeln von Hand geschrieben.', 'Eine Textvorlage festlegen und neue Produkte mit KI vorformulieren lassen.'],
    ],
    analytics: [
      ['fehlt', 'Auf der Startseite ist kein Analyse-Werkzeug erkennbar.', 'Ein cookieloses Analyse-Werkzeug einbauen.'],
      ['ausbaufaehig', 'Kauf ist das Ziel, Newsletter oder Geschenkberatung sind als weitere Ziele nicht angelegt.', 'Drei Ziele festlegen: Kauf, Newsletter, Kontaktanfrage.'],
      ['unklar', 'Ohne Messung ist nicht erkennbar, welche Kanäle verkaufen.', 'Monatlich Umsatz, Warenkorbwert, Bestseller und Rückgaben auf einer Seite zusammenfassen.'],
      ['ausbaufaehig', 'Mitbewerber A erfüllt mehr technische Punkte und zeigt Bewertungen.', 'Zwei Mitbewerber vierteljährlich auf Preise, Sortiment und Bewertungen ansehen.'],
    ],
    gestaltung: [
      ['ausbaufaehig', 'Die Hauptüberschrift beschreibt das Sortiment, nicht den Nutzen; Handarbeit und Fairness stehen erst weiter unten.', 'Nutzen nach oben: „Handgemachte Keramik für jeden Tag, fair aus Europa“.'],
      ['gut', 'Eigenständige, ruhige Bildsprache mit einheitlichen Produktfotos.', 'Ein paar Werkstattbilder ergänzen, um die Handarbeit sichtbar zu machen.'],
      ['ausbaufaehig', 'Texte sind freundlich, aber knapp und wenig konkret.', 'Je Produkt drei kurze Nutzenpunkte statt eines Fließtextes.'],
      ['ausbaufaehig', 'Einige Bilder ohne Beschreibung.', 'Bildbeschreibungen für alle Produktbilder ergänzen.'],
      ['gut', 'Impressum, Datenschutz und Kontakt sind verlinkt.', 'Telefonnummer oder Chat für schnelle Fragen ergänzen.'],
    ],
  };
  return {
    kat, pk,
    mitbewerber: ['Mitbewerber A', 'Mitbewerber B', 'Marktplatz C'],
    domains: ['mitbewerber-a.example', 'mitbewerber-b.example', 'marktplatz-c.example'],
    profil: {
      firma: 'Beispiel-Shop', kurzbeschreibung: 'Kleiner Onlineshop für handgemachte Keramik (erfundenes Beispiel).',
      branche: 'Wohnaccessoires', standort: 'Deutschland', preisniveau: 'Mittleres Preissegment, 18 bis 90 €',
      zielgruppe: 'Design-interessierte Haushalte, Geschenkkäufer', geschaeftsmodell: 'Direktverkauf über den eigenen Shop, kleine Serien.',
      usp: 'Handgemacht in kleinen Werkstätten, fair produziert.',
      angebot: [{ name: 'Tassen und Becher', beschreibung: 'Steinzeug, spülmaschinenfest', preis: 'ab 18 €' }, { name: 'Teller-Sets', beschreibung: '4 oder 6 Teile', preis: 'ab 64 €' }],
      umsatzquellen: ['Onlineshop', 'Saisonale Geschenksets'],
      klassifikation: { sektor: 'Handel', branche: 'Onlinehandel Wohnaccessoires', segment: 'Handgemachte Keramik, mittleres Preissegment', wz_code: '47.91', wz_titel: 'Versand- und Internet-Einzelhandel', kundentyp: 'B2C', markt: 'National' },
      erloesmodell: {
        beschreibung: 'Der Beispiel-Shop verkauft handgemachte Keramik aus kleinen Werkstätten direkt an Endkundschaft, fast ausschließlich über den eigenen Onlineshop.',
        wertschoepfung: 'Händler mit eigener Auswahl: kauft bei Werkstätten ein und verkauft unter eigener Marke.',
        kundensegmente: ['Design-interessierte Haushalte', 'Geschenkkäufer zu Anlässen', 'Firmen für Kundengeschenke (bisher kaum angesprochen)'],
        kanaele: ['Eigener Onlineshop', 'Instagram'],
        quellen: [
          { quelle: 'Einzelverkauf im Onlineshop', art: 'Einmalverkauf', rolle: 'haupt', beleg: 'Tassen ab 18 €, Teller-Sets ab 64 € im Shop.' },
          { quelle: 'Saisonale Geschenksets', art: 'Einmalverkauf', rolle: 'neben', beleg: 'Geschenk-Kategorie im Menü.' },
          { quelle: 'Firmenkunden und Hochzeitslisten', art: 'B2B / Großbestellung', rolle: 'potenzial', beleg: 'Kein Angebot für Firmen oder Wunschlisten auf der Seite.' },
        ],
      },
      markt: { einordnung: 'Erfundenes Beispiel: Der Onlinehandel mit Wohnaccessoires wächst langsam, kleine Marken gewinnen vor allem über Nischen und Geschichten hinter dem Produkt.', trends: [{ trend: 'Nachhaltig und regional produziert ist für viele Käufer ein Kaufgrund.', quelle_url: 'https://branchenstudie.example/trends' }, { trend: 'Geschenk-Sets und Personalisierung erhöhen den Warenkorb.', quelle_url: 'https://branchenstudie.example/geschenke' }] },
      umsatz_signale: [
        { signal: 'Produkte im Shop', wert: 'rund 60', quelle_url: '' },
        { signal: 'Preisspanne', wert: '18 bis 90 €', quelle_url: '' },
        { signal: 'Besuche pro Monat (Traffic-Schätzung)', wert: 'ca. 2.000', quelle_url: 'https://traffic-tool.example/beispiel-shop' },
      ],
      benchmarks: [
        { kennzahl: 'Conversion-Rate Wohnaccessoires', wert: '1,5 bis 2,5 %', bezug: 'DE, 2025, Beispielwert', quelle_name: 'Branchenstudie (Beispiel)', quelle_url: 'https://branchenstudie.example/conversion' },
        { kennzahl: 'Durchschnittlicher Warenkorb', wert: '65 €', bezug: 'DE, 2025, Beispielwert', quelle_name: 'Branchenstudie (Beispiel)', quelle_url: 'https://branchenstudie.example/warenkorb' },
        { kennzahl: 'Anteil Käufe mit Bewertungen gelesen', wert: '9 von 10', bezug: 'DE, 2025, Beispielwert', quelle_name: 'Umfrage (Beispiel)', quelle_url: 'https://umfrage.example/bewertungen' },
      ],
    },
    warum: ['Gleiche Nische, stärker bei lokalen Suchen.', 'Größeres Sortiment, günstigere Preise.'],
    fragen: ['Wo kaufe ich handgemachte Keramiktassen online?', 'Welche Shops verkaufen fair produziertes Geschirr?', 'Gutes Geschenk für Keramik-Fans unter 50 Euro?', 'Spülmaschinenfeste handgemachte Teller kaufen'],
    synthese: {
      branche: { einordnung: 'Im Onlinehandel mit Wohnaccessoires entscheiden Vertrauen, gute Produktfotos und Geschenk-Anlässe. Kleine Marken gewinnen über ihre Geschichte, nicht über den Preis.', pruefpunkte: [
        { titel: 'Geschichte hinter dem Produkt', warum: 'Handarbeit ist der wichtigste Grund, mehr zu bezahlen.', bewertung: 'ausbaufaehig', befund: 'Werkstätten werden genannt, aber ohne Bilder oder Namen.', verbesserung: 'Je Werkstatt eine kurze Seite mit Fotos und Namen der Töpferin.' },
        { titel: 'Geschenk-Tauglichkeit', warum: 'Viele Käufe sind Geschenke.', bewertung: 'ausbaufaehig', befund: 'Geschenksets vorhanden, aber keine Geschenkverpackung oder Karte wählbar.', verbesserung: 'Geschenkverpackung mit Grußkarte als Option im Warenkorb.' },
        { titel: 'Pflege und Haltbarkeit', warum: 'Keramik-Käufer fragen nach Spülmaschine und Mikrowelle.', bewertung: 'gut', befund: 'Spülmaschinenfest steht bei jedem Produkt.', verbesserung: 'Eine Pflegeseite verlinken, die auch Mikrowelle und Backofen erklärt.' },
        { titel: 'Nachkaufbarkeit', warum: 'Geschirr wird ergänzt, Teile gehen kaputt.', bewertung: 'fehlt', befund: 'Einzelteile aus Sets sind nicht einzeln bestellbar.', verbesserung: 'Einzelteile aller Sets einzeln anbieten.' },
      ] },
      methoden: [
        { methode: 'Werkstatt-Einblicke als Inhalt', beschreibung: 'Kurze Videos aus der Produktion auf Produktseiten und Social Media.', beispiel: 'Mitbewerber A zeigt zu jeder Serie ein 20-Sekunden-Video aus der Werkstatt.', nutzung: 'nein', erster_schritt: 'Fünf kurze Clips drehen und auf die meistverkauften Produkte setzen.' },
        { methode: 'Bewertungen mit Fotos', beschreibung: 'Kundschaft lädt Fotos vom Tisch hoch; die besten erscheinen auf der Produktseite.', beispiel: 'Mitbewerber B zeigt über 300 Fotobewertungen.', nutzung: 'nein', erster_schritt: 'Nach jedem Kauf um eine Bewertung mit Foto bitten.' },
        { methode: 'Firmengeschenke als eigene Seite', beschreibung: 'Angebot für Kundengeschenke mit Staffelpreisen und Gravur.', beispiel: 'Marktplatz C hat eine eigene Rubrik für Firmengeschenke.', nutzung: 'nein', erster_schritt: 'Eine Seite „Für Firmen“ mit Anfrageformular anlegen.' },
      ],
      du_preis: 'mittel · 18 bis 90 €',
      erfolgsfaktoren: [
        { begriff: 'Social Proof', erklaerung: 'Vertrauen durch Bewertungen und Fotos', warum: 'Handgemachtes kostet mehr; Käufer suchen Bestätigung.', stand: 'fehlt', befund: 'Keine Bewertungen im Shop sichtbar.' },
        { begriff: 'Average Order Value (AOV)', erklaerung: 'Betrag pro Bestellung', warum: 'Versandkosten fressen bei kleinen Bestellungen die Marge.', stand: 'ausbaufaehig', befund: 'Sets vorhanden, aber keine Versandkostenfrei-Grenze.' },
        { begriff: 'Wiederkaufrate', erklaerung: 'Anteil der Kundschaft, die erneut kauft', warum: 'Geschirr wird nachgekauft und ergänzt.', stand: 'unklar', befund: 'Kein Newsletter-Angebot im Shop gefunden.' },
        { begriff: 'Saisonalität', erklaerung: 'Umsatzspitzen zu Festen und Anlässen', warum: 'Ein großer Teil der Käufe sind Geschenke.', stand: 'ausbaufaehig', befund: 'Keine Geschenk- oder Anlass-Seiten.' },
        { begriff: 'Local Pack', erklaerung: 'Google-Kartenergebnisse bei lokalen Suchen', warum: 'Viele suchen nach Töpferei in der Nähe.', stand: 'gut', befund: 'Google-Profil vorhanden und gepflegt.' }
      ],
      benchmark_vergleich: [
        { kennzahl: 'Conversion-Rate Wohnaccessoires', fachbegriff: 'Conversion Rate (CR)', erklaerung: 'Anteil der Besuche, die kaufen', branchenwert: '1,5 bis 2,5 %', quelle: 'Branchenstudie (Beispiel)', du: '≈ 1,5 %', einordnung: 'Ohne Messung nicht vergleichbar; fehlende Versandinfos am Preis sprechen eher für einen Wert darunter.', status: 'unbekannt' },
        { kennzahl: 'Durchschnittlicher Warenkorb', fachbegriff: 'Average Order Value (AOV)', erklaerung: 'Durchschnittlicher Betrag pro Bestellung', branchenwert: '65 €', quelle: 'Branchenstudie (Beispiel)', du: '≈ 65 €', einordnung: 'Preise zwischen 18 und 90 € mit Sets ab 64 € liegen in diesem Bereich.', status: 'gleich' },
        { kennzahl: 'Anteil Käufe mit Bewertungen gelesen', fachbegriff: 'Social Proof', erklaerung: 'Vertrauen durch Urteile anderer Kunden', branchenwert: '9 von 10', quelle: 'Umfrage (Beispiel)', einordnung: 'Der Shop zeigt keine Bewertungen.', status: 'schlechter' },
      ],
      social: { einordnung: 'Bei handgemachter Keramik verkaufen Bilder und Geschichten: Instagram und Pinterest sind die Schaufenster der Branche. Der Shop ist auf Instagram vertreten, nutzt den Kanal aber eher als Produktkatalog (erfundenes Beispiel).',
        kanaele: [
          { kanal: 'Instagram', du: 'Profil verlinkt, vor allem Produktfotos, kaum Bilder im Alltag.', wettbewerb: 'Mitbewerber A zeigt wöchentlich kurze Clips aus der Werkstatt.', bewertung: 'ausbaufaehig' },
          { kanal: 'Pinterest', du: 'Kein Profil gefunden.', wettbewerb: 'Mitbewerber B pinnt Tischdeko-Ideen mit Links zum Shop.', bewertung: 'fehlt' },
          { kanal: 'Newsletter', du: 'Keine Anmeldung auf der Seite erkennbar.', wettbewerb: 'Beide Mitbewerber bieten 10 % für die Anmeldung.', bewertung: 'fehlt' },
        ],
        werbung: 'Für den Shop wurden keine Anzeigen gefunden. Mitbewerber A schaltet laut Werbebibliothek Anzeigen mit Werkstatt-Videos (Beispiel).',
        empfehlung: 'Pinterest als Geschenke-Schaufenster: je Anlass (Hochzeit, Einzug, Weihnachten) eine Pinnwand mit 15 Pins, jeder direkt auf das Produkt verlinkt. Pinterest wird oft Wochen vor dem Kauf genutzt, die Pins bringen also langfristig Besuche (Beispiel).' },
      wettbewerb_tief: { platz: 'Für alle, die handgemachte Keramik mit nachvollziehbarer Herkunft suchen und dafür keine 100 € ausgeben wollen.',
        luecken: [
          { titel: 'Bezahlbar und handgemacht', beleg: 'Mitbewerber A startet bei 35 €, Mitbewerber B ist günstig, aber Massenware.', zug: 'Eine kleine Einstiegsserie unter 30 € mit Namen der Werkstatt zeigen.' },
          { titel: 'Bruchsicher verpackt', beleg: 'Bei Mitbewerber B bemängeln Käuferinnen und Käufer mehrfach zerbrochene Ware.', zug: 'Kostenlosen Ersatz bei Bruch zusagen und neben dem Preis nennen.' },
          { titel: 'Schnelle Geschenke', beleg: 'Mitbewerber A nennt bis zu 10 Tage Lieferzeit.', zug: 'Lagerware mit Lieferung in 2 bis 3 Tagen als Geschenk-Auswahl bündeln.' }],
        duelle: [
          { name: 'Mitbewerber A', fuer_dich: 'Günstigerer Einstieg und schnellere Lieferung', fuer_sie: 'Viele Bewertungen und Werkstatt zum Anfassen' },
          { name: 'Mitbewerber B', fuer_dich: 'Echte Handarbeit mit bekannter Herkunft', fuer_sie: 'Fertige Sets und größere Auswahl' }] },
      wettbewerb_ideen: [
        { titel: 'Werkstatt-Reihe mit Namen', idee: 'Wöchentlich ein kurzer Clip aus einer Werkstatt, verlinkt aufs gezeigte Stück.', vorbild: 'Mitbewerber A', kennzahl: { wert: '+10 %', bezug: 'mehr Besuche aus Social Media', quelle_name: '', quelle_url: '', herkunft: 'annahme' }, aufwand: 'mittel', potenzial: 'hoch', erster_schritt: 'Fünf Clips mit zwei Werkstätten drehen.' },
        { titel: 'Sets nach Anlass', idee: 'Bestehende Stücke zu Sets für Hochzeit, Einzug und Geburtstag bündeln.', vorbild: 'Mitbewerber B', kennzahl: { wert: '+15 %', bezug: 'höherer Warenkorb bei Set-Käufen', quelle_name: '', quelle_url: '', herkunft: 'annahme' }, aufwand: 'niedrig', potenzial: 'mittel', erster_schritt: 'Drei Sets zusammenstellen und fotografieren.' },
        { titel: 'Bewertungen einsammeln', idee: 'Nach jeder Lieferung um eine Bewertung mit Foto bitten.', vorbild: 'Mitbewerber A', kennzahl: { wert: '9 von 10', bezug: 'lesen vor dem Kauf Bewertungen', quelle_name: 'Umfrage (Beispiel)', quelle_url: 'https://beispiel-studie.example/', herkunft: 'benchmark' }, aufwand: 'niedrig', potenzial: 'hoch', erster_schritt: 'Bewertungs-Mail nach Lieferung einrichten.' },
      ],
      wettbewerber_strategien: [
        { name: 'Mitbewerber A', usp: 'Jede Serie mit Namen der Töpferin', preis: 'hoch · 35 bis 140 €', umsatz_von: '150.000 €', umsatz_bis: '300.000 €', umsatz_herkunft: 'schaetzung', umsatz_basis: '≈ 4 Mitarbeitende, 300 Google-Bewertungen (Beispiel)', staerke: 'Starke Marke, viele Google-Bewertungen', schwaeche: 'Hohe Preise, wenig Geschenk-Sets', schwerpunkte: ['Handwerk zeigen', 'Lokale Nähe', 'Gesichter'], massnahmen: ['Werkstatt-Clips', 'Töpfermärkte', 'Google-Fotos', 'Video-Anzeigen'], positionierung: 'Handwerk mit Gesicht: jede Serie mit Namen der Töpferin.', marketing: 'Wöchentliche Werkstatt-Clips, Töpfermärkte in der Region, Google-Profil mit vielen Fotos.', belege: 'Rund 300 Google-Bewertungen mit 4,8 Sternen, aktive Kommentare unter den Clips (Beispiel).', wirkung: 'stark', wirkung_grund: 'Viele Bewertungen und die meisten KI-Nennungen deuten auf ein Vorgehen, das trägt.', strategie: 'Setzt auf Nähe zur Werkstatt: Videos, Namen der Töpferinnen und lokale Märkte. Gewinnt Kundschaft vor allem über Instagram und lokale Suche.', social: 'Instagram mit wöchentlichen Werkstatt-Clips, Google-Profil mit vielen Fotos.', werbung: 'Anzeigen mit Werkstatt-Videos (Beispiel).', umsatz: 'nicht öffentlich', lernen: 'Google-Profil mit aktuellen Fotos und Antworten pflegen.' },
        { name: 'Mitbewerber B', usp: 'Fertige Sets für jeden Anlass', preis: 'niedrig · 15 bis 60 €', umsatz_von: '400.000 €', umsatz_bis: '700.000 €', umsatz_herkunft: 'quelle', umsatz_basis: 'Veröffentlichter Umsatz 2024 (Beispiel)', staerke: 'Große Auswahl, schnelle Lieferung', schwaeche: 'Massenware, kaum Handwerk', schwerpunkte: ['Preis', 'Sets für Anlässe'], massnahmen: ['Pinterest-Ideen', 'Newsletter-Rabatt', 'Anlass-Sets', 'Schnelle Lieferung'], positionierung: 'Günstige Sets für Anlässe, schnell geliefert.', marketing: 'Pinterest-Ideen, Newsletter mit 10 % Rabatt, Sets für Hochzeit und Einzug.', belege: 'Keine Bewertungszahlen gefunden; Pinterest-Pins mit wenigen Reaktionen (Beispiel).', wirkung: 'mittel', wirkung_grund: 'Gute Auswahl, aber wenig sichtbare Bindung an die Marke.', strategie: 'Gewinnt über Preis und Auswahl, mit Sets für Anlässe und schneller Lieferung.', social: 'Pinterest mit Tischdeko-Ideen, Newsletter mit Rabatt.', werbung: 'Keine Anzeigen gefunden.', umsatz: 'nicht öffentlich', lernen: 'Versandkostenfrei-Grenze zeigen, damit der Warenkorb wächst.' },
      ],
      wachstum: { hauptidee: { titel: 'Firmengeschenke als zweites Standbein', richtung: 'neuer_markt', kernidee: 'Fertige Geschenksets mit kleiner Logo-Gravur für Firmen, die Kundschaft oder Team zu Weihnachten und Jubiläen beschenken. Wenige feste Sets, klare Staffelpreise, Bestellung über ein kurzes Formular.', warum: 'Die Sets gibt es schon, die Werkstätten können gravieren, und eine Bestellung bringt so viel wie zwanzig Einzelkäufe.', zielgruppe: 'Agenturen, Kanzleien und kleine Firmen in der Region mit 10 bis 100 Beschäftigten.', angebot: 'Drei Sets (Tassen-Duo, Frühstücksset, Teller-Set) ab 20 Stück, mit Gravur und Grußkarte.', kanaele: 'Eigene Seite „Für Firmen“, LinkedIn-Posts, persönliche Ansprache von zehn Firmen.', ablauf: [{ titel: 'Sets festlegen', text: 'Drei Sets mit Staffelpreisen kalkulieren.' }, { titel: 'Seite bauen', text: 'Eine Seite mit Fotos, Preisen und Anfrageformular.' }, { titel: 'Zehn Firmen ansprechen', text: 'Mit einem Musterset vorbeigehen oder schicken.' }, { titel: 'Vor dem Herbst starten', text: 'Bestellungen für Weihnachten bis Oktober einsammeln.' }], messen: 'Anfragen pro Monat, Abschlussquote, durchschnittliche Bestellgröße.', risiko: 'Die Werkstätten schaffen große Mengen nicht rechtzeitig: Kapazität vorher klären.', erster_schritt: 'Mit der größten Werkstatt klären, wie viele gravierte Sets bis November möglich sind.', aufwand: 'mittel', potenzial: 'hoch' }, einordnung: 'Am schnellsten wächst der Shop über größere Bestellungen und wiederkehrende Käufe, nicht über mehr Sortiment.', optionen: [
        { richtung: 'horizontal', titel: 'Passende Wohnaccessoires', idee: 'Vasen, Leinen-Servietten und Holzbretter aus denselben Werkstätten.', warum: 'Gleiche Kundschaft, größerer Warenkorb.', erster_schritt: 'Drei Produkte als Ergänzung zu den Bestsellern testen.', aufwand: 'mittel', potenzial: 'mittel' },
        { richtung: 'vertikal_rueck', titel: 'Eigene Serie mit einer Werkstatt', idee: 'Eine exklusive Serie nur für den Shop entwickeln lassen.', warum: 'Höhere Marge und ein Grund, genau hier zu kaufen.', erster_schritt: 'Mit der stärksten Werkstatt über eine Kleinserie sprechen.', aufwand: 'hoch', potenzial: 'hoch' },
        { richtung: 'vertikal_vor', titel: 'Pop-up und Workshops', idee: 'Töpfer-Workshops und Pop-up-Verkauf in der eigenen Stadt.', warum: 'Direkter Kontakt schafft Stammkundschaft.', erster_schritt: 'Einen Workshop-Termin mit Anmeldeseite anbieten.', aufwand: 'mittel', potenzial: 'mittel' },
        { richtung: 'neuer_markt', titel: 'Firmenkunden und Gastronomie', idee: 'Geschirr für Cafés und Kundengeschenke für Firmen.', warum: 'Größere Bestellungen, planbarer Umsatz.', erster_schritt: 'Zehn Cafés in der Region mit einem Musterset ansprechen.', aufwand: 'mittel', potenzial: 'hoch' },
      ] },
      umsatz_schaetzung: { von: '20.000 €', bis: '40.000 €', zeitraum: 'pro Jahr (Beispiel)', bestellungen: '25 bis 40 pro Monat', methode: 'Geschätzt aus Besuchen, Branchen-Conversion und Warenkorb aus den Shop-Preisen.', rechnung: '2.000 Besuche × 1,5 bis 2,5 % × 65 € × 12 ≈ 23.000 bis 39.000 €, vorsichtig gerundet', annahmen: [
        { groesse: 'Besuche pro Monat', wert: '2.000', grund: 'Schätzung eines Traffic-Tools', herkunft: 'quelle', quelle_url: 'https://traffic-tool.example/beispiel-shop' },
        { groesse: 'Kaufquote', wert: '1,5 bis 2,5 %', grund: 'Üblich bei Wohnaccessoires', herkunft: 'benchmark', quelle_url: 'https://branchenstudie.example/conversion' },
        { groesse: 'Je Bestellung', wert: '65 €', grund: 'Mitte deiner Preise im Shop', herkunft: 'website', quelle_url: '' },
      ], sicherheit: 'mittel', einordnung: 'Ein kleiner Shop mit Luft nach oben: schon 0,5 Prozentpunkte mehr Conversion wären rund 8.000 € im Jahr.' },
      aice_loesungen: [
        { titel: 'Werkstatt einreichen mit Vorbewertung', art: 'website_funktion', problem: 'Neue Werkstätten melden sich per E-Mail, Auswahl dauert Wochen.', loesung: 'Formular mit Foto-Upload; ein KI-Agent prüft Stil und Preis und schlägt die besten vor.', ablauf: ['Werkstatt lädt Fotos hoch', 'KI bewertet Stil und Preis', 'Top-Kandidaten im Postfach'], nutzen: '+2 Serien', nutzen_bezug: 'neue Kollektionen pro Quartal', nutzen_herkunft: 'annahme', quelle_url: '', aufwand: 'niedrig', potenzial: 'hoch', top: true, warum_top: 'Mehr Sortiment ohne Mehraufwand; in zwei Wochen umsetzbar.' },
        { titel: 'KI-Assistent für Produktfragen', art: 'chatbot', problem: 'Fragen zu Pflege und Versand bleiben unbeantwortet, Kauf bricht ab.', loesung: 'Assistent auf jeder Produktseite, beantwortet Pflege-, Versand- und Geschenkfragen.', ablauf: ['Frage auf der Produktseite', 'Antwort aus Shopdaten', 'Link in den Warenkorb'], nutzen: '+10 %', nutzen_bezug: 'mehr Käufe bei Fragenden', nutzen_herkunft: 'annahme', quelle_url: '', aufwand: 'mittel', potenzial: 'mittel', top: false, warum_top: '' },
        { titel: 'Bewertungen automatisch einsammeln', art: 'automation', problem: 'Der Shop zeigt keine Bewertungen.', loesung: 'Nach der Lieferung automatische Bitte um Bewertung mit Foto, Antwort per KI-Entwurf.', ablauf: ['Lieferung bestätigt', 'Mail mit Bewertungslink', 'Bewertung auf Produktseite'], nutzen: '9 von 10', nutzen_bezug: 'lesen vor dem Kauf Bewertungen', nutzen_herkunft: 'benchmark', quelle_url: 'https://umfrage.example/bewertungen', aufwand: 'niedrig', potenzial: 'mittel', top: false, warum_top: '' },
      ],
      szenario: { titel: 'Was Bewertungen und Versandinfos bringen können', annahmen: [
        { groesse: 'Besucher pro Monat', wert: '2.000', herkunft: 'annahme' },
        { groesse: 'Conversion heute', wert: '1,5 %', herkunft: 'benchmark' },
        { groesse: 'Conversion mit Bewertungen und Versandinfo', wert: '2,0 %', herkunft: 'annahme' },
        { groesse: 'Warenkorb', wert: '65 €', herkunft: 'benchmark' },
      ], rechnung: '2.000 × (2,0 % − 1,5 %) × 65 € = 650 € pro Monat', ergebnis: 'rund 650 € mehr Umsatz pro Monat' },
      titel: 'Gutes Produkt, aber Kundschaft findet dich noch zu selten',
      kurzbefund: 'Das Sortiment ist klar und die Seite technisch solide. Bei typischen Kundenfragen tauchen aber meist Mitbewerber auf, und Vertrauenssignale fehlen. Der größte Hebel liegt bei Inhalten zu Kundenfragen und sichtbaren Bewertungen.',
      staerken: ['Klares Sortiment mit sichtbaren Preisen.', 'Eigenständige Bildsprache.', 'Seite lädt ohne Tracking und ist datenschutzfreundlich.'],
      bremsen: ['Nur in 1 von 4 Kundenfragen genannt.', 'Keine Bewertungen oder Kundenstimmen sichtbar.', 'Versand und Rückgabe erst im Checkout.', 'Keine Messung, welche Kanäle verkaufen.'],
      geschaeftsmodell: { einordnung: 'Reiner Direktverkauf mit kleinen Serien. Umsatz hängt stark an Einzelkäufen; wiederkehrende Umsätze fehlen.', hebel: [{ titel: 'Geschenk- und Firmenkunden', text: 'Sets für Firmenjubiläen oder Hochzeiten bringen größere Bestellungen.' }, { titel: 'Nachkauf erleichtern', text: 'Einzelteile von Sets nachbestellbar machen und per E-Mail erinnern.' }],
        typ: 'produkt', begruendung: 'Du verkaufst fertige Keramik zu festen Preisen über den eigenen Shop. Sonderanfertigungen oder Zusatzleistungen bietet die Website nicht an.', achsen: { individualisierung: 30, inklusivitaet: 22 },
        wege: { produkt: { titel: 'Mehr Serien online', nutzen: 'Mehr Auswahl und neue Stücke, die schneller im Shop stehen.', ki_loesung: 'Aus Fotos entstehen Titel, Beschreibung, Maße und die englische Fassung. Du prüfst und gibst frei.', erster_test: 'Zehn Artikel so einstellen und die Zeit je Artikel messen.', aufwand: 'niedrig', risiko: 'Falsche Angaben zu Material oder Maßen' },
          plattform: { titel: 'Marktplatz für Werkstätten', nutzen: 'Keramik vieler kleiner Werkstätten an einem Ort, mit einem Warenkorb.', ki_loesung: 'Werkstätten laden ihre Stücke selbst hoch. Die KI prüft Angaben und Fotos und fragt Fehlendes nach. Wer aufgenommen wird, entscheidest du.', erster_test: 'Drei Werkstätten mit je fünf Stücken aufnehmen und Rückfragen zählen.', aufwand: 'mittel', risiko: 'Uneinheitliche Qualität und Lieferzeiten' },
          projekt: { titel: 'Geschirr nach Wunsch', nutzen: 'Farbe, Form und Gravur passen genau zum eigenen Tisch.', ki_loesung: 'Ein Assistent fragt Stückzahl, Farbe und Termin ab und schreibt den Entwurf für das Angebot. Preis und Zusage kommen von dir.', erster_test: 'Fünf Anfragen annehmen und Aufwand gegen Preis rechnen.', aufwand: 'mittel', risiko: 'Viele Absprachen für kleine Aufträge' },
          loesung: { titel: 'Ausstattung für Gastronomie', nutzen: 'Geschirr, Logo, Ersatzteile und Nachlieferung aus einer Hand.', ki_loesung: 'Die KI führt je Betrieb eine Bestandsliste, erkennt Nachbestellungen und bereitet die Lieferung vor. Du bestätigst jede Bestellung.', erster_test: 'Mit einem Café drei Monate lang Nachlieferung testen.', aufwand: 'hoch', risiko: 'Abhängigkeit von wenigen großen Kunden' } },
        wettbewerber: [
          { name: 'Mitbewerber A', typ: 'projekt', achsen: { individualisierung: 68, inklusivitaet: 34 }, begruendung: 'Fertigt auf Anfrage und berät persönlich in der Werkstatt.' },
          { name: 'Mitbewerber B', typ: 'produkt', achsen: { individualisierung: 14, inklusivitaet: 38 }, begruendung: 'Verkauft fertige Sets in großer Auswahl zum festen Preis.' }],
        ziel: { typ: 'loesung', achsen: { individualisierung: 72, inklusivitaet: 68 }, begruendung: 'Einzelkäufe tragen den Umsatz, wiederkehrende Aufträge fehlen. Firmen und Gastronomie brauchen Geschirr, Gravur und Nachlieferung aus einer Hand, und deine Werkstatt kann das leisten.',
          frontend: 'Eine Seite „Für Firmen“ mit Beispielsets, Gravur und Anfrageformular.', backend: 'Feste Vorlagen, Kapazitätsplan und ein Ablauf für Angebot, Freigabe und Nachlieferung.', monetarisierung: 'Paketpreise je Set, dazu Nachbestellungen und Pflege als jährlicher Rahmenauftrag.' } },
      wettbewerb: { einordnung: 'Mitbewerber A gewinnt über lokale Sichtbarkeit, Mitbewerber B über Preis und Sortiment. Dein Vorteil ist Handarbeit und Fairness, der aber kaum kommuniziert wird.', punkte: ['Mitbewerber A erfüllt 11 von 14 technischen Punkten, du weniger.', 'Beide Mitbewerber zeigen Bewertungen auf der Startseite.'] },
      strategien: [
        { titel: 'B2B-Geschenksets', idee: 'Fertige Sets mit Logo-Gravur für Firmen.', warum: 'Höhere Bestellwerte und planbare Saisonspitzen.', erster_schritt: 'Eine Landingpage und drei Set-Varianten anlegen.' },
        { titel: 'Zwei feste Saison-Kollektionen', idee: 'Frühjahr und Herbst je eine kleine Kollektion mit Vorbestellung.', warum: 'Planbare Spitzen und ein Grund, wiederzukommen.', erster_schritt: 'Frühjahrskollektion mit Vorbestellseite planen.' },
        { titel: 'Zweiter Kanal über einen Marktplatz', idee: 'Ausgewählte Produkte auf einem Design-Marktplatz anbieten.', warum: 'Marktplatz C wird in mehreren Kundenfragen genannt.', erster_schritt: 'Mit zehn Bestsellern testen.' },
      ],
      naechste_schritte: [
        { titel: 'Infoseiten zu den vier Kundenfragen', erster_schritt: 'Eine der vier Fragen auswählen und in 5 Sätzen beantworten.', aufwand: 'mittel', text: 'Je Frage eine Seite mit direkter Antwort und passenden Produkten.', wirkung: 'hoch', bereich: 'werbung' },
        { titel: 'Bewertungen sammeln und zeigen', erster_schritt: 'Die letzten 20 Käuferinnen und Käufer persönlich um eine Bewertung bitten.', aufwand: 'niedrig', text: 'Nach dem Kauf automatisch um eine Bewertung bitten.', wirkung: 'hoch', bereich: 'gestaltung' },
        { titel: 'Versand und Rückgabe am Preis', erster_schritt: 'Eine Zeile mit Versandkosten, Lieferzeit und Rückgabe in die Produktvorlage setzen.', aufwand: 'niedrig', text: 'Eine Zeile unter jedem Preis.', wirkung: 'hoch', bereich: 'shop' },
        { titel: 'Messung einrichten', text: 'Cookielose Analyse mit drei Zielen.', wirkung: 'mittel', bereich: 'analytics' },
        { titel: 'KI-Assistent für Produktfragen', text: 'Mit den häufigsten Fragen aus dem Postfach starten.', wirkung: 'mittel', bereich: 'ki' },
      ],
    },
    quelleTitel: 'Mitbewerber A (Beispiel)',
  };
}

/* Englische Fassung derselben erfundenen Beispieldaten (gleiche Struktur, gleiche Bewertungen) */
function textEn() {
  const kat = {
    shop: ['The shop shows products and prices, but shipping, returns and payment methods only appear at checkout.', [], [
      ['Shipping and returns right below the price', 'Uncertainty about shipping is a common reason for abandoning checkout.', 'Put a line such as “Shipping in 2 to 3 days, 30-day returns” below every price.', 'hoch'],
      ['Bundles of products often bought together', 'Increases the basket value without needing new customers.', 'Create three sets from existing products and show them on the homepage.', 'mittel']]],
    werbung: ['The site is rarely found for general searches; competitors own the customer questions.', [], [
      ['Info pages for the most common customer questions', 'AI assistants and Google quote pages that answer a question directly.', 'Create a separate page with a clear answer for each of the four questions tested.', 'hoch'],
      ['Local visibility through a Google Business Profile', 'Competitor A is preferred for local questions.', 'Fill in the profile completely and add photos and opening hours.', 'mittel']]],
    ki: ['No AI-supported processes are visible yet.', [], [
      ['AI assistant for product questions', 'Answers questions about size, material and shipping around the clock.', 'Start with the 20 most common questions from your inbox.', 'mittel'],
      ['Make product descriptions consistent with AI', 'The same structure makes pages easier to understand for people and search engines.', 'Agree on a template and rework ten products.', 'niedrig']]],
    analytics: ['No analytics tool is recognisable on the homepage; so the success of advertising can hardly be measured.', [], [
      ['Set up privacy-friendly measurement', 'Without numbers, you can\'t tell which channels sell.', 'Add a cookieless analytics tool and define three goals.', 'hoch'],
      ['Monthly sales dashboard', 'Shows bestsellers, basket value and returns at a glance.', 'Connect the shop export to a simple dashboard.', 'mittel']]],
    gestaltung: ['Clear imagery, but the unique selling point is not at the top of the page.', [], [
      ['Put the benefit in the main heading', 'Visitors decide within seconds whether to stay.', 'Test the heading “Handmade ceramics for every day, fairly made in Europe”.', 'hoch'],
      ['Show real reviews', 'For small shops, trust is the biggest lever.', 'Ask for a review after every purchase and show the best ones on the homepage.', 'mittel']]],
  };
  const pk = {
    shop: [
      ['gut', 'The range of mugs, plates and sets is clearly organised; product pages show material and dimensions.', 'Add care instructions and an “in use” photo for each product.'],
      ['ausbaufaehig', 'Prices are visible, shipping costs and returns only at checkout.', 'Put a line such as “Shipping in 2 to 3 days, 30-day returns” directly below the price.'],
      ['ausbaufaehig', 'It takes two clicks from the product to the cart; guest checkout is not recognisable.', 'Offer ordering as a guest without an account and keep the cart button fixed on mobile.'],
      ['fehlt', 'No reviews, testimonials or trust seals on the homepage and product pages.', 'Automatically ask for a review after every purchase and show the best ones prominently.'],
      ['ausbaufaehig', 'The site still runs without a secure connection; it displays correctly on mobile.', 'Activate a secure connection (HTTPS) with your hosting provider.'],
    ],
    werbung: [
      ['ausbaufaehig', 'There is a page title, but no short description for Google and no preview when shared.', 'Add a short description with your offer and its benefit, plus a preview image.'],
      ['fehlt', 'No pages that answer typical questions such as “dishwasher-safe ceramics”.', 'Create a separate page for each of the four customer questions tested.'],
      ['unklar', 'No Google Business Profile found; hardly any mentions on other websites.', 'Create a business profile and approach two or three suitable design blogs.'],
      ['ausbaufaehig', 'Instagram is linked; a newsletter is not recognisable.', 'Add a newsletter sign-up with a small welcome offer.'],
    ],
    ki: [
      ['fehlt', 'Only mentioned in 1 of 4 customer questions, in 3rd place; competitors are usually recommended.', 'Write content on exactly these questions and build up mentions on other websites.'],
      ['ausbaufaehig', 'Little text and no machine-readable profile; AI assistants only partly understand the offer.', 'Add a profile for Google and AI and describe the offer in more detail.'],
      ['ausbaufaehig', 'Customer questions are only handled by email.', 'Start an AI assistant with the 20 most common questions from your inbox.'],
      ['ausbaufaehig', 'Product descriptions are written one by one by hand.', 'Agree on a text template and have new products pre-written with AI.'],
    ],
    analytics: [
      ['fehlt', 'No analytics tool is recognisable on the homepage.', 'Add a cookieless analytics tool.'],
      ['ausbaufaehig', 'Purchases are the goal; newsletter or gift advice are not set up as further goals.', 'Define three goals: purchase, newsletter, contact enquiry.'],
      ['unklar', 'Without measurement, it is not clear which channels sell.', 'Summarise sales, basket value, bestsellers and returns on one page every month.'],
      ['ausbaufaehig', 'Competitor A meets more technical points and shows reviews.', 'Look at two competitors\' prices, ranges and reviews every quarter.'],
    ],
    gestaltung: [
      ['ausbaufaehig', 'The main heading describes the range, not the benefit; handmade and fair production only come further down.', 'Move the benefit to the top: “Handmade ceramics for every day, fairly made in Europe”.'],
      ['gut', 'Distinctive, calm imagery with consistent product photos.', 'Add a few workshop photos to make the handwork visible.'],
      ['ausbaufaehig', 'The copy is friendly, but short and not very specific.', 'Three short benefit points per product instead of continuous text.'],
      ['ausbaufaehig', 'Some images have no description.', 'Add image descriptions for all product images.'],
      ['gut', 'Legal notice, privacy policy and contact are linked.', 'Add a phone number or chat for quick questions.'],
    ],
  };
  return {
    kat, pk,
    mitbewerber: ['Competitor A', 'Competitor B', 'Marketplace C'],
    domains: ['competitor-a.example', 'competitor-b.example', 'marketplace-c.example'],
    profil: {
      firma: 'Example Shop', kurzbeschreibung: 'Small online shop for handmade ceramics (invented example).',
      branche: 'Home accessories', standort: 'Germany', preisniveau: 'Mid-price range, €18 to 90',
      zielgruppe: 'Design-minded households, gift buyers', geschaeftsmodell: 'Direct sales through its own shop, small batches.',
      usp: 'Handmade in small workshops, fairly produced.',
      angebot: [{ name: 'Cups and mugs', beschreibung: 'Stoneware, dishwasher-safe', preis: 'from €18' }, { name: 'Plate sets', beschreibung: '4 or 6 pieces', preis: 'from €64' }],
      umsatzquellen: ['Online shop', 'Seasonal gift sets'],
      klassifikation: { sektor: 'Retail', branche: 'Online retail of home accessories', segment: 'Handmade ceramics, mid-price', wz_code: '47.91', wz_titel: 'Retail sale via mail order houses or via Internet', kundentyp: 'B2C', markt: 'National' },
      erloesmodell: {
        beschreibung: 'Example Shop sells handmade ceramics from small workshops directly to end customers, almost entirely through its own online shop.',
        wertschoepfung: 'Retailer with its own curation: buys from workshops and sells under its own brand.',
        kundensegmente: ['Design-minded households', 'Gift buyers for occasions', 'Companies buying client gifts (hardly addressed so far)'],
        kanaele: ['Own online shop', 'Instagram'],
        quellen: [
          { quelle: 'Single sales in the online shop', art: 'One-off sale', rolle: 'haupt', beleg: 'Mugs from €18, plate sets from €64 in the shop.' },
          { quelle: 'Seasonal gift sets', art: 'One-off sale', rolle: 'neben', beleg: 'Gift category in the menu.' },
          { quelle: 'Business clients and wedding lists', art: 'B2B / bulk order', rolle: 'potenzial', beleg: 'No offer for companies or wish lists on the site.' },
        ],
      },
      markt: { einordnung: 'Invented example: online retail of home accessories is growing slowly; small brands win mainly through niches and the story behind the product.', trends: [{ trend: 'Sustainable, locally made products are a reason to buy for many customers.', quelle_url: 'https://industry-study.example/trends' }, { trend: 'Gift sets and personalisation increase order value.', quelle_url: 'https://industry-study.example/gifts' }] },
      umsatz_signale: [
        { signal: 'Products in the shop', wert: 'around 60', quelle_url: '' },
        { signal: 'Price range', wert: '€18 to 90', quelle_url: '' },
        { signal: 'Visits per month (traffic estimate)', wert: 'approx. 2,000', quelle_url: 'https://traffic-tool.example/beispiel-shop' },
      ],
      benchmarks: [
        { kennzahl: 'Conversion rate, home accessories', wert: '1.5 to 2.5%', bezug: 'DE, 2025, sample value', quelle_name: 'Industry study (example)', quelle_url: 'https://industry-study.example/conversion' },
        { kennzahl: 'Average order value', wert: '€65', bezug: 'DE, 2025, sample value', quelle_name: 'Industry study (example)', quelle_url: 'https://industry-study.example/aov' },
        { kennzahl: 'Shoppers who read reviews before buying', wert: '9 in 10', bezug: 'DE, 2025, sample value', quelle_name: 'Survey (example)', quelle_url: 'https://survey.example/reviews' },
      ],
    },
    warum: ['Same niche, stronger in local searches.', 'Larger range, lower prices.'],
    fragen: ['Where can I buy handmade ceramic mugs online?', 'Which shops sell fairly produced tableware?', 'Good gift for ceramics fans under 50 euros?', 'Buy dishwasher-safe handmade plates'],
    synthese: {
      branche: { einordnung: 'In online retail of home accessories, trust, good product photos and gift occasions decide. Small brands win through their story, not through price.', pruefpunkte: [
        { titel: 'The story behind the product', warum: 'Handmade is the main reason to pay more.', bewertung: 'ausbaufaehig', befund: 'Workshops are mentioned, but without pictures or names.', verbesserung: 'One short page per workshop with photos and the potter\'s name.' },
        { titel: 'Gift suitability', warum: 'Many purchases are gifts.', bewertung: 'ausbaufaehig', befund: 'Gift sets exist, but no gift wrapping or card can be chosen.', verbesserung: 'Gift wrapping with a card as an option in the cart.' },
        { titel: 'Care and durability', warum: 'Ceramics buyers ask about dishwashers and microwaves.', bewertung: 'gut', befund: 'Dishwasher-safe is stated for every product.', verbesserung: 'Link a care page that also covers microwave and oven.' },
        { titel: 'Reorderability', warum: 'Tableware gets added to, pieces break.', bewertung: 'fehlt', befund: 'Single pieces from sets cannot be ordered separately.', verbesserung: 'Offer every piece of every set separately.' },
      ] },
      methoden: [
        { methode: 'Workshop insights as content', beschreibung: 'Short production videos on product pages and social media.', beispiel: 'Competitor A shows a 20-second workshop video for each series.', nutzung: 'nein', erster_schritt: 'Shoot five short clips and add them to the bestsellers.' },
        { methode: 'Reviews with photos', beschreibung: 'Customers upload photos from their table; the best appear on the product page.', beispiel: 'Competitor B shows more than 300 photo reviews.', nutzung: 'nein', erster_schritt: 'Ask for a review with a photo after every purchase.' },
        { methode: 'Corporate gifts as their own page', beschreibung: 'An offer for client gifts with volume prices and engraving.', beispiel: 'Marketplace C has its own section for corporate gifts.', nutzung: 'nein', erster_schritt: 'Create a "For companies" page with an enquiry form.' },
      ],
      du_preis: 'mid · €18 to 90',
      erfolgsfaktoren: [
        { begriff: 'Social proof', erklaerung: 'Trust through reviews and photos', warum: 'Handmade costs more; buyers look for reassurance.', stand: 'fehlt', befund: 'No reviews visible in the shop.' },
        { begriff: 'Average Order Value (AOV)', erklaerung: 'Amount per order', warum: 'Shipping eats the margin on small orders.', stand: 'ausbaufaehig', befund: 'Sets exist, but no free-shipping threshold.' },
        { begriff: 'Repeat purchase rate', erklaerung: 'Share of customers who buy again', warum: 'Tableware gets reordered and extended.', stand: 'unklar', befund: 'No newsletter offer found in the shop.' },
        { begriff: 'Seasonality', erklaerung: 'Revenue peaks around holidays and occasions', warum: 'A large share of purchases are gifts.', stand: 'ausbaufaehig', befund: 'No gift or occasion pages.' },
        { begriff: 'Local pack', erklaerung: 'Google map results for local searches', warum: 'Many search for a pottery nearby.', stand: 'gut', befund: 'Google profile exists and is maintained.' }
      ],
      benchmark_vergleich: [
        { kennzahl: 'Conversion rate, home accessories', fachbegriff: 'Conversion Rate (CR)', erklaerung: 'Share of visits that buy', branchenwert: '1.5 to 2.5%', quelle: 'Industry study (example)', du: '≈ 1.5%', einordnung: 'Not comparable without measurement; missing shipping info at the price suggests a lower value.', status: 'unbekannt' },
        { kennzahl: 'Average order value', fachbegriff: 'Average Order Value (AOV)', erklaerung: 'Average amount per order', branchenwert: '€65', quelle: 'Industry study (example)', du: '≈ €65', einordnung: 'Prices from €18 to €90 with sets from €64 are in this range.', status: 'gleich' },
        { kennzahl: 'Shoppers who read reviews before buying', fachbegriff: 'Social proof', erklaerung: 'Trust through other customers’ verdicts', branchenwert: '9 in 10', quelle: 'Survey (example)', einordnung: 'The shop shows no reviews.', status: 'schlechter' },
      ],
      social: { einordnung: 'With handmade ceramics, pictures and stories sell: Instagram and Pinterest are the shop windows of the industry. The shop is on Instagram but uses it more like a product catalogue (invented example).',
        kanaele: [
          { kanal: 'Instagram', du: 'Profile linked, mostly product photos, hardly any everyday shots.', wettbewerb: 'Competitor A posts short workshop clips every week.', bewertung: 'ausbaufaehig' },
          { kanal: 'Pinterest', du: 'No profile found.', wettbewerb: 'Competitor B pins table decoration ideas linking to the shop.', bewertung: 'fehlt' },
          { kanal: 'Newsletter', du: 'No sign-up visible on the site.', wettbewerb: 'Both competitors offer 10 % for signing up.', bewertung: 'fehlt' },
        ],
        werbung: 'No ads were found for the shop. According to the ad library, Competitor A runs ads with workshop videos (example).',
        empfehlung: 'Pinterest as a gift shop window: one board per occasion (wedding, moving in, Christmas) with 15 pins, each linked directly to the product. Pinterest is often used weeks before buying, so the pins bring visits over time (example).' },
      wettbewerb_tief: { platz: 'For everyone who wants handmade ceramics with a traceable origin without spending €100.',
        luecken: [
          { titel: 'Affordable and handmade', beleg: 'Competitor A starts at €35, Competitor B is cheap but mass-produced.', zug: 'Show a small entry series below €30 with the name of the workshop.' },
          { titel: 'Packed to survive', beleg: 'Buyers of Competitor B repeatedly complain about broken items.', zug: 'Promise a free replacement for breakage and state it next to the price.' },
          { titel: 'Quick gifts', beleg: 'Competitor A states up to 10 days for delivery.', zug: 'Bundle stock items with 2 to 3 day delivery as a gift selection.' }],
        duelle: [
          { name: 'Competitor A', fuer_dich: 'Cheaper entry and faster delivery', fuer_sie: 'Many reviews and a workshop to visit' },
          { name: 'Competitor B', fuer_dich: 'Genuine handwork with a known origin', fuer_sie: 'Ready-made sets and a larger range' }] },
      wettbewerb_ideen: [
        { titel: 'Named workshop series', idee: 'One short weekly clip from a workshop, linked to the piece shown.', vorbild: 'Competitor A', kennzahl: { wert: '+10 %', bezug: 'more visits from social media', quelle_name: '', quelle_url: '', herkunft: 'annahme' }, aufwand: 'mittel', potenzial: 'hoch', erster_schritt: 'Film five clips with two workshops.' },
        { titel: 'Sets by occasion', idee: 'Bundle existing pieces into sets for weddings, moving in and birthdays.', vorbild: 'Competitor B', kennzahl: { wert: '+15 %', bezug: 'larger basket on set purchases', quelle_name: '', quelle_url: '', herkunft: 'annahme' }, aufwand: 'niedrig', potenzial: 'mittel', erster_schritt: 'Put together and photograph three sets.' },
        { titel: 'Collect reviews', idee: 'Ask for a review with a photo after every delivery.', vorbild: 'Competitor A', kennzahl: { wert: '9 in 10', bezug: 'read reviews before buying', quelle_name: 'Survey (example)', quelle_url: 'https://example-study.example/', herkunft: 'benchmark' }, aufwand: 'niedrig', potenzial: 'hoch', erster_schritt: 'Set up a review email after delivery.' },
      ],
      wettbewerber_strategien: [
        { name: 'Competitor A', usp: 'Every series named after its potter', preis: 'high · €35 to 140', umsatz_von: '€150,000', umsatz_bis: '€300,000', umsatz_herkunft: 'schaetzung', umsatz_basis: '≈ 4 employees, 300 Google reviews (example)', staerke: 'Strong brand, many Google reviews', schwaeche: 'High prices, few gift sets', schwerpunkte: ['Show the craft', 'Local presence', 'Faces'], massnahmen: ['Workshop clips', 'Pottery markets', 'Google photos', 'Video ads'], positionierung: 'Craft with a face: every series carries the potter’s name.', marketing: 'Weekly workshop clips, pottery markets in the region, Google profile with many photos.', belege: 'Around 300 Google reviews at 4.8 stars, active comments under the clips (example).', wirkung: 'stark', wirkung_grund: 'Many reviews and the most AI mentions point to an approach that works.', strategie: 'Bets on closeness to the workshop: videos, potters’ names and local markets. Wins customers mainly through Instagram and local search.', social: 'Instagram with weekly workshop clips, Google profile with many photos.', werbung: 'Ads with workshop videos (example).', umsatz: 'not public', lernen: 'Keep the Google profile up to date with photos and replies.' },
        { name: 'Competitor B', usp: 'Ready-made sets for every occasion', preis: 'low · €15 to 60', umsatz_von: '€400,000', umsatz_bis: '€700,000', umsatz_herkunft: 'quelle', umsatz_basis: 'Published revenue 2024 (example)', staerke: 'Wide range, fast delivery', schwaeche: 'Mass-produced, little craft', schwerpunkte: ['Price', 'Occasion sets'], massnahmen: ['Pinterest ideas', 'Newsletter discount', 'Occasion sets', 'Fast delivery'], positionierung: 'Affordable sets for occasions, delivered fast.', marketing: 'Pinterest ideas, newsletter with 10 % off, sets for weddings and moving in.', belege: 'No review counts found; Pinterest pins with few reactions (example).', wirkung: 'mittel', wirkung_grund: 'Good range, but little visible attachment to the brand.', strategie: 'Wins on price and range, with sets for occasions and fast delivery.', social: 'Pinterest with table decoration ideas, newsletter with a discount.', werbung: 'No ads found.', umsatz: 'not public', lernen: 'Show a free-shipping threshold so orders grow.' },
      ],
      wachstum: { hauptidee: { titel: 'Corporate gifts as a second pillar', richtung: 'neuer_markt', kernidee: 'Ready-made gift sets with a small logo engraving for companies that give gifts to customers or their team at Christmas and anniversaries. A few fixed sets, clear volume prices, ordering via a short form.', warum: 'The sets already exist, the workshops can engrave, and one order brings as much as twenty single purchases.', zielgruppe: 'Agencies, law firms and small companies in the region with 10 to 100 employees.', angebot: 'Three sets (mug duo, breakfast set, plate set) from 20 pieces, with engraving and greeting card.', kanaele: 'Own “For companies” page, LinkedIn posts, personal outreach to ten companies.', ablauf: [{ titel: 'Define the sets', text: 'Price three sets with volume tiers.' }, { titel: 'Build the page', text: 'One page with photos, prices and an enquiry form.' }, { titel: 'Approach ten companies', text: 'Drop off or send a sample set.' }, { titel: 'Start before autumn', text: 'Collect Christmas orders by October.' }], messen: 'Enquiries per month, closing rate, average order size.', risiko: 'The workshops cannot deliver large volumes in time: clarify capacity first.', erster_schritt: 'Ask the largest workshop how many engraved sets are possible by November.', aufwand: 'mittel', potenzial: 'hoch' }, einordnung: 'The shop grows fastest through larger orders and repeat purchases, not through a bigger range.', optionen: [
        { richtung: 'horizontal', titel: 'Matching home accessories', idee: 'Vases, linen napkins and wooden boards from the same workshops.', warum: 'Same customers, larger orders.', erster_schritt: 'Test three products as add-ons to the bestsellers.', aufwand: 'mittel', potenzial: 'mittel' },
        { richtung: 'vertikal_rueck', titel: 'Own series with one workshop', idee: 'Have an exclusive series developed just for the shop.', warum: 'Higher margin and a reason to buy right here.', erster_schritt: 'Talk to the strongest workshop about a small batch.', aufwand: 'hoch', potenzial: 'hoch' },
        { richtung: 'vertikal_vor', titel: 'Pop-ups and workshops', idee: 'Pottery workshops and pop-up sales in your own city.', warum: 'Direct contact builds regular customers.', erster_schritt: 'Offer one workshop date with a sign-up page.', aufwand: 'mittel', potenzial: 'mittel' },
        { richtung: 'neuer_markt', titel: 'Business clients and cafés', idee: 'Tableware for cafés and client gifts for companies.', warum: 'Larger orders, more predictable revenue.', erster_schritt: 'Approach ten cafés in the region with a sample set.', aufwand: 'mittel', potenzial: 'hoch' },
      ] },
      umsatz_schaetzung: { von: '€20,000', bis: '€40,000', zeitraum: 'per year (example)', bestellungen: '25 to 40 per month', methode: 'Estimated from visits, industry conversion and order value from the shop prices.', rechnung: '2,000 visits × 1.5 to 2.5% × €65 × 12 ≈ €23,000 to 39,000, cautiously rounded', annahmen: [
        { groesse: 'Visits per month', wert: '2,000', grund: 'Estimate from a traffic tool', herkunft: 'quelle', quelle_url: 'https://traffic-tool.example/beispiel-shop' },
        { groesse: 'Purchase rate', wert: '1.5 to 2.5%', grund: 'Usual for home accessories', herkunft: 'benchmark', quelle_url: 'https://branchenstudie.example/conversion' },
        { groesse: 'Per order', wert: '€65', grund: 'Middle of your shop prices', herkunft: 'website', quelle_url: '' },
      ], sicherheit: 'mittel', einordnung: 'A small shop with room to grow: just 0.5 percentage points more conversion would be around €8,000 a year.' },
      aice_loesungen: [
        { titel: 'Workshop submission with pre-check', art: 'website_funktion', problem: 'New workshops get in touch by email; selection takes weeks.', loesung: 'Form with photo upload; an AI agent checks style and price and suggests the best.', ablauf: ['Workshop uploads photos', 'AI rates style and price', 'Top candidates in your inbox'], nutzen: '+2 series', nutzen_bezug: 'new collections per quarter', nutzen_herkunft: 'annahme', quelle_url: '', aufwand: 'niedrig', potenzial: 'hoch', top: true, warum_top: 'More range without more work; doable in two weeks.' },
        { titel: 'AI assistant for product questions', art: 'chatbot', problem: 'Questions on care and shipping go unanswered, purchases drop off.', loesung: 'Assistant on every product page answering care, shipping and gift questions.', ablauf: ['Question on product page', 'Answer from shop data', 'Link into the cart'], nutzen: '+10%', nutzen_bezug: 'more purchases among askers', nutzen_herkunft: 'annahme', quelle_url: '', aufwand: 'mittel', potenzial: 'mittel', top: false, warum_top: '' },
        { titel: 'Collect reviews automatically', art: 'automation', problem: 'The shop shows no reviews.', loesung: 'Automatic review request with photo after delivery, replies drafted by AI.', ablauf: ['Delivery confirmed', 'Email with review link', 'Review on product page'], nutzen: '9 in 10', nutzen_bezug: 'read reviews before buying', nutzen_herkunft: 'benchmark', quelle_url: 'https://umfrage.example/bewertungen', aufwand: 'niedrig', potenzial: 'mittel', top: false, warum_top: '' },
      ],
      szenario: { titel: 'What reviews and shipping info can bring', annahmen: [
        { groesse: 'Visitors per month', wert: '2,000', herkunft: 'annahme' },
        { groesse: 'Conversion today', wert: '1.5%', herkunft: 'benchmark' },
        { groesse: 'Conversion with reviews and shipping info', wert: '2.0%', herkunft: 'annahme' },
        { groesse: 'Order value', wert: '€65', herkunft: 'benchmark' },
      ], rechnung: '2,000 × (2.0% − 1.5%) × €65 = €650 per month', ergebnis: 'around €650 more revenue per month' },
      titel: 'A good product, but customers still find you too rarely',
      kurzbefund: 'The range is clear and the site is technically solid. For typical customer questions, however, competitors usually come up, and signs of trust are missing. The biggest lever is content for customer questions and visible reviews.',
      staerken: ['Clear range with visible prices.', 'Distinctive imagery.', 'The site loads without tracking and is privacy-friendly.'],
      bremsen: ['Only mentioned in 1 of 4 customer questions.', 'No reviews or testimonials visible.', 'Shipping and returns only at checkout.', 'No measurement of which channels sell.'],
      geschaeftsmodell: { einordnung: 'Pure direct sales with small batches. Sales depend heavily on one-off purchases; recurring revenue is missing.', hebel: [{ titel: 'Gift and business customers', text: 'Sets for company anniversaries or weddings bring larger orders.' }, { titel: 'Make repeat purchases easier', text: 'Let customers reorder single pieces from sets and remind them by email.' }],
        typ: 'produkt', begruendung: 'You sell finished ceramics at fixed prices through your own shop. The website offers no custom work or additional services.', achsen: { individualisierung: 30, inklusivitaet: 22 },
        wege: { produkt: { titel: 'More series online', nutzen: 'More choice and new pieces that reach the shop faster.', ki_loesung: 'Photos turn into title, description, dimensions and the German version. You check and approve.', erster_test: 'List ten items this way and measure the time per item.', aufwand: 'niedrig', risiko: 'Wrong details on material or dimensions' },
          plattform: { titel: 'Marketplace for workshops', nutzen: 'Ceramics from many small workshops in one place, with one cart.', ki_loesung: 'Workshops upload their own pieces. The AI checks details and photos and asks for what is missing. You decide who gets in.', erster_test: 'Add three workshops with five pieces each and count the queries.', aufwand: 'mittel', risiko: 'Uneven quality and delivery times' },
          projekt: { titel: 'Tableware on request', nutzen: 'Colour, shape and engraving match the customer’s own table.', ki_loesung: 'An assistant asks for quantity, colour and date and drafts the quote. Price and confirmation come from you.', erster_test: 'Accept five requests and compare effort with price.', aufwand: 'mittel', risiko: 'A lot of coordination for small jobs' },
          loesung: { titel: 'Supplying restaurants', nutzen: 'Tableware, logo, replacements and restocking from one source.', ki_loesung: 'The AI keeps a stock list per restaurant, spots reorders and prepares the delivery. You confirm every order.', erster_test: 'Test restocking with one café for three months.', aufwand: 'hoch', risiko: 'Dependence on a few large customers' } },
        wettbewerber: [
          { name: 'Competitor A', typ: 'projekt', achsen: { individualisierung: 68, inklusivitaet: 34 }, begruendung: 'Makes pieces on request and advises in person at the workshop.' },
          { name: 'Competitor B', typ: 'produkt', achsen: { individualisierung: 14, inklusivitaet: 38 }, begruendung: 'Sells a wide range of finished sets at fixed prices.' }],
        ziel: { typ: 'loesung', achsen: { individualisierung: 72, inklusivitaet: 68 }, begruendung: 'One-off purchases carry the revenue, and recurring orders are missing. Companies and restaurants need tableware, engraving and replacements from one source, and your workshop can provide that.',
          frontend: 'A “For companies” page with sample sets, engraving and an enquiry form.', backend: 'Fixed templates, a capacity plan and a process for quote, approval and replacements.', monetarisierung: 'Package prices per set, plus reorders and care as an annual agreement.' } },
      wettbewerb: { einordnung: 'Competitor A wins through local visibility, Competitor B through price and range. Your advantage is handmade, fair production, but you hardly communicate it.', punkte: ['Competitor A meets 11 of 14 technical points, you meet fewer.', 'Both competitors show reviews on their homepage.'] },
      strategien: [
        { titel: 'B2B gift sets', idee: 'Ready-made sets with logo engraving for companies.', warum: 'Higher order values and predictable seasonal peaks.', erster_schritt: 'Create a landing page and three set variants.' },
        { titel: 'Two fixed seasonal collections', idee: 'A small collection with pre-orders in spring and autumn.', warum: 'Predictable peaks and a reason to come back.', erster_schritt: 'Plan the spring collection with a pre-order page.' },
        { titel: 'A second channel through a marketplace', idee: 'Offer selected products on a design marketplace.', warum: 'Marketplace C is mentioned in several customer questions.', erster_schritt: 'Test it with ten bestsellers.' },
      ],
      naechste_schritte: [
        { titel: 'Info pages for the four customer questions', erster_schritt: 'Pick one of the four questions and answer it in 5 sentences.', aufwand: 'mittel', text: 'One page per question with a direct answer and matching products.', wirkung: 'hoch', bereich: 'werbung' },
        { titel: 'Collect and show reviews', erster_schritt: 'Personally ask the last 20 buyers for a review.', aufwand: 'niedrig', text: 'Automatically ask for a review after a purchase.', wirkung: 'hoch', bereich: 'gestaltung' },
        { titel: 'Shipping and returns next to the price', erster_schritt: 'Add one line with shipping costs, delivery time and returns to the product template.', aufwand: 'niedrig', text: 'One line below every price.', wirkung: 'hoch', bereich: 'shop' },
        { titel: 'Set up measurement', text: 'Cookieless analytics with three goals.', wirkung: 'mittel', bereich: 'analytics' },
        { titel: 'AI assistant for product questions', text: 'Start with the most common questions from your inbox.', wirkung: 'mittel', bereich: 'ki' },
      ],
    },
    quelleTitel: 'Competitor A (example)',
  };
}

/* Angebot, Konditionen und Kundenstimmen je Anbieter (erfunden) */
function detailBeispiel(en, eigene, andere) {
  const T = (de, eng) => (en ? eng : de);
  const bau = (name, domain, eigen, f, lob, kritik) => ({ name, domain, eigen,
    fakten: Object.fromEntries(Object.entries(f).map(([k, [wert, belegt]]) => [k, { wert, url: `https://${domain}/`, belegt }])),
    lob: lob.map(text => ({ text, url: `https://${domain}/` })), kritik: kritik.map(text => ({ text, url: `https://${domain}/` })) });
  return [
    bau(eigene, eigene, true, { einstieg: [T('Becher, 24 €', 'Mug, €24'), true], beispiel: [T('Teller-Set für 4, 89 €', 'Plate set for 4, €89'), true], lieferung: [T('2 to 3 Tage, 4,90 €', '2 to 3 days, €4.90'), true], zahlung: [T('Karte, PayPal, Rechnung', 'Card, PayPal, invoice'), false] },
      [T('Schöne Glasuren, jedes Stück anders', 'Beautiful glazes, every piece different')], []),
    bau(andere[0][0], andere[0][1], false, { einstieg: [T('Espressotasse, 35 €', 'Espresso cup, €35'), true], beispiel: [T('Teller-Set für 4, 140 €', 'Plate set for 4, €140'), true], lieferung: [T('bis zu 10 Tage, ab 80 € frei', 'up to 10 days, free from €80'), false], konditionen: [T('30 Tage Rückgabe', '30-day returns'), true], zahlung: [T('Karte, PayPal', 'Card, PayPal'), false] },
      [T('Persönliche Beratung in der Werkstatt', 'Personal advice in the workshop'), T('Hochwertig verarbeitet', 'High-quality finish')], [T('Lange Lieferzeit', 'Long delivery time')]),
    bau(andere[1][0], andere[1][1], false, { einstieg: [T('Becher, 15 €', 'Mug, €15'), true], beispiel: [T('Frühstücksset für 2, 60 €', 'Breakfast set for 2, €60'), true], lieferung: [T('1 to 2 Tage, 3,90 €', '1 to 2 days, €3.90'), true], konditionen: [T('14 Tage Rückgabe', '14-day returns'), true], extras: [T('10 % für die Newsletter-Anmeldung', '10% for newsletter sign-up'), true] },
      [T('Schnelle Lieferung', 'Fast delivery')], [T('Ware kommt öfter zerbrochen an', 'Items often arrive broken')]),
  ];
}

/* Kundschaft und Vorbild je Feld des Kompasses (erfunden) */
function felderBeispiel(en) {
  const bau = (kundschaft, suchen, zahlen, erreichen, beleg, vorbild) => ({ kundschaft, suchen, zahlen, erreichen, beleg: { text: beleg, url: 'https://branchenstudie.example/keramik' }, vorbild: { name: vorbild[0], was: vorbild[1], url: `https://${vorbild[2]}/` } });
  return en ? {
    plattform: bau('People furnishing a home who want to compare many styles in one evening', 'Large choice, reviews, one cart and one delivery', 'Single pieces and sets; the platform keeps a commission per sale', 'Search engines, Pinterest and interior magazines', 'Half of the buyers surveyed compare several workshops before ordering (sample figure).', ['Sample Market', 'Sells ceramics from many workshops with one shared checkout.', 'beispiel-markt.example']),
    loesung: bau('Cafés, small hotels and restaurants that reorder tableware regularly', 'Same look over years, fast replacements, one contact', 'Initial equipment plus an annual agreement for restocking', 'Trade fairs for hospitality and interior designers', 'Restaurants replace part of their tableware every year (sample figure).', ['Sample Table', 'Equips restaurants with tableware, logo and restocking service.', 'beispiel-tafel.example']),
    produkt: bau('Design-minded households and people looking for a gift', 'Beautiful single pieces, a clear price and fast shipping', 'Mugs and sets at a fixed price, one-off', 'Instagram, gift guides and your newsletter', 'Gifts are the most common reason to buy handmade ceramics (sample figure).', ['Sample Ceramics', 'Sells finished series at fixed prices in its own shop.', 'beispiel-keramik.example']),
    projekt: bau('Couples before their wedding and companies planning an anniversary', 'Their own colour, engraving and a safe delivery date', 'A quote per job, with a deposit', 'Wedding directories, event agencies and direct enquiries', 'Requests for engraved tableware rise before the summer (sample figure).', ['Sample Workshop', 'Makes tableware to order, with a sample and approval.', 'beispiel-werkstatt.example']),
  } : {
    plattform: bau('Menschen, die eine Wohnung einrichten und an einem Abend viele Stile vergleichen wollen', 'Große Auswahl, Bewertungen, ein Warenkorb und eine Lieferung', 'Einzelstücke und Sets; die Plattform behält eine Provision je Verkauf', 'Suchmaschinen, Pinterest und Einrichtungsmagazine', 'Die Hälfte der Befragten vergleicht vor dem Kauf mehrere Werkstätten (Beispielwert).', ['Beispiel-Markt', 'Verkauft Keramik vieler Werkstätten mit einer gemeinsamen Kasse.', 'beispiel-markt.example']),
    loesung: bau('Cafés, kleine Hotels und Restaurants, die regelmäßig Geschirr nachbestellen', 'Gleicher Look über Jahre, schneller Ersatz, eine Ansprechperson', 'Erstausstattung und ein Jahresvertrag für die Nachlieferung', 'Gastronomiemessen und Büros für Innenarchitektur', 'Restaurants ersetzen jedes Jahr einen Teil ihres Geschirrs (Beispielwert).', ['Beispiel-Tafel', 'Stattet Restaurants mit Geschirr, Logo und Nachlieferung aus.', 'beispiel-tafel.example']),
    produkt: bau('Design-interessierte Haushalte und Menschen, die ein Geschenk suchen', 'Schöne Einzelstücke, ein klarer Preis und schneller Versand', 'Becher und Sets zum festen Preis, einmalig', 'Instagram, Geschenkratgeber und dein Newsletter', 'Geschenke sind der häufigste Anlass für handgemachte Keramik (Beispielwert).', ['Beispiel-Keramik', 'Verkauft fertige Serien zu festen Preisen im eigenen Shop.', 'beispiel-keramik.example']),
    projekt: bau('Paare vor der Hochzeit und Firmen, die ein Jubiläum planen', 'Eigene Farbe, Gravur und ein sicherer Liefertermin', 'Ein Angebot je Auftrag, mit Anzahlung', 'Hochzeitsportale, Eventagenturen und direkte Anfragen', 'Vor dem Sommer steigen Anfragen nach graviertem Geschirr (Beispielwert).', ['Beispiel-Werkstatt', 'Fertigt Geschirr auf Bestellung, mit Muster und Freigabe.', 'beispiel-werkstatt.example']),
  };
}

export function kiBeispiel(report, sprache) {
  const en = sprache === 'en' || (sprache == null && report && report.sprache === 'en');
  const X = en ? textEn() : textDe();
  const { kat, pk } = X;
  const [mA, mB, mC] = X.mitbewerber;
  const [dA, dB, dC] = X.domains;
  const fremde = [
    fremd(mA, dA, [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11]),
    fremd(mB, dB, [0, 1, 3, 5, 8, 10, 11, 12]),
  ];
  const A = { name: mA, domain: dA }, B = { name: mB, domain: dB }, C = { name: mC, domain: dC };
  const sy = X.synthese;
  return {
    version: 2,
    modell: 'beispiel',
    beispiel: true,
    erstellt: report.erstellt,
    profil: { ...X.profil, social: { kanaele: [
      { kanal: 'Instagram', url: '', stufe: 'gelegentlich', follower: '' },
      { kanal: 'Pinterest', url: '', stufe: 'keins', follower: '' },
      { kanal: 'Google-Profil', url: '', stufe: 'kaum', follower: '' },
      { kanal: 'Newsletter', url: '', stufe: 'keins', follower: '' },
    ], werbung: '', bewertung: null } },
    wettbewerber: [
      { name: mA, url: `https://${dA}/`, domain: dA, warum: X.warum[0], bewertung: { sterne: '4,8', anzahl: '300', plattform: 'Google', quelle_url: `https://${dA}/` },
        kanaele: [{ kanal: 'Instagram', url: '', stufe: 'aktiv', follower: '' }, { kanal: 'Google-Profil', url: '', stufe: 'aktiv', follower: '' }, { kanal: 'Newsletter', url: '', stufe: 'gelegentlich', follower: '' }, { kanal: 'TikTok', url: '', stufe: 'kaum', follower: '' }] },
      { name: mB, url: `https://${dB}/`, domain: dB, warum: X.warum[1], bewertung: null,
        kanaele: [{ kanal: 'Pinterest', url: '', stufe: 'aktiv', follower: '' }, { kanal: 'Newsletter', url: '', stufe: 'aktiv', follower: '' }, { kanal: 'Instagram', url: '', stufe: 'gelegentlich', follower: '' }, { kanal: 'Facebook', url: '', stufe: 'kaum', follower: '' }] },
    ],
    sichtbarkeit: {
      genannt: 1, getestet: 4,
      fragen: [
        { frage: X.fragen[0], genannt: true, platz: 3, stattdessen: [A, B] },
        { frage: X.fragen[1], genannt: false, platz: null, stattdessen: [B, C] },
        { frage: X.fragen[2], genannt: false, platz: null, stattdessen: [C] },
        { frage: X.fragen[3], genannt: false, platz: null, stattdessen: [A] },
      ],
    },
    vergleich: baueVergleich(report, fremde),
    wettbewerb_detail: detailBeispiel(en, report.domain, [[mA, dA], [mB, dB]]),
    kundschaft_je_feld: felderBeispiel(en),
    synthese: bereinigeSynthese({
      ...sy,
      kategorien: Object.fromEntries(BEREICHE.map(([id]) => [id, { stand: kat[id][0], punkte: Object.fromEntries(STRUKTUR[id].map(([pid], i) => [pid, { bewertung: pk[id][i][0], befund: pk[id][i][1], verbesserung: pk[id][i][2] }])), ausbau: kat[id][2].map(([t, w, e, wi]) => ({ titel: t, warum: w, erster_schritt: e, wirkung: wi })) }])),
    }, report, en ? 'en' : 'de'),
    quellen: [{ url: `https://${dA}/`, titel: X.quelleTitel }],
  };
}
