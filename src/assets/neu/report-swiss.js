/* Automatisch erzeugt von build.py aus lib/report-swiss.mjs – nicht von Hand ändern. */
(function () {
'use strict';
const LAIEN_DE = window.AICE_LAIEN || {}, LAIEN_EN = window.AICE_LAIEN_EN || {},
  STATUS_EINFACH_DE = window.AICE_STATUS_EINFACH || {}, STATUS_EINFACH_EN = window.AICE_STATUS_EINFACH_EN || {};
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
function kompassSvg(gm, opt) {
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
function typLabel(typ, sprache) {
  const EN = sprache === 'en';
  const M = EN
    ? { produkt: 'Product', plattform: 'Platform', projekt: 'Project', loesung: 'Solution', unklar: 'Not clear-cut' }
    : { produkt: 'Produkt', plattform: 'Plattform', projekt: 'Projekt', loesung: 'Lösung', unklar: 'Nicht eindeutig' };
  return M[typ] || M.unklar;
}


/* AICE Website-Report im Entwurf „Swiss Poster“: ein Renderer für die Webansicht und die Druckfassung (PDF).
   - swissHtml(daten, opt) liefert den kompletten Bericht als HTML-String, Wurzel <div class="sw">.
     opt: { sprache: 'de'|'en', druck: bool, knoepfe: html-string (nur Web; Knöpfe mit Klasse sw-knopf / sw-knopf-zweit,
     Hinweistext mit sw-hinweis) }.
   - SWISS_CSS enthält alle Stile, vollständig unter .sw gekapselt (inkl. @media print). @page-Regeln setzt die Druckfassung selbst.
   - Reine Funktionen ohne DOM-Zugriff: laufen im Browser (build.py erzeugt daraus src/assets/neu/report-swiss.js
     und report-swiss.css) und im Worker (lib/report-druck.mjs).
   - Alle Texte aus Report und KI werden maskiert: Teile stammen aus fremdem HTML oder aus KI-Antworten.
   - Im Druck sind Klappblöcke normale Absätze, technische Details je Prüfpunkt entfallen (stehen im Technik-Teil). */

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const liste = a => (Array.isArray(a) ? a : []);
const zahlOder = (v, n) => (typeof v === 'number' && isFinite(v) ? v : n);

function swissHtml(daten, opt) {
  opt = opt || {};
  daten = daten || {};
  const EN = (opt.sprache || daten.sprache) === 'en';
  const DRUCK = !!opt.druck;
  const t = (de, en) => (EN ? en : de);
  const LAIEN = (EN ? LAIEN_EN : LAIEN_DE) || {};
  const EINFACH = (EN ? STATUS_EINFACH_EN : STATUS_EINFACH_DE) || {};
  const auf = EN ? '“' : '„', zu = EN ? '”' : '“';

  const check = (liste(daten.checks)[0] || {});
  const r = check.report || {};
  const ki = daten.ki || {};
  const syn = ki.synthese || {};
  const gmSyn = syn.geschaeftsmodell || {};
  const sicht = ki.sichtbarkeit || {};
  const fragen = liste(sicht.fragen);
  const kats = liste(syn.kategorien);
  const domain = r.domain || r.eingabe || check.eingabe || '';
  const beispiel = !!(daten.beispiel || r.art === 'beispiel' || ki.beispiel);
  const testdaten = !beispiel && !!ki.testdaten;
  const teil = r.status === 'teilreport';
  const BASIS = DRUCK ? 1 : 2;

  /* ---------- kleine Bausteine ---------- */
  const BEW = EN ? { gut: 'Good', ausbaufaehig: 'Could be better', fehlt: 'Missing', unklar: 'Not recognisable' }
    : { gut: 'Gut', ausbaufaehig: 'Ausbaufähig', fehlt: 'Fehlt', unklar: 'Nicht erkennbar' };
  const TST = {};
  Object.keys(EINFACH).forEach(k => { TST[k] = EINFACH[k][1]; });
  TST.fehler = t('Nicht prüfbar', 'Not checkable');
  const WIRKUNG = EN ? { hoch: 'High impact', mittel: 'Medium impact', niedrig: 'Smaller impact' }
    : { hoch: 'Hohe Wirkung', mittel: 'Mittlere Wirkung', niedrig: 'Kleinere Wirkung' };
  const q = st => `<i class="sw-q sw-q-${esc(st || 'na')}" aria-hidden="true"></i>`;
  const stat = (st, map) => `<span class="sw-stat">${q(st)}${esc(map[st] || st || t('Unbekannt', 'Unknown'))}</span>`;
  const h = (n, cls, inhalt, attr) => { const lv = Math.min(6, BASIS + n - 1); return `<h${lv} class="${cls}"${attr || ''}>${inhalt}</h${lv}>`; };
  const laie = id => LAIEN[id] || null;
  const laienName = (id, titel) => (laie(id) ? laie(id)[0] : titel);
  const zahl = (a, b) => (b ? `${esc(a)}<small>/${esc(b)}</small>` : '–');
  // Web und PDF zeigen denselben Inhalt: nichts ist eingeklappt
  const klapp = (titel, inhalt, cls) => `<div class="sw-klapp sw-offen ${cls || ''}"><p class="sw-klapp-titel">${titel}</p><div class="sw-klapp-inhalt">${inhalt}</div></div>`;
  function datum(iso, mitZeit) {
    const d = new Date(iso);
    if (!iso || isNaN(d)) return '';
    const o = { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' };
    if (mitZeit) { o.hour = '2-digit'; o.minute = '2-digit'; o.timeZoneName = 'short'; }
    try { return new Intl.DateTimeFormat(EN ? 'en-GB' : 'de-DE', o).format(d); } catch (e) { return d.toISOString().slice(0, mitZeit ? 16 : 10).replace('T', ' '); }
  }
  function domainSplit(d) {
    if (!d) return esc(t('Deine Website', 'Your website'));
    const j = d.lastIndexOf('.');
    return j <= 0 ? esc(d) : esc(d.slice(0, j)) + '<span>' + esc(d.slice(j)) + '</span>';
  }
  function host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } }
  const link = (url, text) => (/^https?:\/\//i.test(url || '')
    ? `<a href="${esc(url)}"${DRUCK ? '' : ' target="_blank" rel="noopener noreferrer nofollow"'}>${esc(text || url)}</a>` : esc(text || url));
  const bereichName = id => { const k = kats.find(x => x && x.id === id); return k ? k.titel : ''; };

  /* ---------- Kennzahlen ---------- */
  const befundNach = {};
  let techErf = 0, techGep = 0;
  liste(r.kategorien).forEach(k => {
    techErf += zahlOder(k.erfuellt, 0); techGep += zahlOder(k.geprueft, 0);
    liste(k.befunde).forEach(b => { if (b && b.id) befundNach[b.id] = b; });
  });
  let gutSum = 0, bewSum = 0;
  kats.forEach(k => { gutSum += zahlOder(k.gut, 0); bewSum += zahlOder(k.bewertet, 0); });
  const getestet = fragen.length ? fragen.filter(f => f && (f.genannt === true || f.genannt === false)).length : zahlOder(sicht.getestet, 0);
  const genannt = fragen.length ? fragen.filter(f => f && f.genannt === true).length : zahlOder(sicht.genannt, 0);
  const marke = beispiel ? t('Beispielreport / kein Live-Check. Erfundene Beispieldaten.', 'Sample report / not a live check. Invented sample data.')
    : (testdaten ? t('Lokale Testdaten · keine echte KI-Analyse', 'Local test data · not a real AI analysis') : '');
  const kiHinweis = t('Erstellt mit KI und Websuche. Eine Einschätzung, bitte prüfen.', 'Created with AI and web search. An assessment, please check.');

  const pr0 = ki.profil || {};
  const kl = pr0.klassifikation || {}, em = pr0.erloesmodell || {}, mk = pr0.markt || {};
  const ROLLE = EN ? { haupt: 'Main source', neben: 'Secondary', potenzial: 'Untapped' } : { haupt: 'Hauptquelle', neben: 'Nebenquelle', potenzial: 'Ungenutzt' };
  const NUTZ = EN ? { ja: 'You do this', teilweise: 'Partly', nein: 'Not yet', unklar: 'Unclear' } : { ja: 'Machst du schon', teilweise: 'Teilweise', nein: 'Noch nicht', unklar: 'Unklar' };
  const NUTZ_Q = { ja: 'gut', teilweise: 'ausbaufaehig', nein: 'fehlt', unklar: 'unklar' };
  const VGL = EN ? { besser: 'Better', gleich: 'On par', schlechter: 'Below', unbekannt: 'No data' } : { besser: 'Besser', gleich: 'Gleichauf', schlechter: 'Darunter', unbekannt: 'Keine Daten' };
  const VGL_Q = { besser: 'gut', gleich: 'gut', schlechter: 'fehlt', unbekannt: 'unklar' };
  const RICHTUNG = EN
    ? { horizontal: ['Horizontal', 'Related offers at the same level'], vertikal_vor: ['Vertical: forwards', 'Closer to your end customers'], vertikal_rueck: ['Vertical: backwards', 'Take over an upstream stage'], neuer_markt: ['New markets', 'New target groups, regions, B2B'], diversifikation: ['Diversification', 'Something new for someone new'] }
    : { horizontal: ['Horizontal', 'Verwandtes Angebot auf derselben Stufe'], vertikal_vor: ['Vertikal: vorwärts', 'Näher an deine Endkundschaft'], vertikal_rueck: ['Vertikal: rückwärts', 'Eine Vorstufe selbst übernehmen'], neuer_markt: ['Neue Märkte', 'Neue Zielgruppen, Regionen, B2B'], diversifikation: ['Diversifikation', 'Neues Angebot für neue Kundschaft'] };
  const HERK = EN ? { benchmark: 'Industry figure', website: 'From your site', annahme: 'Assumption' } : { benchmark: 'Branchenwert', website: 'Von deiner Seite', annahme: 'Annahme' };
  const AUFWAND = EN ? { hoch: 'high', mittel: 'medium', niedrig: 'low' } : { hoch: 'hoch', mittel: 'mittel', niedrig: 'niedrig' };
  const chip = x => (x ? `<li>${esc(x)}</li>` : '');

  const teile = [];
  const anh = []; /* Details, die weder im Web noch im PDF erscheinen (beide Fassungen haben denselben Inhalt) */

  /* ---------- Leiste mit Knöpfen (nur Web) ---------- */
  if (!DRUCK && opt.knoepfe) {
    teile.push(`<div class="sw-leiste"><p class="sw-leiste-marke">AICE <span>Advanced Business Screening</span></p><div class="sw-knoepfe">${opt.knoepfe}</div></div>`);
  }

  /* ---------- 1 Cover ---------- */
  teile.push(`<section class="sw-plakat sw-navy sw-cover" aria-labelledby="sw-cover-h">
  <div class="sw-raster">
    ${marke ? `<p class="sw-s-voll sw-band"><span aria-hidden="true">◆</span> ${esc(marke)}</p>` : ''}
    <p class="sw-s-voll sw-marke-klein">Advanced Business Screening${teil ? ` · ${t('Teilreport', 'Partial report')}` : ''}</p>
    ${h(1, 'sw-s-voll sw-cover-domain sw-domain', domainSplit(domain), ' id="sw-cover-h" tabindex="-1"')}
  </div>
  <div class="sw-raster">
    ${syn.titel ? `<p class="sw-s-links sw-cover-titel">${esc(syn.titel)}</p>` : ''}
    ${syn.kurzbefund || r.kurzbefund ? `<p class="${syn.titel ? 'sw-s-rechts' : 'sw-s-voll'} sw-lead sw-ruhig sw-unten">${esc(syn.kurzbefund || r.kurzbefund)}</p>` : ''}
    <div class="sw-s-voll sw-cover-fuss"><span>${datum(r.erstellt || ki.erstellt) ? t('Erstellt am ', 'Created on ') + esc(datum(r.erstellt || ki.erstellt)) : ''}</span><span>${t('Technischer Check und KI-Analyse von AICE', 'Technical check and AI analysis by AICE')}</span>${beispiel || testdaten ? '' : `<span>${esc(kiHinweis)}</span>`}</div>
  </div>
</section>`);

  /* ---------- 1a Die 3 wichtigsten Maßnahmen, dazu der persönliche Text von AICE ---------- */
  const alleSchritte = liste(syn.naechste_schritte).filter(x => x && x.titel);
  const top3 = alleSchritte.slice(0, 3);
  const persoenlich = String(opt.einschaetzung || '').trim();
  if (top3.length) {
    teile.push(`<section class="sw-plakat sw-mint sw-top3" aria-labelledby="sw-t3-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Das Wichtigste zuerst', 'Most important first')}</p>${h(2, 'sw-titel sw-abstand', top3.length === 3 ? t('Deine 3 wichtigsten Maßnahmen', 'Your 3 most important actions') : t('Deine wichtigsten Maßnahmen', 'Your most important actions'), ' id="sw-t3-h"')}</div>
  </div>
  <ol class="sw-t3">${top3.map((x, i) => `<li><span class="sw-t3-nr" aria-hidden="true">${i + 1}</span><div class="sw-t3-text">${h(3, 'sw-h3', esc(x.titel))}<p>${esc(x.text)}</p></div>
    <div class="sw-t3-los">${x.erster_schritt ? `<p><b>${t('Erster Schritt', 'First step')}</b>${esc(x.erster_schritt)}</p>` : ''}<p class="sw-t3-meta"><span>${esc(WIRKUNG[x.wirkung] || '')}</span>${x.aufwand ? `<span>${t('Aufwand', 'Effort')}: ${esc({ hoch: t('hoch', 'high'), mittel: t('mittel', 'medium'), niedrig: t('niedrig', 'low') }[x.aufwand])}</span>` : ''}</p></div></li>`).join('')}</ol>
  ${persoenlich ? `<div class="sw-persoenlich">${h(3, 'sw-h-klein', t('Persönliche Einschätzung von AICE', 'Personal assessment by AICE'))}${persoenlich.split(/\n+/).filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('')}</div>` : ''}
</section>`);
  }

  /* ---------- 1b Dein Business: Einordnung, Erlösmodell ---------- */
  const eq = liste(em.quellen).filter(x => x && x.quelle);
  const klChips = [kl.sektor, kl.branche, kl.segment, kl.wz_code ? `${kl.wz_code}${kl.wz_titel ? ' · ' + kl.wz_titel : ''}` : '', kl.kundentyp, kl.markt].filter(Boolean);
  if (klChips.length || em.beschreibung || eq.length) {
    const sortiert = ['haupt', 'neben', 'potenzial'].flatMap(r0 => eq.filter(x => x.rolle === r0));
    anh.push(`<section class="sw-plakat sw-business" aria-labelledby="sw-bus-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Dein Business', 'Your business')}</p>${h(2, 'sw-titel-m sw-abstand', t('Was du genau machst', 'What exactly you do'), ' id="sw-bus-h"')}
      ${klChips.length ? `<ul class="sw-chips" aria-label="${t('Einordnung', 'Classification')}">${klChips.map(chip).join('')}</ul>` : ''}</div>
    <div class="sw-s-rechts sw-unten">${em.beschreibung || pr0.kurzbeschreibung ? `<p class="sw-lead">${esc(em.beschreibung || pr0.kurzbeschreibung)}</p>` : ''}${em.wertschoepfung ? `<p class="sw-text sw-ruhig sw-oben-s"><b>${t('Stufe in der Wertschöpfung', 'Position in the value chain')}:</b> ${esc(em.wertschoepfung)}</p>` : ''}</div>
  </div>
  ${sortiert.length ? `${h(3, 'sw-titel-s', t('Womit du Geld verdienst', 'How you make money'))}<ul class="sw-erloese">${sortiert.map(x => `<li class="sw-erloes sw-erloes-${esc(x.rolle)}"><p class="sw-erloes-rolle">${esc(ROLLE[x.rolle] || x.rolle)}${x.art ? ` · ${esc(x.art)}` : ''}</p><p class="sw-erloes-name">${esc(x.quelle)}</p>${x.beleg ? `<p class="sw-erloes-beleg">${esc(x.beleg)}</p>` : ''}</li>`).join('')}</ul>` : ''}
  ${liste(em.kundensegmente).length || liste(em.kanaele).length ? `<div class="sw-raster sw-oben-s">${liste(em.kundensegmente).length ? `<div class="sw-s-halb">${h(3, 'sw-h-klein', t('Kundensegmente', 'Customer segments'))}<ul class="sw-liste-punkte">${liste(em.kundensegmente).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}${liste(em.kanaele).length ? `<div class="sw-s-halb">${h(3, 'sw-h-klein', t('Vertriebskanäle', 'Sales channels'))}<ul class="sw-liste-punkte">${liste(em.kanaele).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}</div>` : ''}
</section>`);
  }

  /* ---------- 2 Drei Zahlen ---------- */
  const inBereichen = kats.length === 1 ? t('in einem Bereich', 'in one area') : t(`in ${kats.length} Bereichen`, `in ${kats.length} areas`);
  const sichtText = !getestet ? t('Die Kundenfragen konnten nicht getestet werden.', 'The customer questions could not be tested.')
    : (genannt === getestet ? t('Du wurdest in jeder Antwort genannt.', 'You were mentioned in every answer.')
      : (genannt ? t(`Bei ${getestet - genannt} von ${getestet} Fragen kamst du nicht vor.`, `You did not come up in ${getestet - genannt} of ${getestet} questions.`)
        : t('In keiner Antwort kamst du vor.', 'You did not come up in any answer.')));
  if (!(syn.umsatz_schaetzung && (syn.umsatz_schaetzung.von || syn.umsatz_schaetzung.bis))) teile.push(`<section class="sw-plakat sw-zahlen" aria-labelledby="sw-zahlen-h">${h(2, 'sw-vh', t('Auf einen Blick', 'At a glance'), ' id="sw-zahlen-h"')}
  <div class="sw-zahlen-raster">
    <div class="sw-zahl sw-zahl-mint"><p class="sw-ziffer">${zahl(techErf, techGep)}</p><p class="sw-zahl-text">${t('Technische Grundlagen erfüllt', 'Technical basics met')}<span>${esc(r.kurzbefund || '')}</span></p></div>
    <div class="sw-zahl sw-zahl-weiss"><p class="sw-ziffer">${zahl(gutSum, bewSum)}</p><p class="sw-zahl-text">${t(`Prüfpunkte ${inBereichen} gut`, `Checkpoints rated good ${inBereichen}`)}<span>${!bewSum ? t('Die KI konnte keine Punkte bewerten.', 'The AI could not rate any points.') : (gutSum === bewSum ? t('Alle bewerteten Punkte sind gut.', 'All rated points are good.') : t('Der Rest ist ausbaufähig, fehlt oder ist nicht erkennbar.', 'The rest could be better, is missing or is not recognisable.'))}</span></p></div>
    <div class="sw-zahl sw-zahl-navy"><p class="sw-ziffer ${genannt ? 'sw-ziffer-mint' : 'sw-ziffer-signal'}">${zahl(genannt, getestet)}</p><p class="sw-zahl-text">${t('KI-Antworten, in denen du vorkommst', 'AI answers that mention you')}<span>${esc(sichtText)}</span></p></div>
  </div>
</section>`);

  /* ---------- 3 Stärken und Bremsen ---------- */
  const staerken = liste(syn.staerken), bremsen = liste(syn.bremsen);
  const listeGross = (arr, st) => `<ul class="sw-liste-gross">${arr.map(x => `<li>${q(st)}<span>${esc(x)}</span></li>`).join('')}</ul>`;
  if (staerken.length || bremsen.length) {
    teile.push(`<section class="sw-zwei" aria-labelledby="sw-sb-h">${h(2, 'sw-vh', t('Stärken und Bremsen', 'Strengths and brakes'), ' id="sw-sb-h"')}
    <div class="sw-mint"><div class="sw-kopf-zahl">${h(3, 'sw-titel', t('Was trägt', 'What works'))}<p class="sw-ziffer" aria-hidden="true">${staerken.length}</p></div>${staerken.length ? listeGross(staerken, 'gut') : `<p>${t('Keine genannt.', 'None named.')}</p>`}</div>
    <div class="sw-navy"><div class="sw-kopf-zahl">${h(3, 'sw-titel', t('Was bremst', 'What holds you back'))}<p class="sw-ziffer sw-ziffer-mint" aria-hidden="true">${bremsen.length}</p></div>${bremsen.length ? listeGross(bremsen, 'ausbaufaehig') : `<p>${t('Keine genannt.', 'None named.')}</p>`}</div>
  </section>`);
  }

  /* ---------- 3a Umsatz und Verkäufe (Schätzung) ---------- */
  const us = syn.umsatz_schaetzung;
  const bvAlle = liste(syn.benchmark_vergleich);
  if (us && (us.von || us.bis)) {
    const SICH = { hoch: [3, t('Hohe Sicherheit', 'High confidence')], mittel: [2, t('Mittlere Sicherheit', 'Medium confidence')], niedrig: [1, t('Grobe Schätzung', 'Rough estimate')] };
    const UH = { quelle: t('Quelle', 'Source'), website: t('Von deiner Seite', 'From your site'), benchmark: t('Branchenwert', 'Industry figure'), annahme: t('Annahme', 'Assumption') };
    const si = SICH[us.sicherheit] || SICH.niedrig;
    const spanne = us.von && us.bis ? `${esc(us.von)}<i>–</i>${esc(us.bis)}` : esc(us.von || us.bis);
    const kpis = bvAlle.filter(b => b && b.kennzahl && b.branchenwert).slice(0, 4);
    teile.push(`<section class="sw-plakat sw-stein sw-umsatz" aria-labelledby="sw-us-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Umsatz und Verkäufe · Schätzung', 'Revenue and sales · estimate')}</p>${h(2, 'sw-titel-m sw-abstand', t('Was du wahrscheinlich umsetzt', 'What you probably turn over'), ' id="sw-us-h"')}
      ${us.einordnung ? `<p class="sw-text sw-us-text">${esc(us.einordnung)}</p>` : ''}</div>
    <div class="sw-s-rechts sw-unten">
      <p class="sw-us-spanne">${spanne}</p><p class="sw-us-zeit">${esc(us.zeitraum || t('pro Jahr', 'per year'))}</p>
      ${us.bestellungen ? `<p class="sw-us-best"><b>≈ ${esc(us.bestellungen)}</b> ${t('Bestellungen oder Aufträge', 'orders or jobs')}</p>` : ''}
      <p class="sw-us-sicher"><span class="sw-us-sig" aria-hidden="true">${[1, 2, 3].map(b => `<i class="${b <= si[0] ? 'an' : ''}"></i>`).join('')}</span>${esc(si[1])}</p>
    </div>
  </div>
  ${us.rechnung ? `<p class="sw-us-rechnung">${esc(us.rechnung)}</p>` : ''}
  ${liste(us.annahmen).length ? `<dl class="sw-sz-annahmen sw-us-annahmen">${liste(us.annahmen).map(a => `<div><dt>${esc(a.groesse)}</dt><dd>${esc(a.wert)}<span class="sw-us-h sw-us-h-${esc(a.herkunft)}">${a.quelle_url ? link(a.quelle_url, UH[a.herkunft] || a.herkunft) : esc(UH[a.herkunft] || a.herkunft)}</span></dd></div>`).join('')}</dl>` : ''}
  ${kpis.length ? `${h(3, 'sw-titel-s sw-oben', t('Kennzahlen, die deine Verkäufe bestimmen', 'Key figures that drive your sales'))}<ul class="sw-uk">${kpis.map(b => `<li><p class="sw-uk-n">${esc(b.kennzahl)}</p><p class="sw-uk-w"><span><small>${t('Du', 'You')}</small>${b.du ? esc(b.du) : '–'}</span><span><small>${t('Branche', 'Industry')}</small>${esc(b.branchenwert)}</span></p></li>`).join('')}</ul>` : ''}
  <p class="sw-klein sw-sz-hinweis">${esc(us.methode ? us.methode + ' ' : '')}${t('Eine Schätzung aus öffentlichen Signalen, keine Kenntnis deiner echten Zahlen. Mit deinen Zahlen aus Shop oder Buchhaltung wird es genau.', 'An estimate from public signals, without knowing your real figures. With your numbers from the shop or accounting it becomes exact.')}</p>
</section>`);
  }

  /* ---------- 3b Markt, Branche, Benchmarks ---------- */
  const bm = liste(pr0.benchmarks).filter(b => b && b.kennzahl && b.wert);
  const bv = liste(syn.benchmark_vergleich);
  const trends = liste(mk.trends).filter(x => x && x.trend);
  const br = syn.branche || {};
  if (bm.length || trends.length || mk.einordnung || br.einordnung) {
    const zuVgl = name => bv.find(x => x && String(x.kennzahl).toLowerCase() === String(name).toLowerCase()) || null;
    const zeilen = bm.map(b => {
      const v0 = zuVgl(b.kennzahl);
      return `<tr><th scope="row">${esc(b.kennzahl)}${b.bezug ? `<span class="sw-beleg">${esc(b.bezug)}</span>` : ''}</th><td class="sw-bm-wert">${esc(b.wert)}</td><td>${v0 && v0.du ? `<b class="sw-bm-du">${esc(v0.du)}</b>` : ''}${v0 ? `<span class="sw-stat">${q(VGL_Q[v0.status] || 'unklar')}${esc(VGL[v0.status] || VGL.unbekannt)}</span>${v0.einordnung ? `<span class="sw-bm-text">${esc(v0.einordnung)}</span>` : ''}` : `<span class="sw-ruhig">–</span>`}</td><td class="sw-bm-quelle">${link(b.quelle_url, b.quelle_name || host(b.quelle_url))}</td></tr>`;
    }).join('');
    anh.push(`<section class="sw-plakat sw-stein sw-markt" aria-labelledby="sw-markt-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Markt und Branche', 'Market and industry')}${kl.branche ? ` · ${esc(kl.branche)}` : ''}</p>${h(2, 'sw-titel-m sw-abstand', t('Wo deine Branche steht', 'Where your industry stands'), ' id="sw-markt-h"')}</div>
    <div class="sw-s-rechts sw-unten sw-text">${mk.einordnung ? `<p>${esc(mk.einordnung)}</p>` : ''}${br.einordnung ? `<p class="sw-oben-s"><b>${t('Was in deiner Branche entscheidet', 'What decides success in your industry')}:</b> ${esc(br.einordnung)}</p>` : ''}</div>
  </div>
  ${zeilen ? `${h(3, 'sw-titel-s', t('Kennzahlen der Branche', 'Industry key figures'))}<div class="sw-tabelle-wrap" role="region" tabindex="0" aria-label="${t('Branchen-Kennzahlen', 'Industry key figures')}"><table class="sw-tech-tabelle sw-bm"><thead><tr><th scope="col">${t('Kennzahl', 'Key figure')}</th><th scope="col">${t('Branche', 'Industry')}</th><th scope="col">${t('Du', 'You')}</th><th scope="col">${t('Quelle', 'Source')}</th></tr></thead><tbody>${zeilen}</tbody></table></div>
  <p class="sw-ruhig sw-klein">${t('Branchenwerte stammen aus den verlinkten Quellen und gelten für die angegebene Region und das Jahr. Werte mit ≈ sind Schätzungen aus öffentlichen Signalen; deine echten Zahlen kennen wir nicht.', 'Industry values come from the linked sources and apply to the region and year stated. Values with ≈ are estimates from public signals; we do not know your real figures.')}</p>` : ''}
  ${trends.length ? `${h(3, 'sw-titel-s sw-oben', t('Trends', 'Trends'))}<ul class="sw-liste-punkte">${trends.map(x => `<li>${esc(x.trend)}${x.quelle_url ? ` <span class="sw-ruhig">(${link(x.quelle_url, host(x.quelle_url))})</span>` : ''}</li>`).join('')}</ul>` : ''}
</section>`);
  }

  /* ---------- 4 KI-Sichtbarkeit ---------- */
  if (fragen.length) {
    const mitAntwort = fragen.some(f => f && typeof f.antwort === 'string' && f.antwort.trim());
    const fragenHtml = fragen.map((f, i) => {
      f = f || {};
      const andere = liste(f.stattdessen).filter(a => a && (a.name || a.domain));
      const block = f.genannt === true ? `<span class="sw-block sw-block-gut">${t('Genannt', 'Mentioned')}${f.platz ? t(' auf Platz ', ' at rank ') + esc(f.platz) : ''}</span>`
        : (f.genannt === false ? `<span class="sw-block sw-block-fehlt">${t('Nicht genannt', 'Not mentioned')}</span>`
          : `<span class="sw-block sw-block-unklar">${t('Nicht getestet', 'Not tested')}</span>`);
      const namen = andere.length ? `<div><p class="sw-unterzeile">${f.genannt === true ? t('Außerdem genannt', 'Also mentioned') : t('Stattdessen genannt', 'Mentioned instead')}</p><ul class="sw-namen">${andere.map(a => `<li class="sw-name">${esc(a.name || a.domain)}</li>`).join('')}</ul></div>` : '';
      const antwort = typeof f.antwort === 'string' && f.antwort.trim() ? klapp(t('Die genaue Antwort der KI', 'The exact AI answer'), `<div class="sw-antwort">${esc(f.antwort.trim())}</div>`) : '';
      return `<li class="sw-frage"><div class="sw-frage-kopf"><p class="sw-frage-nr">${t('Frage', 'Question')} ${i + 1}</p>${h(3, 'sw-frage-text', auf + esc(f.frage) + zu)}<div class="sw-frage-status">${block}</div>${namen}</div>${antwort}</li>`;
    }).join('');
    const n = fragen.length;
    const lead = t(`Wir haben ${n} typische Kundenfrage${n === 1 ? '' : 'n'} an eine KI mit Websuche gestellt, ohne deine Seite zu erwähnen. `, `We asked an AI with web search ${n} typical customer question${n === 1 ? '' : 's'} without mentioning your site. `) +
      (!getestet ? t('Getestet werden konnte keine davon.', 'None of them could be tested.')
        : (genannt ? t(`Genannt wurdest du in ${genannt} von ${getestet} Antworten.`, `You were mentioned in ${genannt} of ${getestet} answers.`) : t('In keiner Antwort kamst du vor.', 'You did not come up in any answer.')));
    teile.push(`<section class="sw-plakat sw-navy sw-umbruch" aria-labelledby="sw-ki-h">
  <div class="sw-raster sw-ki-kopf sw-kopf">
    <div class="sw-s-links"><p class="sw-ziffer ${genannt ? 'sw-ziffer-mint' : 'sw-ziffer-signal'}" aria-hidden="true">${zahl(genannt, getestet)}</p></div>
    <div class="sw-s-rechts sw-unten"><p class="sw-marke-klein">${t('KI-Sichtbarkeit', 'AI visibility')}</p>
      ${h(2, 'sw-titel-m sw-abstand', t('Was KI-Assistenten deinen Kunden sagen', 'What AI assistants tell your customers'), ' id="sw-ki-h"')}
      <p class="sw-lead sw-ruhig">${esc(lead)}</p></div>
  </div>
  <ul class="sw-fragen${mitAntwort ? ' sw-fragen-lang' : ''}">${fragenHtml}</ul>
</section>`);

    /* Rangliste der Nennungen */
    const zaehl = {}, reihe = [];
    fragen.forEach((f, fi) => {
      liste(f && f.stattdessen).forEach((a, pos) => {
        if (!a || !(a.name || a.domain)) return;
        const key = String(a.domain || a.name).toLowerCase().replace(/^www\./, '');
        if (!zaehl[key]) { zaehl[key] = { name: a.name || a.domain, domain: a.domain || '', n: 0, fragen: [], pos: 0, erst: reihe.length }; reihe.push(zaehl[key]); }
        if (zaehl[key].fragen.indexOf(fi + 1) < 0) { zaehl[key].n++; zaehl[key].fragen.push(fi + 1); zaehl[key].pos += pos; }
      });
    });
    if (reihe.length) {
      reihe.sort((a, b) => b.n - a.n || (a.pos / a.n) - (b.pos / b.n) || a.erst - b.erst);
      const maxN = Math.max(genannt, reihe[0].n, 1);
      const balken = n2 => `<td class="sw-r-balken"><div class="sw-balken" style="width:${Math.round(n2 / maxN * 100)}%"></div></td>`;
      const zeilen = `<tr class="sw-r-du"><td class="sw-r-zahl">${genannt}</td><td><span class="sw-r-name">${t('Du', 'You')}</span></td><td class="sw-r-domain">${esc(domain)}</td><td class="sw-r-frage">${!getestet ? t('nicht getestet', 'not tested') : (genannt ? t(`${genannt} von ${getestet}`, `${genannt} of ${getestet}`) : t('keine', 'none'))}</td>${balken(genannt)}</tr>` +
        reihe.map(x => `<tr><td class="sw-r-zahl">${x.n}</td><td><span class="sw-r-name">${esc(x.name)}</span></td><td class="sw-r-domain">${esc(x.domain)}</td><td class="sw-r-frage">${t('Frage', x.fragen.length === 1 ? 'Question' : 'Questions')} ${x.fragen.join(', ')}</td>${balken(x.n)}</tr>`).join('');
      teile.push(`<section class="sw-plakat sw-rang-plakat" aria-labelledby="sw-rang-h">
  <div class="sw-raster">
    <div class="sw-s-schmal"><p class="sw-marke-klein">${t('Rangliste', 'Ranking')}</p>${h(2, 'sw-titel-m sw-abstand', genannt ? t('Wen die KI nennt', 'Who the AI names') : t('Wen die KI statt dir nennt', 'Who the AI names instead of you'), ' id="sw-rang-h"')}
      <p class="sw-ruhig sw-klein">${t(`Sortiert nach der Zahl der Antworten, in denen der Name fiel. Bei Gleichstand zählt, wie früh er genannt wurde.`, `Sorted by the number of answers that named them. On a tie, what counts is how early the name came up.`)}</p></div>
    <div class="sw-s-breit"><table class="sw-rang"><thead><tr><th scope="col">${t('Nennungen', 'Mentions')}</th><th scope="col">${t('Anbieter', 'Provider')}</th><th scope="col" class="sw-r-domain">${t('Website', 'Website')}</th><th scope="col">${t('In', 'In')}</th><th scope="col" class="sw-r-balken"><span class="sw-vh">${t('Anteil', 'Share')}</span></th></tr></thead><tbody>${zeilen}</tbody></table></div>
  </div>
</section>`);
    }
  }

  /* ---------- 5 Bereiche: Übersicht ---------- */
  const bewertete = ['gut', 'ausbaufaehig', 'fehlt', 'unklar'];
  const quadrate = k => `<span class="sw-quadrate" aria-hidden="true">${liste(k.punkte).map(p => q(p && p.bewertung)).join('')}</span>`;
  const quadratText = k => { const z = {}; liste(k.punkte).forEach(p => { if (p) z[p.bewertung] = (z[p.bewertung] || 0) + 1; }); return bewertete.filter(b => z[b]).map(b => `${z[b]} ${BEW[b]}`).join(', '); };
  if (kats.length) {
    teile.push(`<section class="sw-plakat sw-stein sw-ueberblick" aria-labelledby="sw-ueb-h">
  <div class="sw-raster">
    <div class="sw-s-schmal"><p class="sw-marke-klein">${kats.length === 5 ? t('Fünf Bereiche', 'Five areas') : t('Bereiche', 'Areas')}</p>${h(2, 'sw-titel-m sw-abstand', t('Wo du stehst', 'Where you stand'), ' id="sw-ueb-h"')}
      <p class="sw-legende">${bewertete.map(k => `<span>${q(k)}${BEW[k]}</span>`).join('')}</p></div>
    <div class="sw-s-breit"><table class="sw-uebersicht"><thead><tr><th scope="col">${t('Bereich', 'Area')}</th><th scope="col" class="sw-u-quadrate">${t('Prüfpunkte', 'Checkpoints')}</th><th scope="col" class="sw-u-zahl-kopf">${t('Gut', 'Good')}</th></tr></thead><tbody>${kats.map(k => `<tr><th scope="row" class="sw-u-titel">${esc(k.titel || k.id)}${k.stand ? `<span class="sw-u-stand">${esc(k.stand)}</span>` : ''}</th><td class="sw-u-quadrate">${quadrate(k)}<span class="sw-vh">${esc(quadratText(k))}</span></td><td class="sw-u-zahl">${zahl(k.gut, k.bewertet)}</td></tr>`).join('')}</tbody></table></div>
  </div>
</section>`);
  }

  /* ---------- 5b Geschäftsmodell-Kompass ---------- */
  if (gmSyn.typ) {
    const z = gmSyn.ziel || null;
    teile.push(`<section class="sw-plakat sw-stein sw-gmk-plakat" aria-labelledby="sw-gmk-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Geschäftsmodell', 'Business model')}</p>${h(2, 'sw-titel-m sw-abstand', t('Wo dein Geschäftsmodell steht', 'Where your business model sits'), ' id="sw-gmk-h"')}</div>
    ${gmSyn.einordnung ? `<p class="sw-s-rechts sw-unten sw-ruhig">${esc(gmSyn.einordnung)}</p>` : ''}
  </div>
  <div class="sw-gmk">
    <div class="sw-gmk-bild">${kompassSvg({ ...gmSyn, firma: domain }, { sprache: EN ? 'en' : 'de' })}</div>
    <div class="sw-gmk-text">
      <p class="sw-marke-klein">${t('Einordnung', 'Classification')}</p>
      <p class="sw-gmk-typ">${esc(typLabel(gmSyn.typ, EN ? 'en' : 'de'))}</p>
      ${gmSyn.begruendung ? `<p class="sw-text">${esc(gmSyn.begruendung)}</p>` : ''}
      ${(z && (z.begruendung || z.frontend || z.backend || z.monetarisierung)) ? `<p class="sw-marke-klein sw-gmk-abstand">${t('Richtung', 'Direction')}</p>
      <p class="sw-gmk-typ">${t('Ziel', 'Target')}: ${esc(typLabel(z.typ, EN ? 'en' : 'de'))}</p>
      ${z.begruendung ? `<p class="sw-text">${esc(z.begruendung)}</p>` : ''}
      ${(z.frontend || z.backend || z.monetarisierung) ? `<dl class="sw-gmk-richtung">
        ${z.frontend ? `<div><dt>${t('Front-end', 'Front end')}</dt><dd>${esc(z.frontend)}</dd></div>` : ''}
        ${z.backend ? `<div><dt>${t('Back-end', 'Back end')}</dt><dd>${esc(z.backend)}</dd></div>` : ''}
        ${z.monetarisierung ? `<div><dt>${t('Monetarisierung', 'Monetisation')}</dt><dd>${esc(z.monetarisierung)}</dd></div>` : ''}
      </dl>` : ''}` : ''}
      <p class="sw-klein sw-ruhig sw-gmk-quelle">${t('Einordnung nach Linz/Müller-Stewens/Zimmermann (2020), Radical Business Model Transformation', 'Classification after Linz, Müller-Stewens and Zimmermann (2020), Radical Business Model Transformation')}</p>
    </div>
  </div>
</section>`);
  }

  /* ---------- 6 Bereiche einzeln ---------- */
  kats.forEach(k => {
    const punkte = liste(k.punkte).map(p => {
      p = p || {};
      const tech = liste(p.technik).map(id => befundNach[id]).filter(Boolean);
      const techHtml = tech.length ? `<div class="sw-punkt-technik">${klapp(t('Technische Details', 'Technical details') + ` (${tech.length})`, tech.map(b =>
        `<div class="sw-befund-zeile">${q(b.status)}<div><b>${esc(laienName(b.id, b.titel))}: ${esc(TST[b.status] || b.status)}</b>${esc(b.beobachtung)}</div></div>`).join(''))}</div>` : '';
      return `<li class="sw-punkt">
        <div class="sw-punkt-kopf">${h(3, 'sw-punkt-titel', esc(p.titel))}${stat(p.bewertung, BEW)}</div>
        ${p.befund ? `<div class="sw-punkt-spalte"><p class="sw-spalte-titel">${t('Was wir gesehen haben', 'What we saw')}</p><p>${esc(p.befund)}</p></div>` : ''}
        ${p.verbesserung ? `<div class="sw-punkt-spalte sw-punkt-besser"><p class="sw-spalte-titel">${t('So wird es besser', 'How to improve it')}</p><p>${esc(p.verbesserung)}</p></div>` : ''}
        ${techHtml}</li>`;
    }).join('');
    const ausbau = liste(k.ausbau);
    const ausbauHtml = ausbau.length ? `<div class="sw-ausbau-block">${klapp(t('Ideen für den Ausbau', 'Ideas to build on') + ` (${ausbau.length})`, `<ul class="sw-ausbau">${ausbau.map(a => `<li><p class="sw-ausbau-titel">${esc(a.titel)}${a.wirkung ? ` <span class="sw-tag${a.wirkung === 'hoch' ? ' sw-tag-hoch' : ''}">${esc(WIRKUNG[a.wirkung] || a.wirkung)}</span>` : ''}</p><div class="sw-ausbau-text">${a.warum ? `<p>${esc(a.warum)}</p>` : ''}${a.erster_schritt ? `<p><b>${t('Erster Schritt', 'First step')}:</b> ${esc(a.erster_schritt)}</p>` : ''}</div></li>`).join('')}</ul>`)}</div>` : '';
    anh.push(`<section class="sw-plakat sw-bereich" id="sw-b-${esc(k.id)}" aria-labelledby="sw-bh-${esc(k.id)}">
  <div class="sw-raster sw-bereich-kopf sw-kopf">
    <div class="sw-s-links"><p class="sw-ziffer" aria-hidden="true">${zahl(k.gut, k.bewertet)}</p></div>
    <div class="sw-s-rechts"><p class="sw-marke-klein">${t('Bereich', 'Area')}${k.bewertet ? ` · ${t(`${esc(k.gut)} von ${esc(k.bewertet)} gut`, `${esc(k.gut)} of ${esc(k.bewertet)} good`)}` : ''}</p>${h(2, 'sw-titel-m sw-abstand', esc(k.titel || k.id), ` id="sw-bh-${esc(k.id)}"`)}
      ${quadrate(k)}${k.stand ? `<p class="sw-stand">${esc(k.stand)}</p>` : ''}</div>
  </div>
  ${punkte ? `<ul class="sw-punkte">${punkte}</ul>` : ''}${ausbauHtml}
</section>`);
  });

  /* ---------- 6b Branchen-Prüfpunkte ---------- */
  const bp = liste(br.pruefpunkte).filter(p => p && p.titel);
  if (bp.length) {
    const gutB = bp.filter(p => p.bewertung === 'gut').length, bewB = bp.filter(p => p.bewertung !== 'unklar').length;
    anh.push(`<section class="sw-plakat sw-bereich sw-branche" id="sw-b-branche" aria-labelledby="sw-bh-branche">
  <div class="sw-raster sw-bereich-kopf sw-kopf">
    <div class="sw-s-links"><p class="sw-ziffer" aria-hidden="true">${zahl(gutB, bewB)}</p></div>
    <div class="sw-s-rechts"><p class="sw-marke-klein">${t('Speziell für deine Branche', 'Specific to your industry')}${kl.branche ? ` · ${esc(kl.branche)}` : ''}</p>${h(2, 'sw-titel-m sw-abstand', t('Was in deiner Branche zählt', 'What counts in your industry'), ' id="sw-bh-branche"')}
      <span class="sw-quadrate" aria-hidden="true">${bp.map(p => q(p.bewertung)).join('')}</span></div>
  </div>
  <ul class="sw-punkte">${bp.map(p => `<li class="sw-punkt">
        <div class="sw-punkt-kopf">${h(3, 'sw-punkt-titel', esc(p.titel))}${stat(p.bewertung, BEW)}</div>
        ${p.befund || p.warum ? `<div class="sw-punkt-spalte"><p class="sw-spalte-titel">${t('Was wir gesehen haben', 'What we saw')}</p>${p.warum ? `<p class="sw-ruhig">${esc(p.warum)}</p>` : ''}${p.befund ? `<p>${esc(p.befund)}</p>` : ''}</div>` : ''}
        ${p.verbesserung ? `<div class="sw-punkt-spalte sw-punkt-besser"><p class="sw-spalte-titel">${t('So wird es besser', 'How to improve it')}</p><p>${esc(p.verbesserung)}</p></div>` : ''}</li>`).join('')}</ul>
</section>`);
  }

  /* ---------- 7 Technischer Check ---------- */
  const techKats = liste(r.kategorien);
  if (techKats.length) {
    const tabelle = k => `<div class="sw-tabelle-wrap"><table class="sw-tech-tabelle"><tbody>${liste(k.befunde).map(b => {
      const l = laie(b.id);
      const tipp = l && l[2] && b.status !== 'ok' && b.status !== 'na' ? `<span class="sw-tipp"><b>${t('So gehst du es an', 'How to tackle it')}:</b> ${esc(l[2])}</span>` : '';
      return `<tr><th scope="row">${esc(laienName(b.id, b.titel))}</th><td class="sw-tech-st">${stat(b.status, TST)}</td><td>${esc(b.beobachtung)}${tipp}<span class="sw-beleg">${t('Technisch', 'Technical')}: ${esc(b.titel)}${b.beleg ? ' · ' + esc(b.beleg) : ''}</span></td></tr>`;
    }).join('')}</tbody></table></div>`;
    const kat = k => {
      const z = k.geprueft ? `${esc(k.erfuellt)}/${esc(k.geprueft)}` : '–';
      return DRUCK
        ? `<div class="sw-tech-kat sw-offen"><div class="sw-tech-kat-kopf">${h(3, 'sw-tech-kat-titel', esc(k.titel))}<span class="sw-tech-kat-zahl">${z}</span></div>${tabelle(k)}</div>`
        : `<details class="sw-tech-kat"><summary>${h(3, 'sw-tech-kat-titel', esc(k.titel))}<span class="sw-tech-kat-zahl"><span class="sw-vh">${t('erfüllt', 'met')} </span>${z}</span></summary>${tabelle(k)}</details>`;
    };
    const ng = liste(r.nicht_gemessen);
    anh.push(`<section class="sw-plakat sw-mint sw-umbruch" aria-labelledby="sw-tech-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-ziffer" aria-hidden="true">${zahl(techErf, techGep)}</p></div>
    <div class="sw-s-rechts sw-unten"><p class="sw-marke-klein">${t('Technischer Check', 'Technical check')}</p>${h(2, 'sw-titel-m sw-abstand', t('Die Grundlagen', 'The basics'), ' id="sw-tech-h"')}<p>${esc(r.kurzbefund || '')}</p></div>
  </div>
  <div class="sw-tech-liste">${techKats.map(kat).join('')}
    ${ng.length ? klapp(t('Was dieser Check nicht misst', 'What this check does not measure') + ` (${ng.length})`, `<ul class="sw-liste-punkte">${ng.map(n => `<li><b>${esc(n.titel)}:</b> ${esc(n.grund)}</li>`).join('')}</ul>`) : ''}
  </div>
</section>`);
  }

  /* ---------- 8a/8a2 Wettbewerb und Kanäle: gemeinsame Daten ---------- */
  const KANAL_ALLE = ['Instagram', 'Facebook', 'TikTok', 'Pinterest', 'YouTube', 'LinkedIn', 'Google-Profil', 'Newsletter'];
  const KANAL_KURZ = { Instagram: 'IG', Facebook: 'FB', TikTok: 'TT', Pinterest: 'PI', YouTube: 'YT', LinkedIn: 'IN', 'Google-Profil': 'G', Newsletter: '@' };
  const STUFE_N = { aktiv: 3, gelegentlich: 2, kaum: 1, keins: 0 };
  const STUFE_T = { aktiv: t('aktiv', 'active'), gelegentlich: t('gelegentlich', 'occasional'), kaum: t('kaum', 'rarely'), keins: t('kein Profil', 'no profile'), unklar: t('unklar', 'unclear') };
  const profS = (ki.profil && ki.profil.social) || {};
  const wRoh = liste(ki.wettbewerber).filter(w => w && w.name);
  const spaltenV = liste((ki.vergleich || {}).spalten);
  const eigenSp = spaltenV.find(sp => sp && sp.eigen);
  const nennung = w => { const d = String(w.domain || '').toLowerCase(); let n = 0; fragen.forEach(f => { if (liste(f && f.stattdessen).some(a => a && ((d && String(a.domain || '').toLowerCase().replace(/^www\./, '') === d) || a.name === w.name))) n++; }); return n; };
  const akteure = [{ name: t('Du', 'You'), du: true, kanaele: liste(profS.kanaele), bewertung: profS.bewertung, ki: getestet ? genannt : null, sp: eigenSp }]
    .concat(wRoh.map(w => ({ name: w.name, domain: w.domain, kanaele: liste(w.kanaele), bewertung: w.bewertung, ki: getestet ? nennung(w) : null, umsatz: w.umsatz_quelle_url && w.umsatz ? w : null, sp: spaltenV.find(sp => sp && !sp.eigen && (sp.name === w.name || (w.domain && sp.domain === w.domain))) })));
  const stufeVon = (a, k) => { const x = a.kanaele.find(z => z && z.kanal === k); return x || null; };
  const kanalZeilen = KANAL_ALLE.filter(k => akteure.some(a => { const x = stufeVon(a, k); return x && x.stufe !== 'keins' && x.stufe !== 'unklar'; }));
  const signal = x => { const st = x ? x.stufe : 'unklar'; const n = STUFE_N[st]; return `<span class="sw-sig sw-sig-${esc(st)}" title="${esc(STUFE_T[st] || st)}">${n == null ? '<i class="sw-sig-q">?</i>' : [1, 2, 3].map(b => `<i class="${b <= n ? 'an' : ''}"></i>`).join('')}</span><span class="sw-vh">${esc(STUFE_T[st] || st)}</span>${x && x.follower ? `<span class="sw-sig-f">${esc(x.follower)}</span>` : ''}`; };
  const balken = (wert, max, cls) => `<span class="sw-vb ${cls || ''}"><i style="width:${max ? Math.max(0, Math.min(100, Math.round(wert / max * 100))) : 0}%"></i></span>`;
  const sterneZahl = b => { const v = parseFloat(String(b && b.sterne || '').replace(',', '.')); return isFinite(v) ? v : null; };
  const meter = (v, label) => { const n = { hoch: 3, mittel: 2, niedrig: 1 }[v] || 0; return `<span class="sw-meter"><span class="sw-meter-l">${label}</span><span class="sw-meter-b">${[1, 2, 3].map(b => `<i class="${b <= n ? 'an' : ''}"></i>`).join('')}</span><span class="sw-vh">${esc(AUFWAND[v] || v)}</span></span>`; };

  /* ---------- 8a Social Media und Werbung ---------- */
  const so = syn.social || {};
  const soK = liste(so.kanaele).filter(k => k && k.kanal);
  if (kanalZeilen.length || soK.length || so.empfehlung) {
    const matrix = kanalZeilen.length ? `<div class="sw-tabelle-wrap"><table class="sw-kmatrix"><thead><tr><th scope="col"><span class="sw-vh">${t('Kanal', 'Channel')}</span></th>${akteure.map(a => `<th scope="col" class="${a.du ? 'sw-km-du' : ''}">${esc(a.name)}</th>`).join('')}</tr></thead><tbody>${kanalZeilen.map(k => `<tr><th scope="row"><span class="sw-km-icon" aria-hidden="true">${esc(KANAL_KURZ[k] || k[0])}</span>${esc(k)}</th>${akteure.map(a => `<td class="${a.du ? 'sw-km-du' : ''}">${signal(stufeVon(a, k))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
  <p class="sw-legende sw-km-legende">${['aktiv', 'gelegentlich', 'kaum', 'keins'].map(st => `<span>${signal({ stufe: st })}${esc(STUFE_T[st])}</span>`).join('')}</p>`
      : `<div class="sw-tabelle-wrap"><table class="sw-social-tabelle"><tbody>${soK.map(k => `<tr><th scope="row"><span class="sw-social-kanal">${esc(k.kanal)}</span><span class="sw-social-bew">${q(k.bewertung)}${esc(BEW[k.bewertung] || '')}</span></th><td>${esc(k.du || '–')}</td><td>${esc(k.wettbewerb || '–')}</td></tr>`).join('')}</tbody></table></div>`;
    teile.push(`<section class="sw-plakat sw-stein sw-social" aria-labelledby="sw-so-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Social Media und Werbung', 'Social media and advertising')}</p>${h(2, 'sw-titel-m sw-abstand', t('Wo deine Kundschaft scrollt', 'Where your customers scroll'), ' id="sw-so-h"')}</div>
    ${so.einordnung ? `<p class="sw-s-rechts sw-unten sw-ruhig">${esc(so.einordnung)}</p>` : ''}
  </div>
  ${matrix}
  <div class="sw-paar">
    ${so.werbung ? `<div class="sw-paar-karte">${h(3, 'sw-paar-titel', t('Sichtbare Werbung', 'Visible advertising'))}<p>${esc(so.werbung)}</p></div>` : ''}
    ${so.empfehlung ? `<div class="sw-paar-karte sw-paar-akzent">${h(3, 'sw-paar-titel', t('Unser Ansatz für dich', 'Our approach for you'))}<p>${esc(so.empfehlung)}</p></div>` : ''}
  </div>
</section>`);
  }

  /* ---------- 8a2 Wettbewerb im Detail (Kernkapitel, visuell) ---------- */
  const ws = liste(syn.wettbewerber_strategien).filter(w => w && w.name);
  const wIdeen = liste(syn.wettbewerb_ideen).filter(x => x && x.titel);
  if (ws.length || wRoh.length) {
    const wett2 = syn.wettbewerb || {};
    const WIRK = { stark: t('Wirkt stark', 'Works well'), mittel: t('Wirkt teilweise', 'Works partly'), schwach: t('Wirkt kaum', 'Barely works'), unklar: t('Wirkung unklar', 'Effect unclear') };
    const mitUmsatz = akteure.some(a => a.umsatz);
    const zeilen = akteure.map(a => { const st = sterneZahl(a.bewertung), aktiv = a.kanaele.filter(k => k && (k.stufe === 'aktiv' || k.stufe === 'gelegentlich')).length; return `<tr class="${a.du ? 'sw-vg-du' : ''}"><th scope="row">${esc(a.name)}</th>
      <td><span class="sw-vg-zahl">${st == null ? '–' : esc(a.bewertung.sterne) + ' ★'}</span>${balken(st || 0, 5)}<span class="sw-vg-klein">${st == null ? t('keine Angabe', 'not found') : `${a.bewertung.anzahl ? esc(a.bewertung.anzahl) + ' · ' : ''}${link(a.bewertung.quelle_url, a.bewertung.plattform || t('Quelle', 'Source'))}`}</span></td>
      <td><span class="sw-vg-zahl">${a.ki == null ? '–' : `${a.ki}/${getestet}`}</span>${balken(a.ki || 0, getestet, 'sw-vb-signal')}<span class="sw-vg-klein">${t('KI-Antworten', 'AI answers')}</span></td>
      <td><span class="sw-vg-zahl">${a.sp && a.sp.gezaehlt ? `${a.sp.erfuellt}/${a.sp.gezaehlt}` : '–'}</span>${balken(a.sp ? a.sp.erfuellt : 0, a.sp ? a.sp.gezaehlt : 0, 'sw-vb-grau')}<span class="sw-vg-klein">${t('Website-Check', 'Website check')}</span></td>
      <td><span class="sw-vg-zahl">${a.kanaele.length ? aktiv : '–'}</span><span class="sw-vg-punkte">${KANAL_ALLE.map(k => { const x = stufeVon(a, k); return `<i class="${x && (x.stufe === 'aktiv' || x.stufe === 'gelegentlich') ? 'an' : ''}"></i>`; }).join('')}</span><span class="sw-vg-klein">${t('aktive Kanäle', 'active channels')}</span></td>
      ${mitUmsatz ? `<td><span class="sw-vg-zahl">${a.umsatz ? esc(a.umsatz.umsatz) : '–'}</span><span class="sw-vg-klein">${a.umsatz ? `${esc(a.umsatz.umsatz_jahr || '')} · ${link(a.umsatz.umsatz_quelle_url, t('Quelle', 'Source'))}` : t('nicht öffentlich', 'not public')}</span></td>` : ''}</tr>`; }).join('');
    const vergleich = `<div class="sw-tabelle-wrap"><table class="sw-vg"><thead><tr><th scope="col"><span class="sw-vh">${t('Anbieter', 'Provider')}</span></th><th scope="col">${t('Bewertungen', 'Reviews')}</th><th scope="col">${t('Von der KI genannt', 'Named by AI')}</th><th scope="col">${t('Website', 'Website')}</th><th scope="col">${t('Kanäle', 'Channels')}</th>${mitUmsatz ? `<th scope="col">${t('Umsatz', 'Revenue')}</th>` : ''}</tr></thead><tbody>${zeilen}</tbody></table></div>`;
    const karten = ws.length ? `<div class="sw-wk-raster">${ws.map(w => `<article class="sw-wk">
      <header class="sw-wk-kopf">${h(3, 'sw-wk-name', esc(w.name))}<span class="sw-pill sw-pill-${esc(w.wirkung || 'unklar')}">${esc(WIRK[w.wirkung] || WIRK.unklar)}</span></header>
      ${w.positionierung ? `<p class="sw-wk-pos">${esc(w.positionierung)}</p>` : ''}
      ${liste(w.schwerpunkte).length ? `<div class="sw-wk-block"><p class="sw-wk-label">${t('Strategie', 'Strategy')}</p><ul class="sw-chips2">${liste(w.schwerpunkte).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${liste(w.massnahmen).length ? `<div class="sw-wk-block"><p class="sw-wk-label">Marketing</p><ul class="sw-wk-mass">${liste(w.massnahmen).map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      ${w.wirkung_grund ? `<p class="sw-wk-grund">${esc(w.wirkung_grund)}</p>` : ''}
      ${w.lernen ? `<p class="sw-wk-lernen"><b>${t('Übernehmen', 'Adopt')}</b>${esc(w.lernen)}</p>` : ''}
    </article>`).join('')}</div>` : '';
    teile.push(`<section class="sw-plakat sw-strat" aria-labelledby="sw-st-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Wettbewerb im Detail', 'Competition in detail')}</p>${h(2, 'sw-titel-m sw-abstand', t('Was deine Mitbewerber machen und was davon wirkt', 'What your competitors do and what works'), ' id="sw-st-h"')}</div>
    ${wett2.einordnung ? `<p class="sw-s-rechts sw-unten sw-ruhig">${esc(wett2.einordnung)}</p>` : ''}
  </div>
  ${vergleich}
  ${karten}
</section>`);

    /* ---------- 8a3 Angebot und Preise nebeneinander ---------- */
    const det = liste(ki.wettbewerb_detail).filter(d => d && d.name).slice(0, 4);
    const tief = syn.wettbewerb_tief || {};
    const FAKT_T = { einstieg: t('Günstigster Einstieg', 'Cheapest entry'), beispiel: t('Typisches Angebot', 'Typical offer'), lieferung: t('Lieferung oder Termin', 'Delivery or appointment'), konditionen: t('Rückgabe und Garantie', 'Returns and guarantee'), zahlung: t('Bezahlen und Buchen', 'Paying and booking'), extras: t('Rabatte und Extras', 'Discounts and extras') };
    const faktZeilen = Object.keys(FAKT_T).filter(k => det.some(d => d.fakten && d.fakten[k]));
    const offenePruefung = det.some(d => faktZeilen.some(k => { const f = d.fakten[k]; return f && !f.belegt && /[0-9]/.test(f.wert); }));
    if (det.length > 1 && faktZeilen.length) {
      const uspVon = d => (d.eigen ? ((ki.profil || {}).usp || '') : ((ws.find(w => w.name === d.name) || {}).usp || ''));
      const kopfName = d => (d.eigen ? t('Du', 'You') : esc(d.name));
      teile.push(`<section class="sw-plakat sw-preisvgl" aria-labelledby="sw-pv-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Wettbewerb', 'Competition')}</p>${h(2, 'sw-titel-m sw-abstand', t('Angebot und Preise nebeneinander', 'Offer and prices side by side'), ' id="sw-pv-h"')}</div>
    <p class="sw-s-rechts sw-unten sw-ruhig">${t('Gelesen auf den Websites der Anbieter. „Nicht gefunden“ heißt nicht, dass es das dort nicht gibt.', 'Read on the providers\' websites. “Not found” does not mean it does not exist there.')}</p>
  </div>
  <div class="sw-tabelle-wrap"><table class="sw-pv"><thead><tr><th scope="col"><span class="sw-vh">${t('Merkmal', 'Feature')}</span></th>${det.map(d => `<th scope="col" class="${d.eigen ? 'sw-pv-du' : ''}">${kopfName(d)}</th>`).join('')}</tr></thead><tbody>
    ${det.some(uspVon) ? `<tr><th scope="row">${t('Alleinstellung', 'Unique selling point')}</th>${det.map(d => `<td class="${d.eigen ? 'sw-pv-du' : ''}">${uspVon(d) ? esc(uspVon(d).length > 110 ? uspVon(d).slice(0, 109) + '…' : uspVon(d)) : '–'}</td>`).join('')}</tr>` : ''}
    ${faktZeilen.map(k => `<tr><th scope="row">${FAKT_T[k]}</th>${det.map(d => { const f = d.fakten[k]; return `<td class="${d.eigen ? 'sw-pv-du' : ''}">${f ? `${esc(f.wert)}${!f.belegt && /[0-9]/.test(f.wert) ? '*' : ''} <span class="sw-pv-q">${link(f.url, t('Quelle', 'Source'))}</span>` : `<span class="sw-pv-leer">${t('nicht gefunden', 'not found')}</span>`}</td>`; }).join('')}</tr>`).join('')}
  </tbody></table></div>
  ${offenePruefung ? `<p class="sw-klein sw-ruhig sw-pv-stern">${t('* Von der KI gelesen, die Zahl ließ sich auf der Seite nicht automatisch bestätigen.', '* Read by the AI; the figure could not be confirmed automatically on the page.')}</p>` : ''}
</section>`);
    }

    /* ---------- 8a4 Kundenstimmen, direkter Vergleich, Lücken im Markt ---------- */
    const stimmen = det.filter(d => liste(d.lob).length || liste(d.kritik).length);
    const duelle = liste(tief.duelle).filter(d => d && d.name);
    const luecken = liste(tief.luecken).filter(l => l && l.titel);
    if (stimmen.length || duelle.length || luecken.length) {
      const punkte = (l, st) => l.map(x => `<li>${q(st)}<span>${esc(x.text)} <span class="sw-pv-q">${link(x.url, t('Quelle', 'Source'))}</span></span></li>`).join('');
      teile.push(`<section class="sw-plakat sw-stein sw-luecken" aria-labelledby="sw-lu-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Wettbewerb', 'Competition')}</p>${h(2, 'sw-titel-m sw-abstand', t('Wo du gewinnen kannst', 'Where you can win'), ' id="sw-lu-h"')}</div>
  </div>
  ${tief.platz ? `<p class="sw-lu-platz">${esc(tief.platz)}</p>` : ''}
  ${luecken.length ? `<ol class="sw-lu">${luecken.map((l, i) => `<li><span class="sw-lu-nr" aria-hidden="true">${i + 1}</span><div>${h(3, 'sw-h3', esc(l.titel))}${l.beleg ? `<p>${esc(l.beleg)}</p>` : ''}</div><p class="sw-lu-zug"><b>${t('Dein Zug', 'Your move')}</b>${esc(l.zug)}</p></li>`).join('')}</ol>` : ''}
  ${duelle.length ? `<div class="sw-tabelle-wrap"><table class="sw-pv sw-duell"><thead><tr><th scope="col">${t('Im direkten Vergleich', 'In direct comparison')}</th><th scope="col">${t('Das spricht für dich', 'What speaks for you')}</th><th scope="col">${t('Das spricht für den anderen', 'What speaks for them')}</th></tr></thead><tbody>${duelle.map(d => `<tr><th scope="row">${esc(d.name)}</th><td>${esc(d.fuer_dich || '–')}</td><td>${esc(d.fuer_sie || '–')}</td></tr>`).join('')}</tbody></table></div>` : ''}
  ${stimmen.length ? `<div class="sw-stimmen">${h(3, 'sw-titel-s', t('Was Kundschaft in Bewertungen sagt', 'What customers say in reviews'))}<div class="sw-stimmen-raster">${stimmen.map(d => `<div>${h(4, 'sw-h-klein', d.eigen ? t('Du', 'You') : esc(d.name))}<ul>${punkte(liste(d.lob), 'ok')}${punkte(liste(d.kritik), 'fehlt')}</ul></div>`).join('')}</div>
    <p class="sw-klein sw-ruhig">${t('Grün: mehrfach gelobt. Rot: mehrfach bemängelt. Von der KI aus öffentlichen Bewertungen zusammengefasst, keine Zitate.', 'Green: praised repeatedly. Red: criticised repeatedly. Summarised by AI from public reviews, no quotes.')}</p></div>` : ''}
</section>`);
    }

    if (wIdeen.length) {
      teile.push(`<section class="sw-plakat sw-navy sw-wideen-plakat" aria-labelledby="sw-wi-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Aus dem Wettbewerb', 'From the competition')}</p>${h(2, 'sw-titel-m sw-abstand', t(`${wIdeen.length} Ideen und was sie bringen können`, `${wIdeen.length} ideas and what they can bring`), ' id="sw-wi-h"')}</div>
    <p class="sw-s-rechts sw-unten sw-ruhig">${t('Kennzahlen mit Quelle stammen aus Studien oder Branchendaten. „Annahme“ heißt: vorsichtig geschätzt, keine Messung bei dir.', 'Figures with a source come from studies or industry data. “Assumption” means a cautious estimate, not a measurement for you.')}</p>
  </div>
  <ol class="sw-ik-raster">${wIdeen.map((x, i) => { const k = x.kennzahl; return `<li class="sw-ik">
    <p class="sw-ik-nr" aria-hidden="true">${String(i + 1).padStart(2, '0')}</p>
    <div class="sw-ik-zahl">${k ? `<b>${esc(k.wert)}</b><span>${esc(k.bezug)}</span><em class="sw-ik-q sw-ik-q-${esc(k.herkunft)}">${k.herkunft === 'benchmark' ? `${t('Quelle', 'Source')}: ${link(k.quelle_url, k.quelle_name || host(k.quelle_url))}` : t('Annahme', 'Assumption')}</em>` : `<b>–</b><span>${t('Keine Kennzahl', 'No figure')}</span>`}</div>
    ${h(3, 'sw-ik-titel', esc(x.titel))}
    ${x.idee ? `<p class="sw-ik-text">${esc(x.idee)}</p>` : ''}
    <div class="sw-ik-fuss">
      <div class="sw-ik-meter">${meter(x.potenzial, t('Potenzial', 'Potential'))}${meter(x.aufwand, t('Aufwand', 'Effort'))}</div>
      ${x.vorbild ? `<p class="sw-ik-vorbild">${t('Vorbild', 'Model')}: <b>${esc(x.vorbild)}</b></p>` : ''}
      ${x.erster_schritt ? `<p class="sw-ik-schritt"><b>${t('Erster Schritt', 'First step')}</b>${esc(x.erster_schritt)}</p>` : ''}
    </div>
  </li>`; }).join('')}</ol>
</section>`);
    }
  }

  /* ---------- 9 Geschäftsmodell und Strategien ---------- */
  const gm = gmSyn;
  const hebel = liste(gm.hebel), strategien = liste(syn.strategien);
  if (gm.einordnung || hebel.length || strategien.length) {
    anh.push(`<section class="sw-plakat sw-stein sw-gm" aria-labelledby="sw-h-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Geschäftsmodell', 'Business model')}</p>${h(2, 'sw-titel sw-abstand', t('Wo mehr drin ist', 'Where there is more'), ' id="sw-h-h"')}</div>
    ${gm.einordnung ? `<p class="sw-s-rechts sw-unten sw-text">${esc(gm.einordnung)}</p>` : ''}
  </div>
    ${hebel.length ? `<ul class="sw-hebel">${hebel.map(x => `<li>${h(3, 'sw-h3', esc(x.titel))}<p class="sw-text">${esc(x.text)}</p></li>`).join('')}</ul>` : ''}
    ${strategien.length ? `${h(3, 'sw-titel-m sw-oben sw-strategien-titel', t('Strategien', 'Strategies'))}
    <div class="sw-strategien">${strategien.map(s => `<article class="sw-strategie">${h(4, 'sw-h3', esc(s.titel))}<p class="sw-idee">${esc(s.idee)}</p>${s.erster_schritt ? `<p class="sw-erst"><b>${t('Erster Schritt', 'First step')}</b>${esc(s.erster_schritt)}</p>` : ''}${s.warum ? `<div class="sw-warum">${klapp(t('Warum das passt', 'Why this fits'), `<p class="sw-text">${esc(s.warum)}</p>`)}</div>` : ''}</article>`).join('')}</div>` : ''}
</section>`);
  }

  /* ---------- 9b Wachstumsrichtungen ---------- */
  const wa = syn.wachstum || {};
  const opts = liste(wa.optionen).filter(o => o && o.titel);
  const hi = wa.hauptidee && wa.hauptidee.titel ? wa.hauptidee : null;
  if (hi) {
    const fakt = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';
    teile.push(`<section class="sw-plakat sw-navy sw-wachstum sw-idee" aria-labelledby="sw-wa-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Wachstum', 'Growth')} · ${esc((RICHTUNG[hi.richtung] || [hi.richtung])[0])}</p>${h(2, 'sw-titel-m sw-abstand', esc(hi.titel), ' id="sw-wa-h"')}</div>
    ${hi.kernidee ? `<p class="sw-s-rechts sw-unten sw-lead">${esc(hi.kernidee)}</p>` : ''}
  </div>
  <dl class="sw-idee-fakten">${fakt(t('Warum du', 'Why you'), hi.warum)}${fakt(t('Für wen', 'For whom'), hi.zielgruppe)}${fakt(t('Das Angebot', 'The offer'), hi.angebot)}${fakt(t('Über welche Kanäle', 'Through which channels'), hi.kanaele)}</dl>
  ${liste(hi.ablauf).length ? `${h(3, 'sw-h-klein sw-idee-zw', t('So setzt du es um', 'How to implement it'))}<ol class="sw-idee-ablauf">${liste(hi.ablauf).map((x, i) => `<li><span class="sw-idee-nr" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span><b>${esc(x.titel)}</b><p>${esc(x.text)}</p></li>`).join('')}</ol>` : ''}
  <dl class="sw-idee-fuss">${fakt(t('Woran du Erfolg misst', 'How you measure success'), hi.messen)}${fakt(t('Größtes Risiko', 'Biggest risk'), hi.risiko)}${fakt(t('Erster Schritt', 'First step'), hi.erster_schritt)}</dl>
  <p class="sw-richtung-meta sw-idee-meta"><span>${t('Potenzial', 'Potential')}: ${esc(AUFWAND[hi.potenzial] || hi.potenzial)}</span><span>${t('Aufwand', 'Effort')}: ${esc(AUFWAND[hi.aufwand] || hi.aufwand)}</span></p>
  ${opts.length ? `<div class="sw-idee-weitere">${h(3, 'sw-h-klein', t('Weitere Richtungen, kurz', 'Other directions, briefly'))}<ul>${opts.map(o => `<li><span>${esc((RICHTUNG[o.richtung] || [o.richtung])[0])}</span><p><b>${esc(o.titel)}</b>${o.idee ? ` ${esc(o.idee)}` : ''}</p></li>`).join('')}</ul></div>` : ''}
</section>`);
  } else if (opts.length) {
    const gruppen = ['horizontal', 'vertikal_vor', 'vertikal_rueck', 'neuer_markt', 'diversifikation'].map(r0 => [r0, opts.filter(o => o.richtung === r0)]).filter(g => g[1].length);
    teile.push(`<section class="sw-plakat sw-navy sw-wachstum" aria-labelledby="sw-wa-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Wachstum', 'Growth')}</p>${h(2, 'sw-titel-m sw-abstand', t('Wohin du wachsen kannst', 'Where you can grow'), ' id="sw-wa-h"')}</div>
    ${wa.einordnung ? `<p class="sw-s-rechts sw-unten sw-lead">${esc(wa.einordnung)}</p>` : ''}
  </div>
  <div class="sw-wachstum-raster">${gruppen.map(([r0, os]) => `<div class="sw-richtung"><p class="sw-richtung-name">${esc((RICHTUNG[r0] || [r0])[0])}</p><p class="sw-richtung-text">${esc((RICHTUNG[r0] || ['', ''])[1])}</p>
    <ul>${os.map(o => `<li>${h(3, 'sw-h3', esc(o.titel))}${o.idee ? `<p>${esc(o.idee)}</p>` : ''}${o.warum ? `<p class="sw-richtung-warum">${esc(o.warum)}</p>` : ''}${o.erster_schritt ? `<p class="sw-erst"><b>${t('Erster Schritt', 'First step')}</b>${esc(o.erster_schritt)}</p>` : ''}<p class="sw-richtung-meta"><span>${t('Potenzial', 'Potential')}: ${esc(AUFWAND[o.potenzial] || o.potenzial)}</span><span>${t('Aufwand', 'Effort')}: ${esc(AUFWAND[o.aufwand] || o.aufwand)}</span></p></li>`).join('')}</ul></div>`).join('')}</div>
</section>`);
  }

  /* ---------- 9c Beispielrechnung ---------- */
  const sz = syn.szenario;
  if (sz && sz.ergebnis) {
    anh.push(`<section class="sw-plakat sw-mint sw-szenario" aria-labelledby="sw-sz-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Beispielrechnung', 'Worked example')}</p>${h(2, 'sw-titel-m sw-abstand', esc(sz.titel || t('Was der wichtigste Hebel bringen kann', 'What the main lever can bring')), ' id="sw-sz-h"')}</div>
    <div class="sw-s-rechts sw-unten"><p class="sw-sz-ergebnis">${esc(sz.ergebnis)}</p>${sz.rechnung ? `<p class="sw-sz-rechnung">${esc(sz.rechnung)}</p>` : ''}</div>
  </div>
  ${liste(sz.annahmen).length ? `<dl class="sw-sz-annahmen">${liste(sz.annahmen).map(a => `<div><dt>${esc(a.groesse)}</dt><dd>${esc(a.wert)}<span>${esc(HERK[a.herkunft] || a.herkunft)}</span></dd></div>`).join('')}</dl>` : ''}
  <p class="sw-klein sw-sz-hinweis">${t('Ein Rechenbeispiel mit offengelegten Annahmen, keine Prognose. Setze deine echten Zahlen ein, dann wird es deine Rechnung.', 'A worked example with its assumptions laid open, not a forecast. Put in your real numbers and it becomes your calculation.')}</p>
</section>`);
  }

  /* ---------- 9d Automatisieren und ausbauen: KI-Agenten, Bots, Automationen, Website-Funktionen ---------- */
  const loes = liste(syn.aice_loesungen).filter(x => x && x.titel);
  if (loes.length) {
    const ART = EN ? { ki_agent: 'AI agent', chatbot: 'Chatbot', automation: 'Automation', website_funktion: 'Website feature', analytics: 'Analytics', shop: 'Shop' } : { ki_agent: 'KI-Agent', chatbot: 'Chatbot', automation: 'Automation', website_funktion: 'Website-Funktion', analytics: 'Analytics', shop: 'Shop' };
    teile.push(`<section class="sw-plakat sw-navy sw-loes-plakat" aria-labelledby="sw-lo-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Automatisieren und ausbauen', 'Automate and extend')}</p>${h(2, 'sw-titel-m sw-abstand', t('Wo dir KI und Automationen Arbeit abnehmen', 'Where AI and automation take work off your plate'), ' id="sw-lo-h"')}</div>
    <p class="sw-s-rechts sw-ruhig sw-unten">${t('Hervorgehoben ist der Ansatz mit dem besten Verhältnis von Aufwand zu Ertrag.', 'Highlighted is the approach with the best ratio of effort to return.')}</p>
  </div>
  <div class="sw-loes">${loes.map(l => `<article class="sw-lo${l.top ? ' sw-lo-top' : ''}">
    <p class="sw-lo-kopf"><span class="sw-lo-art">${esc(ART[l.art] || l.art)}</span>${l.top ? `<span class="sw-top">${t('Größter Hebel', 'Biggest lever')}</span>` : ''}</p>
    ${h(3, 'sw-lo-titel', esc(l.titel))}
    ${l.nutzen ? `<p class="sw-lo-z">${esc(l.nutzen)}</p><p class="sw-lo-b">${esc(l.nutzen_bezug)} · ${l.nutzen_herkunft === 'benchmark' && l.quelle_url ? link(l.quelle_url, t('Quelle', 'Source')) : `<span class="sw-lo-annahme">${t('Annahme', 'Assumption')}</span>`}</p>` : ''}
    ${l.problem ? `<p class="sw-lo-p"><b>${t('Heute', 'Today')}:</b> ${esc(l.problem)}</p>` : ''}
    ${l.ablauf.length ? `<ol class="sw-lo-ablauf">${l.ablauf.map(z => `<li>${esc(z)}</li>`).join('')}</ol>` : (l.loesung ? `<p class="sw-lo-p">${esc(l.loesung)}</p>` : '')}
    <p class="sw-lo-meter">${meter(l.potenzial, t('Potenzial', 'Potential'))}${meter(l.aufwand, t('Aufwand', 'Effort'))}</p>
    ${l.top && l.warum_top ? `<p class="sw-lo-warum">${esc(l.warum_top)}</p>` : ''}
  </article>`).join('')}</div>
</section>`);
  }

  /* ---------- 10 Nächste Schritte ---------- */
  const schritte = alleSchritte.slice(3);
  if (schritte.length) {
    teile.push(`<section class="sw-plakat sw-schritte-plakat" aria-labelledby="sw-n-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Plan', 'Plan')}</p>${h(2, 'sw-titel sw-abstand', t('Was danach kommt', 'What comes next'), ' id="sw-n-h"')}</div>
    <p class="sw-s-rechts sw-ruhig sw-unten">${t('Wenn die 3 wichtigsten Maßnahmen laufen, geht es hier weiter.', 'Once the 3 most important actions are under way, continue here.')}</p>
  </div>
  <ol class="sw-schritte">${schritte.map((s, i) => `<li><span class="sw-schritt-nr" aria-hidden="true">${i + 4}</span>${h(3, 'sw-schritt-titel', `<span class="sw-vh">${t('Schritt', 'Step')} ${i + 1}: </span>${esc(s.titel)}`)}<p class="sw-schritt-text">${esc(s.text)}</p><div class="sw-schritt-meta">${s.wirkung ? `<span class="sw-tag${s.wirkung === 'hoch' ? ' sw-tag-hoch' : ''}">${esc(WIRKUNG[s.wirkung] || s.wirkung)}</span>` : ''}${bereichName(s.bereich) ? `<span>${esc(bereichName(s.bereich))}</span>` : ''}</div></li>`).join('')}</ol>
</section>`);
  }

  /* ---------- 11 Methode und Quellen ---------- */
  const pr = ki.profil || {};
  const profilFelder = [[t('Unternehmen', 'Company'), 'firma'], [t('Kurzbeschreibung', 'Summary'), 'kurzbeschreibung'], [t('Branche', 'Industry'), 'branche'], [t('Standort', 'Location'), 'standort'], [t('Zielgruppe', 'Target group'), 'zielgruppe'],
    [t('Geschäftsmodell', 'Business model'), 'geschaeftsmodell'], [t('Was dich abhebt', 'What sets you apart'), 'usp'], [t('Preisniveau', 'Price level'), 'preisniveau']].filter(f => pr[f[1]]);
  const profilHtml = profilFelder.length ? `<dl class="sw-profil">${profilFelder.map(f => `<div><dt>${f[0]}</dt><dd>${esc(pr[f[1]])}</dd></div>`).join('')}</dl>` : '';
  const quellen = liste(ki.quellen).filter(s => s && s.url);
  const kiZeile = beispiel ? t('Erfundene Beispieldaten, keine echte KI-Analyse.', 'Invented sample data, not a real AI analysis.')
    : (testdaten ? t('Lokale Testdaten, keine echte KI-Analyse.', 'Local test data, not a real AI analysis.')
      : (ki.modell ? t('Modell ', 'Model ') + esc(ki.modell) + (ki.anbieter ? ` (${esc(ki.anbieter)})` : '') + t(' mit Websuche', ' with web search') + (datum(ki.erstellt) ? ', ' + esc(datum(ki.erstellt)) : '') + '. ' : ''));
  teile.push(`<section class="sw-plakat sw-navy sw-methode" aria-labelledby="sw-m-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Methode und Quellen', 'Method and sources')}</p>${h(2, 'sw-titel-m sw-abstand', t('So ist der Report entstanden', 'How this report was created'), ' id="sw-m-h"')}</div>
    <p class="sw-s-rechts sw-hinweis-gross">${esc(kiHinweis)}</p>
  </div>
  <div class="sw-raster">
    <div class="sw-s-links sw-text">
      ${h(3, 'sw-h-klein', t('KI-Analyse', 'AI analysis'))}<p class="sw-ruhig">${t('Eine KI hat dein Angebot und deine Wettbewerber im Web recherchiert, typische Kundenfragen an eine KI mit Websuche gestellt und alles entlang derselben festen Prüfpunkte bewertet. Die Bewertungen sind Einschätzungen und keine Garantie.', 'An AI researched your offer and your competitors on the web, asked typical customer questions to an AI with web search and rated everything along the same fixed checkpoints. The ratings are assessments and not a guarantee.')} ${kiZeile}${t('Die Kundenfragen sind eine Stichprobe: Antworten können sich je Dienst und Tag ändern.', 'The customer questions are a sample: answers can change by service and by day.')}</p>
    </div>
    <div class="sw-s-rechts sw-text">
      ${h(3, 'sw-h-klein', t('Technischer Check', 'Technical check'))}${r.methode ? `<p class="sw-ruhig">${esc(r.methode)}</p>` : ''}
      <dl class="sw-eckdaten">${[[t('Geprüfte Adresse', 'Address checked'), r.final_url || r.eingabe], [t('Prüfzeitpunkt', 'Time of check'), datum(r.erstellt, true)], [t('Report-ID', 'Report ID'), r.id]].filter(x => x[1]).map(x => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}</dl>
    </div>
    ${profilHtml ? `<div class="sw-s-voll">${klapp(t('So hat die KI dich verstanden', 'How the AI understood you'), profilHtml)}</div>` : ''}
    ${quellen.length ? `<div class="sw-s-voll">${h(3, 'sw-h-klein', t('Quellen', 'Sources') + ` (${quellen.length})`)}<ol class="sw-quellen">${quellen.map(s => `<li>${link(s.url, s.titel || s.url)}<span>${esc(host(s.url))}</span></li>`).join('')}</ol></div>` : ''}
  </div>
</section>`);

  /* ---------- Reihenfolge: Wettbewerb im Detail vor Social Media ---------- */
  { const iS = teile.findIndex(x => x.indexOf('<section class="sw-plakat sw-strat"') === 0), iSo = teile.findIndex(x => x.indexOf('<section class="sw-plakat sw-stein sw-social"') === 0);
    if (iS > -1 && iSo > -1 && iS > iSo) { const iI = teile.findIndex(x => x.indexOf('<section class="sw-plakat sw-navy sw-wideen-plakat"') === 0); let ende = iS + 1; while (ende < teile.length && /^<section class="sw-plakat (sw-preisvgl|sw-stein sw-luecken|sw-navy sw-wideen-plakat)"/.test(teile[ende])) ende++; const block = teile.splice(iS, ende - iS); teile.splice(iSo, 0, ...block); } }

  /* ---------- Reihenfolge: Automatisieren und ausbauen direkt nach den Ideen aus dem Wettbewerb ---------- */
  { const iL = teile.findIndex(x => x.indexOf('<section class="sw-plakat sw-navy sw-loes-plakat"') === 0);
    if (iL > -1) { const block = teile.splice(iL, 1)[0]; const iI = teile.findIndex(x => x.indexOf('<section class="sw-plakat sw-navy sw-wideen-plakat"') === 0); teile.splice(iI > -1 ? iI + 1 : iL, 0, block); } }

  /* ---------- Gliederung: Kapitelnummern (Web und PDF) ---------- */
  const kapitel = [];
  teile.forEach((tl, i) => {
    const m = /^<section class="sw-plakat(?![^"]*sw-cover)[^"]*"[^>]*aria-labelledby="([^"]+)"/.exec(tl);
    if (!m) return;
    const hm = new RegExp('<h[1-6][^>]*id="' + m[1] + '"[^>]*>([\\s\\S]*?)</h[1-6]>').exec(tl);
    const titel = hm ? hm[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim() : '';
    if (titel) kapitel.push({ i, id: m[1], titel });
  });
  const gesamt = String(kapitel.length).padStart(2, '0');
  kapitel.forEach((k, j) => {
    k.nr = String(j + 1).padStart(2, '0');
    teile[k.i] = teile[k.i].replace(/^(<section[^>]*>)/, `$1<p class="sw-kapitel" aria-hidden="true"><b>${k.nr}</b><span>/ ${gesamt}</span><i>${esc(k.titel)}</i></p>`);
  });
  return `<div class="sw${DRUCK ? ' sw-druck' : ''}">${teile.join('\n')}</div>`;
}

/* Alle Stile des Berichts. Nur Selektoren unter .sw, damit nichts mit der Website kollidiert.
   Hinweis für build.py: reines CSS ohne Backticks, Backslashes und ${…}; wird als report-swiss.css ausgeliefert. */
window.AICE_SWISS = { html: swissHtml };
})();
