import { ohneStriche } from './laien.mjs';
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

export function slidesHtml(daten, opt) {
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

export const SLIDES_CSS = `
.sl{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#0b1830;color:#fff;
  font:400 16px/1.45 "Inter Tight","Helvetica Neue",Helvetica,Arial,sans-serif;font-feature-settings:"tnum" 1;
  --sl-navy:#0b1830;--sl-navy-linie:#2a4672;--sl-mint:#5eead4;--sl-mint-dunkel:#0f766e;--sl-signal:#ff4a1c;--sl-stein:#e4e8ee;--sl-grau:#4a5568;--sl-hell:#c3cee0;
  --sl-serif:"Instrument Serif","Iowan Old Style",Georgia,serif}
.sl *{box-sizing:border-box;hyphens:manual;-webkit-hyphens:manual}
.sl :is(h2,p,ul,ol,dl,dd,dt){margin:0;padding:0}
.sl :is(ul,ol){list-style:none}
.sl[hidden]{display:none}
.sl-kopf{display:flex;align-items:center;gap:16px;padding:12px clamp(16px,4vw,40px);border-bottom:1px solid var(--sl-navy-linie)}
.sl-kopf-marke{font-weight:800;letter-spacing:-.01em}
.sl-kopf-marke span{color:var(--sl-hell);font-weight:400}
.sl-zaehler{margin-left:auto!important;font-weight:700;font-variant-numeric:tabular-nums;color:var(--sl-hell)}
.sl-zu{appearance:none;border:2px solid #fff;background:transparent;color:#fff;font-family:inherit;font-size:15px;font-weight:700;line-height:1;min-height:44px;min-width:44px;padding:0 14px;border-radius:0;cursor:pointer}
.sl-zu:hover,.sl-zu:focus-visible{background:#fff;color:var(--sl-navy)}
.sl-spur{flex:1;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scroll-behavior:smooth;scrollbar-width:none;outline:0}
.sl-spur::-webkit-scrollbar{display:none}

/* Flächen */
.sl-folie{flex:0 0 100%;width:100%;scroll-snap-align:start;scroll-snap-stop:always;overflow-y:auto;display:flex;align-items:center;justify-content:center;padding:clamp(22px,4vw,56px) clamp(18px,5vw,72px);
  --fg:var(--sl-navy);--bg:#fff;--akzent:var(--sl-mint-dunkel);--linie:var(--sl-navy);--linie-l:rgba(11,24,48,.18);--ruhig:var(--sl-grau);--bahn:var(--sl-stein);--fl:rgba(11,24,48,.04);
  background:var(--bg);color:var(--fg)}
.sl-navy{--fg:#fff;--bg:var(--sl-navy);--akzent:var(--sl-mint);--linie:#fff;--linie-l:var(--sl-navy-linie);--ruhig:var(--sl-hell);--bahn:var(--sl-navy-linie);--fl:rgba(255,255,255,.05)}
.sl-stein{--bg:var(--sl-stein);--bahn:#fff;--fl:rgba(255,255,255,.55)}
.sl-mint{--bg:var(--sl-mint);--akzent:var(--sl-navy);--ruhig:#16324f;--linie-l:rgba(11,24,48,.25);--bahn:rgba(255,255,255,.55);--fl:rgba(255,255,255,.35)}
.sl-innen{width:100%;max-width:1240px;margin:auto 0}

/* Typo */
.sl-kicker{display:flex;align-items:center;flex-wrap:wrap;gap:14px;margin:0 0 14px!important;padding-bottom:10px;border-bottom:2px solid var(--linie);font-size:14px;font-weight:700;letter-spacing:0;color:var(--fg)}
.sl-kicker span{font-weight:900;color:var(--akzent);font-variant-numeric:tabular-nums}
.sl-marke{margin-left:auto;font-style:normal;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:var(--sl-signal);padding:4px 10px}
.sl .sl-titel{font-family:"Inter Tight","Helvetica Neue",Helvetica,Arial,sans-serif;color:var(--fg);text-transform:none;margin:0 0 clamp(18px,2.6vw,30px);font-size:clamp(30px,4.8vw,64px);line-height:.98;font-weight:900;letter-spacing:-.045em;overflow-wrap:anywhere;text-wrap:balance;max-width:none}
.sl-domain{display:block;font-size:clamp(44px,8.6vw,124px);letter-spacing:-.06em;line-height:.9}
.sl-lead{margin:0 0 clamp(18px,2.4vw,28px)!important;max-width:44ch;font:italic 400 clamp(21px,2.4vw,32px)/1.2 var(--sl-serif);color:var(--fg)}
.sl-navy .sl-lead{color:var(--sl-hell)}
.sl-mini{display:block;margin:0 0 8px!important;font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--ruhig)}
.sl-mini-signal{color:var(--sl-signal)}
.sl-text{margin-top:10px!important;font-size:15px;line-height:1.45;color:var(--fg)}
.sl-klein{font-size:13px;color:var(--ruhig)}
.sl-vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.sl small{font-size:.55em;font-weight:600;color:var(--ruhig)}
.sl small.sl-br{display:inline;margin:0;font-size:.6em}
.sl-fuss-text{margin-top:20px!important;padding-top:10px;border-top:1px solid var(--linie-l);font-size:13px;color:var(--ruhig)}

/* Raster */
.sl-raster{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:clamp(14px,2.4vw,32px);row-gap:22px;align-items:start}
.sl-s3{grid-column:span 3}.sl-s4{grid-column:span 4}.sl-s5{grid-column:span 5}.sl-s7{grid-column:span 7}.sl-s8{grid-column:span 8}.sl-s9{grid-column:span 9}
.sl-spalten2{display:grid;grid-template-columns:1fr 1fr;gap:clamp(18px,4vw,56px)}

/* Zahlen und Balken */
.sl-zahl-xl{font-size:clamp(40px,5.4vw,76px);font-weight:900;line-height:.9;letter-spacing:-.05em}
.sl-zahl-xxl{font-size:clamp(56px,8vw,116px);font-weight:900;line-height:.88;letter-spacing:-.06em}
.sl-riesig{font-size:clamp(40px,6.4vw,92px);font-weight:900;line-height:.92;letter-spacing:-.055em;color:var(--fg);margin-bottom:14px!important}
.sl-kz{display:grid;grid-template-columns:repeat(3,1fr);border-top:2px solid var(--linie)}
.sl-kz-2{grid-template-columns:repeat(2,1fr)}.sl-kz-1{grid-template-columns:1fr}
.sl-kz-z{padding:18px clamp(12px,2vw,26px) 0 0;border-right:1px solid var(--linie-l)}
.sl-kz-z+.sl-kz-z{padding-left:clamp(12px,2vw,26px)}
.sl-kz-z:last-child{border-right:0}
.sl-kz-z .sl-balken,.sl-s4 .sl-balken,.sl-s3 .sl-balken{margin:14px 0 10px}
.sl-kz-t{font-size:15px;line-height:1.3;color:var(--ruhig)}
.sl-kurz{margin-top:24px!important;max-width:70ch;font-size:16px;color:var(--ruhig)}
.sl-balken{display:block;height:10px;background:var(--bahn);overflow:hidden}
.sl-balken i{display:block;height:100%;background:var(--ruhig)}
.sl-balken .sl-akzent{background:var(--akzent)}
.sl-balken .sl-signal{background:var(--sl-signal)}
.sl-balken .sl-grau{background:var(--ruhig);opacity:.55}
.sl-unter{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-bottom:8px!important;font-weight:700;color:var(--ruhig)}
.sl-rechnung{margin-top:16px!important;padding:12px 14px;background:var(--fl);border-left:3px solid var(--akzent);font:600 clamp(14px,1.5vw,18px)/1.4 ui-monospace,Menlo,monospace}

/* Status-Quadrate wie im PDF */
.sl-q{display:inline-block;width:14px;height:14px;flex:0 0 14px;margin-right:8px;vertical-align:-2px;background:var(--fg)}
.sl-q-gut{background:var(--akzent)}
.sl-q-ausbaufaehig{background:linear-gradient(135deg,var(--fg) 50%,transparent 50%);box-shadow:inset 0 0 0 2px var(--fg)}
.sl-q-fehlt{background:var(--sl-signal)}
.sl-q-unklar{background:transparent;box-shadow:inset 0 0 0 2px var(--ruhig)}
.sl-tag{display:inline-block;margin-left:6px;padding:1px 7px;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;border:1.5px solid var(--ruhig);color:var(--ruhig);text-decoration:none;white-space:nowrap;vertical-align:1px}
.sl-tag-ok{border-color:var(--akzent);color:var(--akzent)}
.sl-tag-annahme{border-color:var(--sl-signal);color:var(--sl-signal)}
a.sl-tag:hover{background:var(--akzent);color:var(--bg)}

/* Fakten-Listen */
.sl-fakten{border-top:2px solid var(--linie)}
.sl-fakt{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:baseline;padding:10px 0;border-bottom:1px solid var(--linie-l)}
.sl-fakt dt{font-size:14px;color:var(--ruhig)}
.sl-fakt dd{text-align:right;font-size:15px}
.sl-fakt dd b{font-size:clamp(18px,1.8vw,24px);font-weight:900;letter-spacing:-.02em}
.sl-s4.sl-fakten .sl-fakt{grid-template-columns:1fr}
.sl-s4.sl-fakten .sl-fakt dd{text-align:left}
.sl-fakten-quer{display:grid;grid-template-columns:1fr 1fr;column-gap:32px;margin-bottom:22px}
.sl-fakten-quer .sl-fakt{grid-template-columns:1fr}
.sl-fakten-quer .sl-fakt dd{text-align:left}

/* Nummerierte Listen */
.sl-n{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;flex:0 0 34px;background:var(--fg);color:var(--bg);font-weight:900;font-size:15px}
.sl-n-klein{width:22px;height:22px;flex-basis:22px;font-size:12px;margin-right:8px}
.sl-nliste li{display:grid;grid-template-columns:34px 1fr;gap:14px;align-items:start;padding:14px 0;border-top:1px solid var(--linie-l);font-size:clamp(16px,1.6vw,20px);font-weight:600}
.sl-nliste li:first-child{border-top:2px solid var(--linie)}
.sl-nliste .sl-n{background:var(--akzent);color:#fff}
.sl-nliste-signal .sl-n{background:var(--sl-signal)}

/* Umsatz-Spannen */
.sl-spannen li{display:grid;grid-template-columns:minmax(110px,200px) 1fr minmax(200px,280px) 110px;gap:16px;align-items:center;padding:16px 0;border-top:1px solid var(--linie-l)}
.sl-spannen li:first-child{border-top:2px solid var(--linie)}
.sl-sp-n{font-weight:800;font-size:17px}
.sl-spannen .du .sl-sp-n{color:var(--akzent)}
.sl-sp-bahn{position:relative;display:block;height:22px;background:var(--bahn)}
.sl-sp-bahn i{position:absolute;top:0;bottom:0;background:var(--fg)}
.sl-spannen .du .sl-sp-bahn i{background:var(--akzent)}
.sl-sp-z{text-align:right;font-weight:900;font-size:clamp(16px,1.6vw,21px);letter-spacing:-.02em}

/* Tabellen */
.sl-tab-wrap{overflow-x:auto}
.sl-tab{border-collapse:collapse;width:100%;min-width:640px}
.sl-tab th,.sl-tab td{padding:12px 10px;border-top:1px solid var(--linie-l);text-align:left;vertical-align:top;font-size:15px}
.sl-tab thead th{border-top:0;border-bottom:2px solid var(--linie);font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--ruhig);vertical-align:bottom}
.sl-tab tbody th{font-weight:800}
.sl-tab th small,.sl-tab td small{display:block;margin-top:3px;font-size:12px;font-weight:500}
.sl-tab .du{background:rgba(94,234,212,.14)}
.sl-navy .sl-tab .du{background:rgba(94,234,212,.12)}
.sl-tab .du th{color:var(--akzent)}
.sl-profil td{font-weight:700}
.sl-profil .sl-c-usp{font-weight:500;min-width:200px}
.sl-c-zahl{font-weight:900;font-size:17px!important;white-space:nowrap}
.sl-c-weit{min-width:220px;color:var(--ruhig)}
.sl-mint .sl-c-weit{color:var(--fg)}
.sl-matrix th,.sl-matrix td{text-align:center}
.sl-matrix tbody th{text-align:left}
.sl-fol{display:block;font-size:11px!important}

/* Mitbewerber */
.sl-sw{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px}
.sl-sw-k{padding:14px 16px;border-top:3px solid var(--akzent);background:var(--fl)}
.sl-sw-k p:last-child{font-weight:700;font-size:16px}
.sl-sw-schwach{border-top-color:var(--sl-signal)}
.sl-chips{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px!important}
.sl-chips li{font-size:14px;font-weight:700;padding:5px 10px;background:var(--fg);color:var(--bg)}
.sl-chips-leer li{background:transparent;color:var(--fg);box-shadow:inset 0 0 0 1.5px var(--fg);font-weight:600}
.sl-pill{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;padding:3px 8px;background:var(--bahn);color:var(--fg)}
.sl-pill-stark{background:var(--sl-mint);color:var(--sl-navy)}
.sl-pill-schwach{background:var(--sl-signal);color:#fff}
.sl-lernen{margin-top:16px!important;padding:12px 14px;background:var(--fl);border-left:3px solid var(--sl-signal);font-size:15px}
.sl-lernen b{display:block;margin-bottom:2px;font-size:12px;letter-spacing:.1em;text-transform:uppercase}

/* Panels */
.sl-panels{display:grid;grid-template-columns:repeat(2,1fr);gap:0 clamp(18px,3vw,40px)}
.sl-panels-1,.sl-panels-3 .sl-panel:first-child{grid-column:1/-1}
.sl-panel{padding:14px 0 18px;border-top:2px solid var(--linie)}
.sl-vg li{display:grid;grid-template-columns:minmax(80px,150px) 1fr 84px;gap:12px;align-items:center;padding:6px 0}
.sl-vg-n{font-size:14px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sl-vg .du .sl-vg-n{font-weight:900;color:var(--akzent)}
.sl-vg-z{text-align:right;font-weight:900;font-variant-numeric:tabular-nums}

/* Erfolgsfaktoren */
.sl-ef li{display:grid;grid-template-columns:34px minmax(0,1.1fr) minmax(0,1.2fr) minmax(0,1.3fr);gap:18px;align-items:start;padding:14px 0;border-top:1px solid var(--linie-l)}
.sl-ef li:first-child{border-top:2px solid var(--linie)}
.sl-ef-kopf b{display:block;font-size:clamp(17px,1.7vw,21px);font-weight:900;letter-spacing:-.02em;line-height:1.15}
.sl-ef-kopf small{display:block;margin-top:4px;font-size:13px}
.sl-ef-warum{font-size:15px}
.sl-ef-stand{font-size:14px}
.sl-ef-stand b{font-weight:800}
.sl-ef-stand span{display:block;margin-top:4px;color:var(--ruhig)}

/* KI-Fragen */
.sl-fragen li{display:grid;grid-template-columns:96px 1fr;gap:14px;align-items:start;padding:12px 0;border-top:1px solid var(--linie-l)}
.sl-fragen li:first-child{border-top:2px solid var(--linie)}
.sl-fr-st{display:inline-block;text-align:center;font-weight:800;font-size:12px;letter-spacing:.06em;text-transform:uppercase;padding:5px 8px;background:var(--akzent);color:var(--sl-navy)}
.sl-fragen .nein .sl-fr-st{background:var(--sl-signal);color:#fff}
.sl-fr-t{font-size:16px}
.sl-fr-t small{display:block;font-size:13px;margin-top:3px}

/* Bereiche */
.sl-bars li{display:grid;grid-template-columns:minmax(120px,260px) 1fr 90px;gap:18px;align-items:center;padding:14px 0;border-top:1px solid var(--linie-l)}
.sl-bars li:first-child{border-top:2px solid var(--linie)}
.sl-bars-n{font-weight:800;font-size:clamp(16px,1.6vw,20px)}
.sl-bars-z{text-align:right;font-size:30px;font-weight:900;letter-spacing:-.04em}
.sl-bars .sl-balken{height:20px}
.sl-punkte li{display:grid;grid-template-columns:14px 1fr;gap:12px;align-items:start;padding:11px 0;border-top:1px solid var(--linie-l)}
.sl-punkte li:first-child{border-top:2px solid var(--linie)}
.sl-punkte .sl-q{margin:3px 0 0}
.sl-pk-kopf{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 12px}
.sl-pk-kopf b{font-size:16px;font-weight:800}
.sl-pk-kopf em{font-style:normal;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--ruhig)}
.sl-pk-t{margin-top:3px!important;font-size:14px;color:var(--ruhig)}
.sl-pk-v{margin-top:3px!important;font-size:14px;font-weight:600}
.sl-hebel{margin-top:22px;padding:14px 16px;background:var(--fl);border-top:3px solid var(--akzent)}
.sl-hebel-t{margin-bottom:6px!important;font-weight:800;font-size:17px;line-height:1.25}
.sl-hebel-s{margin-bottom:10px!important;font-size:14px;color:var(--ruhig)}

/* Meter */
.sl-meters{display:flex;flex-wrap:wrap;gap:10px 22px;margin-top:14px!important}
.sl-meter{display:inline-flex;align-items:center;gap:8px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--ruhig)}
.sl-meter-b{display:inline-flex;gap:3px}
.sl-meter-b i{width:18px;height:8px;background:var(--bahn)}
.sl-meter-b i.an{background:var(--akzent)}

/* Karten */
.sl-karten{display:grid;grid-template-columns:repeat(3,1fr);gap:0;align-items:stretch;border-top:2px solid var(--linie)}
.sl-karten-1{grid-template-columns:minmax(0,640px)}
.sl-karten-2{grid-template-columns:repeat(2,1fr)}
.sl-karte{display:flex;flex-direction:column;gap:8px;padding:18px clamp(14px,2vw,24px) 18px 0;border-right:1px solid var(--linie-l)}
.sl-karte+.sl-karte{padding-left:clamp(14px,2vw,24px)}
.sl-karte:last-child{border-right:0}
.sl-karte-kopf{display:flex;align-items:center;justify-content:space-between;gap:10px}
.sl-karte-kopf .sl-mini{margin:0!important;color:var(--akzent)}
.sl-karte-z{font-size:clamp(40px,5vw,68px);font-weight:900;line-height:.9;letter-spacing:-.05em;color:var(--fg)}
.sl-karte-b{font-size:14px;font-weight:600;color:var(--ruhig)}
.sl-karte-t{font-size:clamp(18px,1.8vw,22px);font-weight:900;letter-spacing:-.02em;line-height:1.15}
.sl-karte-fuss{margin-top:auto!important;padding-top:12px;border-top:1px solid var(--linie-l);font-size:14px}
.sl-top{display:inline-block;margin-left:8px;border:1.5px solid var(--akzent);color:var(--akzent);font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;padding:3px 8px;white-space:nowrap}
.sl-top-karte{box-shadow:inset 0 3px 0 var(--akzent)}
.sl-loes.sl-karten-3{grid-template-columns:1.3fr 1fr 1fr}
.sl-mini-ablauf li{display:flex;align-items:center;padding:3px 0;font-size:14px}
.sl-mini-ablauf .sl-n{background:var(--akzent);color:var(--sl-navy)}

/* Ablauf, Schritte */
.sl-ablauf{display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin:4px 0 6px;border-top:2px solid var(--linie)}
.sl-ablauf-3{grid-template-columns:repeat(3,1fr)}.sl-ablauf-2{grid-template-columns:repeat(2,1fr)}.sl-ablauf-1{grid-template-columns:1fr}
.sl-ablauf li{display:flex;flex-direction:column;gap:8px;padding:16px 18px 16px 0;border-right:1px solid var(--linie-l)}
.sl-ablauf li+li{padding-left:18px}
.sl-ablauf li:last-child{border-right:0}
.sl-ablauf .sl-n{background:var(--akzent);color:var(--sl-navy)}
.sl-ablauf b{font-size:17px}
.sl-ablauf li>span:last-child:not(.sl-n){font-size:14px;color:var(--ruhig)}
.sl-schritte li{display:grid;grid-template-columns:34px 1fr auto;gap:16px;align-items:start;padding:14px 0;border-top:1px solid var(--linie-l)}
.sl-schritte li:first-child{border-top:2px solid var(--linie)}
.sl-schritte .sl-pk-kopf{justify-content:flex-start}
.sl-schritte .sl-pk-kopf b{font-size:clamp(17px,1.7vw,21px)}
.sl-schritte .sl-top{border-color:var(--sl-navy);color:var(--sl-navy)}
.sl-schritte .sl-pk-t{color:var(--fg)}

/* Signal-Stufen */
.sl-legende{display:flex;flex-wrap:wrap;gap:8px 18px;margin-top:14px!important;font-size:13px;color:var(--ruhig)}
.sl-legende>span{display:inline-flex;align-items:center;gap:6px}
.sl-sig{display:inline-flex;align-items:flex-end;justify-content:center;gap:3px;height:20px;width:30px}
.sl-sig i{width:6px;background:var(--bahn)}
.sl-sig i:nth-child(1){height:8px}.sl-sig i:nth-child(2){height:14px}.sl-sig i:nth-child(3){height:20px}
.sl-sig i.an{background:var(--akzent)}
.sl-sig i.q{width:auto;height:auto;background:none;font-style:normal;color:var(--ruhig);font-weight:800;align-self:center}

/* Rahmen unten */
.sl-fuss{display:flex;align-items:center;justify-content:center;gap:16px;padding:10px clamp(16px,4vw,40px) 14px;border-top:1px solid var(--sl-navy-linie)}
.sl-pfeil{appearance:none;width:48px;height:48px;border-radius:0;border:2px solid #fff;background:transparent;color:#fff;font-family:inherit;font-size:20px;font-weight:700;line-height:1;cursor:pointer}
.sl-pfeil:hover,.sl-pfeil:focus-visible{background:var(--sl-mint);border-color:var(--sl-mint);color:var(--sl-navy)}
.sl-pfeil:disabled{opacity:.3;cursor:default;background:transparent;color:#fff;border-color:#fff}
.sl-punkte-nav{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;max-width:60vw}
.sl-punkte-nav button{appearance:none;width:12px;height:6px;padding:0;border:0;border-radius:0;background:var(--sl-navy-linie);cursor:pointer;transition:width .2s}
.sl-punkte-nav button[aria-current="true"]{width:30px;background:var(--sl-mint)}
.sl a:focus-visible,.sl button:focus-visible,.sl [tabindex="0"]:focus-visible{outline:3px solid var(--sl-signal);outline-offset:2px}

@media (max-width:900px){
  .sl-raster{grid-template-columns:1fr}
  .sl-s3,.sl-s4,.sl-s5,.sl-s7,.sl-s8,.sl-s9{grid-column:1/-1}
  .sl-ef li{grid-template-columns:34px 1fr}
  .sl-ef-warum,.sl-ef-stand{grid-column:2}
  .sl-spannen li{grid-template-columns:1fr auto;gap:6px 12px}
  .sl-sp-bahn{grid-column:1/-1;grid-row:2}
  .sl-sp-h{grid-column:1/-1;grid-row:3}
  .sl-sp-h .sl-tag{margin-left:0}
}
@media (max-width:760px){
  .sl-kz,.sl-kz-2,.sl-spalten2,.sl-karten,.sl-karten-2,.sl-loes.sl-karten-3,.sl-panels,.sl-ablauf,.sl-ablauf-3,.sl-ablauf-2,.sl-sw,.sl-fakten-quer{grid-template-columns:1fr}
  .sl-kz-z,.sl-kz-z+.sl-kz-z{padding:14px 0;border-right:0;border-bottom:1px solid var(--linie-l)}
  .sl-karte,.sl-karte+.sl-karte{padding:16px 0;border-right:0;border-bottom:1px solid var(--linie-l)}
  .sl-ablauf li,.sl-ablauf li+li{padding:14px 0;border-right:0;border-bottom:1px solid var(--linie-l)}
  .sl-panels-3 .sl-panel:first-child{grid-column:auto}
  .sl-bars li{grid-template-columns:1fr 70px;gap:6px 12px}
  .sl-bars .sl-balken{grid-column:1/-1;grid-row:2}
  .sl-fragen li{grid-template-columns:84px 1fr}
  .sl-schritte li{grid-template-columns:34px 1fr}
  .sl-schritte .sl-meter{grid-column:2}
  .sl-folie{align-items:flex-start}
  .sl-marke{margin-left:0}
  .sl-punkte-nav{max-width:50vw}
}
@media (prefers-reduced-motion:reduce){.sl-spur{scroll-behavior:auto}.sl-punkte-nav button{transition:none}}
`;
