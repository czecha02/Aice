/* Automatisch erzeugt von build.py aus lib/report-slides.mjs – nicht von Hand ändern. */
(function () {
'use strict';
const ohneStriche = window.AICE_OHNE_STRICHE || (h => h);
/* AICE Website-Report als Slides im Swiss-Stil: eine Folie pro Thema, Zahlen groß, Flächen wechseln
   zwischen Navy, Weiß, Stein und Mint wie im PDF-Report.
   - slidesHtml(daten, opt) liefert nur das Folien-Band (<div class="sl-spur">…</div>) als HTML-String.
     opt: { sprache: 'de'|'en' }. Rahmen, Navigation und Tastatur baut check.js.
   - SLIDES_CSS: alle Stile unter .sl gekapselt. Keine Backticks, kein Dollar-Klammer, keine Backslashes (build.py).
   - Reine Funktion ohne DOM-Zugriff; build.py erzeugt daraus src/assets/neu/report-slides.js und .css.
   - Alle Texte aus Report und KI werden maskiert. Zahlen nur aus den Daten, nichts wird hier geschätzt. */

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const liste = a => (Array.isArray(a) ? a : []);
const zahlOder = (v, n) => (typeof v === 'number' && isFinite(v) ? v : n);
const istUrl = u => /^https?:\/\//i.test(String(u || ''));

/* "150.000 €", "€1.2m", "1,5 Mio. €" → Zahl in Euro (nur für die Balkenlänge, nie angezeigt) */
function betrag(text) {
  const s = String(text || '').toLowerCase().replace(/\s+/g, ' ');
  const m = s.match(/(\d[\d.,']*)/);
  if (!m) return null;
  let roh = m[1].replace(/'/g, '');
  const faktor = /(mio|million|mn|\dm\b|m €|m€)/.test(s) ? 1e6 : /(tsd|tausend|\dk\b|k €|k€)/.test(s) ? 1e3 : 1;
  if (faktor > 1) roh = roh.replace(/\.(?=\d{3}\b)/g, '').replace(',', '.');
  else roh = roh.replace(/[.,](?=\d{3}(\D|$))/g, '').replace(',', '.');
  const n = parseFloat(roh);
  return isFinite(n) ? n * faktor : null;
}

function slidesHtml(daten, opt) {
  opt = opt || {};
  daten = daten || {};
  const EN = (opt.sprache || daten.sprache) === 'en';
  const t = (de, en) => (EN ? en : de);

  const check = liste(daten.checks)[0] || {};
  const r = check.report || {};
  const ki = daten.ki || {};
  const syn = ki.synthese || {};
  const profil = ki.profil || {};
  const sicht = ki.sichtbarkeit || {};
  const fragen = liste(sicht.fragen);
  const kats = liste(syn.kategorien);
  const domain = r.domain || r.eingabe || check.eingabe || '';
  const beispiel = !!(daten.beispiel || r.art === 'beispiel' || ki.beispiel);
  const testdaten = !beispiel && !!ki.testdaten;

  /* ---------- Kennzahlen ---------- */
  let techErf = 0, techGep = 0;
  liste(r.kategorien).forEach(k => { techErf += zahlOder(k.erfuellt, 0); techGep += zahlOder(k.geprueft, 0); });
  let gutSum = 0, bewSum = 0;
  kats.forEach(k => { gutSum += zahlOder(k.gut, 0); bewSum += zahlOder(k.bewertet, 0); });
  const getestet = fragen.length ? fragen.filter(f => f && (f.genannt === true || f.genannt === false)).length : zahlOder(sicht.getestet, 0);
  const genannt = fragen.length ? fragen.filter(f => f && f.genannt === true).length : zahlOder(sicht.genannt, 0);

  const BEW = EN ? { gut: 'Good', ausbaufaehig: 'Could be better', fehlt: 'Missing', unklar: 'Unclear' }
    : { gut: 'Gut', ausbaufaehig: 'Ausbaufähig', fehlt: 'Fehlt', unklar: 'Unklar' };
  const WIRK = EN ? { hoch: 'high', mittel: 'medium', niedrig: 'low' } : { hoch: 'hoch', mittel: 'mittel', niedrig: 'niedrig' };
  const ERFOLG = EN ? { stark: 'Works well', mittel: 'Works partly', schwach: 'Barely works', unklar: 'Unclear' }
    : { stark: 'Wirkt stark', mittel: 'Wirkt teilweise', schwach: 'Wirkt kaum', unklar: 'Unklar' };
  const VGL = EN ? { besser: 'Better', gleich: 'On par', schlechter: 'Behind', unbekannt: 'Unknown' } : { besser: 'Besser', gleich: 'Gleichauf', schlechter: 'Dahinter', unbekannt: 'Unbekannt' };
  const VGL_Q = { besser: 'gut', gleich: 'ausbaufaehig', schlechter: 'fehlt', unbekannt: 'unklar' };
  const STUFE_N = { aktiv: 3, gelegentlich: 2, kaum: 1, keins: 0 };
  const STUFE_T = { aktiv: t('aktiv', 'active'), gelegentlich: t('gelegentlich', 'occasional'), kaum: t('kaum', 'rarely'), keins: t('kein Profil', 'no profile'), unklar: t('unklar', 'unclear') };
  const KANAL_ALLE = ['Instagram', 'Facebook', 'TikTok', 'Pinterest', 'YouTube', 'LinkedIn', 'Google-Profil', 'Newsletter'];

  /* ---------- Bausteine ---------- */
  const pct = (a, b) => (b ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0);
  const bruch = (a, b) => (b ? `${esc(a)}<small class="sl-br">/${esc(b)}</small>` : '–');
  const balken = (p, cls) => `<span class="sl-balken"><i class="${cls || ''}" style="width:${Math.max(0, Math.min(100, p))}%"></i></span>`;
  const q = st => `<i class="sl-q sl-q-${esc(st || 'unklar')}" aria-hidden="true"></i>`;
  const meter = (v, label) => { const n = { hoch: 3, mittel: 2, niedrig: 1 }[v] || 0; return `<span class="sl-meter"><span class="sl-meter-l">${esc(label)}</span><span class="sl-meter-b" aria-hidden="true">${[1, 2, 3].map(b => `<i class="${b <= n ? 'an' : ''}"></i>`).join('')}</span><span class="sl-vh">${esc(WIRK[v] || v || '')}</span></span>`; };
  const sterneZahl = b => { const v = parseFloat(String((b && b.sterne) || '').replace(',', '.')); return isFinite(v) ? v : null; };
  const herkunftTag = (h, url) => (h === 'quelle' || h === 'benchmark') && istUrl(url)
    ? `<a class="sl-tag sl-tag-ok" href="${esc(url)}" target="_blank" rel="noopener noreferrer nofollow">${h === 'quelle' ? t('Quelle', 'Source') : t('Branchenwert', 'Industry figure')}</a>`
    : h === 'quelle' ? `<span class="sl-tag sl-tag-ok">${t('Quelle', 'Source')}</span>`
      : h === 'website' ? `<span class="sl-tag sl-tag-ok">${t('Deine Seite', 'Your site')}</span>`
        : h === 'benchmark' ? `<span class="sl-tag sl-tag-ok">${t('Branchenwert', 'Industry figure')}</span>`
          : h === 'schaetzung' ? `<span class="sl-tag">${t('Schätzung', 'Estimate')}</span>`
            : `<span class="sl-tag sl-tag-annahme">${t('Annahme', 'Assumption')}</span>`;
  const fakt = (label, wert, extra) => `<div class="sl-fakt"><dt>${esc(label)}</dt><dd>${wert}${extra || ''}</dd></div>`;

  const folien = [];
  const folie = (ton, kicker, titel, inhalt, cls) => folien.push({ ton, kicker, titel, inhalt, cls: cls || '' });

  /* ---------- Akteure (du + Mitbewerber) ---------- */
  const profS = profil.social || {};
  const wRoh = liste(ki.wettbewerber).filter(w => w && w.name);
  const strat = liste(syn.wettbewerber_strategien).filter(s => s && s.name);
  const spaltenV = liste((ki.vergleich || {}).spalten);
  const nennung = w => { const d = String(w.domain || '').toLowerCase(); let n = 0; fragen.forEach(f => { if (liste(f && f.stattdessen).some(a => a && ((d && String(a.domain || '').toLowerCase().replace(/^www\./, '') === d) || a.name === w.name))) n++; }); return n; };
  const us = syn.umsatz_schaetzung || {};
  const akteure = [{
    name: t('Du', 'You'), du: true, kanaele: liste(profS.kanaele), bewertung: profS.bewertung, ki: getestet ? genannt : null,
    sp: spaltenV.find(sp => sp && sp.eigen), usp: profil.usp || '', preis: syn.du_preis || profil.preisniveau || '',
    umsatz_von: us.von || '', umsatz_bis: us.bis || '', umsatz_herkunft: 'schaetzung',
  }].concat(wRoh.slice(0, 4).map(w => {
    const s = strat.find(x => x.name === w.name) || {};
    return {
      name: w.name, domain: w.domain, w, s, kanaele: liste(w.kanaele), bewertung: w.bewertung, ki: getestet ? nennung(w) : null,
      sp: spaltenV.find(sp => sp && !sp.eigen && (sp.name === w.name || (w.domain && sp.domain === w.domain))),
      usp: s.usp || '', preis: s.preis || '', umsatz_von: s.umsatz_von || (w.umsatz || ''), umsatz_bis: s.umsatz_bis || '',
      umsatz_herkunft: s.umsatz_herkunft || (w.umsatz ? 'quelle' : 'schaetzung'), umsatz_url: w.umsatz_quelle_url || '',
    };
  }));
  const aktivN = a => a.kanaele.filter(k => k && (k.stufe === 'aktiv' || k.stufe === 'gelegentlich')).length;
  const umsatzText = a => (a.umsatz_von && a.umsatz_bis ? `${esc(a.umsatz_von)} – ${esc(a.umsatz_bis)}` : esc(a.umsatz_von || a.umsatz_bis || '') || '–');
  const bewText = a => { const s = sterneZahl(a.bewertung); return s == null ? '–' : `${esc(String(a.bewertung.sterne))} ★${a.bewertung.anzahl ? ` <small>${esc(a.bewertung.anzahl)}</small>` : ''}`; };

  /* ---------- 1 Cover ---------- */
  const kennz = [
    [gutSum, bewSum, t('Prüfpunkte gut', 'checkpoints good')],
    [genannt, getestet, t('Kundenfragen, in denen die KI dich nennt', 'customer questions where AI names you')],
    [techErf, techGep, t('technische Checks bestanden', 'technical checks passed')],
  ].filter(k => k[1]);
  folie('navy', t('Website-Report', 'Website report'), `<span class="sl-domain">${esc(domain || t('Deine Website', 'Your website'))}</span>`, `
    ${syn.titel ? `<p class="sl-lead">${esc(syn.titel)}</p>` : ''}
    <div class="sl-kz sl-kz-${kennz.length}">${kennz.map(k => `<div class="sl-kz-z"><p class="sl-zahl-xl">${bruch(k[0], k[1])}</p>${balken(pct(k[0], k[1]), 'sl-akzent')}<p class="sl-kz-t">${esc(k[2])}</p></div>`).join('')}</div>
    ${syn.kurzbefund ? `<p class="sl-kurz">${esc(syn.kurzbefund)}</p>` : ''}`, 'sl-cover');

  /* ---------- 2 Stärken und Bremsen ---------- */
  const staerken = liste(syn.staerken).filter(Boolean).slice(0, 4), bremsen = liste(syn.bremsen).filter(Boolean).slice(0, 4);
  if (staerken.length || bremsen.length) {
    folie('weiss', t('Auf einen Blick', 'At a glance'), t('Was trägt, was bremst', 'What works, what holds back'), `
      <div class="sl-spalten2">
        <div><p class="sl-mini">${t('Stärken', 'Strengths')}</p><ol class="sl-nliste">${staerken.map((x, i) => `<li><span class="sl-n">${i + 1}</span><span>${esc(x)}</span></li>`).join('')}</ol></div>
        <div><p class="sl-mini sl-mini-signal">${t('Bremsen', 'Holding back')}</p><ol class="sl-nliste sl-nliste-signal">${bremsen.map((x, i) => `<li><span class="sl-n">${i + 1}</span><span>${esc(x)}</span></li>`).join('')}</ol></div>
      </div>`);
  }

  /* ---------- 3 Umsatz (Schätzung) ---------- */
  if (us.von || us.bis) {
    const SI = { hoch: [3, t('Hohe Sicherheit', 'High confidence')], mittel: [2, t('Mittlere Sicherheit', 'Medium confidence')], niedrig: [1, t('Grobe Schätzung', 'Rough estimate')] };
    const si = SI[us.sicherheit] || SI.niedrig;
    folie('stein', t('Umsatz · Schätzung', 'Revenue · estimate'), t('Was du wahrscheinlich umsetzt', 'What you probably turn over'), `
      <div class="sl-raster">
        <div class="sl-s7">
          <p class="sl-riesig">${esc(us.von && us.bis ? us.von + ' – ' + us.bis : us.von || us.bis)}</p>
          <p class="sl-unter">${esc(us.zeitraum || t('pro Jahr', 'per year'))}${us.bestellungen ? ` · ≈ ${esc(us.bestellungen)} ${t('Bestellungen', 'orders')}` : ''}</p>
          <p class="sl-unter"><span class="sl-sig" aria-hidden="true">${[1, 2, 3].map(b => `<i class="${b <= si[0] ? 'an' : ''}"></i>`).join('')}</span>${esc(si[1])}</p>
          ${us.methode ? `<p class="sl-text">${esc(us.methode)}</p>` : ''}
          ${us.rechnung ? `<p class="sl-rechnung">${esc(us.rechnung)}</p>` : ''}
        </div>
        <dl class="sl-s5 sl-fakten">${liste(us.annahmen).slice(0, 5).map(a => fakt(a.groesse, `<b>${esc(a.wert)}</b>`, herkunftTag(a.herkunft, a.quelle_url))).join('')}</dl>
      </div>
      ${us.einordnung ? `<p class="sl-fuss-text">${esc(us.einordnung)}</p>` : ''}`);
  }

  /* ---------- 4 Umsatz im Vergleich ---------- */
  const mitUmsatz = akteure.filter(a => a.umsatz_von || a.umsatz_bis);
  if (mitUmsatz.length > 1) {
    const werte = mitUmsatz.map(a => [betrag(a.umsatz_von), betrag(a.umsatz_bis || a.umsatz_von)]);
    const max = Math.max.apply(null, werte.map(w => w[1] || w[0] || 0)) || 1;
    folie('weiss', t('Wettbewerb · Umsatz', 'Competition · revenue'), t('Wer wie viel verkauft', 'Who sells how much'), `
      <ul class="sl-spannen">${mitUmsatz.map((a, i) => {
        const [v, b] = werte[i]; const l = v != null ? (v / max) * 100 : 0; const w = v != null && b != null ? Math.max(1.5, ((b - v) / max) * 100) : 0;
        return `<li class="${a.du ? 'du' : ''}"><span class="sl-sp-n">${esc(a.name)}</span><span class="sl-sp-bahn">${v != null ? `<i style="left:${l.toFixed(1)}%;width:${w.toFixed(1)}%"></i>` : ''}</span><span class="sl-sp-z">${umsatzText(a)}</span><span class="sl-sp-h">${herkunftTag(a.umsatz_herkunft, a.umsatz_url)}</span></li>`;
      }).join('')}</ul>
      <p class="sl-fuss-text">${t('Jahresumsatz als Spanne. „Schätzung“ heißt: abgeleitet aus Mitarbeitenden, Besuchen, Bewertungen und Preisen, nicht veröffentlicht.', 'Annual revenue as a range. “Estimate” means derived from employees, visits, reviews and prices, not published.')}</p>`);
  }

  /* ---------- 5 Mitbewerber im Profil ---------- */
  if (wRoh.length) {
    const sp = [
      [t('USP', 'USP'), a => esc(a.usp) || '–', 'sl-c-usp'],
      [t('Preisniveau', 'Price level'), a => esc(a.preis) || '–'],
      [t('Umsatz / Jahr', 'Revenue / year'), umsatzText],
      [t('Bewertung', 'Rating'), bewText],
      getestet ? [t('KI nennt', 'AI names'), a => (a.ki == null ? '–' : bruch(a.ki, getestet))] : null,
      [t('Kanäle aktiv', 'Active channels'), a => (a.kanaele.length ? bruch(aktivN(a), KANAL_ALLE.length) : '–')],
    ].filter(Boolean);
    folie('navy', t('Wettbewerb', 'Competition'), t(`Du und ${wRoh.slice(0, 4).length} Mitbewerber`, `You and ${wRoh.slice(0, 4).length} competitors`), `
      <div class="sl-tab-wrap" role="region" tabindex="0" aria-label="${t('Mitbewerber im Vergleich', 'Competitors compared')}"><table class="sl-tab sl-profil">
        <thead><tr><th scope="col"><span class="sl-vh">${t('Name', 'Name')}</span></th>${sp.map(c => `<th scope="col" class="${c[2] || ''}">${esc(c[0])}</th>`).join('')}</tr></thead>
        <tbody>${akteure.map(a => `<tr class="${a.du ? 'du' : ''}"><th scope="row">${esc(a.name)}</th>${sp.map(c => `<td class="${c[2] || ''}">${c[1](a)}</td>`).join('')}</tr>`).join('')}</tbody>
      </table></div>`);
  }

  /* ---------- 6 Je Mitbewerber eine Folie ---------- */
  akteure.filter(a => !a.du).slice(0, 3).forEach((a, i) => {
    const s = a.s || {}, w = a.w || {};
    const signale = liste(w.signale).slice(0, 3);
    folie(i % 2 ? 'stein' : 'weiss', t(`Mitbewerber ${i + 1}`, `Competitor ${i + 1}`), esc(a.name), `
      ${a.usp ? `<p class="sl-lead">${esc(a.usp)}</p>` : (s.positionierung ? `<p class="sl-lead">${esc(s.positionierung)}</p>` : '')}
      <div class="sl-raster">
        <dl class="sl-s4 sl-fakten">
          ${fakt(t('Umsatz / Jahr', 'Revenue / year'), `<b>${umsatzText(a)}</b>`, herkunftTag(a.umsatz_herkunft, a.umsatz_url))}
          ${s.umsatz_basis ? fakt(t('Grundlage', 'Basis'), esc(s.umsatz_basis)) : ''}
          ${a.preis ? fakt(t('Preisniveau', 'Price level'), esc(a.preis)) : ''}
          ${sterneZahl(a.bewertung) != null ? fakt(t('Bewertung', 'Rating'), bewText(a) + (a.bewertung.plattform ? ` <small>${esc(a.bewertung.plattform)}</small>` : '')) : ''}
          ${a.ki != null ? fakt(t('Von der KI genannt', 'Named by AI'), bruch(a.ki, getestet)) : ''}
          ${signale.map(x => fakt(x.signal, esc(x.wert), istUrl(x.quelle_url) ? herkunftTag('quelle', x.quelle_url) : '')).join('')}
        </dl>
        <div class="sl-s8">
          ${s.staerke || s.schwaeche ? `<div class="sl-sw">${s.staerke ? `<div class="sl-sw-k"><p class="sl-mini">${t('Stärke', 'Strength')}</p><p>${esc(s.staerke)}</p></div>` : ''}${s.schwaeche ? `<div class="sl-sw-k sl-sw-schwach"><p class="sl-mini">${t('Schwäche · deine Chance', 'Weakness · your opening')}</p><p>${esc(s.schwaeche)}</p></div>` : ''}</div>` : ''}
          ${liste(s.schwerpunkte).length ? `<p class="sl-mini">${t('Strategie', 'Strategy')}</p><ul class="sl-chips">${liste(s.schwerpunkte).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          ${liste(s.massnahmen).length ? `<p class="sl-mini">${t('Maßnahmen', 'Measures')}</p><ul class="sl-chips sl-chips-leer">${liste(s.massnahmen).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
          ${s.werbung ? `<p class="sl-text"><b>${t('Werbung: ', 'Ads: ')}</b>${esc(s.werbung)}</p>` : ''}
          ${s.wirkung ? `<p class="sl-text"><span class="sl-pill sl-pill-${esc(s.wirkung)}">${esc(ERFOLG[s.wirkung] || s.wirkung)}</span> ${esc(s.wirkung_grund || '')}</p>` : ''}
          ${s.lernen ? `<p class="sl-lernen"><b>${t('Übernehmen', 'Adopt')}</b>${esc(s.lernen)}</p>` : ''}
        </div>
      </div>`);
  });

  /* ---------- 6b Angebot und Preise, 6c Lücken im Markt ---------- */
  const det = liste(ki.wettbewerb_detail).filter(d => d && d.name).slice(0, 4);
  const FAKT_T = { einstieg: t('Einstieg', 'Entry price'), beispiel: t('Typisch', 'Typical'), lieferung: t('Lieferung', 'Delivery'), konditionen: t('Rückgabe', 'Returns'), extras: 'Extras' };
  const faktZ = Object.keys(FAKT_T).filter(k => det.some(d => d.fakten && d.fakten[k]));
  if (det.length > 1 && faktZ.length) {
    const stern = det.some(d => faktZ.some(k => { const f = d.fakten[k]; return f && !f.belegt && /[0-9]/.test(f.wert); }));
    folie('weiss', t('Wettbewerb · Angebot', 'Competition · offer'), t('Preise nebeneinander', 'Prices side by side'), `
      <div class="sl-tab-wrap" role="region" tabindex="0" aria-label="${t('Angebot und Preise im Vergleich', 'Offer and prices compared')}"><table class="sl-tab">
        <thead><tr><th scope="col"><span class="sl-vh">${t('Merkmal', 'Feature')}</span></th>${det.map(d => `<th scope="col">${d.eigen ? t('Du', 'You') : esc(d.name)}</th>`).join('')}</tr></thead>
        <tbody>${faktZ.map(k => `<tr><th scope="row">${FAKT_T[k]}</th>${det.map(d => { const f = d.fakten[k]; return `<td class="${d.eigen ? 'du' : ''}">${f ? esc(f.wert) + (!f.belegt && /[0-9]/.test(f.wert) ? '*' : '') : '–'}</td>`; }).join('')}</tr>`).join('')}</tbody>
      </table></div>
      <p class="sl-fuss-text">${t('Gelesen auf den Websites der Anbieter. „k. A.“ heißt: nicht gefunden.', 'Read on the providers\' websites. “n/a” means not found.')}${stern ? ' ' + t('* Zahl nicht automatisch bestätigt.', '* Figure not confirmed automatically.') : ''}</p>`);
  }
  const tief = syn.wettbewerb_tief || {}, luecken = liste(tief.luecken).filter(l => l && l.titel).slice(0, 3);
  if (luecken.length) {
    folie('mint', t('Wettbewerb · Chancen', 'Competition · openings'), t('Wo du gewinnen kannst', 'Where you can win'), `
      ${tief.platz ? `<p class="sl-lead">${esc(tief.platz)}</p>` : ''}
      <div class="sl-karten sl-karten-${luecken.length}">${luecken.map(l => `<div class="sl-karte"><p class="sl-karte-t">${esc(l.titel)}</p>${l.beleg ? `<p class="sl-text">${esc(l.beleg)}</p>` : ''}<p class="sl-text"><b>${t('Dein Zug: ', 'Your move: ')}</b>${esc(l.zug)}</p></div>`).join('')}</div>`);
  }

  /* ---------- 7 Du im Vergleich (Balken) ---------- */
  if (wRoh.length) {
    const panel = (titel, wert) => `<div class="sl-panel"><p class="sl-mini">${titel}</p><ul class="sl-vg">${akteure.map(a => { const w = wert(a); return `<li class="${a.du ? 'du' : ''}"><span class="sl-vg-n">${esc(a.name)}</span>${balken(w ? w.p : 0, a.du ? 'sl-akzent' : 'sl-grau')}<span class="sl-vg-z">${w ? w.txt : '–'}</span></li>`; }).join('')}</ul></div>`;
    const panels = [];
    if (akteure.some(a => sterneZahl(a.bewertung) != null)) panels.push(panel(t('Bewertungen', 'Reviews'), a => { const s = sterneZahl(a.bewertung); return s == null ? null : { p: (s / 5) * 100, txt: bewText(a) }; }));
    if (getestet) panels.push(panel(t('Von der KI genannt', 'Named by AI'), a => (a.ki == null ? null : { p: pct(a.ki, getestet), txt: bruch(a.ki, getestet) })));
    if (akteure.some(a => a.sp && a.sp.gezaehlt)) panels.push(panel(t('Website-Check', 'Website check'), a => (a.sp && a.sp.gezaehlt ? { p: pct(a.sp.erfuellt, a.sp.gezaehlt), txt: bruch(a.sp.erfuellt, a.sp.gezaehlt) } : null)));
    if (akteure.some(a => a.kanaele.length)) panels.push(panel(t('Aktive Kanäle', 'Active channels'), a => (a.kanaele.length ? { p: pct(aktivN(a), KANAL_ALLE.length), txt: bruch(aktivN(a), KANAL_ALLE.length) } : null)));
    if (panels.length) folie('navy', t('Wettbewerb', 'Competition'), t('Du im Vergleich', 'You compared'), `<div class="sl-panels sl-panels-${panels.length}">${panels.join('')}</div>`);
  }

  /* ---------- 8 Branchen-Kennzahlen ---------- */
  const bm = liste(syn.benchmark_vergleich).filter(b => b && b.kennzahl).slice(0, 6);
  if (bm.length) {
    folie('mint', t('Branche · Kennzahlen', 'Industry · key figures'), t('Die Zahlen, die in deiner Branche zählen', 'The figures that count in your industry'), `
      <div class="sl-tab-wrap" role="region" tabindex="0" aria-label="${t('Branchen-Kennzahlen', 'Industry key figures')}"><table class="sl-tab sl-bm">
        <thead><tr><th scope="col">${t('Kennzahl', 'Key figure')}</th><th scope="col">${t('Branche', 'Industry')}</th><th scope="col">${t('Du', 'You')}</th><th scope="col">${t('Stand', 'Status')}</th><th scope="col" class="sl-c-weit">${t('Was das heißt', 'What it means')}</th></tr></thead>
        <tbody>${bm.map(b => `<tr><th scope="row"><b>${esc(b.fachbegriff || b.kennzahl)}</b><small>${esc(b.erklaerung || (b.fachbegriff ? b.kennzahl : ''))}</small></th><td class="sl-c-zahl">${esc(b.branchenwert)}<small>${esc(b.quelle || '')}</small></td><td class="sl-c-zahl">${esc(b.du) || '–'}</td><td>${q(VGL_Q[b.status] || 'unklar')}${esc(VGL[b.status] || VGL.unbekannt)}</td><td class="sl-c-weit">${esc(b.einordnung || '')}</td></tr>`).join('')}</tbody>
      </table></div>
      <p class="sl-fuss-text">${t('Werte mit ≈ sind Schätzungen aus deiner Website oder der Umsatzschätzung.', 'Values with ≈ are estimates from your website or the revenue estimate.')}</p>`);
  }

  /* ---------- 9 Erfolgsfaktoren der Branche ---------- */
  const ef = liste(syn.erfolgsfaktoren).filter(e => e && e.begriff).slice(0, 5);
  if (ef.length) {
    folie('weiss', t('Branche · Erfolgsfaktoren', 'Industry · success factors'), t('Worauf es in deiner Branche ankommt', 'What matters in your industry'), `
      <ol class="sl-ef">${ef.map((e, i) => `<li><span class="sl-n">${i + 1}</span><div class="sl-ef-kopf"><b>${esc(e.begriff)}</b>${e.erklaerung ? `<small>${esc(e.erklaerung)}</small>` : ''}</div><p class="sl-ef-warum">${esc(e.warum || '')}</p><p class="sl-ef-stand">${q(e.stand)}<b>${esc(BEW[e.stand] || BEW.unklar)}</b>${e.befund ? `<span>${esc(e.befund)}</span>` : ''}</p></li>`).join('')}</ol>`);
  }

  /* ---------- 10 KI-Sichtbarkeit ---------- */
  if (fragen.length) {
    folie('navy', t('KI-Sichtbarkeit', 'AI visibility'), t(`In ${genannt} von ${getestet} Fragen genannt`, `Named in ${genannt} of ${getestet} questions`), `
      <div class="sl-raster">
        <div class="sl-s4"><p class="sl-zahl-xxl">${pct(genannt, getestet)}<small>%</small></p>${balken(pct(genannt, getestet), 'sl-akzent')}<p class="sl-kz-t">${t('der getesteten Kundenfragen nennen dich in ChatGPT & Co.', 'of the tested customer questions name you in ChatGPT & co.')}</p></div>
        <ol class="sl-s8 sl-fragen">${fragen.slice(0, 6).map(f => {
          const ja = f && f.genannt === true;
          const statt = liste(f && f.stattdessen).map(a => a && a.name).filter(Boolean).slice(0, 3);
          return `<li class="${ja ? 'ja' : 'nein'}"><span class="sl-fr-st">${ja ? (f.platz ? t('Platz ', '#') + esc(f.platz) : t('genannt', 'named')) : t('fehlt', 'missing')}</span><span class="sl-fr-t">„${esc(f && f.frage)}“${!ja && statt.length ? `<small>${t('Stattdessen genannt: ', 'Named instead: ')}${esc(statt.join(', '))}</small>` : ''}</span></li>`;
        }).join('')}</ol>
      </div>`);
  }

  /* ---------- 11 Bereiche im Überblick ---------- */
  if (kats.length) {
    folie('weiss', t('Alle Bereiche', 'All areas'), t('Wo du stehst', 'Where you stand'), `
      <ul class="sl-bars">${kats.map(k => {
        const g = zahlOder(k.gut, 0), b = zahlOder(k.bewertet, 0), p = pct(g, b);
        return `<li><span class="sl-bars-n">${esc(k.titel || k.id)}</span>${balken(p, p >= 60 ? 'sl-akzent' : p >= 30 ? 'sl-grau' : 'sl-signal')}<span class="sl-bars-z">${bruch(g, b)}</span></li>`;
      }).join('')}</ul>`);
  }

  /* ---------- 12 Je Bereich eine Folie ---------- */
  kats.forEach((k, ki2) => {
    const punkte = liste(k.punkte);
    const g = zahlOder(k.gut, 0), b = zahlOder(k.bewertet, punkte.length);
    const hebel = liste(k.ausbau)[0];
    folie(ki2 % 2 ? 'weiss' : 'stein', t('Bereich', 'Area'), esc(k.titel || k.id), `
      <div class="sl-raster">
        <div class="sl-s3"><p class="sl-zahl-xxl">${bruch(g, b)}</p>${balken(pct(g, b), 'sl-akzent')}<p class="sl-kz-t">${t('Punkte gut', 'points good')}</p>
          ${hebel ? `<div class="sl-hebel"><p class="sl-mini">${t('Größter Hebel', 'Biggest lever')}</p><p class="sl-hebel-t">${esc(hebel.titel)}</p>${hebel.erster_schritt ? `<p class="sl-hebel-s">${esc(hebel.erster_schritt)}</p>` : ''}${hebel.wirkung ? meter(hebel.wirkung, t('Wirkung', 'Impact')) : ''}</div>` : ''}
        </div>
        <ul class="sl-s9 sl-punkte">${punkte.slice(0, 6).map(p => `<li>${q(p && p.bewertung)}<div><p class="sl-pk-kopf"><b>${esc(p && p.titel)}</b><em>${esc(BEW[p && p.bewertung] || '')}</em></p>${p && p.befund ? `<p class="sl-pk-t">${esc(p.befund)}</p>` : ''}${p && p.verbesserung && p.bewertung !== 'gut' ? `<p class="sl-pk-v">→ ${esc(p.verbesserung)}</p>` : ''}</div></li>`).join('')}</ul>
      </div>`);
  });

  /* ---------- 13 Ideen mit Kennzahl ---------- */
  const ideen = liste(syn.wettbewerb_ideen).filter(i => i && i.titel).slice(0, 3);
  if (ideen.length) {
    folie('mint', t('Ideen', 'Ideas'), t('Was es bringen kann', 'What it can bring'), `
      <div class="sl-karten sl-karten-${ideen.length}">${ideen.map(i => { const kz = i.kennzahl || {};
        return `<div class="sl-karte">
        <p class="sl-karte-z">${esc(kz.wert || '–')}</p>
        ${kz.bezug ? `<p class="sl-karte-b">${esc(kz.bezug)} ${herkunftTag(kz.herkunft, kz.quelle_url)}</p>` : ''}
        <p class="sl-karte-t">${esc(i.titel)}</p>
        ${i.idee ? `<p class="sl-text">${esc(i.idee)}</p>` : ''}
        ${i.vorbild ? `<p class="sl-klein">${t('Vorbild: ', 'Role model: ')}${esc(i.vorbild)}</p>` : ''}
        <p class="sl-meters">${meter(i.potenzial, t('Potenzial', 'Potential'))}${meter(i.aufwand, t('Aufwand', 'Effort'))}</p>
      </div>`; }).join('')}</div>`);
  }

  /* ---------- 14 Kanäle ---------- */
  const stufeVon = (a, k) => a.kanaele.find(z => z && z.kanal === k) || null;
  const zeilen = KANAL_ALLE.filter(k => akteure.some(a => { const x = stufeVon(a, k); return x && x.stufe !== 'keins' && x.stufe !== 'unklar'; }));
  if (zeilen.length) {
    const sig = x => { const st = x ? x.stufe : 'unklar'; const n = STUFE_N[st]; return `<span class="sl-sig" title="${esc(STUFE_T[st] || st)}">${n == null ? '<i class="q">?</i>' : [1, 2, 3].map(b => `<i class="${b <= n ? 'an' : ''}"></i>`).join('')}</span><span class="sl-vh">${esc(STUFE_T[st] || st)}</span>${x && x.follower ? `<small class="sl-fol">${esc(x.follower)}</small>` : ''}`; };
    const soc = syn.social || {};
    folie('weiss', t('Social Media', 'Social media'), t('Wo die Kundschaft scrollt', 'Where customers scroll'), `
      <div class="sl-tab-wrap" role="region" tabindex="0" aria-label="${t('Kanäle im Vergleich', 'Channels compared')}"><table class="sl-tab sl-matrix"><thead><tr><th scope="col"><span class="sl-vh">${t('Kanal', 'Channel')}</span></th>${akteure.map(a => `<th scope="col" class="${a.du ? 'du' : ''}">${esc(a.name)}</th>`).join('')}</tr></thead>
      <tbody>${zeilen.map(k => `<tr><th scope="row">${esc(k)}</th>${akteure.map(a => `<td class="${a.du ? 'du' : ''}">${sig(stufeVon(a, k))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="sl-legende">${['aktiv', 'gelegentlich', 'kaum', 'keins'].map(s => `<span><span class="sl-sig">${[1, 2, 3].map(b => `<i class="${b <= STUFE_N[s] ? 'an' : ''}"></i>`).join('')}</span>${esc(STUFE_T[s])}</span>`).join('')}</p>
      ${soc.empfehlung ? `<p class="sl-lernen"><b>${t('Empfehlung', 'Recommendation')}</b>${esc(soc.empfehlung)}</p>` : ''}`);
  }

  /* ---------- 15 Wachstumsidee ---------- */
  const hi = (syn.wachstum && syn.wachstum.hauptidee) || null;
  if (hi && hi.titel) {
    const ablauf = liste(hi.ablauf).filter(s => s && (s.titel || s.text)).slice(0, 4);
    folie('navy', t('Wachstum', 'Growth'), esc(hi.titel), `
      ${hi.kernidee ? `<p class="sl-lead">${esc(hi.kernidee)}</p>` : ''}
      ${hi.zielgruppe || hi.warum ? `<dl class="sl-fakten sl-fakten-quer">${hi.zielgruppe ? fakt(t('Zielgruppe', 'Target group'), esc(hi.zielgruppe)) : ''}${hi.warum ? fakt(t('Warum es passt', 'Why it fits'), esc(hi.warum)) : ''}</dl>` : ''}
      ${ablauf.length ? `<ol class="sl-ablauf sl-ablauf-${ablauf.length}">${ablauf.map((s, i) => `<li><span class="sl-n">${i + 1}</span><b>${esc(s.titel || '')}</b>${s.text ? `<span>${esc(s.text)}</span>` : ''}</li>`).join('')}</ol>` : ''}
      <p class="sl-meters">${meter(hi.potenzial, t('Potenzial', 'Potential'))}${meter(hi.aufwand, t('Aufwand', 'Effort'))}</p>`);
  }

  /* ---------- 16 Rechenbeispiel ---------- */
  const sz = syn.szenario;
  if (sz && sz.ergebnis) {
    folie('stein', t('Rechenbeispiel', 'Worked example'), esc(sz.titel || t('Was es bringen kann', 'What it can bring')), `
      <div class="sl-raster">
        <div class="sl-s7"><p class="sl-riesig">${esc(sz.ergebnis)}</p>${sz.rechnung ? `<p class="sl-rechnung">${esc(sz.rechnung)}</p>` : ''}</div>
        <dl class="sl-s5 sl-fakten">${liste(sz.annahmen).slice(0, 5).map(a => fakt(a && a.groesse, `<b>${esc(a && a.wert)}</b>`, herkunftTag(a && a.herkunft, a && a.quelle_url))).join('')}</dl>
      </div>`);
  }

  /* ---------- 17 Automatisieren und ausbauen ---------- */
  const loes = liste(syn.aice_loesungen).filter(x => x && x.titel).slice(0, 3);
  if (loes.length) {
    const ART = EN ? { ki_agent: 'AI agent', chatbot: 'Chatbot', automation: 'Automation', website_funktion: 'Website feature', analytics: 'Analytics', shop: 'Shop' } : { ki_agent: 'KI-Agent', chatbot: 'Chatbot', automation: 'Automation', website_funktion: 'Website-Funktion', analytics: 'Analytics', shop: 'Shop' };
    folie('navy', t('Automatisieren', 'Automate'), t('Wo KI dir Arbeit abnimmt', 'Where AI takes work off your plate'), `
      <div class="sl-karten sl-karten-${loes.length} sl-loes">${loes.map(l => `<div class="sl-karte${l.top ? ' sl-top-karte' : ''}">
        <p class="sl-karte-kopf"><span class="sl-mini">${esc(ART[l.art] || l.art)}</span>${l.top ? `<span class="sl-top">${t('Größter Hebel', 'Biggest lever')}</span>` : ''}</p>
        <p class="sl-karte-t">${esc(l.titel)}</p>
        ${l.nutzen ? `<p class="sl-karte-z">${esc(l.nutzen)}</p><p class="sl-karte-b">${esc(l.nutzen_bezug)} ${herkunftTag(l.nutzen_herkunft, l.quelle_url)}</p>` : ''}
        ${l.problem ? `<p class="sl-text"><b>${t('Heute: ', 'Today: ')}</b>${esc(l.problem)}</p>` : ''}
        ${liste(l.ablauf).length ? `<ol class="sl-mini-ablauf">${liste(l.ablauf).slice(0, 3).map((z, i) => `<li><span class="sl-n sl-n-klein">${i + 1}</span>${esc(z)}</li>`).join('')}</ol>` : ''}
        <p class="sl-meters">${meter(l.potenzial, t('Potenzial', 'Potential'))}${meter(l.aufwand, t('Aufwand', 'Effort'))}</p>
        ${l.top && l.warum_top ? `<p class="sl-karte-fuss">${esc(l.warum_top)}</p>` : ''}
      </div>`).join('')}</div>`);
  }

  /* ---------- 18 Nächste Schritte ---------- */
  const schritte = liste(syn.naechste_schritte).filter(s => s && s.titel).slice(0, 5);
  if (schritte.length) {
    folie('mint', t('Nächste Schritte', 'Next steps'), t('Damit fängst du an', 'Start here'), `
      <ol class="sl-schritte">${schritte.map((s, i) => `<li><span class="sl-n">${i + 1}</span><div><p class="sl-pk-kopf"><b>${esc(s.titel)}</b>${i === 0 && schritte.length > 1 ? `<span class="sl-top">${t('Zuerst', 'First')}</span>` : ''}</p>${s.text ? `<p class="sl-pk-t">${esc(s.text)}</p>` : ''}</div>${s.wirkung ? meter(s.wirkung, t('Wirkung', 'Impact')) : '<span></span>'}</li>`).join('')}</ol>
      <p class="sl-fuss-text">${t('Erstellt mit KI und Websuche. Eine Einschätzung, bitte prüfen.', 'Created with AI and web search. An assessment, please check.')}</p>`);
  }

  const marke = beispiel ? t('Beispiel · erfundene Daten', 'Sample · invented data') : (testdaten ? t('Lokale Testdaten', 'Local test data') : '');
  const n = folien.length;
  return ohneStriche(`<div class="sl-spur" tabindex="-1">${folien.map((f, i) => `<section class="sl-folie sl-${f.ton} ${f.cls}" role="group" aria-roledescription="${t('Folie', 'slide')}" aria-label="${i + 1} ${t('von', 'of')} ${n}: ${esc(f.kicker)}">
  <div class="sl-innen">
    <p class="sl-kicker"><span>${String(i + 1).padStart(2, '0')}</span>${esc(f.kicker)}${marke ? `<em class="sl-marke">${esc(marke)}</em>` : ''}</p>
    <h2 class="sl-titel">${f.titel}</h2>
    <div class="sl-inhalt">${f.inhalt}</div>
  </div>
</section>`).join('')}</div>`, EN);
}
window.AICE_SLIDES = { html: slidesHtml };
})();
