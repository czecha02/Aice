/* Automatisch erzeugt von build.py aus lib/report-swiss.mjs – nicht von Hand ändern. */
(function () {
'use strict';
const LAIEN_DE = window.AICE_LAIEN || {}, LAIEN_EN = window.AICE_LAIEN_EN || {},
  STATUS_EINFACH_DE = window.AICE_STATUS_EINFACH || {}, STATUS_EINFACH_EN = window.AICE_STATUS_EINFACH_EN || {};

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
  const klapp = (titel, inhalt, cls) => (DRUCK
    ? `<div class="sw-klapp sw-offen ${cls || ''}"><p class="sw-klapp-titel">${titel}</p><div class="sw-klapp-inhalt">${inhalt}</div></div>`
    : `<details class="sw-klapp ${cls || ''}"><summary>${titel}</summary><div class="sw-klapp-inhalt">${inhalt}</div></details>`);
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
  const anh = []; /* Details: im Web als aufklappbarer Anhang, im PDF weggelassen */

  /* ---------- Leiste mit Knöpfen (nur Web) ---------- */
  if (!DRUCK && opt.knoepfe) {
    teile.push(`<div class="sw-leiste"><p class="sw-leiste-marke">AICE <span>${t('Website-Report', 'website report')}</span></p><div class="sw-knoepfe">${opt.knoepfe}</div></div>`);
  }

  /* ---------- 1 Cover ---------- */
  teile.push(`<section class="sw-plakat sw-navy sw-cover" aria-labelledby="sw-cover-h">
  <div class="sw-raster">
    ${marke ? `<p class="sw-s-voll sw-band"><span aria-hidden="true">◆</span> ${esc(marke)}</p>` : ''}
    <p class="sw-s-voll sw-marke-klein">${t('Website-Report für', 'Website report for')}${teil ? ` · ${t('Teilreport', 'Partial report')}` : ''}</p>
    ${h(1, 'sw-s-voll sw-cover-domain sw-domain', domainSplit(domain), ' id="sw-cover-h" tabindex="-1"')}
  </div>
  <div class="sw-raster">
    ${syn.titel ? `<p class="sw-s-links sw-cover-titel">${esc(syn.titel)}</p>` : ''}
    ${syn.kurzbefund || r.kurzbefund ? `<p class="${syn.titel ? 'sw-s-rechts' : 'sw-s-voll'} sw-lead sw-ruhig sw-unten">${esc(syn.kurzbefund || r.kurzbefund)}</p>` : ''}
    <div class="sw-s-voll sw-cover-fuss"><span>${datum(r.erstellt || ki.erstellt) ? t('Erstellt am ', 'Created on ') + esc(datum(r.erstellt || ki.erstellt)) : ''}</span><span>${t('Technischer Check und KI-Analyse von AICE', 'Technical check and AI analysis by AICE')}</span>${beispiel || testdaten ? '' : `<span>${esc(kiHinweis)}</span>`}</div>
  </div>
</section>`);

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
  teile.push(`<section class="sw-plakat sw-zahlen" aria-labelledby="sw-zahlen-h">${h(2, 'sw-vh', t('Auf einen Blick', 'At a glance'), ' id="sw-zahlen-h"')}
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

  /* ---------- 3b Markt, Branche, Benchmarks ---------- */
  const bm = liste(pr0.benchmarks).filter(b => b && b.kennzahl && b.wert);
  const bv = liste(syn.benchmark_vergleich);
  const trends = liste(mk.trends).filter(x => x && x.trend);
  const br = syn.branche || {};
  if (bm.length || trends.length || mk.einordnung || br.einordnung) {
    const zuVgl = name => bv.find(x => x && String(x.kennzahl).toLowerCase() === String(name).toLowerCase()) || null;
    const zeilen = bm.map(b => {
      const v0 = zuVgl(b.kennzahl);
      return `<tr><th scope="row">${esc(b.kennzahl)}${b.bezug ? `<span class="sw-beleg">${esc(b.bezug)}</span>` : ''}</th><td class="sw-bm-wert">${esc(b.wert)}</td><td>${v0 ? `<span class="sw-stat">${q(VGL_Q[v0.status] || 'unklar')}${esc(VGL[v0.status] || VGL.unbekannt)}</span>${v0.einordnung ? `<span class="sw-bm-text">${esc(v0.einordnung)}</span>` : ''}` : `<span class="sw-ruhig">–</span>`}</td><td class="sw-bm-quelle">${link(b.quelle_url, b.quelle_name || host(b.quelle_url))}</td></tr>`;
    }).join('');
    anh.push(`<section class="sw-plakat sw-stein sw-markt" aria-labelledby="sw-markt-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Markt und Branche', 'Market and industry')}${kl.branche ? ` · ${esc(kl.branche)}` : ''}</p>${h(2, 'sw-titel-m sw-abstand', t('Wo deine Branche steht', 'Where your industry stands'), ' id="sw-markt-h"')}</div>
    <div class="sw-s-rechts sw-unten sw-text">${mk.einordnung ? `<p>${esc(mk.einordnung)}</p>` : ''}${br.einordnung ? `<p class="sw-oben-s"><b>${t('Was in deiner Branche entscheidet', 'What decides success in your industry')}:</b> ${esc(br.einordnung)}</p>` : ''}</div>
  </div>
  ${zeilen ? `${h(3, 'sw-titel-s', t('Kennzahlen der Branche', 'Industry key figures'))}<div class="sw-tabelle-wrap" role="region" tabindex="0" aria-label="${t('Branchen-Kennzahlen', 'Industry key figures')}"><table class="sw-tech-tabelle sw-bm"><thead><tr><th scope="col">${t('Kennzahl', 'Key figure')}</th><th scope="col">${t('Branche', 'Industry')}</th><th scope="col">${t('Du', 'You')}</th><th scope="col">${t('Quelle', 'Source')}</th></tr></thead><tbody>${zeilen}</tbody></table></div>
  <p class="sw-ruhig sw-klein">${t('Branchenwerte stammen aus den verlinkten Quellen und gelten für die angegebene Region und das Jahr. Deine eigenen Zahlen (Besucher, Umsatz) kennen wir nicht; die Einordnung beruht auf dem, was auf deiner Seite sichtbar ist.', 'Industry values come from the linked sources and apply to the region and year stated. We do not know your own figures (visitors, revenue); the assessment is based on what is visible on your site.')}</p>` : ''}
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
      anh.push(`<section class="sw-plakat sw-rang-plakat" aria-labelledby="sw-rang-h">
  <div class="sw-raster">
    <div class="sw-s-schmal"><p class="sw-marke-klein">${t('Rangliste', 'Ranking')}</p>${h(2, 'sw-titel-m sw-abstand', t('Wen die KI statt dir nennt', 'Who the AI names instead of you'), ' id="sw-rang-h"')}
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

  /* ---------- 6 Bereiche einzeln ---------- */
  kats.forEach(k => {
    const punkte = liste(k.punkte).map(p => {
      p = p || {};
      const tech = DRUCK ? [] : liste(p.technik).map(id => befundNach[id]).filter(Boolean);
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

  /* ---------- 8 Wettbewerb ---------- */
  const v = ki.vergleich || {};
  const spalten = liste(v.spalten), vzeilen = liste(v.zeilen);
  const wett = syn.wettbewerb || {};
  const wettPunkte = liste(wett.punkte), wettbewerber = liste(ki.wettbewerber);
  if (spalten.length > 1 || wett.einordnung || wettPunkte.length || wettbewerber.length) {
    const andere = spalten.filter(s => s && !s.eigen).length || wettbewerber.length;
    const vorkommend = {};
    vzeilen.forEach(z => liste(z.werte).forEach(w => { vorkommend[w] = true; }));
    const matrix = spalten.length > 1 ? `<div class="sw-tabelle-wrap sw-matrix-wrap" role="region" tabindex="0" aria-label="${t('Vergleich mit Mitbewerbern', 'Comparison with competitors')}"><table class="sw-matrix"><thead><tr><th scope="col">${t('Prüfpunkt', 'Checkpoint')}</th>${spalten.map(s =>
      `<th scope="col" class="${s.eigen ? 'sw-m-eigen' : ''}"><span class="sw-m-name">${esc(s.eigen ? t('Du', 'You') : s.name)}</span><span class="sw-m-wert">${s.status === 'fehler' || !s.gezaehlt ? '–' : zahl(s.erfuellt, s.gezaehlt)}</span></th>`).join('')}</tr></thead><tbody>${vzeilen.map(z =>
      `<tr><th scope="row">${esc(laienName(z.id, z.titel))}</th>${liste(z.werte).map((w, i) => `<td class="${spalten[i] && spalten[i].eigen ? 'sw-m-eigen' : ''}">${q(w === 'fehler' ? 'nicht_geprueft' : w)}<span class="sw-vh">${esc(TST[w] || w)}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
    const legende = ['ok', 'hinweis', 'fehlt', 'manuell', 'nicht_geprueft', 'na'].filter(k => vorkommend[k] || (k === 'nicht_geprueft' && vorkommend.fehler));
    anh.push(`<section class="sw-plakat sw-wett" aria-labelledby="sw-w-h">
  <div class="sw-raster">
    <div class="sw-s-schmal"><p class="sw-marke-klein">${t('Wettbewerb', 'Competition')}</p>${h(2, 'sw-titel-m sw-abstand', andere ? t(`Du und ${andere} Mitbewerber`, `You and ${andere} competitor${andere === 1 ? '' : 's'}`) : t('Du im Vergleich', 'How you compare'), ' id="sw-w-h"')}
      ${wett.einordnung ? `<p class="sw-text">${esc(wett.einordnung)}</p>` : ''}
      ${matrix && legende.length ? `<p class="sw-legende sw-legende-abstand">${legende.map(k => `<span>${q(k)}${esc(TST[k] || k)}</span>`).join('')}</p>` : ''}</div>
    <div class="sw-s-breit">${matrix}</div>
    ${wettPunkte.length || wettbewerber.length ? `<div class="sw-s-voll">${wettPunkte.length ? `${h(3, 'sw-titel-s', t('Was die anderen anders machen', 'What the others do differently'))}<ul class="sw-liste-punkte">${wettPunkte.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
      ${wettbewerber.length ? klapp(t('Warum diese Mitbewerber', 'Why these competitors') + ` (${wettbewerber.length})`, `<ul class="sw-liste-punkte">${wettbewerber.map(w => `<li><b>${esc(w.name)}</b> <span class="sw-ruhig">${esc(w.domain || '')}</span>${w.warum ? `<br>${esc(w.warum)}` : ''}</li>`).join('')}</ul>`) : ''}</div>` : ''}
  </div>
</section>`);
  }

  /* ---------- 8a Social Media und Werbung ---------- */
  const so = syn.social || {};
  const soK = liste(so.kanaele).filter(k => k && k.kanal);
  if (soK.length || so.einordnung || so.empfehlung) {
    teile.push(`<section class="sw-plakat sw-stein sw-social" aria-labelledby="sw-so-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Social Media und Werbung', 'Social media and advertising')}</p>${h(2, 'sw-titel-m sw-abstand', t('Wo deine Kundschaft scrollt', 'Where your customers scroll'), ' id="sw-so-h"')}</div>
    ${so.einordnung ? `<p class="sw-s-rechts sw-lead sw-unten">${esc(so.einordnung)}</p>` : ''}
  </div>
  ${soK.length ? `<div class="sw-tabelle-wrap"><table class="sw-social-tabelle"><thead><tr><th scope="col">${t('Kanal', 'Channel')}</th><th scope="col">${t('Bei dir', 'You')}</th><th scope="col">${t('Bei den Mitbewerbern', 'Competitors')}</th></tr></thead><tbody>${soK.map(k => `<tr><th scope="row"><span class="sw-social-kanal">${esc(k.kanal)}</span><span class="sw-social-bew">${q(k.bewertung)}${esc(BEW[k.bewertung] || '')}</span></th><td>${esc(k.du || '–')}</td><td>${esc(k.wettbewerb || '–')}</td></tr>`).join('')}</tbody></table></div>` : ''}
  <div class="sw-raster sw-oben-s">
    ${so.werbung ? `<div class="sw-s-halb">${h(3, 'sw-h-klein', t('Sichtbare Werbung', 'Visible advertising'))}<p class="sw-text">${esc(so.werbung)}</p></div>` : ''}
    ${so.empfehlung ? `<div class="sw-s-halb sw-empfehlung"><p class="sw-empfehlung-label">${t('Unser Ansatz für dich', 'Our approach for you')}</p><p>${esc(so.empfehlung)}</p></div>` : ''}
  </div>
</section>`);
  }

  /* ---------- 8a2 Wettbewerb im Detail (Deep Dive, Kernkapitel) ---------- */
  const ws = liste(syn.wettbewerber_strategien).filter(w => w && w.name);
  const wIdeen = liste(syn.wettbewerb_ideen).filter(x => x && x.titel);
  if (ws.length) {
    const wett2 = syn.wettbewerb || {};
    const roh = name => liste(ki.wettbewerber).find(x => x && x.name === name) || {};
    const spalteVon = w => liste((ki.vergleich || {}).spalten).find(sp => sp && !sp.eigen && (sp.name === w.name || (roh(w.name).domain && sp.domain === roh(w.name).domain)));
    const kiNenn = w => { const d = String(roh(w.name).domain || '').toLowerCase(); let n = 0; fragen.forEach(f => { if (liste(f && f.stattdessen).some(a => a && ((d && String(a.domain || '').toLowerCase().replace(/^www\./, '') === d) || a.name === w.name))) n++; }); return n; };
    const WIRK = { stark: t('Funktioniert gut', 'Works well'), mittel: t('Funktioniert teilweise', 'Works partly'), schwach: t('Funktioniert kaum', 'Barely works'), unklar: t('Wirkung unklar', 'Effect unclear') };
    const zeile = (k, v) => v ? `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>` : '';
    teile.push(`<section class="sw-plakat sw-strat" aria-labelledby="sw-st-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Wettbewerb im Detail', 'Competition in detail')}</p>${h(2, 'sw-titel sw-abstand', t('Was deine Mitbewerber machen und was davon wirkt', 'What your competitors do and what works'), ' id="sw-st-h"')}</div>
    <p class="sw-s-rechts sw-lead sw-unten">${esc(wett2.einordnung || t('Strategie, Marketing und Belege dafür, wie gut es läuft. Umsätze nur mit Quelle.', 'Strategy, marketing and evidence of how well it works. Revenue only with a source.'))}</p>
  </div>
  <div class="sw-strat-liste">${ws.map(w => { const r0 = roh(w.name), sp = spalteVon(w), nk = getestet ? kiNenn(w) : null; return `<article class="sw-strat-karte">
    <header class="sw-strat-kopf">
      <div>${h(3, 'sw-strat-name', esc(w.name))}${r0.domain ? `<p class="sw-strat-domain">${esc(r0.domain)}</p>` : ''}${w.positionierung ? `<p class="sw-strat-pos">${esc(w.positionierung)}</p>` : ''}</div>
      <p class="sw-wirkung sw-wirkung-${esc(w.wirkung || 'unklar')}"><b>${esc(WIRK[w.wirkung] || WIRK.unklar)}</b>${w.wirkung_grund ? `<span>${esc(w.wirkung_grund)}</span>` : ''}</p>
    </header>
    <ul class="sw-strat-kennzahlen">
      <li><b>${nk == null ? '–' : `${nk}/${getestet}`}</b><span>${t('Von der KI genannt', 'Named by the AI')}</span></li>
      <li><b>${sp && sp.gezaehlt ? `${sp.erfuellt}/${sp.gezaehlt}` : '–'}</b><span>${t('Website-Check', 'Website check')}</span></li>
      <li><b>${r0.umsatz_quelle_url && r0.umsatz ? esc(r0.umsatz) : '–'}</b><span>${r0.umsatz_quelle_url && r0.umsatz ? `${t('Umsatz', 'Revenue')}${r0.umsatz_jahr ? ' ' + esc(r0.umsatz_jahr) : ''} · ${link(r0.umsatz_quelle_url, t('Quelle', 'Source'))}` : t('Umsatz nicht öffentlich', 'Revenue not public')}</span></li>
    </ul>
    <dl class="sw-strat-daten">${zeile(t('Strategie', 'Strategy'), w.strategie)}${zeile('Marketing', w.marketing)}${zeile('Social Media', w.social)}${zeile(t('Werbung', 'Advertising'), w.werbung)}${zeile(t('Belege', 'Evidence'), w.belege)}</dl>
    ${w.lernen ? `<p class="sw-lernen"><b>${t('Das kannst du übernehmen', 'What you can adopt')}</b>${esc(w.lernen)}</p>` : ''}
  </article>`; }).join('')}</div>
  ${wIdeen.length ? `<div class="sw-wideen">${h(3, 'sw-titel-s', t('Ideen aus dem Wettbewerb für dich', 'Ideas from the competition for you'))}<ol>${wIdeen.map((x, i) => `<li><span class="sw-idee-nr" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${h(4, 'sw-wideen-titel', esc(x.titel))}${x.idee ? `<p>${esc(x.idee)}</p>` : ''}${x.vorbild || x.beleg ? `<p class="sw-wideen-beleg">${x.vorbild ? `<b>${t('Vorbild', 'Model')}: ${esc(x.vorbild)}</b>` : ''}${x.beleg ? ` ${esc(x.beleg)}` : ''}</p>` : ''}${x.erster_schritt ? `<p class="sw-wideen-schritt"><b>${t('Erster Schritt', 'First step')}</b> ${esc(x.erster_schritt)}</p>` : ''}</li>`).join('')}</ol></div>` : ''}
</section>`);
  }

  /* ---------- 8b So machen es andere ---------- */
  const methoden = liste(syn.methoden).filter(m => m && m.methode);
  if (methoden.length) {
    anh.push(`<section class="sw-plakat sw-methoden" aria-labelledby="sw-meth-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Methoden der Branche', 'Industry methods')}</p>${h(2, 'sw-titel-m sw-abstand', t('So machen es andere in deiner Branche', 'How others in your industry do it'), ' id="sw-meth-h"')}</div>
    <p class="sw-s-rechts sw-unten sw-ruhig">${t('Methoden, mit denen erfolgreiche Unternehmen deiner Branche Kundschaft und Umsatz gewinnen, jeweils mit einem echten Beispiel und ob du sie schon nutzt.', 'Methods that successful companies in your industry use to win customers and revenue, each with a real example and whether you already use it.')}</p>
  </div>
  <ol class="sw-methoden-liste">${methoden.map((m, i) => `<li><span class="sw-schritt-nr" aria-hidden="true">${i + 1}</span><div class="sw-methode-kopf">${h(3, 'sw-h3', esc(m.methode))}<span class="sw-stat">${q(NUTZ_Q[m.nutzung] || 'unklar')}${esc(NUTZ[m.nutzung] || NUTZ.unklar)}</span></div>${m.beschreibung ? `<p class="sw-text">${esc(m.beschreibung)}</p>` : ''}${m.beispiel ? `<p class="sw-methode-bsp"><b>${t('Beispiel', 'Example')}:</b> ${esc(m.beispiel)}</p>` : ''}${m.erster_schritt ? `<p class="sw-erst"><b>${t('Erster Schritt', 'First step')}</b>${esc(m.erster_schritt)}</p>` : ''}</li>`).join('')}</ol>
</section>`);
  }

  /* ---------- 9 Geschäftsmodell und Strategien ---------- */
  const gm = syn.geschaeftsmodell || {};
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

  /* ---------- 10 Nächste Schritte ---------- */
  const schritte = liste(syn.naechste_schritte);
  if (schritte.length) {
    teile.push(`<section class="sw-plakat sw-schritte-plakat" aria-labelledby="sw-n-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Plan', 'Plan')}</p>${h(2, 'sw-titel sw-abstand', schritte.length === 1 ? t('Dein nächster Schritt', 'Your next step') : t(`Deine nächsten ${schritte.length} Schritte`, `Your next ${schritte.length} steps`), ' id="sw-n-h"')}</div>
    <p class="sw-s-rechts sw-ruhig sw-unten">${t('In dieser Reihenfolge. Oben steht, was am meisten bringt.', 'In this order. What brings the most comes first.')}</p>
  </div>
  <ol class="sw-schritte">${schritte.map((s, i) => `<li><span class="sw-schritt-nr" aria-hidden="true">${i + 1}</span>${h(3, 'sw-schritt-titel', `<span class="sw-vh">${t('Schritt', 'Step')} ${i + 1}: </span>${esc(s.titel)}`)}<p class="sw-schritt-text">${esc(s.text)}</p><div class="sw-schritt-meta">${s.wirkung ? `<span class="sw-tag${s.wirkung === 'hoch' ? ' sw-tag-hoch' : ''}">${esc(WIRKUNG[s.wirkung] || s.wirkung)}</span>` : ''}${bereichName(s.bereich) ? `<span>${esc(bereichName(s.bereich))}</span>` : ''}</div></li>`).join('')}</ol>
</section>`);
  }

  /* ---------- 11 Methode und Quellen ---------- */
  const pr = ki.profil || {};
  const profilFelder = [[t('Unternehmen', 'Company'), 'firma'], [t('Kurzbeschreibung', 'Summary'), 'kurzbeschreibung'], [t('Branche', 'Industry'), 'branche'], [t('Standort', 'Location'), 'standort'], [t('Zielgruppe', 'Target group'), 'zielgruppe'],
    [t('Geschäftsmodell', 'Business model'), 'geschaeftsmodell'], [t('Was dich abhebt', 'What sets you apart'), 'usp'], [t('Preisniveau', 'Price level'), 'preisniveau']].filter(f => pr[f[1]]);
  const angebot = DRUCK ? [] : liste(pr.angebot).filter(a => a && a.name);
  const profilHtml = profilFelder.length || angebot.length ? `<dl class="sw-profil">${profilFelder.map(f => `<div><dt>${f[0]}</dt><dd>${esc(pr[f[1]])}</dd></div>`).join('')}${angebot.length ? `<div class="sw-profil-voll"><dt>${t('Angebot', 'Offer')}</dt><dd><ul class="sw-angebot">${angebot.map(a => `<li><b>${esc(a.name)}</b>${a.preis ? ` <span class="sw-ruhig">· ${esc(a.preis)}</span>` : ''}${a.beschreibung ? `<br>${esc(a.beschreibung)}` : ''}</li>`).join('')}</ul></dd></div>` : ''}</dl>` : '';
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
    if (iS > -1 && iSo > -1 && iS > iSo) teile.splice(iSo, 0, teile.splice(iS, 1)[0]); }

  /* ---------- Gliederung: Kapitelnummern und Inhaltsverzeichnis (Web und PDF) ---------- */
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
  const coverI = teile.findIndex(tl => tl.indexOf('sw-cover') > -1 && tl.indexOf('<section') === 0);
  if (!DRUCK && kapitel.length > 2 && coverI > -1) {
    teile.splice(coverI + 1, 0, `<nav class="sw-plakat sw-inhalt" aria-labelledby="sw-inhalt-h">
  <div class="sw-raster sw-kopf"><div class="sw-s-links"><p class="sw-marke-klein">${t('Inhalt', 'Contents')}</p>${h(2, 'sw-titel-m sw-abstand', t('Aufbau des Reports', 'How this report is structured'), ' id="sw-inhalt-h"')}</div>
  <p class="sw-s-rechts sw-lead sw-ruhig sw-unten">${t(`${kapitel.length} Kapitel, vom Überblick zu deinen nächsten Schritten.`, `${kapitel.length} chapters, from the overview to your next steps.`)}</p></div>
  <ol class="sw-inhalt-liste">${kapitel.map(k => `<li><a href="#${esc(k.id)}"><b>${k.nr}</b><span>${esc(k.titel)}</span></a></li>`).join('')}</ol>
</nav>`);
  }

  if (!DRUCK && anh.length) {
    teile.push(`<details class="sw-anhang"><summary><span class="sw-marke-klein">${t('Anhang', 'Appendix')}</span><b>${t('Alle Details: Prüfpunkte, Technik, Branche, Markt', 'All details: checkpoints, technology, industry, market')}</b><i aria-hidden="true">+</i></summary>${anh.join('\n')}</details>`);
  }
  return `<div class="sw${DRUCK ? ' sw-druck' : ''}">${teile.join('\n')}</div>`;
}

/* Alle Stile des Berichts. Nur Selektoren unter .sw, damit nichts mit der Website kollidiert.
   Hinweis für build.py: reines CSS ohne Backticks, Backslashes und ${…}; wird als report-swiss.css ausgeliefert. */
window.AICE_SWISS = { html: swissHtml };
})();
