/* Geschäftsmodell-Kompass für den AICE-Report.

   Ordnet die geprüfte Firma, bis zu drei Wettbewerber und eine Zielposition in das 2x2-Schema
   von Linz/Müller-Stewens/Zimmermann (2020), Radical Business Model Transformation, ein:
   Achse 1 Grad der Individualisierung (standardisiert bis individualisiert),
   Achse 2 Umfang/Inklusivität (fokussiert bis inklusiv).
   Felder: Produkt (unten links), Plattform (oben links), Projekt (unten rechts), Lösung (oben rechts).

   Das Schaubild ist reines Inline-SVG: kein Skript, keine externen Bilder, keine Webfonts.
   Es skaliert mit der Breite des Containers und sitzt damit in der Webansicht wie im PDF. */

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const clamp = v => Math.max(0, Math.min(100, typeof v === 'number' && isFinite(v) ? v : 50));

/* Punkt im Feld: x = Individualisierung (links standardisiert), y = Inklusivität (unten fokussiert) */
export function kompassSvg(gm, opt) {
  opt = opt || {};
  const EN = opt.sprache === 'en';
  const t = (de, en) => (EN ? en : de);
  const g = gm || {};
  const typ = typeof g.typ === 'string' ? g.typ : '';
  const achsen = g.achsen || {};
  const klar = typ && typ !== 'unklar';
  const ziel = g.ziel && typeof g.ziel === 'object' ? g.ziel : null;
  const wett = (Array.isArray(g.wettbewerber) ? g.wettbewerber : []).filter(w => w && w.name).slice(0, 3);

  // Geometrie
  const X0 = 96, Y0 = 18, S = 520;                 // Zeichenfläche des Rasters
  const W = X0 + S + 30, H = Y0 + S + 96;
  const px = v => X0 + (clamp(v) / 100) * S;
  const py = v => Y0 + (1 - clamp(v) / 100) * S;
  const mitteX = X0 + S / 2, mitteY = Y0 + S / 2;

  const strich = '#0b1830';
  const akzent = '#ff4a1c';
  const grau = '#4a5568';
  const hell = '#c3cee0';

  const teile = [];
  teile.push(`<svg class="sw-kompass" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${esc(t('Geschäftsmodell-Kompass: Einordnung nach Linz, Müller-Stewens und Zimmermann 2020', 'Business model compass: classification after Linz, Müller-Stewens and Zimmermann 2020'))}" xmlns="http://www.w3.org/2000/svg">`);

  // Raster
  teile.push(`<rect x="${X0}" y="${Y0}" width="${S}" height="${S}" fill="#ffffff" stroke="${strich}" stroke-width="2"/>`);
  teile.push(`<line x1="${mitteX}" y1="${Y0}" x2="${mitteX}" y2="${Y0 + S}" stroke="${hell}" stroke-width="1.5" stroke-dasharray="10 10"/>`);
  teile.push(`<line x1="${X0}" y1="${mitteY}" x2="${X0 + S}" y2="${mitteY}" stroke="${hell}" stroke-width="1.5" stroke-dasharray="10 10"/>`);

  // Felder
  const feld = (x, y, text, anker) => `<text x="${x}" y="${y}" text-anchor="${anker}" font-family="Helvetica,Arial,sans-serif" font-size="17" letter-spacing="1.2" fill="${grau}">${esc(text)}</text>`;
  const p = 18;
  teile.push(feld(X0 + p, Y0 + p + 12, t('PLATTFORM', 'PLATFORM'), 'start'));
  teile.push(feld(X0 + S - p, Y0 + p + 12, t('LÖSUNG', 'SOLUTION'), 'end'));
  teile.push(feld(X0 + p, Y0 + S - p, t('PRODUKT', 'PRODUCT'), 'start'));
  teile.push(feld(X0 + S - p, Y0 + S - p, t('PROJEKT', 'PROJECT'), 'end'));

  // Achsen
  teile.push(`<text x="${X0}" y="${Y0 + S + 34}" font-family="Helvetica,Arial,sans-serif" font-size="16" fill="${strich}">${esc(t('standardisiert', 'standardised'))}</text>`);
  teile.push(`<text x="${X0 + S}" y="${Y0 + S + 34}" text-anchor="end" font-family="Helvetica,Arial,sans-serif" font-size="16" fill="${strich}">${esc(t('individualisiert', 'individualised'))}</text>`);
  teile.push(`<text x="${mitteX}" y="${Y0 + S + 62}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="15" fill="${grau}">${esc(t('Grad der Individualisierung', 'Degree of individualisation'))}</text>`);
  teile.push(`<text x="${X0 - 34}" y="${mitteY}" text-anchor="middle" font-family="Helvetica,Arial,sans-serif" font-size="15" fill="${grau}" transform="rotate(-90 ${X0 - 34} ${mitteY})">${esc(t('Grad der Inklusivität / Umfang', 'Degree of inclusiveness / scope'))}</text>`);

  const boxen = [];  // belegte Textflächen, damit sich Beschriftungen nicht überlappen
  const box = (x, y, text, size, anker) => {
    const w0 = text.length * size * 0.54;
    const x0 = anker === 'end' ? x - w0 : anker === 'middle' ? x - w0 / 2 : x;
    return { x0, x1: x0 + w0, y0: y - size, y1: y + size * 0.35 };
  };
  const kollidiert = b => boxen.some(o => !(b.x1 < o.x0 - 4 || b.x0 > o.x1 + 4 || b.y1 < o.y0 - 2 || b.y0 > o.y1 + 2));

  // Wettbewerber
  for (const w of wett) {
    const x = px(w.achsen && w.achsen.individualisierung);
    const y = py(w.achsen && w.achsen.inklusivitaet);
    const rechts = (w.achsen && w.achsen.individualisierung) <= 58;
    teile.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="${strich}"/>`);
    const wx2 = rechts ? x + 12 : x - 12;
    boxen.push(box(wx2, y + 5, w.name, 14, rechts ? 'start' : 'end'));
    teile.push(`<text x="${wx2.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="${rechts ? 'start' : 'end'}" font-family="Helvetica,Arial,sans-serif" font-size="14" fill="${strich}">${esc(w.name)}</text>`);
  }

  // Firma
  const fx = px(achsen.individualisierung);
  const fy = py(achsen.inklusivitaet);
  const firmaRechts = clamp(achsen.individualisierung) <= 58;
  const farbe = klar ? akzent : grau;
  teile.push(`<circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="8.5" fill="${farbe}"/>`);
  const firmaName = g.firma || opt.firma || '';
  if (firmaName) {
    const tx = firmaRechts ? fx + 15 : fx - 15;
    boxen.push(box(tx, fy + 6, firmaName, 15, firmaRechts ? 'start' : 'end'));
    teile.push(`<text x="${tx.toFixed(1)}" y="${(fy + 6).toFixed(1)}" text-anchor="${firmaRechts ? 'start' : 'end'}" font-family="Helvetica,Arial,sans-serif" font-size="15" font-weight="bold" fill="${farbe}">${esc(firmaName)}</text>`);
  }

  // Zielposition und Pfeil
  if (klar && ziel && ziel.achsen) {
    const zx = px(ziel.achsen.individualisierung);
    const zy = py(ziel.achsen.inklusivitaet);
    const dx = zx - fx, dy = zy - fy;
    const len = Math.hypot(dx, dy);
    if (len > 18) {
      const kx = dx / len, ky = dy / len;
      const sx = fx + kx * 12, sy = fy + ky * 12;
      const ex = zx - kx * 13, ey = zy - ky * 13;
      teile.push(`<line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${akzent}" stroke-width="3"/>`);
      const wx = ex - kx * 13, wy = ey - ky * 13;
      teile.push(`<polygon points="${ex.toFixed(1)},${ey.toFixed(1)} ${(wx - ky * 6).toFixed(1)},${(wy + kx * 6).toFixed(1)} ${(wx + ky * 6).toFixed(1)},${(wy - kx * 6).toFixed(1)}" fill="${akzent}"/>`);
    }
    teile.push(`<circle cx="${zx.toFixed(1)}" cy="${zy.toFixed(1)}" r="7.5" fill="#ffffff" stroke="${akzent}" stroke-width="3"/>`);
    const zielText = t('Ziel', 'Target');
    const kandidaten = [
      { x: zx + 14, y: zy + 5, anker: 'start' },
      { x: zx - 14, y: zy + 5, anker: 'end' },
      { x: zx, y: zy + 26, anker: 'middle' },
      { x: zx, y: zy - 18, anker: 'middle' },
    ];
    const platz = kandidaten.find(k => !kollidiert(box(k.x, k.y, zielText, 14, k.anker))) || kandidaten[2];
    teile.push(`<text x="${platz.x.toFixed(1)}" y="${platz.y.toFixed(1)}" text-anchor="${platz.anker}" font-family="Helvetica,Arial,sans-serif" font-size="14" font-weight="bold" fill="${akzent}">${esc(zielText)}</text>`);
  }

  // Hinweis bei unklarer Einordnung
  if (!klar) {
    teile.push(`<text x="${X0}" y="${Y0 + S + 86}" font-family="Helvetica,Arial,sans-serif" font-size="14" fill="${grau}">${esc(t('Einordnung nicht eindeutig', 'Classification not clear-cut'))}</text>`);
  }

  teile.push('</svg>');
  return teile.join('');
}

/* Typ-Label für Textzeilen im Report */
export function typLabel(typ, sprache) {
  const EN = sprache === 'en';
  const M = EN
    ? { produkt: 'Product', plattform: 'Platform', projekt: 'Project', loesung: 'Solution', unklar: 'Not clear-cut' }
    : { produkt: 'Produkt', plattform: 'Plattform', projekt: 'Projekt', loesung: 'Lösung', unklar: 'Nicht eindeutig' };
  return M[typ] || M.unklar;
}
