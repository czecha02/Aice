/* Geschäftsmodell-Kompass: Schaubild als eingebettetes SVG, ohne Skript, Bilder oder Webfonts.
   Einordnung nach Linz/Müller-Stewens/Zimmermann (2020): waagerecht standardisiert bis individualisiert,
   senkrecht fokussiert bis inklusiv. Reine Funktionen: laufen im Worker (PDF) und, von build.py in
   report-swiss.js eingebettet, im Browser. Die Namen beginnen mit gm, damit dort nichts kollidiert.
   Die Positionen kommen aus der KI-Phase "bericht"; hier wird nur gezeichnet. */
const GM_TYPEN = ['produkt', 'plattform', 'projekt', 'loesung'];
const GM_NAMEN = {
  de: { produkt: 'Produkt', plattform: 'Plattform', projekt: 'Projekt', loesung: 'Lösung', unklar: 'Nicht eindeutig' },
  en: { produkt: 'Product', plattform: 'Platform', projekt: 'Project', loesung: 'Solution', unklar: 'Not clear' },
};
const gmTypName = (typ, sprache) => (GM_NAMEN[sprache === 'en' ? 'en' : 'de'][typ] || '');
const GM_QUELLE = {
  de: 'Einordnung nach Linz/Müller-Stewens/Zimmermann (2020), Radical Business Model Transformation',
  en: 'Classification based on Linz/Müller-Stewens/Zimmermann (2020), Radical Business Model Transformation',
};
const gmQuelle = sprache => GM_QUELLE[sprache === 'en' ? 'en' : 'de'];

/* Achsenwerte in das Feld des Typs holen: Der Punkt muss dort sitzen, wo ihn die Begründung einordnet. */
function gmAchsen(a, typ) {
  const zahl = v => (typeof v === 'number' && isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : null);
  const x = zahl(a && a.individualisierung), y = zahl(a && a.inklusivitaet);
  if (GM_TYPEN.indexOf(typ) < 0) return { individualisierung: x === null ? 50 : x, inklusivitaet: y === null ? 50 : y };
  const seite = (v, hoch) => (v === null ? (hoch ? 75 : 25) : hoch ? Math.max(56, v) : Math.min(44, v));
  return { individualisierung: seite(x, typ === 'projekt' || typ === 'loesung'), inklusivitaet: seite(y, typ === 'plattform' || typ === 'loesung') };
}

function gmKompassSvg(gm, opt) {
  const o = opt || {}, EN = o.sprache === 'en', N = GM_NAMEN[EN ? 'en' : 'de'];
  if (!gm || (gm.typ !== 'unklar' && GM_TYPEN.indexOf(gm.typ) < 0)) return '';
  const e = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const kurz = (v, n) => { const z = Array.from(String(v || '').trim()); return z.length > n ? z.slice(0, n - 1).join('').trim() + '…' : z.join(''); };
  const NAVY = '#0b1830', ROT = '#e0330b', GRAU = '#7a8496';
  const B = 440, L = 30, O = 8, S = 400, M = S / 2, R = v => Math.round(v * 10) / 10;
  const unklar = gm.typ === 'unklar';

  /* Punkte: kleiner Rand zum Rahmen, im eigenen Feld, mit Mindestabstand zueinander */
  const punkte = [];
  let strecke = null; // Pfeil von der Firma zum Ziel; Wettbewerber halten Abstand
  const abstand = (p, [a, b]) => { const dx = b.x - a.x, dy = b.y - a.y, w = Math.max(0, Math.min(1, ((p[0] - a.x) * dx + (p[1] - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a.x - w * dx, p[1] - a.y - w * dy); };
  const setze = (roh, typ, r, art, name) => {
    const a = gmAchsen(roh, typ), rand = r + 8, fest = GM_TYPEN.indexOf(typ) > -1;
    const rechts = a.individualisierung > 50, oben = a.inklusivitaet > 50;
    const x0 = L + (fest && rechts ? M : 0) + rand, x1 = L + (fest && !rechts ? M : S) - rand;
    const y0 = O + (fest && !oben ? M : 0) + rand, y1 = O + (fest && oben ? M : S) - rand;
    const klemm = (x, y) => [Math.max(x0, Math.min(x1, x)), Math.max(y0, Math.min(y1, y))];
    const start = klemm(L + a.individualisierung / 100 * S, O + S - a.inklusivitaet / 100 * S);
    const frei = p => punkte.every(q => Math.hypot(q.x - p[0], q.y - p[1]) >= (art === 'ziel' ? 64 : q.art === 'wettbewerb' ? 26 : 38)) && (!strecke || abstand(p, strecke) >= r + 9);
    let p = start;
    for (let d = 8; !frei(p) && d <= 120; d += 8) {
      for (let w = 0; w < 12 && !frei(p); w++) { const v = klemm(start[0] + d * Math.cos(w * Math.PI / 6 - Math.PI / 4), start[1] + d * Math.sin(w * Math.PI / 6 - Math.PI / 4)); if (frei(v)) p = v; }
    }
    const neu = { x: p[0], y: p[1], r, art, name };
    punkte.push(neu);
    return neu;
  };
  const firma = setze(gm.achsen, gm.typ, 10, 'firma', kurz(o.firma || (EN ? 'You' : 'Du'), 20));
  const ziel = !unklar && gm.ziel && GM_TYPEN.indexOf(gm.ziel.typ) > -1 ? setze(gm.ziel.achsen, gm.ziel.typ, 10, 'ziel', EN ? 'Target' : 'Ziel') : null;
  if (ziel) strecke = [firma, ziel];
  (Array.isArray(gm.wettbewerber) ? gm.wettbewerber : []).filter(w => w && w.name && GM_TYPEN.indexOf(w.typ) > -1).slice(0, 3)
    .forEach(w => setze(w.achsen, w.typ, 5.5, 'wettbewerb', kurz(w.name, 20)));

  /* Belegte Flächen [x0,y0,x1,y1]: Punkte und Pfeil, dann Feldnamen, dann Beschriftungen */
  const belegt = punkte.map(p => [p.x - p.r - 3, p.y - p.r - 3, p.x + p.r + 3, p.y + p.r + 3]);
  let pfeil = '';
  if (ziel) {
    const dx = ziel.x - firma.x, dy = ziel.y - firma.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const ax = firma.x + ux * 14, ay = firma.y + uy * 14, sx = ziel.x - ux * 14, sy = ziel.y - uy * 14, bx = sx - ux * 11, by = sy - uy * 11;
    pfeil = `<line x1="${R(ax)}" y1="${R(ay)}" x2="${R(bx)}" y2="${R(by)}" stroke="${ROT}" stroke-width="2.5"/><polygon points="${R(sx)},${R(sy)} ${R(bx - uy * 6)},${R(by + ux * 6)} ${R(bx + uy * 6)},${R(by - ux * 6)}" fill="${ROT}"/>`;
    for (let i = 14; i < d - 10; i += 6) belegt.push([firma.x + ux * i - 4, firma.y + uy * i - 4, firma.x + ux * i + 4, firma.y + uy * i + 4]);
  }
  const ueber = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const raus = a => Math.max(0, L + 3 - a[0]) + Math.max(0, a[2] - L - S + 3) + Math.max(0, O + 3 - a[1]) + Math.max(0, a[3] - O - S + 3);
  /* Beste Stelle: ohne Überdeckung, möglichst nicht auf den Mittellinien, frühere Kandidaten bevorzugt */
  const linien = [[L + M - 1, O, L + M + 1, O + S], [L, O + M - 1, L + S, O + M + 1]];
  const waehle = kandidaten => {
    let gut = kandidaten[0], tief = Infinity;
    kandidaten.forEach((k, i) => { const w = belegt.reduce((n, b) => n + ueber(k.box, b), 0) * 10 + linien.reduce((n, b) => n + ueber(k.box, b), 0) + raus(k.box) * 2000 + i; if (w < tief) { tief = w; gut = k; } });
    return gut;
  };
  const beste = kandidaten => { const k = waehle(kandidaten); belegt.push(k.box); return k; };
  const kasten = (x, y, b, h, anker) => { const x0 = anker === 'end' ? x - b : anker === 'middle' ? x - b / 2 : x; return { x, y, anker, box: [x0 - 2, y - h * 0.8, x0 + b + 2, y + h * 0.28] }; };

  const felder = [['plattform', 0, 0], ['loesung', 1, 0], ['produkt', 0, 1], ['projekt', 1, 1]].map(([id, sp, ze]) => {
    const l = L + sp * M + 12, r = L + (sp + 1) * M - 12, u = O + (ze + 1) * M - 13, ob = O + ze * M + 24, b = N[id].length * 9.6;
    const aussen = sp ? [r, 'end'] : [l, 'start'], innen = sp ? [l, 'start'] : [r, 'end'], ya = ze ? u : ob, yi = ze ? ob : u;
    const k = beste([[aussen, ya], [innen, ya], [aussen, yi], [innen, yi]].map(([[x, an], y]) => kasten(x, y, b, 16, an)));
    return `<text x="${R(k.x)}" y="${R(k.y)}" text-anchor="${k.anker}" font-size="16" font-weight="700" fill="${NAVY}" fill-opacity=".62">${e(N[id])}</text>`;
  }).join('');

  const schilder = punkte.map(p => {
    const gross = p.art !== 'wettbewerb', fs = gross ? 15 : 13, b = Array.from(p.name).length * fs * (gross ? 0.6 : 0.56), ab = p.r + 7, k = [];
    (p.x > L + M ? [-1, 1] : [1, -1]).forEach(sr => [0, -14, 14, -24, 24].forEach(v => k.push(kasten(p.x + sr * (v ? ab - 3 : ab), p.y + fs * 0.35 + v, b, fs, sr > 0 ? 'start' : 'end'))));
    [-(p.r + 8), p.r + fs + 3].forEach(v => [0, -b / 4, b / 4, -b / 2, b / 2].forEach(h => k.push(kasten(p.x + h, p.y + v, b, fs, 'middle'))));
    return { p, fs, gross, k, wahl: null };
  });
  /* zwei Durchgänge: im zweiten kennt jede Beschriftung alle anderen */
  for (let n = 0; n < 2; n++) schilder.forEach(t => { if (t.wahl) belegt.splice(belegt.indexOf(t.wahl.box), 1); t.wahl = beste(t.k); });
  const namen = schilder.map(({ p, fs, gross, wahl: t }) => `<text x="${R(t.x)}" y="${R(t.y)}" text-anchor="${t.anker}" font-size="${fs}" font-weight="${gross ? 700 : 500}" fill="${p.art === 'wettbewerb' ? NAVY : unklar ? '#4a5568' : ROT}" stroke="#fff" stroke-width="4" stroke-linejoin="round" paint-order="stroke">${e(p.name)}</text>`).join('');

  const kreise = punkte.map(p => p.art === 'ziel' ? `<circle cx="${R(p.x)}" cy="${R(p.y)}" r="${p.r - 1.5}" fill="#fff" stroke="${ROT}" stroke-width="3"/>`
    : `<circle cx="${R(p.x)}" cy="${R(p.y)}" r="${p.r}" fill="${p.art === 'firma' ? (unklar ? GRAU : ROT) : NAVY}"/>`).join('');
  const achse = (x, y, an, text, dreh) => `<text x="${x}" y="${y}" text-anchor="${an}" font-size="13" fill="${NAVY}"${dreh ? ` transform="rotate(-90 ${x} ${y})"` : ''}>${text}</text>`;
  const alt = unklar ? (EN ? 'Classification not clear' : 'Einordnung nicht eindeutig')
    : `${firma.name}: ${N[gm.typ]}${ziel ? `, ${EN ? 'target' : 'Ziel'}: ${N[gm.ziel.typ]}` : ''}`;
  return `<svg class="sw-gm-svg" xmlns="http://www.w3.org/2000/svg" width="${B}" height="${B}" viewBox="0 0 ${B} ${B}" role="img" aria-label="${e((EN ? 'Business model compass. ' : 'Geschäftsmodell-Kompass. ') + alt)}" font-family="Helvetica Neue,Helvetica,Arial,sans-serif">`
    + `<rect width="${B}" height="${B}" fill="#fff"/><g fill="none" stroke="${NAVY}" stroke-width="1"><rect x="${L}" y="${O}" width="${S}" height="${S}"/><path d="M${L + M} ${O}V${O + S}M${L} ${O + M}H${L + S}"/></g>`
    + achse(L, O + S + 20, 'start', EN ? 'standardised' : 'standardisiert') + achse(L + S, O + S + 20, 'end', EN ? 'customised' : 'individualisiert')
    + achse(18, O + S, 'start', EN ? 'focused' : 'fokussiert', true) + achse(18, O, 'end', EN ? 'inclusive' : 'inklusiv', true)
    + felder + namen + pfeil + kreise + '</svg>';
}

export { GM_TYPEN, gmTypName, gmQuelle, gmAchsen, gmKompassSvg };
