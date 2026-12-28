/* Drei freiwillige Fragen vor dem Advanced Business Screening. Eine Quelle für Bestellformular, interne Strecke, KI und Report.
   Die Antworten reisen als dreistelliger Code, je Frage eine Ziffer: 0 = übersprungen, sonst Nummer der Antwort (z. B. „130“).
   So passt er in die Referenz von Stripe und braucht keinen eigenen Speicher.
   FRAGEN ist reines JSON: build.py liest es für die Formulare. Reihenfolge der Antworten nie ändern, neue nur hinten anhängen. */
export const FRAGEN = [
  {
    "kurz": ["Ziel", "Goal"],
    "frage": ["Was soll der Report für dich lösen?", "What should the report solve for you?"],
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
];

/* Nur gültige Codes kommen durch, alles übersprungen zählt wie keine Antwort */
export function leseAntworten(roh) {
  const c = String(roh == null ? '' : roh);
  if (!/^\d{3}$/.test(c) || c === '000') return '';
  return FRAGEN.every((f, i) => Number(c[i]) <= f.antworten.length) ? c : '';
}

export function antwortListe(code, sprache) {
  const c = leseAntworten(code), s = sprache === 'en' ? 1 : 0;
  return c ? FRAGEN.map((f, i) => (Number(c[i]) ? { thema: f.kurz[s], antwort: f.antworten[Number(c[i]) - 1][s] } : null)).filter(Boolean) : [];
}

/* Zusatz für die KI. Die Antworten sind feste Texte von uns, es kommt kein freier Text der Kundschaft in den Prompt. */
export function antwortPrompt(code, sprache, fuer) {
  const l = antwortListe(code, sprache), en = sprache === 'en', c = leseAntworten(code);
  if (!l.length) return '';
  const zeilen = l.map(x => `- ${x.thema}: ${x.antwort}`).join('\n');
  if (fuer === 'markt') return en
    ? `\n\nThe company says about itself:\n${zeilen}\nLook especially for competitors, figures and examples that help with this.`
    : `\n\nDas Unternehmen sagt über sich selbst:\n${zeilen}\nSuche besonders nach Wettbewerbern, Zahlen und Beispielen, die dabei helfen.`;
  const menge = Number(c[1]);
  return (en
    ? `\n\nThe company's own answers (more reliable than any estimate from outside):\n${zeilen}\nTailor the report to them:\n- The first 3 naechste_schritte, the top aice_loesung and the four wege must clearly serve the goal and remove the obstacle. Do not recommend anything that works against them.\n- kurzbefund names the goal in one half-sentence.\n- If an answer contradicts what you see on the website, say so openly in befund or einordnung.\n`
    : `\n\nEigene Antworten des Unternehmens (verlässlicher als jede Schätzung von außen):\n${zeilen}\nRichte den Report danach aus:\n- Die ersten 3 naechste_schritte, die top aice_loesung und die vier wege müssen klar auf das Ziel einzahlen und die Bremse lösen. Empfiehl nichts, was dagegen arbeitet.\n- kurzbefund nennt das Ziel in einem Halbsatz.\n- Widerspricht eine Antwort dem, was auf der Website zu sehen ist, sag das offen in befund oder einordnung.\n`)
    + (menge === 1
      ? (en ? '- umsatz_schaetzung: there are no orders yet. von is "€0", bis is a cautious figure for the first year, bestellungen "none yet". Explain in einordnung what the first orders could bring.'
        : '- umsatz_schaetzung: Es gibt noch keine Bestellungen. von ist "0 €", bis ein vorsichtiger Wert für das erste Jahr, bestellungen "noch keine". Erkläre in einordnung, was die ersten Bestellungen bringen können.')
      : menge
        ? (en ? '- umsatz_schaetzung: calculate with the stated number of orders per month × amount per order × 12. Use it as the first annahme with herkunft angabe and take it over into bestellungen. sicherheit at least mittel, if the prices are visible on the website.'
          : '- umsatz_schaetzung: Rechne mit der angegebenen Zahl der Bestellungen im Monat × Betrag je Bestellung × 12. Sie ist die erste annahme mit herkunft angabe und steht auch in bestellungen. sicherheit mindestens mittel, wenn die Preise auf der Website sichtbar sind.')
        : '');
}
