/* Automatisch erzeugt von build.py aus lib/report-slides.mjs – nicht von Hand ändern. */
(function () {
'use strict';
/* AICE Website-Report als Slides: eine Folie pro Kategorie, vor allem Zahlen und Balken.
   - slidesHtml(daten, opt) liefert nur das Folien-Band (<div class="sl-spur">…</div>) als HTML-String.
     opt: { sprache: 'de'|'en' }. Rahmen, Navigation und Tastatur baut check.js.
   - SLIDES_CSS: alle Stile unter .sl gekapselt. Keine Backticks, kein Dollar-Klammer, keine Backslashes (build.py).
   - Reine Funktion ohne DOM-Zugriff; build.py erzeugt daraus src/assets/neu/report-slides.js und .css.
   - Alle Texte aus Report und KI werden maskiert. Zahlen nur aus den Daten, nichts wird geschätzt. */

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const liste = a => (Array.isArray(a) ? a : []);
const zahlOder = (v, n) => (typeof v === 'number' && isFinite(v) ? v : n);

function slidesHtml(daten, opt) {
  opt = opt || {};
  daten = daten || {};
  const EN = (opt.sprache || daten.sprache) === 'en';
  const t = (de, en) => (EN ? en : de);

  const check = liste(daten.checks)[0] || {};
  const r = check.report || {};
  const ki = daten.ki || {};
  const syn = ki.synthese || {};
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
  const STUFE_N = { aktiv: 3, gelegentlich: 2, kaum: 1, keins: 0 };
  const STUFE_T = { aktiv: t('aktiv', 'active'), gelegentlich: t('gelegentlich', 'occasional'), kaum: t('kaum', 'rarely'), keins: t('kein Profil', 'no profile'), unklar: t('unklar', 'unclear') };
  const KANAL_ALLE = ['Instagram', 'Facebook', 'TikTok', 'Pinterest', 'YouTube', 'LinkedIn', 'Google-Profil', 'Newsletter'];

  /* ---------- Bausteine ---------- */
  const pct = (a, b) => (b ? Math.max(0, Math.min(100, Math.round((a / b) * 100))) : 0);
  function ring(a, b, ton) {
    const p = pct(a, b);
    return `<svg class="sl-ring sl-ton-${ton || 'mint'}" viewBox="0 0 36 36" aria-hidden="true"><circle class="sl-ring-g" cx="18" cy="18" r="15.9155"/><circle class="sl-ring-v" cx="18" cy="18" r="15.9155" stroke-dasharray="${p} ${100 - p}" stroke-dashoffset="25"/></svg>`;
  }
  const bruch = (a, b) => (b ? `<span class="sl-zahl">${esc(a)}<small>/${esc(b)}</small></span>` : '<span class="sl-zahl">–</span>');
  const balken = (p, ton) => `<span class="sl-balken"><i class="sl-ton-${ton || 'mint'}" style="width:${Math.max(0, Math.min(100, p))}%"></i></span>`;
  const punkt = st => `<i class="sl-pkt sl-pkt-${esc(st || 'unklar')}" aria-hidden="true"></i>`;
  const meter = (v, label) => { const n = { hoch: 3, mittel: 2, niedrig: 1 }[v] || 0; return `<span class="sl-meter"><span class="sl-meter-l">${esc(label)}</span><span class="sl-meter-b" aria-hidden="true">${[1, 2, 3].map(b => `<i class="${b <= n ? 'an' : ''}"></i>`).join('')}</span><span class="sl-vh">${esc(WIRK[v] || v || '')}</span></span>`; };
  const sterneZahl = b => { const v = parseFloat(String((b && b.sterne) || '').replace(',', '.')); return isFinite(v) ? v : null; };

  const folien = [];
  const folie = (kicker, titel, inhalt, cls) => folien.push({ kicker, titel, inhalt, cls: cls || '' });

  /* ---------- 1 Überblick ---------- */
  folie(t('Website-Report', 'Website report'), esc(domain || t('Deine Website', 'Your website')), `
    ${syn.titel ? `<p class="sl-lead">${esc(syn.titel)}</p>` : ''}
    <div class="sl-kacheln">
      <div class="sl-kachel">${ring(gutSum, bewSum)}<div>${bruch(gutSum, bewSum)}<p>${t('Prüfpunkte gut', 'checkpoints good')}</p></div></div>
      <div class="sl-kachel">${ring(genannt, getestet, 'signal')}<div>${bruch(genannt, getestet)}<p>${t('Kundenfragen, in denen die KI dich nennt', 'customer questions where AI names you')}</p></div></div>
      <div class="sl-kachel">${ring(techErf, techGep, 'hell')}<div>${bruch(techErf, techGep)}<p>${t('technische Checks bestanden', 'technical checks passed')}</p></div></div>
    </div>`, 'sl-cover');

  /* ---------- 1b Umsatz (Schätzung) ---------- */
  const us = syn.umsatz_schaetzung;
  if (us && (us.von || us.bis)) {
    const SI = { hoch: [3, t('Hohe Sicherheit', 'High confidence')], mittel: [2, t('Mittlere Sicherheit', 'Medium confidence')], niedrig: [1, t('Grobe Schätzung', 'Rough estimate')] };
    const si = SI[us.sicherheit] || SI.niedrig;
    const UH = { quelle: t('Quelle', 'Source'), website: t('Deine Seite', 'Your site'), benchmark: t('Branchenwert', 'Industry figure'), annahme: t('Annahme', 'Assumption') };
    folie(t('Umsatz · Schätzung', 'Revenue · estimate'), t('Was du wahrscheinlich umsetzt', 'What you probably turn over'), `
      <p class="sl-riesig">${esc(us.von && us.bis ? us.von + ' – ' + us.bis : us.von || us.bis)}</p>
      <p class="sl-us-unter">${esc(us.zeitraum || t('pro Jahr', 'per year'))}${us.bestellungen ? ` · ≈ ${esc(us.bestellungen)} ${t('Bestellungen', 'orders')}` : ''}<span class="sl-sig sl-us-sig">${[1, 2, 3].map(b => `<i class="${b <= si[0] ? 'an' : ''}"></i>`).join('')}</span>${esc(si[1])}</p>
      ${us.rechnung ? `<p class="sl-rechnung">${esc(us.rechnung)}</p>` : ''}
      ${liste(us.annahmen).length ? `<ul class="sl-annahmen">${liste(us.annahmen).slice(0, 4).map(a => `<li><b>${esc(a.wert)}</b><span>${esc(a.groesse)}</span><em class="${a.herkunft === 'annahme' ? '' : 'ok'}">${esc(UH[a.herkunft] || '')}</em></li>`).join('')}</ul>` : ''}`);
  }

  /* ---------- 2 KI-Sichtbarkeit ---------- */
  if (fragen.length) {
    folie(t('KI-Sichtbarkeit', 'AI visibility'), t(`In ${genannt} von ${getestet} Fragen genannt`, `Named in ${genannt} of ${getestet} questions`), `
      <div class="sl-zwei">
        <div class="sl-gross">${ring(genannt, getestet, 'signal')}<span class="sl-gross-z">${pct(genannt, getestet)}<small>%</small></span></div>
        <ol class="sl-fragen">${fragen.slice(0, 6).map(f => {
          const ja = f && f.genannt === true;
          const statt = liste(f && f.stattdessen).map(a => a && a.name).filter(Boolean).slice(0, 2);
          return `<li class="${ja ? 'ja' : 'nein'}"><span class="sl-fr-st">${ja ? (f.platz ? t('Platz ', '#') + esc(f.platz) : t('genannt', 'named')) : t('fehlt', 'missing')}</span><span class="sl-fr-t">${esc(f && f.frage)}${!ja && statt.length ? `<small>${t('Stattdessen: ', 'Instead: ')}${esc(statt.join(', '))}</small>` : ''}</span></li>`;
        }).join('')}</ol>
      </div>`);
  }

  /* ---------- 3 Bereiche im Überblick ---------- */
  if (kats.length) {
    folie(t('Alle Bereiche', 'All areas'), t('Wo du stehst', 'Where you stand'), `
      <ul class="sl-bars">${kats.map(k => {
        const g = zahlOder(k.gut, 0), b = zahlOder(k.bewertet, 0), p = pct(g, b);
        return `<li><span class="sl-bars-n">${esc(k.titel || k.id)}</span>${balken(p, p >= 60 ? 'mint' : p >= 30 ? 'hell' : 'signal')}<span class="sl-bars-z">${esc(g)}<small>/${esc(b)}</small></span></li>`;
      }).join('')}</ul>`);
  }

  /* ---------- 4 Je Bereich eine Folie ---------- */
  kats.forEach(k => {
    const punkte = liste(k.punkte);
    const g = zahlOder(k.gut, 0), b = zahlOder(k.bewertet, punkte.length);
    const zaehl = {};
    punkte.forEach(p => { const s = (p && p.bewertung) || 'unklar'; zaehl[s] = (zaehl[s] || 0) + 1; });
    const hebel = liste(k.ausbau)[0];
    folie(t('Bereich', 'Area'), esc(k.titel || k.id), `
      <div class="sl-zwei">
        <div class="sl-bereich-links">
          <div class="sl-gross">${ring(g, b)}<span class="sl-gross-z">${esc(g)}<small>/${esc(b)}</small></span></div>
          <p class="sl-legende">${['gut', 'ausbaufaehig', 'fehlt', 'unklar'].filter(s => zaehl[s]).map(s => `<span>${punkt(s)}${esc(zaehl[s])} ${esc(BEW[s])}</span>`).join('')}</p>
        </div>
        <div>
          <ul class="sl-punkte">${punkte.slice(0, 7).map(p => `<li>${punkt(p && p.bewertung)}<span>${esc(p && p.titel)}</span><em>${esc(BEW[p && p.bewertung] || '')}</em></li>`).join('')}</ul>
          ${hebel ? `<div class="sl-hebel"><p class="sl-mini">${t('Größter Hebel', 'Biggest lever')}</p><p class="sl-hebel-t">${esc(hebel.titel)}</p>${hebel.wirkung ? meter(hebel.wirkung, t('Wirkung', 'Impact')) : ''}</div>` : ''}
        </div>
      </div>`);
  });

  /* ---------- 5 Wettbewerb in Zahlen ---------- */
  const profS = (ki.profil && ki.profil.social) || {};
  const wRoh = liste(ki.wettbewerber).filter(w => w && w.name);
  const spaltenV = liste((ki.vergleich || {}).spalten);
  const nennung = w => { const d = String(w.domain || '').toLowerCase(); let n = 0; fragen.forEach(f => { if (liste(f && f.stattdessen).some(a => a && ((d && String(a.domain || '').toLowerCase().replace(/^www\./, '') === d) || a.name === w.name))) n++; }); return n; };
  const akteure = [{ name: t('Du', 'You'), du: true, kanaele: liste(profS.kanaele), bewertung: profS.bewertung, ki: getestet ? genannt : null, sp: spaltenV.find(sp => sp && sp.eigen) }]
    .concat(wRoh.slice(0, 4).map(w => ({ name: w.name, kanaele: liste(w.kanaele), bewertung: w.bewertung, ki: getestet ? nennung(w) : null, sp: spaltenV.find(sp => sp && !sp.eigen && (sp.name === w.name || (w.domain && sp.domain === w.domain))) })));
  const aktivN = a => a.kanaele.filter(k => k && (k.stufe === 'aktiv' || k.stufe === 'gelegentlich')).length;

  if (wRoh.length) {
    const panel = (titel, wert) => `<div class="sl-panel"><p class="sl-mini">${titel}</p><ul class="sl-vg">${akteure.map(a => { const w = wert(a); return `<li class="${a.du ? 'du' : ''}"><span class="sl-vg-n">${esc(a.name)}</span>${w ? balken(w.p, a.du ? 'mint' : 'grau') : balken(0)}<span class="sl-vg-z">${w ? w.txt : '–'}</span></li>`; }).join('')}</ul></div>`;
    const panels = [];
    if (akteure.some(a => sterneZahl(a.bewertung) != null)) panels.push(panel(t('Bewertungen', 'Reviews'), a => { const s = sterneZahl(a.bewertung); return s == null ? null : { p: (s / 5) * 100, txt: esc(String(a.bewertung.sterne)) + ' ★' + (a.bewertung.anzahl ? ` <small>${esc(a.bewertung.anzahl)}</small>` : '') }; }));
    if (getestet) panels.push(panel(t('Von der KI genannt', 'Named by AI'), a => (a.ki == null ? null : { p: pct(a.ki, getestet), txt: `${esc(a.ki)}<small>/${esc(getestet)}</small>` })));
    if (akteure.some(a => a.sp && a.sp.gezaehlt)) panels.push(panel(t('Website-Check', 'Website check'), a => (a.sp && a.sp.gezaehlt ? { p: pct(a.sp.erfuellt, a.sp.gezaehlt), txt: `${esc(a.sp.erfuellt)}<small>/${esc(a.sp.gezaehlt)}</small>` } : null)));
    if (akteure.some(a => a.kanaele.length)) panels.push(panel(t('Aktive Kanäle', 'Active channels'), a => (a.kanaele.length ? { p: pct(aktivN(a), KANAL_ALLE.length), txt: `${esc(aktivN(a))}<small>/${KANAL_ALLE.length}</small>` } : null)));
    if (panels.length) folie(t('Wettbewerb', 'Competition'), t('Du im Vergleich', 'You compared'), `<div class="sl-panels sl-panels-${panels.length}">${panels.join('')}</div>`);
  }

  /* ---------- 6 Strategien der Mitbewerber ---------- */
  const strat = liste(syn.wettbewerber_strategien).filter(s => s && s.name).slice(0, 3);
  if (strat.length) {
    folie(t('Wettbewerb', 'Competition'), t('Was die anderen machen', 'What the others do'), `
      <div class="sl-karten sl-karten-${strat.length}">${strat.map(s => `<div class="sl-karte">
        <p class="sl-karte-kopf"><b>${esc(s.name)}</b>${s.wirkung ? `<span class="sl-pill sl-pill-${esc(s.wirkung)}">${esc(ERFOLG[s.wirkung] || s.wirkung)}</span>` : ''}</p>
        ${s.positionierung ? `<p class="sl-karte-t">${esc(s.positionierung)}</p>` : ''}
        ${liste(s.schwerpunkte).length ? `<ul class="sl-chips">${liste(s.schwerpunkte).slice(0, 4).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        ${s.lernen ? `<p class="sl-karte-fuss"><span class="sl-mini">${t('Übernehmen', 'Adopt')}</span>${esc(s.lernen)}</p>` : ''}
      </div>`).join('')}</div>`);
  }

  /* ---------- 7 Ideen mit Kennzahl ---------- */
  const ideen = liste(syn.wettbewerb_ideen).filter(i => i && i.titel).slice(0, 3);
  if (ideen.length) {
    folie(t('Ideen', 'Ideas'), t('Was es bringen kann', 'What it can bring'), `
      <div class="sl-karten sl-karten-${ideen.length}">${ideen.map(i => { const kz = i.kennzahl || {}; const mitQuelle = kz.herkunft === 'benchmark' && /^https?:\/\//i.test(kz.quelle_url || '');
        return `<div class="sl-karte sl-idee">
        <p class="sl-idee-z">${esc(kz.wert || '–')}</p>
        ${kz.bezug ? `<p class="sl-idee-b">${esc(kz.bezug)}</p>` : ''}
        <p class="sl-idee-q">${mitQuelle ? `${t('Quelle: ', 'Source: ')}<a href="${esc(kz.quelle_url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(kz.quelle_name || kz.quelle_url)}</a>` : `<span class="sl-annahme">${t('Annahme', 'Assumption')}</span>`}</p>
        <p class="sl-karte-t"><b>${esc(i.titel)}</b></p>
        <p class="sl-meters">${meter(i.potenzial, t('Potenzial', 'Potential'))}${meter(i.aufwand, t('Aufwand', 'Effort'))}</p>
      </div>`; }).join('')}</div>`);
  }

  /* ---------- 8 Kanäle ---------- */
  const stufeVon = (a, k) => a.kanaele.find(z => z && z.kanal === k) || null;
  const zeilen = KANAL_ALLE.filter(k => akteure.some(a => { const x = stufeVon(a, k); return x && x.stufe !== 'keins' && x.stufe !== 'unklar'; }));
  if (zeilen.length) {
    const sig = x => { const st = x ? x.stufe : 'unklar'; const n = STUFE_N[st]; return `<span class="sl-sig" title="${esc(STUFE_T[st] || st)}">${n == null ? '<i class="q">?</i>' : [1, 2, 3].map(b => `<i class="${b <= n ? 'an' : ''}"></i>`).join('')}</span><span class="sl-vh">${esc(STUFE_T[st] || st)}</span>`; };
    folie(t('Social Media', 'Social media'), t('Wo die Kundschaft scrollt', 'Where customers scroll'), `
      <div class="sl-tab-wrap"><table class="sl-matrix"><thead><tr><th scope="col"><span class="sl-vh">${t('Kanal', 'Channel')}</span></th>${akteure.map(a => `<th scope="col" class="${a.du ? 'du' : ''}">${esc(a.name)}</th>`).join('')}</tr></thead>
      <tbody>${zeilen.map(k => `<tr><th scope="row">${esc(k)}</th>${akteure.map(a => `<td class="${a.du ? 'du' : ''}">${sig(stufeVon(a, k))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="sl-legende">${['aktiv', 'gelegentlich', 'kaum', 'keins'].map(s => `<span><span class="sl-sig">${[1, 2, 3].map(b => `<i class="${b <= STUFE_N[s] ? 'an' : ''}"></i>`).join('')}</span>${esc(STUFE_T[s])}</span>`).join('')}</p>`);
  }

  /* ---------- 9 Wachstumsidee ---------- */
  const hi = (syn.wachstum && syn.wachstum.hauptidee) || null;
  if (hi && hi.titel) {
    const ablauf = liste(hi.ablauf).filter(s => s && (s.titel || s.text)).slice(0, 4);
    folie(t('Wachstum', 'Growth'), esc(hi.titel), `
      ${hi.kernidee ? `<p class="sl-lead sl-lead-k">${esc(hi.kernidee)}</p>` : ''}
      ${ablauf.length ? `<ol class="sl-ablauf">${ablauf.map((s, i) => `<li><span class="sl-ablauf-n">${i + 1}</span><b>${esc(s.titel || '')}</b></li>`).join('')}</ol>` : ''}
      <p class="sl-meters">${meter(hi.potenzial, t('Potenzial', 'Potential'))}${meter(hi.aufwand, t('Aufwand', 'Effort'))}</p>`);
  }

  /* ---------- 10 Rechenbeispiel ---------- */
  const sz = syn.szenario;
  if (sz && sz.ergebnis) {
    folie(t('Rechenbeispiel', 'Worked example'), esc(sz.titel || t('Was es bringen kann', 'What it can bring')), `
      <p class="sl-riesig">${esc(sz.ergebnis)}</p>
      ${sz.rechnung ? `<p class="sl-rechnung">${esc(sz.rechnung)}</p>` : ''}
      ${liste(sz.annahmen).length ? `<ul class="sl-annahmen">${liste(sz.annahmen).slice(0, 4).map(a => `<li><b>${esc(a && a.wert)}</b><span>${esc(a && a.groesse)}</span><em>${a && a.herkunft === 'annahme' ? t('Annahme', 'Assumption') : a && a.herkunft === 'benchmark' ? t('Branchenwert', 'Industry figure') : ''}</em></li>`).join('')}</ul>` : ''}`);
  }

  /* ---------- 10b Automatisieren und ausbauen ---------- */
  const loes = liste(syn.aice_loesungen).filter(x => x && x.titel).slice(0, 3);
  if (loes.length) {
    const ART = EN ? { ki_agent: 'AI agent', chatbot: 'Chatbot', automation: 'Automation', website_funktion: 'Website feature', analytics: 'Analytics', shop: 'Shop' } : { ki_agent: 'KI-Agent', chatbot: 'Chatbot', automation: 'Automation', website_funktion: 'Website-Funktion', analytics: 'Analytics', shop: 'Shop' };
    folie(t('Automatisieren', 'Automate'), t('Wo KI dir Arbeit abnimmt', 'Where AI takes work off your plate'), `
      <div class="sl-karten sl-karten-${loes.length} sl-loes">${loes.map(l => `<div class="sl-karte${l.top ? ' sl-top-karte' : ''}">
        <p class="sl-karte-kopf"><span class="sl-mini sl-art">${esc(ART[l.art] || l.art)}</span>${l.top ? `<span class="sl-top">${t('Größter Hebel', 'Biggest lever')}</span>` : ''}</p>
        <p class="sl-karte-t"><b>${esc(l.titel)}</b></p>
        ${l.nutzen ? `<p class="sl-idee-z">${esc(l.nutzen)}</p><p class="sl-idee-q">${esc(l.nutzen_bezug)} · ${l.nutzen_herkunft === 'benchmark' && /^https?:\/\//i.test(l.quelle_url || '') ? `<a href="${esc(l.quelle_url)}" target="_blank" rel="noopener noreferrer nofollow">${t('Quelle', 'Source')}</a>` : `<span class="sl-annahme">${t('Annahme', 'Assumption')}</span>`}</p>` : ''}
        ${liste(l.ablauf).length ? `<ol class="sl-mini-ablauf">${liste(l.ablauf).slice(0, 3).map(z => `<li>${esc(z)}</li>`).join('')}</ol>` : ''}
        <p class="sl-meters">${meter(l.potenzial, t('Potenzial', 'Potential'))}${meter(l.aufwand, t('Aufwand', 'Effort'))}</p>
        ${l.top && l.warum_top ? `<p class="sl-karte-fuss">${esc(l.warum_top)}</p>` : ''}
      </div>`).join('')}</div>`);
  }

  /* ---------- 11 Nächste Schritte ---------- */
  const schritte = liste(syn.naechste_schritte).filter(s => s && s.titel).slice(0, 5);
  if (schritte.length) {
    folie(t('Nächste Schritte', 'Next steps'), t('Damit fängst du an', 'Start here'), `
      <ol class="sl-schritte">${schritte.map((s, i) => `<li class="${i === 0 && schritte.length > 1 ? 'sl-top-zeile' : ''}"><span class="sl-ablauf-n">${i + 1}</span><b>${esc(s.titel)}${i === 0 && schritte.length > 1 ? ` <span class="sl-top">${t('Zuerst', 'First')}</span>` : ''}</b>${s.wirkung ? meter(s.wirkung, t('Wirkung', 'Impact')) : ''}</li>`).join('')}</ol>
      <p class="sl-hinweis">${t('Erstellt mit KI und Websuche. Eine Einschätzung, bitte prüfen.', 'Created with AI and web search. An assessment, please check.')}</p>`);
  }

  const marke = beispiel ? t('Beispiel · erfundene Daten', 'Sample · invented data') : (testdaten ? t('Lokale Testdaten', 'Local test data') : '');
  const n = folien.length;
  return `<div class="sl-spur" tabindex="-1">${folien.map((f, i) => `<section class="sl-folie ${f.cls}" role="group" aria-roledescription="${t('Folie', 'slide')}" aria-label="${i + 1} ${t('von', 'of')} ${n}: ${esc(f.kicker)}">
  <div class="sl-innen">
    <p class="sl-kicker"><span>${String(i + 1).padStart(2, '0')}</span>${esc(f.kicker)}${marke ? `<em class="sl-marke">${esc(marke)}</em>` : ''}</p>
    <h2 class="sl-titel">${f.titel}</h2>
    <div class="sl-inhalt">${f.inhalt}</div>
  </div>
</section>`).join('')}</div>`;
}
window.AICE_SLIDES = { html: slidesHtml };
})();
