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

/* Kurze Erklärung je Feld, zweizeilig */
const GM_ERKLAERT = {
  de: { plattform: ['Standard, viele Leistungen', 'an einem Ort'], loesung: ['Nach Maß, alles', 'aus einer Hand'], produkt: ['Fertiges Angebot,', 'klar umrissen'], projekt: ['Nach Maß, ein', 'Auftrag nach dem anderen'] },
  en: { plattform: ['Standard, many services', 'in one place'], loesung: ['Made to measure,', 'everything from one source'], produkt: ['Finished offer,', 'clearly defined'], projekt: ['Made to measure,', 'one job after another'] },
};
const gmErklaert = (typ, sprache) => (GM_ERKLAERT[sprache === 'en' ? 'en' : 'de'][typ] || []).join(' ');
const GM_FARBE = { navy: '#0b1830', signal: '#ff4a1c', grau: '#4a5568', feld: '#f3f5fa', hier: '#d5f7f0', mint: '#5eead4' };
const GM_SCHRIFT = 'Inter Tight,Helvetica Neue,Helvetica,Arial,sans-serif';
/* Felder von oben links nach unten rechts: [Typ, Spalte, Zeile] */
const GM_FELDER = [['plattform', 0, 0], ['loesung', 1, 0], ['produkt', 0, 1], ['projekt', 1, 1]];
const gmEsc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Große Karte. opt.eng: schmale Fassung für das Handy, ohne Erklärungen in den Feldern. */
function gmKompassSvg(gm, opt) {
  const o = opt || {}, EN = o.sprache === 'en', N = GM_NAMEN[EN ? 'en' : 'de'], E = GM_ERKLAERT[EN ? 'en' : 'de'], eng = !!o.eng;
  if (!gm || (gm.typ !== 'unklar' && GM_TYPEN.indexOf(gm.typ) < 0)) return '';
  const e = gmEsc, F = GM_FARBE;
  const kurz = (v, n) => { const z = Array.from(String(v || '').trim()); return z.length > n ? z.slice(0, n - 1).join('').trim() + '…' : z.join(''); };
  const B = eng ? 520 : 1000, H = eng ? 620 : 640, L = 40, SX = B - L, SY = H - 46, MX = SX / 2, MY = SY / 2, R = v => Math.round(v * 10) / 10;
  const unklar = gm.typ === 'unklar', FG = eng ? 20 : 23, FK = 18;

  /* Feldnamen sitzen fest in den äußeren Ecken; Punkte und Beschriftungen weichen ihnen aus */
  const belegt = [];
  const felder = GM_FELDER.map(([id, sp, ze]) => {
    const x = sp ? B - 24 : L + 24, an = sp ? 'end' : 'start', y = ze ? SY - (eng ? 22 : 64) : 44, b = eng ? N[id].length * 16 : 235, h = eng ? 34 : 84;
    belegt.push([sp ? x - b : x, y - 28, sp ? x : x + b, y - 28 + h]);
    return `<rect x="${L + sp * (MX + 2)}" y="${ze * (MY + 2)}" width="${MX - 2}" height="${MY - 2}" fill="${id === gm.typ ? F.hier : F.feld}"/>`
      + `<text x="${x}" y="${y}" text-anchor="${an}" font-size="30" font-weight="800" letter-spacing="-1" fill="${F.navy}">${e(N[id])}</text>`
      + (eng ? '' : E[id].map((z, i) => `<text x="${x}" y="${y + 25 + i * 21}" text-anchor="${an}" font-size="17" fill="${F.grau}">${e(z)}</text>`).join(''));
  }).join('');

  const punkte = [];
  let strecke = null; // Pfeil von der Firma zum Ziel; Wettbewerber halten Abstand
  const abstand = (p, [a, b]) => { const dx = b.x - a.x, dy = b.y - a.y, w = Math.max(0, Math.min(1, ((p[0] - a.x) * dx + (p[1] - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p[0] - a.x - w * dx, p[1] - a.y - w * dy); };
  const imNamen = (p, r) => belegt.some(k => p[0] + r > k[0] && p[0] - r < k[2] && p[1] + r > k[1] && p[1] - r < k[3]);
  const setze = (roh, typ, r, art, name) => {
    const a = gmAchsen(roh, typ), rand = r + 14, fest = GM_TYPEN.indexOf(typ) > -1;
    const rechts = a.individualisierung > 50, oben = a.inklusivitaet > 50;
    const x0 = L + (fest && rechts ? MX : 0) + rand, x1 = L + (fest && !rechts ? MX : SX) - rand;
    const y0 = (fest && !oben ? MY : 0) + rand, y1 = (fest && oben ? MY : SY) - rand;
    const klemm = (x, y) => [Math.max(x0, Math.min(x1, x)), Math.max(y0, Math.min(y1, y))];
    const start = klemm(L + a.individualisierung / 100 * SX, SY - a.inklusivitaet / 100 * SY);
    const frei = p => !imNamen(p, r + 4) && punkte.every(q => Math.hypot(q.x - p[0], q.y - p[1]) >= (art === 'ziel' ? 96 : q.art === 'wettbewerb' ? 40 : 58)) && (!strecke || abstand(p, strecke) >= r + 14);
    let p = start;
    for (let d = 10; !frei(p) && d <= 260; d += 10) {
      for (let w = 0; w < 16 && !frei(p); w++) { const v = klemm(start[0] + d * Math.cos(w * Math.PI / 8 - Math.PI / 4), start[1] + d * Math.sin(w * Math.PI / 8 - Math.PI / 4)); if (frei(v)) p = v; }
    }
    const neu = { x: p[0], y: p[1], r, art, name };
    punkte.push(neu);
    return neu;
  };
  const firma = setze(gm.achsen, gm.typ, 17, 'firma', kurz(o.firma || (EN ? 'You' : 'Du'), 20));
  const ziel = !unklar && gm.ziel && GM_TYPEN.indexOf(gm.ziel.typ) > -1 ? setze(gm.ziel.achsen, gm.ziel.typ, 17, 'ziel', EN ? 'Target' : 'Ziel') : null;
  if (ziel) strecke = [firma, ziel];
  (Array.isArray(gm.wettbewerber) ? gm.wettbewerber : []).filter(w => w && w.name && GM_TYPEN.indexOf(w.typ) > -1).slice(0, 3)
    .forEach(w => setze(w.achsen, w.typ, 9, 'wettbewerb', kurz(w.name, 20)));

  punkte.forEach(p => belegt.push([p.x - p.r - 4, p.y - p.r - 4, p.x + p.r + 4, p.y + p.r + 4]));
  let pfeil = '';
  if (ziel) {
    const dx = ziel.x - firma.x, dy = ziel.y - firma.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    const ax = firma.x + ux * 25, ay = firma.y + uy * 25, sx = ziel.x - ux * 22, sy = ziel.y - uy * 22, bx = sx - ux * 20, by = sy - uy * 20;
    pfeil = `<line x1="${R(ax)}" y1="${R(ay)}" x2="${R(bx)}" y2="${R(by)}" stroke="${F.signal}" stroke-width="6"/><polygon points="${R(sx)},${R(sy)} ${R(bx - uy * 12)},${R(by + ux * 12)} ${R(bx + uy * 12)},${R(by - ux * 12)}" fill="${F.signal}"/>`;
    for (let i = 24; i < d - 18; i += 8) belegt.push([firma.x + ux * i - 7, firma.y + uy * i - 7, firma.x + ux * i + 7, firma.y + uy * i + 7]);
  }
  const ueber = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]));
  const raus = a => Math.max(0, L + 4 - a[0]) + Math.max(0, a[2] - B + 4) + Math.max(0, 4 - a[1]) + Math.max(0, a[3] - SY + 4);
  /* Beste Stelle: ohne Überdeckung, möglichst nicht auf den Mittellinien, frühere Kandidaten bevorzugt */
  const linien = [[L + MX - 3, 0, L + MX + 3, SY], [L, MY - 3, B, MY + 3]];
  const waehle = kandidaten => {
    let gut = kandidaten[0], tief = Infinity;
    kandidaten.forEach((k, i) => { const w = belegt.reduce((n, b) => n + ueber(k.box, b), 0) * 10 + linien.reduce((n, b) => n + ueber(k.box, b), 0) + raus(k.box) * 2000 + i; if (w < tief) { tief = w; gut = k; } });
    return gut;
  };
  const beste = kandidaten => { const k = waehle(kandidaten); belegt.push(k.box); return k; };
  const kasten = (x, y, b, h, anker) => { const x0 = anker === 'end' ? x - b : anker === 'middle' ? x - b / 2 : x; return { x, y, anker, box: [x0 - 3, y - h * 0.8, x0 + b + 3, y + h * 0.28] }; };
  const schilder = punkte.map(p => {
    const gross = p.art !== 'wettbewerb', fs = gross ? FG : FK, b = Array.from(p.name).length * fs * (gross ? 0.58 : 0.54), ab = p.r + 11, k = [];
    (p.x > L + MX ? [-1, 1] : [1, -1]).forEach(sr => [0, -20, 20, -34, 34].forEach(v => k.push(kasten(p.x + sr * (v ? ab - 5 : ab), p.y + fs * 0.35 + v, b, fs, sr > 0 ? 'start' : 'end'))));
    [-(p.r + 11), p.r + fs + 5].forEach(v => [0, -b / 4, b / 4, -b / 2, b / 2].forEach(h => k.push(kasten(p.x + h, p.y + v, b, fs, 'middle'))));
    return { p, fs, gross, k, wahl: null };
  });
  /* zwei Durchgänge: im zweiten kennt jede Beschriftung alle anderen */
  for (let n = 0; n < 2; n++) schilder.forEach(t => { if (t.wahl) belegt.splice(belegt.indexOf(t.wahl.box), 1); t.wahl = beste(t.k); });
  const namen = schilder.map(({ p, fs, gross, wahl: t }) => `<text x="${R(t.x)}" y="${R(t.y)}" text-anchor="${t.anker}" font-size="${fs}" font-weight="${gross ? 800 : 600}" fill="${F.navy}">${e(p.name)}</text>`).join('');
  const kreise = punkte.map(p => p.art === 'ziel' ? `<circle cx="${R(p.x)}" cy="${R(p.y)}" r="${p.r - 3}" fill="#fff" stroke="${F.signal}" stroke-width="6"/>`
    : `<circle cx="${R(p.x)}" cy="${R(p.y)}" r="${p.r}" fill="${p.art === 'firma' ? (unklar ? '#7a8496' : F.signal) : F.navy}"/>`).join('');
  const achse = (x, y, an, text, fett, dreh) => `<text x="${x}" y="${y}" text-anchor="${an}" font-size="${fett ? 18 : 17}"${fett ? ' font-weight="700"' : ''} fill="${fett ? F.navy : F.grau}"${dreh ? ` transform="rotate(-90 ${x} ${y})"` : ''}>${text}</text>`;
  const alt = unklar ? (EN ? 'Classification not clear' : 'Einordnung nicht eindeutig')
    : `${firma.name}: ${N[gm.typ]}${ziel ? `, ${EN ? 'target' : 'Ziel'}: ${N[gm.ziel.typ]}` : ''}`;
  return `<svg class="sw-gm-svg ${eng ? 'sw-gm-eng' : 'sw-gm-breit'}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${B} ${H}" ${eng ? 'aria-hidden="true"' : `role="img" aria-label="${e((EN ? 'Business model compass. ' : 'Geschäftsmodell-Kompass. ') + alt)}"`} font-family="${GM_SCHRIFT}">${felder}`
    + achse(L + 4, H - 10, 'start', 'Standard') + achse(L + MX, H - 10, 'middle', EN ? 'made to measure →' : 'nach Maß →', true) + achse(B - 4, H - 10, 'end', EN ? 'individual' : 'individuell')
    + achse(24, SY - 4, 'start', EN ? 'single' : 'einzeln', false, true) + achse(24, MY, 'middle', EN ? 'more services →' : 'mehr Leistung →', true, true) + achse(24, 4, 'end', EN ? 'comprehensive' : 'umfassend', false, true)
    + pfeil + kreise + namen + '</svg>';
}

/* Richtung eines Weges auf der Karte, vom heutigen Typ zum Zieltyp */
function gmRichtung(von, nach, sprache) {
  const EN = sprache === 'en', f = t => GM_FELDER.find(x => x[0] === t) || GM_FELDER[2], a = f(von), b = f(nach), dx = b[1] - a[1], dy = a[2] - b[2];
  if (!dx && !dy) return EN ? 'Stay' : 'Bleiben';
  if (dx && dy) return 'Diagonal';
  return dx ? (dx > 0 ? (EN ? 'To the right' : 'Nach rechts') : (EN ? 'To the left' : 'Nach links')) : (dy > 0 ? (EN ? 'Upwards' : 'Nach oben') : (EN ? 'Downwards' : 'Nach unten'));
}

/* Kleine Karte zu einem einzelnen Weg: Pfeil vom heutigen Punkt ins Zielfeld, beim Bleiben ein Ring */
function gmWegSvg(typ, achsen, nach, sprache) {
  const F = GM_FARBE, N = GM_NAMEN[sprache === 'en' ? 'en' : 'de'], S = 300, M = 150, R = v => Math.round(v * 10) / 10;
  const p = gmAchsen(achsen, typ), innen = v => Math.max(16, Math.min(84, v)), z = GM_FELDER.find(f => f[0] === nach), v = GM_FELDER.find(f => f[0] === typ);
  if (!z || !v) return '';
  /* Punkt nicht auf den Feldnamen in den Ecken */
  const mitte = (w, seite) => (seite ? Math.max(62, Math.min(80, w)) : Math.max(20, Math.min(38, w)));
  const x = innen(mitte(p.individualisierung, v[1])) / 100 * S, y = S - innen(mitte(p.inklusivitaet, v[2] === 0)) / 100 * S;
  const zx = z[1] === v[1] ? x : z[1] * M + M / 2, zy = z[2] === v[2] ? y : z[2] * M + M / 2;
  let s = `<svg class="sw-weg-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" aria-hidden="true" font-family="${GM_SCHRIFT}">`;
  GM_FELDER.forEach(([id, sp, ze]) => {
    s += `<rect x="${sp * (M + 2)}" y="${ze * (M + 2)}" width="${M - 2}" height="${M - 2}" fill="${id === nach ? F.mint : id === typ ? F.hier : F.feld}"/>`
      + `<text x="${sp ? S - 11 : 11}" y="${ze ? S - 12 : 24}" text-anchor="${sp ? 'end' : 'start'}" font-size="16" font-weight="${id === nach ? 800 : 600}" fill="${id === nach ? F.navy : F.grau}">${gmEsc(N[id])}</text>`;
  });
  if (typ === nach) s += `<circle cx="${R(x)}" cy="${R(y)}" r="23" fill="none" stroke="${F.signal}" stroke-width="4"/>`;
  else {
    const d = Math.hypot(zx - x, zy - y), ux = (zx - x) / d, uy = (zy - y) / d, bx = zx - ux * 19, by = zy - uy * 19;
    s += `<line x1="${R(x + ux * 17)}" y1="${R(y + uy * 17)}" x2="${R(bx)}" y2="${R(by)}" stroke="${F.signal}" stroke-width="6"/><polygon points="${R(zx)},${R(zy)} ${R(bx - uy * 12)},${R(by + ux * 12)} ${R(bx + uy * 12)},${R(by - ux * 12)}" fill="${F.signal}"/>`;
  }
  return s + `<circle cx="${R(x)}" cy="${R(y)}" r="11" fill="${F.signal}"/></svg>`;
}

export { GM_TYPEN, gmTypName, gmQuelle, gmErklaert, gmRichtung, gmAchsen, gmKompassSvg, gmWegSvg };
