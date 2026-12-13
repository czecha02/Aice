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
  return {
    kat, pk,
    mitbewerber: ['Mitbewerber A', 'Mitbewerber B', 'Marktplatz C'],
    domains: ['mitbewerber-a.example', 'mitbewerber-b.example', 'marktplatz-c.example'],
    profil: {
      firma: 'Beispiel-Shop', kurzbeschreibung: 'Kleiner Onlineshop für handgemachte Keramik (erfundenes Beispiel).',
      branche: 'Wohnaccessoires', standort: 'Deutschland', preisniveau: 'Mittleres Preissegment, 18–90 €',
      zielgruppe: 'Design-interessierte Haushalte, Geschenkkäufer', geschaeftsmodell: 'Direktverkauf über den eigenen Shop, kleine Serien.',
      usp: 'Handgemacht in kleinen Werkstätten, fair produziert.',
      angebot: [{ name: 'Tassen und Becher', beschreibung: 'Steinzeug, spülmaschinenfest', preis: 'ab 18 €' }, { name: 'Teller-Sets', beschreibung: '4 oder 6 Teile', preis: 'ab 64 €' }],
      umsatzquellen: ['Onlineshop', 'Saisonale Geschenksets'],
    },
    warum: ['Gleiche Nische, stärker bei lokalen Suchen.', 'Größeres Sortiment, günstigere Preise.'],
    fragen: ['Wo kaufe ich handgemachte Keramiktassen online?', 'Welche Shops verkaufen fair produziertes Geschirr?', 'Gutes Geschenk für Keramik-Fans unter 50 Euro?', 'Spülmaschinenfeste handgemachte Teller kaufen'],
    synthese: {
      titel: 'Gutes Produkt, aber Kundschaft findet dich noch zu selten',
      kurzbefund: 'Das Sortiment ist klar und die Seite technisch solide. Bei typischen Kundenfragen tauchen aber meist Mitbewerber auf, und Vertrauenssignale fehlen. Der größte Hebel liegt bei Inhalten zu Kundenfragen und sichtbaren Bewertungen.',
      staerken: ['Klares Sortiment mit sichtbaren Preisen.', 'Eigenständige Bildsprache.', 'Seite lädt ohne Tracking und ist datenschutzfreundlich.'],
      bremsen: ['Nur in 1 von 4 Kundenfragen genannt.', 'Keine Bewertungen oder Kundenstimmen sichtbar.', 'Versand und Rückgabe erst im Checkout.', 'Keine Messung, welche Kanäle verkaufen.'],
      geschaeftsmodell: { einordnung: 'Reiner Direktverkauf mit kleinen Serien. Umsatz hängt stark an Einzelkäufen; wiederkehrende Umsätze fehlen.', hebel: [{ titel: 'Geschenk- und Firmenkunden', text: 'Sets für Firmenjubiläen oder Hochzeiten bringen größere Bestellungen.' }, { titel: 'Nachkauf erleichtern', text: 'Einzelteile von Sets nachbestellbar machen und per E-Mail erinnern.' }] },
      wettbewerb: { einordnung: 'Mitbewerber A gewinnt über lokale Sichtbarkeit, Mitbewerber B über Preis und Sortiment. Dein Vorteil ist Handarbeit und Fairness, der aber kaum kommuniziert wird.', punkte: ['Mitbewerber A erfüllt 11 von 14 technischen Punkten, du weniger.', 'Beide Mitbewerber zeigen Bewertungen auf der Startseite.'] },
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
    },
    quelleTitel: 'Mitbewerber A (Beispiel)',
  };
}

/* Englische Fassung derselben erfundenen Beispieldaten (gleiche Struktur, gleiche Bewertungen) */
function textEn() {
  const kat = {
    shop: ['The shop shows products and prices, but shipping, returns and payment methods only appear at checkout.', [], [
      ['Shipping and returns right below the price', 'Uncertainty about shipping is a common reason for abandoning checkout.', 'Put a line such as “Shipping in 2–3 days, 30-day returns” below every price.', 'hoch'],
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
      ['Put the benefit in the main heading', 'Visitors decide within seconds whether to stay.', 'Test the heading “Handmade ceramics for every day – fairly made in Europe”.', 'hoch'],
      ['Show real reviews', 'For small shops, trust is the biggest lever.', 'Ask for a review after every purchase and show the best ones on the homepage.', 'mittel']]],
  };
  const pk = {
    shop: [
      ['gut', 'The range of mugs, plates and sets is clearly organised; product pages show material and dimensions.', 'Add care instructions and an “in use” photo for each product.'],
      ['ausbaufaehig', 'Prices are visible, shipping costs and returns only at checkout.', 'Put a line such as “Shipping in 2–3 days, 30-day returns” directly below the price.'],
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
      ['ausbaufaehig', 'The main heading describes the range, not the benefit; handmade and fair production only come further down.', 'Move the benefit to the top: “Handmade ceramics for every day – fairly made in Europe”.'],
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
      branche: 'Home accessories', standort: 'Germany', preisniveau: 'Mid-price range, €18–90',
      zielgruppe: 'Design-minded households, gift buyers', geschaeftsmodell: 'Direct sales through its own shop, small batches.',
      usp: 'Handmade in small workshops, fairly produced.',
      angebot: [{ name: 'Cups and mugs', beschreibung: 'Stoneware, dishwasher-safe', preis: 'from €18' }, { name: 'Plate sets', beschreibung: '4 or 6 pieces', preis: 'from €64' }],
      umsatzquellen: ['Online shop', 'Seasonal gift sets'],
    },
    warum: ['Same niche, stronger in local searches.', 'Larger range, lower prices.'],
    fragen: ['Where can I buy handmade ceramic mugs online?', 'Which shops sell fairly produced tableware?', 'Good gift for ceramics fans under 50 euros?', 'Buy dishwasher-safe handmade plates'],
    synthese: {
      titel: 'A good product, but customers still find you too rarely',
      kurzbefund: 'The range is clear and the site is technically solid. For typical customer questions, however, competitors usually come up, and signs of trust are missing. The biggest lever is content for customer questions and visible reviews.',
      staerken: ['Clear range with visible prices.', 'Distinctive imagery.', 'The site loads without tracking and is privacy-friendly.'],
      bremsen: ['Only mentioned in 1 of 4 customer questions.', 'No reviews or testimonials visible.', 'Shipping and returns only at checkout.', 'No measurement of which channels sell.'],
      geschaeftsmodell: { einordnung: 'Pure direct sales with small batches. Sales depend heavily on one-off purchases; recurring revenue is missing.', hebel: [{ titel: 'Gift and business customers', text: 'Sets for company anniversaries or weddings bring larger orders.' }, { titel: 'Make repeat purchases easier', text: 'Let customers reorder single pieces from sets and remind them by email.' }] },
      wettbewerb: { einordnung: 'Competitor A wins through local visibility, Competitor B through price and range. Your advantage is handmade, fair production, but you hardly communicate it.', punkte: ['Competitor A meets 11 of 14 technical points, you meet fewer.', 'Both competitors show reviews on their homepage.'] },
      strategien: [
        { titel: 'B2B gift sets', idee: 'Ready-made sets with logo engraving for companies.', warum: 'Higher order values and predictable seasonal peaks.', erster_schritt: 'Create a landing page and three set variants.' },
        { titel: 'Workshop stories as content', idee: 'Short videos from the workshop for Instagram and the product pages.', warum: 'Makes the difference from mass-produced goods visible.', erster_schritt: 'Shoot five 30-second clips.' },
        { titel: 'A second channel through a marketplace', idee: 'Offer selected products on a design marketplace.', warum: 'Marketplace C is mentioned in several customer questions.', erster_schritt: 'Test it with ten bestsellers.' },
      ],
      naechste_schritte: [
        { titel: 'Info pages for the four customer questions', text: 'One page per question with a direct answer and matching products.', wirkung: 'hoch', bereich: 'werbung' },
        { titel: 'Collect and show reviews', text: 'Automatically ask for a review after a purchase.', wirkung: 'hoch', bereich: 'gestaltung' },
        { titel: 'Shipping and returns next to the price', text: 'One line below every price.', wirkung: 'hoch', bereich: 'shop' },
        { titel: 'Set up measurement', text: 'Cookieless analytics with three goals.', wirkung: 'mittel', bereich: 'analytics' },
        { titel: 'AI assistant for product questions', text: 'Start with the most common questions from your inbox.', wirkung: 'mittel', bereich: 'ki' },
      ],
    },
    quelleTitel: 'Competitor A (example)',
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
    profil: X.profil,
    wettbewerber: [
      { name: mA, url: `https://${dA}/`, domain: dA, warum: X.warum[0] },
      { name: mB, url: `https://${dB}/`, domain: dB, warum: X.warum[1] },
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
    synthese: bereinigeSynthese({
      ...sy,
      kategorien: Object.fromEntries(BEREICHE.map(([id]) => [id, { stand: kat[id][0], punkte: Object.fromEntries(STRUKTUR[id].map(([pid], i) => [pid, { bewertung: pk[id][i][0], befund: pk[id][i][1], verbesserung: pk[id][i][2] }])), ausbau: kat[id][2].map(([t, w, e, wi]) => ({ titel: t, warum: w, erster_schritt: e, wirkung: wi })) }])),
    }, report, en ? 'en' : 'de'),
    quellen: [{ url: `https://${dA}/`, titel: X.quelleTitel }],
  };
}
