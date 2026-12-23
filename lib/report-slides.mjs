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

export function slidesHtml(daten, opt) {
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

  /* ---------- 10b Was AICE bauen kann ---------- */
  const loes = liste(syn.aice_loesungen).filter(x => x && x.titel).slice(0, 3);
  if (loes.length) {
    const ART = EN ? { ki_agent: 'AI agent', chatbot: 'Chatbot', automation: 'Automation', website_funktion: 'Website feature', analytics: 'Analytics', shop: 'Shop' } : { ki_agent: 'KI-Agent', chatbot: 'Chatbot', automation: 'Automation', website_funktion: 'Website-Funktion', analytics: 'Analytics', shop: 'Shop' };
    folie(t('Was AICE bauen kann', 'What AICE can build'), t('Agenten, Automationen, Funktionen', 'Agents, automations, features'), `
      <div class="sl-karten sl-karten-${loes.length} sl-loes">${loes.map(l => `<div class="sl-karte${l.top ? ' sl-top-karte' : ''}">
        <p class="sl-karte-kopf"><span class="sl-mini sl-art">${esc(ART[l.art] || l.art)}</span>${l.top ? `<span class="sl-top">${t('Top', 'Top')}</span>` : ''}</p>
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
      <ol class="sl-schritte">${schritte.map((s, i) => `<li class="${i === 0 && schritte.length > 1 ? 'sl-top-zeile' : ''}"><span class="sl-ablauf-n">${i + 1}</span><b>${esc(s.titel)}${i === 0 && schritte.length > 1 ? ` <span class="sl-top">${t('Top', 'Top')}</span>` : ''}</b>${s.wirkung ? meter(s.wirkung, t('Wirkung', 'Impact')) : ''}</li>`).join('')}</ol>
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

export const SLIDES_CSS = `
.sl{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#0b1830;color:#fff;
  font:400 16px/1.45 "Inter Tight","Helvetica Neue",Helvetica,Arial,sans-serif;--sl-mint:#5eead4;--sl-signal:#ff4a1c;--sl-hell:#c3cee0;--sl-linie:#2a4672;--sl-grau:#6b7f9e}
.sl *{box-sizing:border-box;hyphens:manual;-webkit-hyphens:manual}
.sl[hidden]{display:none}
.sl-kopf{display:flex;align-items:center;gap:16px;padding:14px clamp(16px,4vw,40px);border-bottom:1px solid var(--sl-linie)}
.sl-kopf-marke{margin:0;font-weight:800;letter-spacing:.02em}
.sl-kopf-marke span{color:var(--sl-hell);font-weight:400}
.sl-zaehler{margin:0 0 0 auto;font-variant-numeric:tabular-nums;color:var(--sl-hell)}
.sl-zu{appearance:none;border:2px solid #fff;background:transparent;color:#fff;font-family:inherit;font-size:15px;font-weight:700;line-height:1;min-height:44px;min-width:44px;padding:0 14px;border-radius:999px;cursor:pointer}
.sl-zu:hover,.sl-zu:focus-visible{background:#fff;color:#0b1830}
.sl-spur{flex:1;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scroll-behavior:smooth;scrollbar-width:none;outline:0}
.sl-spur::-webkit-scrollbar{display:none}
.sl-folie{flex:0 0 100%;width:100%;scroll-snap-align:start;scroll-snap-stop:always;overflow-y:auto;display:flex;align-items:center;justify-content:center;padding:clamp(20px,4vw,48px) clamp(16px,5vw,64px)}
.sl-innen{width:100%;max-width:1120px;margin:auto 0}
.sl-kicker{display:flex;align-items:center;flex-wrap:wrap;gap:12px;margin:0 0 10px;font-size:13px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--sl-mint)}
.sl-kicker span{color:#fff;opacity:.55;font-variant-numeric:tabular-nums}
.sl-marke{font-style:normal;letter-spacing:.04em;text-transform:none;font-weight:600;color:#0b1830;background:var(--sl-signal);padding:3px 10px;border-radius:999px}
.sl .sl-titel{font-family:"Inter Tight","Helvetica Neue",Helvetica,Arial,sans-serif;color:#fff;text-transform:none;margin:0 0 clamp(18px,3vw,32px);font-size:clamp(28px,4.6vw,56px);line-height:1.02;font-weight:800;letter-spacing:-.02em;overflow-wrap:anywhere}
.sl-lead{margin:0 0 28px;max-width:46ch;font:italic 400 clamp(20px,2.4vw,30px)/1.25 "Instrument Serif",Georgia,serif;color:var(--sl-hell)}
.sl-lead-k{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.sl-mini{display:block;margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--sl-hell)}
.sl-vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.sl-zahl{font-size:clamp(34px,4.4vw,54px);font-weight:800;line-height:1;font-variant-numeric:tabular-nums}
.sl-zahl small,.sl-gross-z small,.sl-bars-z small,.sl-vg-z small{font-size:.5em;font-weight:600;color:var(--sl-hell)}
.sl-ring{display:block;transform:none}
.sl-ring circle{fill:none;stroke-width:3.4}
.sl-ring-g{stroke:var(--sl-linie)}
.sl-ring-v{stroke-linecap:round}
.sl-ton-mint .sl-ring-v,.sl-balken .sl-ton-mint{stroke:var(--sl-mint);background:var(--sl-mint)}
.sl-ton-signal .sl-ring-v,.sl-balken .sl-ton-signal{stroke:var(--sl-signal);background:var(--sl-signal)}
.sl-ton-hell .sl-ring-v,.sl-balken .sl-ton-hell{stroke:var(--sl-hell);background:var(--sl-hell)}
.sl-balken .sl-ton-grau{background:var(--sl-grau)}
.sl-kacheln{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(12px,2vw,24px)}
.sl-kachel{display:flex;align-items:center;gap:18px;padding:22px;border:1px solid var(--sl-linie);border-radius:18px;background:rgba(255,255,255,.03)}
.sl-kachel .sl-ring{width:84px;height:84px;flex:0 0 84px}
.sl-kachel p{margin:6px 0 0;color:var(--sl-hell);font-size:15px;line-height:1.3}
.sl-zwei{display:grid;grid-template-columns:minmax(200px,1fr) 2fr;gap:clamp(20px,4vw,56px);align-items:center}
.sl-gross{position:relative;width:min(100%,260px);aspect-ratio:1;margin:0 auto}
.sl-gross .sl-ring{width:100%;height:100%}
.sl-gross-z{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:clamp(40px,5.5vw,68px);font-weight:800;font-variant-numeric:tabular-nums}
.sl-fragen,.sl-punkte,.sl-bars,.sl-vg,.sl-ablauf,.sl-schritte,.sl-annahmen,.sl-chips{list-style:none;margin:0;padding:0}
.sl-fragen li{display:grid;grid-template-columns:96px 1fr;gap:14px;align-items:start;padding:12px 0;border-top:1px solid var(--sl-linie)}
.sl-fr-st{display:inline-block;text-align:center;font-weight:700;font-size:13px;padding:5px 8px;border-radius:999px;background:var(--sl-mint);color:#0b1830}
.sl-fragen .nein .sl-fr-st{background:transparent;color:var(--sl-signal);border:1.5px solid var(--sl-signal)}
.sl-fr-t{font-size:16px}
.sl-fr-t small{display:block;color:var(--sl-hell);font-size:13px;margin-top:3px}
.sl-bars li{display:grid;grid-template-columns:minmax(120px,240px) 1fr 70px;gap:18px;align-items:center;padding:14px 0;border-top:1px solid var(--sl-linie)}
.sl-bars-n{font-weight:700;font-size:clamp(16px,1.6vw,20px)}
.sl-bars-z{text-align:right;font-size:28px;font-weight:800;font-variant-numeric:tabular-nums}
.sl-balken{display:block;height:14px;border-radius:999px;background:var(--sl-linie);overflow:hidden}
.sl-balken i{display:block;height:100%;border-radius:999px}
.sl-bars .sl-balken{height:22px}
.sl-bereich-links{display:flex;flex-direction:column;gap:18px}
.sl-legende{display:flex;flex-wrap:wrap;gap:8px 16px;margin:14px 0 0;font-size:13px;color:var(--sl-hell)}
.sl-legende>span{display:inline-flex;align-items:center;gap:6px}
.sl-pkt{display:inline-block;width:12px;height:12px;border-radius:50%;flex:0 0 12px;background:var(--sl-grau)}
.sl-pkt-gut{background:var(--sl-mint)}
.sl-pkt-ausbaufaehig{background:#f5b942}
.sl-pkt-fehlt{background:var(--sl-signal)}
.sl-pkt-unklar{background:transparent;border:2px solid var(--sl-grau)}
.sl-punkte li{display:grid;grid-template-columns:12px 1fr auto;gap:12px;align-items:center;padding:10px 0;border-top:1px solid var(--sl-linie)}
.sl-punkte em{font-style:normal;font-size:13px;color:var(--sl-hell)}
.sl-hebel{margin-top:18px;padding:16px 18px;border-radius:16px;background:rgba(94,234,212,.08);border:1px solid rgba(94,234,212,.35)}
.sl-hebel-t{margin:0 0 10px;font-weight:700;font-size:18px}
.sl-meters{display:flex;flex-wrap:wrap;gap:10px 22px;margin:14px 0 0}
.sl-meter{display:inline-flex;align-items:center;gap:8px;font-size:13px;color:var(--sl-hell)}
.sl-meter-b{display:inline-flex;gap:3px}
.sl-meter-b i{width:18px;height:8px;border-radius:2px;background:var(--sl-linie)}
.sl-meter-b i.an{background:var(--sl-mint)}
.sl-panels{display:grid;grid-template-columns:repeat(2,1fr);gap:clamp(12px,2vw,24px)}
.sl-panels-1,.sl-panels-3 .sl-panel:first-child{grid-column:1/-1}
.sl-panel{padding:18px 20px;border:1px solid var(--sl-linie);border-radius:18px;background:rgba(255,255,255,.03)}
.sl-vg li{display:grid;grid-template-columns:minmax(80px,140px) 1fr 76px;gap:12px;align-items:center;padding:6px 0}
.sl-vg-n{font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sl-vg .du .sl-vg-n{font-weight:800;color:var(--sl-mint)}
.sl-vg-z{text-align:right;font-weight:800;font-variant-numeric:tabular-nums}
.sl-karten{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(12px,2vw,24px);align-items:stretch}
.sl-karten-1{grid-template-columns:minmax(0,560px)}
.sl-karten-2{grid-template-columns:repeat(2,1fr)}
.sl-karte{display:flex;flex-direction:column;gap:10px;padding:20px;border:1px solid var(--sl-linie);border-radius:18px;background:rgba(255,255,255,.03)}
.sl-karte-kopf{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0;font-size:18px}
.sl-karte-t{margin:0;color:var(--sl-hell);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.sl-karte-t b{color:#fff;font-size:18px}
.sl-karte-fuss{margin:auto 0 0;padding-top:12px;border-top:1px solid var(--sl-linie);font-size:14px}
.sl-pill{font-size:12px;font-weight:700;padding:4px 10px;border-radius:999px;white-space:nowrap;background:var(--sl-linie)}
.sl-pill-stark{background:var(--sl-mint);color:#0b1830}
.sl-pill-mittel{background:#f5b942;color:#0b1830}
.sl-pill-schwach{background:var(--sl-signal);color:#0b1830}
.sl-chips{display:flex;flex-wrap:wrap;gap:6px}
.sl-chips li{font-size:13px;padding:4px 10px;border-radius:999px;border:1px solid var(--sl-linie)}
.sl-idee-z{margin:0;font-size:clamp(40px,5vw,64px);font-weight:800;line-height:1;color:var(--sl-mint);font-variant-numeric:tabular-nums}
.sl-idee-b{margin:0;font-weight:600}
.sl-idee-q{margin:0;font-size:13px;color:var(--sl-hell)}
.sl-idee-q a{color:var(--sl-hell)}
.sl-annahme{display:inline-block;padding:2px 8px;border-radius:999px;border:1.5px solid var(--sl-signal);color:var(--sl-signal);font-weight:700}
.sl-tab-wrap{overflow-x:auto}
.sl-matrix{border-collapse:collapse;width:100%;min-width:420px}
.sl-matrix th,.sl-matrix td{padding:12px 10px;border-top:1px solid var(--sl-linie);text-align:center}
.sl-matrix thead th{font-size:14px;color:var(--sl-hell);font-weight:600;border-top:0}
.sl-matrix tbody th{text-align:left;font-weight:700}
.sl-matrix .du{background:rgba(94,234,212,.07)}
.sl-matrix thead .du{color:var(--sl-mint);font-weight:800}
.sl-sig{display:inline-flex;align-items:flex-end;justify-content:center;gap:3px;height:20px;width:30px}
.sl-sig i{width:6px;border-radius:2px;background:var(--sl-linie)}
.sl-sig i:nth-child(1){height:8px}.sl-sig i:nth-child(2){height:14px}.sl-sig i:nth-child(3){height:20px}
.sl-sig i.an{background:var(--sl-mint)}
.sl-sig i.q{width:auto;height:auto;background:none;font-style:normal;color:var(--sl-grau);font-weight:700;align-self:center}
.sl-ablauf{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:0 0 8px;counter-reset:none}
.sl-ablauf li{display:flex;flex-direction:column;gap:10px;padding:16px;border-top:3px solid var(--sl-mint);background:rgba(255,255,255,.03);border-radius:0 0 14px 14px}
.sl-ablauf-n{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;flex:0 0 34px;border-radius:50%;background:var(--sl-mint);color:#0b1830;font-weight:800}
.sl-riesig{margin:0 0 14px;font-size:clamp(36px,6vw,76px);font-weight:800;line-height:1.02;color:var(--sl-mint)}
.sl-rechnung{margin:0 0 26px;font:600 clamp(16px,1.8vw,22px)/1.3 ui-monospace,Menlo,monospace;color:var(--sl-hell)}
.sl-annahmen{display:grid;grid-template-columns:repeat(4,1fr);gap:12px}
.sl-annahmen li{display:flex;flex-direction:column;gap:4px;padding:14px 16px;border:1px solid var(--sl-linie);border-radius:14px}
.sl-annahmen b{font-size:24px}
.sl-annahmen span{font-size:14px;color:var(--sl-hell)}
.sl-annahmen em{font-style:normal;font-size:12px;color:var(--sl-signal);font-weight:700}
.sl-schritte li{display:grid;grid-template-columns:34px 1fr auto;gap:16px;align-items:center;padding:14px 0;border-top:1px solid var(--sl-linie);font-size:clamp(16px,1.7vw,20px)}
.sl-hinweis{margin:24px 0 0;font-size:13px;color:var(--sl-hell)}
.sl-fuss{display:flex;align-items:center;justify-content:center;gap:16px;padding:12px clamp(16px,4vw,40px) 16px;border-top:1px solid var(--sl-linie)}
.sl-pfeil{appearance:none;width:48px;height:48px;border-radius:50%;border:2px solid #fff;background:transparent;color:#fff;font-family:inherit;font-size:20px;font-weight:700;line-height:1;cursor:pointer}
.sl-pfeil:hover,.sl-pfeil:focus-visible{background:var(--sl-mint);border-color:var(--sl-mint);color:#0b1830}
.sl-pfeil:disabled{opacity:.3;cursor:default;background:transparent;color:#fff;border-color:#fff}
.sl-punkte-nav{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;max-width:60vw}
.sl-punkte-nav button{appearance:none;width:10px;height:10px;padding:0;border:0;border-radius:999px;background:var(--sl-linie);cursor:pointer;transition:width .2s}
.sl-punkte-nav button[aria-current="true"]{width:28px;background:var(--sl-mint)}
.sl a:focus-visible,.sl button:focus-visible{outline:3px solid var(--sl-signal);outline-offset:2px}
.sl-top{display:inline-block;vertical-align:middle;background:var(--sl-signal);color:#fff;font-size:11px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;padding:4px 9px;border-radius:999px}
.sl-top-karte{border:2px solid var(--sl-signal);background:rgba(255,74,28,.08)}
.sl-loes.sl-karten-3{grid-template-columns:1.3fr 1fr 1fr}
.sl-art{margin:0;color:var(--sl-mint)}
.sl-mini-ablauf{margin:0;padding-left:20px;font-size:14px;color:var(--sl-hell)}
.sl-mini-ablauf li{padding:2px 0}
.sl-top-zeile b{color:#fff}
.sl-top-zeile .sl-ablauf-n{background:var(--sl-signal);color:#fff}
.sl-us-unter{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 18px;color:var(--sl-hell);font-weight:600}
.sl-us-sig{margin-left:10px}
.sl-annahmen em.ok{color:var(--sl-mint)}
@media (max-width:760px){
  .sl-loes.sl-karten-3{grid-template-columns:1fr}
  .sl-kacheln,.sl-zwei,.sl-karten,.sl-karten-2,.sl-panels,.sl-ablauf,.sl-annahmen{grid-template-columns:1fr}
  .sl-panels-3 .sl-panel:first-child{grid-column:auto}
  .sl-kachel{padding:16px}
  .sl-kachel .sl-ring{width:64px;height:64px;flex-basis:64px}
  .sl-gross{width:170px}
  .sl-bars li{grid-template-columns:1fr 60px;gap:6px 12px}
  .sl-bars .sl-balken{grid-column:1/-1;grid-row:2}
  .sl-fragen li{grid-template-columns:84px 1fr}
  .sl-folie{align-items:flex-start}
  .sl-annahmen{grid-template-columns:repeat(2,1fr)}
  .sl-punkte-nav{max-width:50vw}
}
@media (prefers-reduced-motion:reduce){.sl-spur{scroll-behavior:auto}.sl-punkte-nav button{transition:none}}
`;
