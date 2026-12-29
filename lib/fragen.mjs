/* Freiwillige Fragen vor dem Advanced Business Screening, zugeschnitten auf die Art des Geschäfts.
   Ablauf: Domain eingeben → /api/website-check/typ erkennt die Art (erkenneTyp, ohne KI) → passender Fragebogen → Report.
   Eine Quelle für Bestellformular, interne Strecke, KI und Report.

   Code: Buchstabe der Art + je Frage eine Ziffer (0 = übersprungen, sonst Nummer der Antwort), z. B. „s1302“.
   Alte Codes aus drei Ziffern („130“) gehören zum allgemeinen Bogen „a“ und bleiben gültig.
   So passt der Code in die Referenz von Stripe und braucht keinen eigenen Speicher.
   FRAGEBOEGEN ist reines JSON: build.py liest es für die Formulare. Reihenfolge der Fragen und Antworten nie ändern,
   neue Antworten nur hinten anhängen (höchstens 9). Bei Fragen mit "menge" ist Antwort 1 immer „noch keine“.
   {name} im Fragetext ersetzt der Browser durch die Domain. */
export const FRAGEBOEGEN = {
  "s": {
    "name": ["Online-Shop", "Online shop"],
    "fragen": [
      {
        "kurz": ["Ziel", "Goal"],
        "frage": ["Was soll der Report für {name} lösen?", "What should the report solve for {name}?"],
        "antworten": [
          ["Mehr Besucher in den Shop holen", "Bring more visitors to the shop"],
          ["Mehr Besucher zu Käufern machen", "Turn more visitors into buyers"],
          ["Höherer Warenkorb und mehr Wiederkäufe", "Bigger baskets and more repeat purchases"],
          ["Weniger Handarbeit bei Bestellungen und Service", "Less manual work on orders and service"],
          ["Neue Produkte oder Märkte testen", "Test new products or markets"]
        ]
      },
      {
        "kurz": ["Bestellungen im Monat", "Orders per month"],
        "frage": ["Wie viele Bestellungen hat {name} im Monat?", "How many orders does {name} get per month?"],
        "menge": true,
        "antworten": [
          ["Noch keine", "None yet"],
          ["1 bis 10", "1 to 10"],
          ["11 bis 50", "11 to 50"],
          ["51 bis 200", "51 to 200"],
          ["201 bis 1.000", "201 to 1,000"],
          ["Mehr als 1.000", "More than 1,000"]
        ]
      },
      {
        "kurz": ["Woher die Käufer kommen", "Where buyers come from"],
        "frage": ["Woher kommen die meisten Käufer?", "Where do most buyers come from?"],
        "antworten": [
          ["Google-Suche", "Google search"],
          ["Instagram, TikTok oder Pinterest", "Instagram, TikTok or Pinterest"],
          ["Bezahlte Werbung", "Paid ads"],
          ["Marktplätze wie Amazon oder Etsy", "Marketplaces like Amazon or Etsy"],
          ["Stammkundschaft und Empfehlungen", "Regulars and referrals"],
          ["Weiß ich nicht genau", "Not sure"]
        ]
      },
      {
        "kurz": ["Größte Bremse", "Biggest obstacle"],
        "frage": ["Was bremst den Shop gerade am meisten?", "What is holding the shop back the most?"],
        "antworten": [
          ["Zu wenige Besucher", "Too few visitors"],
          ["Viele legen in den Warenkorb, wenige kaufen", "Many add to cart, few buy"],
          ["Werbung kostet mehr, als sie bringt", "Ads cost more than they bring in"],
          ["Zu viele Retouren oder Kundenanfragen", "Too many returns or customer questions"],
          ["Zu wenig Zeit für Inhalte und Marketing", "Too little time for content and marketing"],
          ["Die Marge ist zu klein", "The margin is too small"]
        ]
      }
    ]
  },
  "t": {
    "name": ["Betrieb mit Terminen", "Appointment-based business"],
    "fragen": [
      {
        "kurz": ["Ziel", "Goal"],
        "frage": ["Was soll der Report für {name} lösen?", "What should the report solve for {name}?"],
        "antworten": [
          ["Mehr neue Gäste oder Kundschaft", "More new guests or clients"],
          ["Termine und Plätze besser auslasten", "Fill appointments and seats better"],
          ["Mehr Stammkundschaft", "More regulars"],
          ["Weniger Telefon und Handarbeit", "Less phone time and manual work"],
          ["Höhere Preise oder Zusatzleistungen", "Higher prices or add-on services"]
        ]
      },
      {
        "kurz": ["Termine oder Reservierungen im Monat", "Appointments or bookings per month"],
        "frage": ["Wie viele Termine oder Reservierungen hat {name} im Monat?", "How many appointments or bookings does {name} get per month?"],
        "menge": true,
        "antworten": [
          ["Noch keine", "None yet"],
          ["1 bis 50", "1 to 50"],
          ["51 bis 200", "51 to 200"],
          ["201 bis 500", "201 to 500"],
          ["Mehr als 500", "More than 500"]
        ]
      },
      {
        "kurz": ["So wird gebucht", "How people book"],
        "frage": ["Wie buchen die meisten bei dir?", "How do most people book with you?"],
        "antworten": [
          ["Per Telefon", "By phone"],
          ["Online auf der eigenen Website", "Online on our own website"],
          ["Über Plattformen wie Treatwell, Doctolib oder OpenTable", "Through platforms like Treatwell, Doctolib or OpenTable"],
          ["Per Instagram oder WhatsApp", "Via Instagram or WhatsApp"],
          ["Sie kommen einfach vorbei", "They just walk in"]
        ]
      },
      {
        "kurz": ["Größte Bremse", "Biggest obstacle"],
        "frage": ["Was bremst dich gerade am meisten?", "What is holding you back the most right now?"],
        "antworten": [
          ["Zu wenige finden uns bei Google", "Too few people find us on Google"],
          ["Leere Zeiten und kurzfristige Absagen", "Empty slots and last-minute cancellations"],
          ["Telefon und Nachrichten fressen Zeit", "Phone calls and messages eat up time"],
          ["Plattformen kosten zu viel Provision", "Platforms take too much commission"],
          ["Zu wenige gute Bewertungen", "Too few good reviews"]
        ]
      }
    ]
  },
  "p": {
    "name": ["Dienstleistung und Projekte", "Services and projects"],
    "fragen": [
      {
        "kurz": ["Ziel", "Goal"],
        "frage": ["Was soll der Report für {name} lösen?", "What should the report solve for {name}?"],
        "antworten": [
          ["Mehr passende Anfragen", "More suitable enquiries"],
          ["Größere oder besser bezahlte Aufträge", "Bigger or better-paid jobs"],
          ["Weniger abhängig von Empfehlungen sein", "Depend less on referrals"],
          ["Angebote und Abläufe schneller erledigen", "Handle quotes and workflows faster"],
          ["Neue Leistung oder Zielgruppe aufbauen", "Build a new service or audience"]
        ]
      },
      {
        "kurz": ["Neue Anfragen im Monat", "New enquiries per month"],
        "frage": ["Wie viele neue Anfragen bekommt {name} im Monat?", "How many new enquiries does {name} get per month?"],
        "menge": true,
        "antworten": [
          ["Noch keine", "None yet"],
          ["1 bis 5", "1 to 5"],
          ["6 bis 20", "6 to 20"],
          ["21 bis 50", "21 to 50"],
          ["Mehr als 50", "More than 50"]
        ]
      },
      {
        "kurz": ["Woher die Aufträge kommen", "Where jobs come from"],
        "frage": ["Woher kommen die meisten Aufträge?", "Where do most jobs come from?"],
        "antworten": [
          ["Empfehlungen und Bestandskunden", "Referrals and existing clients"],
          ["Google-Suche", "Google search"],
          ["LinkedIn oder Instagram", "LinkedIn or Instagram"],
          ["Portale oder Ausschreibungen", "Portals or tenders"],
          ["Bezahlte Werbung", "Paid ads"]
        ]
      },
      {
        "kurz": ["Größte Bremse", "Biggest obstacle"],
        "frage": ["Was bremst dich gerade am meisten?", "What is holding you back the most right now?"],
        "antworten": [
          ["Zu wenige Anfragen", "Too few enquiries"],
          ["Anfragen passen nicht, etwa Budget oder Größe", "Enquiries don’t fit, e.g. budget or size"],
          ["Angebote schreiben dauert zu lange", "Writing quotes takes too long"],
          ["Kunden vergleichen nur den Preis", "Clients only compare on price"],
          ["Kaum Zeit für Marketing neben dem Tagesgeschäft", "Hardly any time for marketing next to daily work"]
        ]
      }
    ]
  },
  "a": {
    "name": ["Unternehmen", "Business"],
    "fragen": [
      {
        "kurz": ["Ziel", "Goal"],
        "frage": ["Was soll der Report für {name} lösen?", "What should the report solve for {name}?"],
        "antworten": [
          ["Mehr neue Kundschaft gewinnen", "Win more new customers"],
          ["Mehr Umsatz pro Auftrag oder Bestellung", "More revenue per order or job"],
          ["Zeit sparen und Abläufe automatisieren", "Save time and automate workflows"],
          ["Neues Angebot oder neuen Markt aufbauen", "Build a new offer or enter a new market"]
        ]
      },
      {
        "kurz": ["Bestellungen oder Aufträge im Monat", "Orders or jobs per month"],
        "frage": ["Wie viele Bestellungen oder Aufträge hast du im Monat?", "How many orders or jobs do you get per month?"],
        "menge": true,
        "antworten": [
          ["Noch keine", "None yet"],
          ["1 bis 10", "1 to 10"],
          ["11 bis 50", "11 to 50"],
          ["51 bis 200", "51 to 200"],
          ["Mehr als 200", "More than 200"]
        ]
      },
      {
        "kurz": ["Größte Bremse", "Biggest obstacle"],
        "frage": ["Was bremst dich gerade am meisten?", "What is holding you back the most right now?"],
        "antworten": [
          ["Zu wenige Anfragen oder Besuche", "Too few enquiries or visits"],
          ["Viele schauen, wenige kaufen", "Many look, few buy"],
          ["Zu viel Handarbeit im Alltag", "Too much manual work every day"],
          ["Zu wenig Zeit für Marketing", "Too little time for marketing"],
          ["Es bleibt zu wenig Gewinn übrig", "Too little profit is left"]
        ]
      }
    ]
  }
};

export const TYPEN = Object.keys(FRAGEBOEGEN);
/* Der allgemeine Bogen, für ältere Aufrufer */
export const FRAGEN = FRAGEBOEGEN.a.fragen;

/* Zerlegt einen Code in Art und Ziffern. Nur gültige Codes kommen durch, alles übersprungen zählt wie keine Antwort. */
function zerlege(roh) {
  const c = String(roh == null ? '' : roh);
  const m = /^\d{3}$/.test(c) ? ['a', c] : (/^([a-z])(\d{1,9})$/.exec(c) || []).slice(1);
  const bogen = FRAGEBOEGEN[m[0]];
  if (!bogen || m[1].length !== bogen.fragen.length || /^0+$/.test(m[1])) return null;
  return bogen.fragen.every((f, i) => Number(m[1][i]) <= f.antworten.length) ? { typ: m[0], ziffern: m[1], bogen } : null;
}

export function leseAntworten(roh) {
  return zerlege(roh) ? String(roh) : '';
}

export function typVon(code) {
  const z = zerlege(code);
  return z ? z.typ : '';
}

export function typName(typ, sprache) {
  const b = FRAGEBOEGEN[typ];
  return b ? b.name[sprache === 'en' ? 1 : 0] : '';
}

export function antwortListe(code, sprache) {
  const z = zerlege(code), s = sprache === 'en' ? 1 : 0;
  return z ? z.bogen.fragen.map((f, i) => (Number(z.ziffern[i]) ? { thema: f.kurz[s], antwort: f.antworten[Number(z.ziffern[i]) - 1][s] } : null)).filter(Boolean) : [];
}

/* Hat das Unternehmen seine Menge (Bestellungen, Termine, Anfragen) selbst genannt? Die Stelle hängt vom Bogen ab. */
export function hatMenge(code) {
  const z = zerlege(code);
  return !!z && z.bogen.fragen.some((f, i) => f.menge && Number(z.ziffern[i]) > 0);
}

/* Wie die KI den Umsatz schätzt, je Art. Die Menge kommt aus der Frage mit "menge". */
const RECHNUNG = {
  s: ['Bestellungen im Monat × durchschnittlicher Warenkorb × 12', 'orders per month × average basket × 12'],
  t: ['Termine oder Reservierungen im Monat × durchschnittlicher Betrag je Termin oder Gast × 12', 'appointments or bookings per month × average amount per appointment or guest × 12'],
  p: ['neue Anfragen im Monat × übliche Abschlussquote der Branche (als annahme offenlegen) × durchschnittlicher Auftragswert × 12', 'new enquiries per month × usual close rate in the industry (state it as annahme) × average job value × 12'],
  a: ['Bestellungen oder Aufträge im Monat × Betrag je Bestellung × 12', 'orders or jobs per month × amount per order × 12'],
};

/* Zusatz für die KI. Die Antworten sind feste Texte von uns, es kommt kein freier Text der Kundschaft in den Prompt. */
export function antwortPrompt(code, sprache, fuer) {
  const z = zerlege(code), en = sprache === 'en', s = en ? 1 : 0;
  const l = antwortListe(code, sprache);
  if (!z || !l.length) return '';
  const art = z.typ === 'a' ? '' : (en ? `- Type of business (confirmed by the company): ${typName(z.typ, 'en')}\n` : `- Art des Geschäfts (vom Unternehmen bestätigt): ${typName(z.typ, 'de')}\n`);
  const zeilen = art + l.map(x => `- ${x.thema}: ${x.antwort}`).join('\n');
  if (fuer === 'markt') return en
    ? `\n\nThe company says about itself:\n${zeilen}\nLook especially for competitors, figures and examples that help with this.`
    : `\n\nDas Unternehmen sagt über sich selbst:\n${zeilen}\nSuche besonders nach Wettbewerbern, Zahlen und Beispielen, die dabei helfen.`;
  const mi = z.bogen.fragen.findIndex(f => f.menge), menge = mi < 0 ? 0 : Number(z.ziffern[mi]);
  const rechnung = RECHNUNG[z.typ][s];
  return (en
    ? `\n\nThe company's own answers (more reliable than any estimate from outside):\n${zeilen}\nTailor the report to them:\n- The first 3 naechste_schritte, the top aice_loesung and the four wege must clearly serve the goal and remove the obstacle. Do not recommend anything that works against them.\n- kurzbefund names the goal in one half-sentence.\n- If an answer contradicts what you see on the website, say so openly in befund or einordnung.\n`
    : `\n\nEigene Antworten des Unternehmens (verlässlicher als jede Schätzung von außen):\n${zeilen}\nRichte den Report danach aus:\n- Die ersten 3 naechste_schritte, die top aice_loesung und die vier wege müssen klar auf das Ziel einzahlen und die Bremse lösen. Empfiehl nichts, was dagegen arbeitet.\n- kurzbefund nennt das Ziel in einem Halbsatz.\n- Widerspricht eine Antwort dem, was auf der Website zu sehen ist, sag das offen in befund oder einordnung.\n`)
    + (menge === 1
      ? (en ? '- umsatz_schaetzung: there are no orders yet. von is "€0", bis is a cautious figure for the first year, bestellungen "none yet". Explain in einordnung what the first orders could bring.'
        : '- umsatz_schaetzung: Es gibt noch keine Bestellungen. von ist "0 €", bis ein vorsichtiger Wert für das erste Jahr, bestellungen "noch keine". Erkläre in einordnung, was die ersten Bestellungen bringen können.')
      : menge
        ? (en ? `- umsatz_schaetzung: calculate with the stated figure: ${rechnung}. Use it as the first annahme with herkunft angabe and take it over into bestellungen. sicherheit at least mittel, if the prices are visible on the website.`
          : `- umsatz_schaetzung: Rechne mit der angegebenen Zahl: ${rechnung}. Sie ist die erste annahme mit herkunft angabe und steht auch in bestellungen. sicherheit mindestens mittel, wenn die Preise auf der Website sichtbar sind.`)
        : '');
}

/* ------------------------------------------------------------ Art des Geschäfts erkennen
   Ohne KI, nur aus dem HTML der Startseite: Shopsystem, strukturierte Daten (Schema.org), Buchungs-Widgets und typische
   Knöpfe. Lieber vorsichtig: Im Zweifel kommt der allgemeine Bogen, und die Person kann die Art im Formular ändern. */
const SHOP_SYSTEME = ['cdn.shopify.com', 'shopify.theme', 'myshopify.com', 'woocommerce', 'shopware', 'mage/cookies', 'magento', 'jtl-shop', 'plentymarkets', 'oxid', 'gambio', 'wix-ecommerce', 'ecwid', 'bigcommerce', 'squarespace-commerce', 'sylius'];
const SHOP_KNOEPFE = ['in den warenkorb', 'zum warenkorb hinzufügen', 'add to cart', 'add-to-cart', 'addtocart', 'add_to_cart', 'jetzt kaufen', 'buy now', 'in den einkaufswagen'];
const TERMIN_SCHEMA = ['restaurant', 'cafeorcoffeeshop', 'foodestablishment', 'barorpub', 'bakery', 'hairsalon', 'beautysalon', 'nailsalon', 'dayspa', 'healthandbeautybusiness', 'dentist', 'physician', 'medicalclinic', 'medicalbusiness', 'optician', 'physiotherapy', 'veterinarycare', 'exercisegym', 'sportsactivitylocation', 'hotel', 'lodgingbusiness', 'tattooparlor'];
const TERMIN_WIDGETS = ['doctolib', 'treatwell', 'opentable', 'quandoo', 'resmio', 'thefork', 'planity', 'booksy', 'fresha', 'shore.com', 'simplybook', 'etermin', 'salonized', 'timify', 'jameda', 'dish.co', 'tablein', 'bookingkit', 'phorest'];
const TERMIN_WORTE = ['termin buchen', 'termin vereinbaren', 'online-termin', 'online buchen', 'jetzt buchen', 'tisch reservieren', 'reservierung', 'speisekarte', 'öffnungszeiten', 'book an appointment', 'book a table', 'book now', 'opening hours'];
const PROJEKT_SCHEMA = ['professionalservice', 'legalservice', 'attorney', 'accountingservice', 'financialservice', 'homeandconstructionbusiness', 'generalcontractor', 'electrician', 'plumber', 'roofingcontractor', 'hvacbusiness', 'housepainter', 'locksmith', 'movingcompany', 'employmentagency', 'realestateagent', 'insuranceagency'];
const PROJEKT_WORTE = ['angebot anfordern', 'angebot anfragen', 'unverbindlich anfragen', 'unverbindliches angebot', 'erstgespräch', 'projekt anfragen', 'referenzen', 'case stud', 'unsere leistungen', 'leistungen', 'agentur', 'beratung', 'request a quote', 'get a quote', 'free consultation', 'our services'];

export function erkenneTyp(html) {
  const roh = String(html || '').toLowerCase().slice(0, 600000);
  const typen = new Set([...roh.matchAll(/"@type"\s*:\s*(?:\[\s*)?"([a-z]+)"/g)].map(m => m[1]));
  const zaehle = (liste, wert, max) => Math.min(max, liste.filter(w => roh.includes(w)).length * wert);
  const shop = zaehle(SHOP_SYSTEME, 3, 3) + zaehle(SHOP_KNOEPFE, 3, 3)
    + (typen.has('product') || typen.has('offer') || roh.includes('og:type" content="product') ? 2 : 0)
    + (/\b(warenkorb|einkaufswagen|checkout|\/cart\b)/.test(roh) ? 1 : 0);
  const termin = (TERMIN_SCHEMA.some(t => typen.has(t)) ? 3 : 0) + zaehle(TERMIN_WIDGETS, 3, 3) + zaehle(TERMIN_WORTE, 1, 3);
  const projekt = (PROJEKT_SCHEMA.some(t => typen.has(t)) ? 3 : 0) + zaehle(PROJEKT_WORTE, 1, 4);
  if (shop >= 4 && shop >= termin) return 's';
  if (termin >= 3 && termin >= projekt) return 't';
  if (projekt >= 2) return 'p';
  if (shop >= 3) return 's';
  return 'a';
}
