/* Erfundene KI-Deep-Dive-Daten für den Beispielreport und die lokalen Testseiten (*.aice.test).
   Kein echtes Unternehmen, keine echten Wettbewerber; alle Namen enden auf .example. */
import { BEREICHE, STRUKTUR, baueVergleich, bereinigeSynthese } from './ki-analyse.mjs';

function fremd(name, domain, ok) {
  const ids = ['https', 'titel', 'description', 'h1', 'strukturdaten', 'textumfang', 'ki_crawler', 'robots_txt', 'viewport', 'vorschau', 'anbieter', 'angebot', 'canonical', 'alt'];
  return { name, domain, report: { status: 'vollstaendig', kategorien: [{ befunde: ids.map((id, i) => ({ id, titel: id, status: ok.includes(i) ? 'ok' : 'fehlt' })) }] } };
}

export function kiBeispiel(report) {
  const kat = {
    shop: ['Der Shop zeigt Produkte und Preise, aber Versand, Rückgabe und Zahlungsarten stehen erst im Checkout.', ['Produktseiten nennen Material und Maße, aber keine Pflegehinweise.', 'Kein Hinweis auf Lieferzeit auf der Startseite.'], [
      ['Versand und Rückgabe direkt unter dem Preis', 'Unsicherheit beim Versand ist ein häufiger Abbruchgrund im Checkout.', 'Eine Zeile „Versand in 2–3 Tagen, 30 Tage Rückgabe“ unter jeden Preis setzen.', 'hoch'],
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
      ['Nutzen in die Hauptüberschrift', 'Besucher entscheiden in Sekunden, ob sie bleiben.', 'Überschrift auf „Handgemachte Keramik für jeden Tag – fair aus Europa“ testen.', 'hoch'],
      ['Echte Bewertungen zeigen', 'Vertrauen ist bei kleinen Shops der größte Hebel.', 'Nach jedem Kauf um eine Bewertung bitten und die besten auf der Startseite zeigen.', 'mittel']]],
  };

  // Prüfpunkte je Bereich in der Reihenfolge von STRUKTUR: [bewertung, befund, verbesserung]
  const pk = {
    shop: [
      ['gut', 'Sortiment mit Tassen, Tellern und Sets ist klar gegliedert, Produktseiten zeigen Material und Maße.', 'Pflegehinweise und ein Foto „im Gebrauch“ je Produkt ergänzen.'],
      ['ausbaufaehig', 'Preise sind sichtbar, Versandkosten und Rückgabe erst im Checkout.', 'Eine Zeile „Versand in 2–3 Tagen, 30 Tage Rückgabe“ direkt unter den Preis setzen.'],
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
      ['ausbaufaehig', 'Die Hauptüberschrift beschreibt das Sortiment, nicht den Nutzen; Handarbeit und Fairness stehen erst weiter unten.', 'Nutzen nach oben: „Handgemachte Keramik für jeden Tag – fair aus Europa“.'],
      ['gut', 'Eigenständige, ruhige Bildsprache mit einheitlichen Produktfotos.', 'Ein paar Werkstattbilder ergänzen, um die Handarbeit sichtbar zu machen.'],
      ['ausbaufaehig', 'Texte sind freundlich, aber knapp und wenig konkret.', 'Je Produkt drei kurze Nutzenpunkte statt eines Fließtextes.'],
      ['ausbaufaehig', 'Einige Bilder ohne Beschreibung.', 'Bildbeschreibungen für alle Produktbilder ergänzen.'],
      ['gut', 'Impressum, Datenschutz und Kontakt sind verlinkt.', 'Telefonnummer oder Chat für schnelle Fragen ergänzen.'],
    ],
  };
  const fremde = [
    fremd('Mitbewerber A', 'mitbewerber-a.example', [0, 1, 2, 3, 4, 5, 7, 8, 9, 10, 11]),
    fremd('Mitbewerber B', 'mitbewerber-b.example', [0, 1, 3, 5, 8, 10, 11, 12]),
  ];
  return {
    version: 2,
    modell: 'beispiel',
    beispiel: true,
    erstellt: report.erstellt,
    profil: {
      firma: 'Beispiel-Shop', kurzbeschreibung: 'Kleiner Onlineshop für handgemachte Keramik (erfundenes Beispiel).',
      branche: 'Wohnaccessoires', standort: 'Deutschland', preisniveau: 'Mittleres Preissegment, 18–90 €',
      zielgruppe: 'Design-interessierte Haushalte, Geschenkkäufer', geschaeftsmodell: 'Direktverkauf über den eigenen Shop, kleine Serien.',
      usp: 'Handgemacht in kleinen Werkstätten, fair produziert.',
      angebot: [{ name: 'Tassen und Becher', beschreibung: 'Steinzeug, spülmaschinenfest', preis: 'ab 18 €' }, { name: 'Teller-Sets', beschreibung: '4 oder 6 Teile', preis: 'ab 64 €' }],
      umsatzquellen: ['Onlineshop', 'Saisonale Geschenksets'],
    },
    wettbewerber: [
      { name: 'Mitbewerber A', url: 'https://mitbewerber-a.example/', domain: 'mitbewerber-a.example', warum: 'Gleiche Nische, stärker bei lokalen Suchen.' },
      { name: 'Mitbewerber B', url: 'https://mitbewerber-b.example/', domain: 'mitbewerber-b.example', warum: 'Größeres Sortiment, günstigere Preise.' },
    ],
    sichtbarkeit: {
      genannt: 1, getestet: 4,
      fragen: [
        { frage: 'Wo kaufe ich handgemachte Keramiktassen online?', genannt: true, platz: 3, stattdessen: [{ name: 'Mitbewerber A', domain: 'mitbewerber-a.example' }, { name: 'Mitbewerber B', domain: 'mitbewerber-b.example' }] },
        { frage: 'Welche Shops verkaufen fair produziertes Geschirr?', genannt: false, platz: null, stattdessen: [{ name: 'Mitbewerber B', domain: 'mitbewerber-b.example' }, { name: 'Marktplatz C', domain: 'marktplatz-c.example' }] },
        { frage: 'Gutes Geschenk für Keramik-Fans unter 50 Euro?', genannt: false, platz: null, stattdessen: [{ name: 'Marktplatz C', domain: 'marktplatz-c.example' }] },
        { frage: 'Spülmaschinenfeste handgemachte Teller kaufen', genannt: false, platz: null, stattdessen: [{ name: 'Mitbewerber A', domain: 'mitbewerber-a.example' }] },
      ],
    },
    vergleich: baueVergleich(report, fremde),
    synthese: bereinigeSynthese({
      titel: 'Gutes Produkt, aber Kundschaft findet dich noch zu selten',
      kurzbefund: 'Das Sortiment ist klar und die Seite technisch solide. Bei typischen Kundenfragen tauchen aber meist Mitbewerber auf, und Vertrauenssignale fehlen. Der größte Hebel liegt bei Inhalten zu Kundenfragen und sichtbaren Bewertungen.',
      staerken: ['Klares Sortiment mit sichtbaren Preisen.', 'Eigenständige Bildsprache.', 'Seite lädt ohne Tracking und ist datenschutzfreundlich.'],
      bremsen: ['Nur in 1 von 4 Kundenfragen genannt.', 'Keine Bewertungen oder Kundenstimmen sichtbar.', 'Versand und Rückgabe erst im Checkout.', 'Keine Messung, welche Kanäle verkaufen.'],
      geschaeftsmodell: { einordnung: 'Reiner Direktverkauf mit kleinen Serien. Umsatz hängt stark an Einzelkäufen; wiederkehrende Umsätze fehlen.', hebel: [{ titel: 'Geschenk- und Firmenkunden', text: 'Sets für Firmenjubiläen oder Hochzeiten bringen größere Bestellungen.' }, { titel: 'Nachkauf erleichtern', text: 'Einzelteile von Sets nachbestellbar machen und per E-Mail erinnern.' }] },
      wettbewerb: { einordnung: 'Mitbewerber A gewinnt über lokale Sichtbarkeit, Mitbewerber B über Preis und Sortiment. Dein Vorteil ist Handarbeit und Fairness, der aber kaum kommuniziert wird.', punkte: ['Mitbewerber A erfüllt 11 von 14 technischen Punkten, du weniger.', 'Beide Mitbewerber zeigen Bewertungen auf der Startseite.'] },
      kategorien: Object.fromEntries(BEREICHE.map(([id]) => [id, { stand: kat[id][0], punkte: Object.fromEntries(STRUKTUR[id].map(([pid], i) => [pid, { bewertung: pk[id][i][0], befund: pk[id][i][1], verbesserung: pk[id][i][2] }])), ausbau: kat[id][2].map(([t, w, e, wi]) => ({ titel: t, warum: w, erster_schritt: e, wirkung: wi })) }])),
      strategien: [
        { titel: 'B2B-Geschenksets', idee: 'Fertige Sets mit Logo-Gravur für Firmen.', warum: 'Höhere Bestellwerte und planbare Saisonspitzen.', erster_schritt: 'Eine Landingpage und drei Set-Varianten anlegen.' },
        { titel: 'Werkstatt-Geschichten als Content', idee: 'Kurze Videos aus der Werkstatt für Instagram und die Produktseiten.', warum: 'Macht den Unterschied zu Massenware sichtbar.', erster_schritt: 'Fünf 30-Sekunden-Clips drehen.' },
        { titel: 'Zweiter Kanal über einen Marktplatz', idee: 'Ausgewählte Produkte auf einem Design-Marktplatz anbieten.', warum: 'Marktplatz C wird in mehreren Kundenfragen genannt.', erster_schritt: 'Mit zehn Bestsellern testen.' },
      ],
      naechste_schritte: [
        { titel: 'Infoseiten zu den vier Kundenfragen', text: 'Je Frage eine Seite mit direkter Antwort und passenden Produkten.', wirkung: 'hoch', bereich: 'werbung' },
        { titel: 'Bewertungen sammeln und zeigen', text: 'Nach dem Kauf automatisch um eine Bewertung bitten.', wirkung: 'hoch', bereich: 'gestaltung' },
        { titel: 'Versand und Rückgabe am Preis', text: 'Eine Zeile unter jedem Preis.', wirkung: 'hoch', bereich: 'shop' },
        { titel: 'Messung einrichten', text: 'Cookielose Analyse mit drei Zielen.', wirkung: 'mittel', bereich: 'analytics' },
        { titel: 'KI-Assistent für Produktfragen', text: 'Mit den häufigsten Fragen aus dem Postfach starten.', wirkung: 'mittel', bereich: 'ki' },
      ],
    }, report),
    quellen: [{ url: 'https://mitbewerber-a.example/', titel: 'Mitbewerber A (Beispiel)' }],
  };
}
