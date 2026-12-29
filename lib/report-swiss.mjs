import { LAIEN as LAIEN_DE, STATUS_EINFACH as STATUS_EINFACH_DE, LAIEN_EN, STATUS_EINFACH_EN, ohneStriche } from './laien.mjs';
import { gmTypName, gmQuelle, gmErklaert, gmRichtung, gmKompassSvg, gmWegSvg } from './geschaeftsmodell.mjs';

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

export function swissHtml(daten, opt) {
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
  const eigene = liste(ki.antworten).filter(x => x && x.thema && x.antwort).slice(0, 4); // Antworten auf die Fragen vor dem Report (lib/fragen.mjs)
  if (top3.length) {
    teile.push(`<section class="sw-plakat sw-mint sw-top3" aria-labelledby="sw-t3-h">
  <div class="sw-raster sw-kopf">
    <div class="sw-s-links"><p class="sw-marke-klein">${t('Das Wichtigste zuerst', 'Most important first')}</p>${h(2, 'sw-titel sw-abstand', top3.length === 3 ? t('Deine 3 wichtigsten Maßnahmen', 'Your 3 most important actions') : t('Deine wichtigsten Maßnahmen', 'Your most important actions'), ' id="sw-t3-h"')}</div>
  </div>
  ${eigene.length ? `<dl class="sw-eigene"><dt>${t('Zusätzlich zur Analyse berücksichtigt: deine Antworten', 'Considered in addition to the analysis: your answers')}</dt>${eigene.map(x => `<dd><span>${esc(x.thema)}</span> ${esc(x.antwort)}</dd>`).join('')}</dl>` : ''}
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
    const UH = { quelle: t('Quelle', 'Source'), website: t('Von deiner Seite', 'From your site'), benchmark: t('Branchenwert', 'Industry figure'), annahme: t('Annahme', 'Assumption'), angabe: t('Deine Angabe', 'Your answer') };
    const si = SICH[us.sicherheit] || SICH.niedrig;
    const spanne = us.von && us.bis ? `${esc(us.von)}${t(' bis ', ' to ')}${esc(us.bis)}` : esc(us.von || us.bis);
    // Zahl oder Spanne aus einem Text lesen: „1,5 bis 2,5 %“ wird [0.015, 0.025]
    const lies = v => {
      const txt = String(v || ''), f = /%/.test(txt) ? 0.01 : /\b(Mio|million|mn)\b/i.test(txt) ? 1e6 : /\b(Tsd|tausend|thousand)\b/i.test(txt) ? 1e3 : 1;
      const z = (txt.match(/\d+(?:[.,]\d+)*/g) || []).map(x => parseFloat(x.replace(/[.,](?=\d{3}(?!\d))/g, '').replace(',', '.')) * f).filter(isFinite);
      return z.length ? [z[0], z.length > 1 ? z[1] : z[0]] : null;
    };
    const ohneCa = v => String(v || '').replace(/^\s*(ca\.|circa|etwa|rund|approx\.?|about|≈|~)\s*/i, '');
    // Ältere Reports haben Zahl und Begründung in einem Feld
    const kaesten = liste(us.annahmen).slice(0, 4).map(a0 => { const w = ohneCa(a0.wert), m = !a0.grund && w.length > 20 ? /^(.*?\d[^,;(:]*?)\s*[,;(:]\s*(\D.*)$/.exec(w) : null;
      return { name: a0.groesse, wert: m ? m[1] : w, grund: a0.grund || (m ? m[2].replace(/\)$/, '') : ''), herkunft: a0.herkunft, url: a0.quelle_url }; });
    // „×“ nur zeigen, wenn die Kästen malgenommen wirklich die Spanne ergeben; fehlen nur die 12 Monate, kommen sie dazu
    const werte = kaesten.map(x => lies(x.wert)), von = lies(us.von || us.bis), bisZ = lies(us.bis || us.von);
    let mal = false;
    if (kaesten.length > 1 && werte.every(Boolean) && von && bisZ && von[0] > 0 && bisZ[0] > 0) {
      const u = werte.reduce((n, x) => n * x[0], 1), o = werte.reduce((n, x) => n * x[1], 1), best = lies(us.wahrscheinlich);
      const passt = f => (best && best[0] > 0 ? [Math.sqrt(u * o) * f / best[0]].every(v => v > 0.85 && v < 1.18) : [u * f / von[0], o * f / bisZ[0]].every(v => v > 0.6 && v < 1.7));
      if (passt(1)) mal = true;
      else if (kaesten.length < 4 && passt(12)) { mal = true; kaesten.push({ name: t('Monate', 'Months'), wert: '12', grund: t('Ein ganzes Jahr', 'A full year'), herkunft: 'fest' }); }
    }
    UH.fest = t('Fest', 'Fixed');
    const gr = l => { const n = Math.max(0, ...l.map(v => ohneStriche('>' + String(v) + '<', EN).length - 2)); return n > 26 ? ' sw-uz-xs' : n > 13 ? ' sw-uz-s' : n > 8 ? ' sw-uz-m' : ''; };
    const kpis = bvAlle.filter(b => b && b.kennzahl && b.branchenwert).slice(0, 3);
    const anteil = v => { const m = /(\d+)\s*(?:von|of|out of)\s*(\d+)/i.exec(v); if (m) return +m[2] ? Math.min(100, m[1] / m[2] * 100) : null; const z = /%/.test(v) ? lies(v) : null; return z ? Math.min(100, (z[0] + z[1]) / 2 * 100) : null; };
    const duDa = kpis.some(b => b.du), grU = gr(kaesten.map(x => x.wert)), grK = gr(kpis.map(b => b.branchenwert)); // alle Zahlen einer Reihe gleich groß
    teile.push(`<section class="sw-plakat sw-stein sw-umsatz" aria-labelledby="sw-us-h">
  <div class="sw-kopf sw-kopf2">
    <div><p class="sw-marke-klein">${t('Umsatz und Verkäufe · Schätzung', 'Revenue and sales · estimate')}</p>${h(2, 'sw-titel-m sw-abstand', t('So viel Umsatz ist heute plausibel', 'How much revenue is plausible today'), ' id="sw-us-h"')}</div>
    ${us.einordnung ? `<p class="sw-text">${esc(us.einordnung)}</p>` : ''}
  </div>
  ${kaesten.length ? `<ol class="sw-ug sw-n${kaesten.length}${mal ? ' sw-ug-mal' : ''}">${kaesten.map(x => `<li><p class="sw-ug-n">${esc(x.name)}</p><p class="sw-ug-w${grU}">${esc(x.wert)}</p><p class="sw-ug-g">${esc(x.grund)}</p><p class="sw-ug-h sw-ug-${esc(x.herkunft)}">${x.url ? link(x.url, UH[x.herkunft] || x.herkunft) : esc(UH[x.herkunft] || x.herkunft)}</p></li>`).join('')}</ol>` : ''}
  <div class="sw-ue">
    <p class="sw-ue-n">${t('Geschätzter Umsatz', 'Estimated revenue')} ${esc(us.zeitraum || t('pro Jahr', 'per year'))}</p>
    <p class="sw-ue-w">${us.wahrscheinlich ? `${t('rund', 'about')} ${esc(ohneCa(us.wahrscheinlich))}` : spanne}</p>
    ${us.wahrscheinlich && us.von && us.bis ? `<p class="sw-ue-b">${t('Realistischer Bereich', 'Realistic range')}: ${spanne}</p>` : ''}
    <p class="sw-ue-t">${us.bestellungen ? `${t('Bestellungen oder Aufträge', 'Orders or jobs')}: ${esc(ohneCa(us.bestellungen))}. ` : ''}${esc(si[1])}.</p>
  </div>
  ${kpis.length ? `${h(3, 'sw-titel-s sw-uk-titel', t('Branchenwerte, die deine Verkäufe bestimmen', 'Industry figures that drive your sales'))}<ul class="sw-uk sw-n${kpis.length}">${kpis.map(b => { const p = anteil(b.branchenwert); return `<li><p class="sw-uk-n">${esc(b.kennzahl)}</p><p class="sw-uk-z${grK}">${esc(b.branchenwert)}</p><span class="sw-uk-b${p == null ? ' sw-uk-leer' : ''}" aria-hidden="true"><i style="width:${p == null ? 0 : Math.max(1, Math.round(p))}%"></i></span><p class="sw-uk-t">${esc(b.einordnung || b.erklaerung || '')}</p>${duDa ? `<p class="sw-uk-du"><b>${t('Du', 'You')}:</b> ${b.du ? esc(b.du) : t('nicht öffentlich sichtbar', 'not publicly visible')}</p>` : ''}</li>`; }).join('')}</ul>` : ''}
  <p class="sw-klein sw-sz-hinweis">${esc(us.methode ? us.methode + ' ' : '')}${kaesten.some(x => x.herkunft === 'angabe') ? t('Eine Schätzung aus deiner Angabe und öffentlichen Signalen. Mit deinen Zahlen aus Shop oder Buchhaltung wird es genau.', 'An estimate from your answer and public signals. With your numbers from the shop or accounting it becomes exact.') : t('Eine Schätzung aus öffentlichen Signalen, keine Kenntnis deiner echten Zahlen. Mit deinen Zahlen aus Shop oder Buchhaltung wird es genau.', 'An estimate from public signals, without knowing your real figures. With your numbers from the shop or accounting it becomes exact.')}</p>
</section>`);
  }

  /* ---------- 3a2 Umsatz im Vergleich mit den Mitbewerbern ---------- */
  {
    const nameK = v => String(v || '').toLowerCase().trim();
    const wB = liste(ki.wettbewerber).filter(w => w && w.name), wS = liste(syn.wettbewerber_strategien).filter(w => w && w.name);
    const namen = wB.concat(wS.filter(x => !wB.some(w => nameK(w.name) === nameK(x.name)))).slice(0, 4);
    // Betrag in Euro, nur für die Balkenlänge. Steht mehr als ein Geldbetrag im Feld („120 € Warenwert“), ist es kein Jahresumsatz
    const betrag = v => {
      const txt = String(v || '').toLowerCase().replace(/^\s*(ca\.|circa|etwa|rund|über|unter|bis|approx\.?|about|over|under|up to|≈|~|>|<)\s*/, '');
      const m = /^[€$£]?\s*(\d[\d.,']*)\s*(mrd\.?|milliarden|bn|billion|mio\.?|millionen|million|m|mn|tsd\.?|tausend|thousand|k)?\s*(€|eur|euro|chf|\$|usd|£|gbp)?\s*(pro jahr|im jahr|jährlich|p\. ?a\.|per year|a year)?\.?$/.exec(txt.trim());
      if (!m) return null;
      const e0 = m[2] || '', f = /^(mrd|milliarden|bn|billion)/.test(e0) ? 1e9 : /^(mio|mill|m$|mn)/.test(e0) ? 1e6 : e0 ? 1e3 : 1;
      const n = parseFloat(m[1].replace(/'/g, '').replace(/[.,](?=\d{3}(?!\d))/g, '').replace(',', '.'));
      return isFinite(n) ? n * f : null;
    };
    const zeile = (name, von, bis, herkunft, url, basis, du) => {
      const v = betrag(von || bis), b = betrag(bis || von), ok = v != null && b != null && b >= v;
      return { name, von, bis, herkunft, url, basis, du, v: ok ? v : null, b: ok ? b : null };
    };
    const us0 = syn.umsatz_schaetzung || {};
    const zeilen = [zeile(t('Du', 'You'), us0.von, us0.bis, 'schaetzung', '', '', true)].concat(namen.map(w => {
      const x = wS.find(y => nameK(y.name) === nameK(w.name)) || {}, belegt = !!(w.umsatz && w.umsatz_quelle_url);
      return belegt ? zeile(w.name, w.umsatz, '', 'quelle', w.umsatz_quelle_url, w.umsatz_jahr || '') : zeile(w.name, x.umsatz_von, x.umsatz_bis, x.umsatz_herkunft || 'schaetzung', '', x.umsatz_basis || '');
    }));
    const da = zeilen.filter(z => z.v != null);
    if (zeilen[0].v != null && da.length > 1) {
      // Ein Riese (mehr als achtmal so groß wie der Nächste) würde alle anderen Balken unsichtbar machen: Er läuft über die Skala hinaus und wird benannt
      const nachB = da.slice().sort((x, y) => y.b - x.b), riese = !nachB[0].du && nachB.length > 2 && nachB[0].b > nachB[1].b * 8 ? nachB[0] : null;
      const max = (riese ? nachB[1].b : nachB[0].b) || 1;
      teile.push(`<section class="sw-plakat sw-uvergleich" aria-labelledby="sw-uv-h">
  <div class="sw-kopf sw-kopf2">
    <div><p class="sw-marke-klein">${t('Wettbewerb · Umsatz', 'Competition · revenue')}</p>${h(2, 'sw-titel-m sw-abstand', t('Wer wie viel verkauft', 'Who sells how much'), ' id="sw-uv-h"')}</div>
    <p class="sw-text">${t('Umsatz pro Jahr als Spanne. Je weiter rechts der Balken, desto größer das Geschäft.', 'Revenue per year as a range. The further right the bar, the bigger the business.')}</p>
  </div>
  <ul class="sw-uv">${zeilen.map(z => {
        const l = z.v == null || z === riese ? 0 : z.v / max * 100, w = z.v == null ? 0 : z === riese ? 100 : Math.max(1.5, (z.b - z.v) / max * 100);
        const text = z.v == null ? `<span class="sw-uv-x">${t('nicht schätzbar', 'cannot be estimated')}</span>` : z.von && z.bis && z.von !== z.bis ? `${esc(z.von)}${t(' bis ', ' to ')}${esc(z.bis)}` : esc(z.von || z.bis);
        return `<li${z.du ? ' class="sw-uv-du"' : ''}><div class="sw-uv-n"><b>${esc(z.name)}</b>${z.basis && z.v != null ? `<small>${esc(z.basis)}</small>` : ''}</div><span class="sw-uv-b" aria-hidden="true">${z.v == null ? '' : `<i${z === riese ? ' class="sw-uv-riese"' : ''} style="left:${Math.min(l, 98.5).toFixed(1)}%;width:${w.toFixed(1)}%"></i>`}</span><p class="sw-uv-z">${text}</p><p class="sw-uv-h">${z.v == null ? '' : z.herkunft === 'quelle' ? (z.url ? link(z.url, t('Quelle', 'Source')) : t('Quelle', 'Source')) : t('Schätzung', 'Estimate')}</p></li>`;
      }).join('')}</ul>
  <p class="sw-klein sw-uv-fuss">${t('„Schätzung“ heißt: abgeleitet aus öffentlichen Hinweisen wie Mitarbeitenden, Besuchen, Bewertungen und Preisen, nicht veröffentlicht.', '“Estimate” means derived from public signs such as employees, visits, reviews and prices, not published.')}${riese ? ' ' + t(`${esc(riese.name)} ist um ein Vielfaches größer, der Balken geht über die Skala hinaus.`, `${esc(riese.name)} is many times bigger, its bar runs off the scale.`) : ''}</p>
</section>`);
    }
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

  /* ---------- 6 Bereiche einzeln ---------- */
  kats.forEach(k => {
    const punkte = liste(k.punkte).map(p => {
      p = p || {};
      return `<li class="sw-punkt">
        <div class="sw-punkt-kopf">${h(3, 'sw-punkt-titel', esc(p.titel))}${stat(p.bewertung, BEW)}</div>
        ${p.befund ? `<div class="sw-punkt-spalte"><p class="sw-spalte-titel">${t('Was wir gesehen haben', 'What we saw')}</p><p>${esc(p.befund)}</p></div>` : ''}
        ${p.verbesserung ? `<div class="sw-punkt-spalte sw-punkt-besser"><p class="sw-spalte-titel">${t('So wird es besser', 'How to improve it')}</p><p>${esc(p.verbesserung)}</p></div>` : ''}
      </li>`;
    }).join('');
    if (punkte) teile.push(`<section class="sw-plakat sw-bereich" id="sw-b-${esc(k.id)}" aria-labelledby="sw-bh-${esc(k.id)}">
  <div class="sw-raster sw-bereich-kopf sw-kopf">
    <div class="sw-s-links"><p class="sw-ziffer" aria-hidden="true">${zahl(k.gut, k.bewertet)}</p></div>
    <div class="sw-s-rechts"><p class="sw-marke-klein">${t('Bereich', 'Area')}${k.bewertet ? ` · ${t(`${esc(k.gut)} von ${esc(k.bewertet)} gut`, `${esc(k.gut)} of ${esc(k.bewertet)} good`)}` : ''}</p>${h(2, 'sw-titel-m sw-abstand', esc(k.titel || k.id), ` id="sw-bh-${esc(k.id)}"`)}
      ${quadrate(k)}${k.stand ? `<p class="sw-stand">${esc(k.stand)}</p>` : ''}</div>
  </div>
  <ul class="sw-punkte">${punkte}</ul>
</section>`);
  });

  /* ---------- 6a Erfolgsfaktoren der Branche ---------- */
  const ef = liste(syn.erfolgsfaktoren).filter(e => e && e.begriff).slice(0, 5);
  if (ef.length) {
    teile.push(`<section class="sw-plakat sw-stein sw-erfolg" aria-labelledby="sw-ef-h">
  <div class="sw-kopf sw-kopf2">
    <div><p class="sw-marke-klein">${t('Branche', 'Industry')}${kl.branche ? ` · ${esc(kl.branche)}` : ''}</p>${h(2, 'sw-titel-m sw-abstand', t('Worauf es in deiner Branche ankommt', 'What matters in your industry'), ' id="sw-ef-h"')}</div>
    ${br.einordnung ? `<p class="sw-text">${esc(br.einordnung)}</p>` : ''}
  </div>
  <ol class="sw-ef">${ef.map((e, i) => `<li><span class="sw-ef-nr" aria-hidden="true">${i + 1}</span><div>${h(3, 'sw-h3', esc(e.begriff))}${e.erklaerung ? `<p class="sw-ef-e">${esc(e.erklaerung)}</p>` : ''}</div><p>${esc(e.warum || '')}</p><div>${stat(e.stand, BEW)}${e.befund ? `<p class="sw-ef-e">${esc(e.befund)}</p>` : ''}</div></li>`).join('')}</ol>
</section>`);
  }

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
    const klein = v => String(v || '').toLowerCase().trim();
    const strat = a => (a.du ? null : ws.find(w => klein(w.name) === klein(a.name)) || null);
    // Mitbewerber, die nur in den Strategien stehen, bekommen ebenfalls eine Spalte
    const sp5 = akteure.concat(ws.filter(w => !akteure.some(a => klein(a.name) === klein(w.name))).map(w => ({ name: w.name, kanaele: [], ki: null }))).slice(0, 5);
    const grau = x => `<span class="sw-vt-x">${x}</span>`;
    const gross = (v, n) => `<strong>${esc(v)}</strong> / ${esc(n)}`;
    const aktive = a => a.kanaele.filter(k => k && (k.stufe === 'aktiv' || k.stufe === 'gelegentlich'));
    const reihe = (titel, zelle, cls) => { const z = sp5.map(zelle); return z.some(Boolean) ? `<tr${cls ? ` class="${cls}"` : ''}><th scope="row">${titel}</th>${z.map((v, i) => `<td${sp5[i].du ? ' class="sw-vt-du"' : ''}>${v || grau(t('nicht gefunden', 'not found'))}</td>`).join('')}</tr>` : ''; };
    const zuerst = (wIdeen[0] || {}).titel;
    const vergleich = `<div class="sw-tabelle-wrap"><table class="sw-vt" style="--vt:${112 + sp5.length * 145}px"><thead><tr><th scope="col" class="sw-vt-l"><span class="sw-vh">${t('Vergleich', 'Comparison')}</span></th>${sp5.map(a => `<th scope="col"${a.du ? ' class="sw-vt-du"' : ''}>${esc(a.name)}</th>`).join('')}</tr></thead><tbody>
    ${getestet ? reihe(t('Von der KI genannt', 'Named by AI'), a => (a.ki == null ? '' : gross(a.ki, getestet))) : ''}
    ${reihe(t('Website-Check', 'Website check'), a => (a.sp && a.sp.gezaehlt ? gross(a.sp.erfuellt, a.sp.gezaehlt) : sp5.some(x => x.sp && x.sp.gezaehlt) ? grau(t('nicht prüfbar', 'not checkable')) : ''))}
    ${reihe(t('Bewertungen', 'Reviews'), a => { const st = sterneZahl(a.bewertung); return st == null ? '' : `${gross(a.bewertung.sterne, 5)}<small>${a.bewertung.anzahl ? esc(a.bewertung.anzahl) + ' · ' : ''}${link(a.bewertung.quelle_url, a.bewertung.plattform || t('Quelle', 'Source'))}</small>`; })}
    ${reihe(t('Aktive Kanäle', 'Active channels'), a => (a.kanaele.length ? gross(aktive(a).length, KANAL_ALLE.length) : ''))}
    ${reihe(t('Umsatz', 'Revenue'), a => (a.umsatz ? `<b>${esc(a.umsatz.umsatz)}</b><small>${a.umsatz.umsatz_jahr ? esc(a.umsatz.umsatz_jahr) + ' · ' : ''}${link(a.umsatz.umsatz_quelle_url, t('Quelle', 'Source'))}</small>` : sp5.some(x => x.umsatz) ? grau(t('nicht öffentlich', 'not public')) : ''))}
    ${ws.length ? `${reihe(t('Wofür sie stehen', 'What they stand for'), a => esc(a.du ? (ki.profil || {}).usp || '' : ((strat(a) || {}).positionierung || (strat(a) || {}).usp || '')))}
    ${reihe(t('Wie sie werben', 'How they advertise'), a => (a.du ? esc(aktive(a).map(k => k.kanal).join(', ')) : esc(liste((strat(a) || {}).massnahmen).slice(0, 3).join(', '))))}
    ${reihe(t('Was davon wirkt', 'What works'), a => { const w = strat(a); return a.du ? grau(t('siehe nächste Schritte', 'see next steps')) : w ? `<b class="sw-vt-w sw-vt-${esc(w.wirkung || 'unklar')}">${esc(WIRK[w.wirkung] || WIRK.unklar)}</b>${w.wirkung_grund ? `<small>${esc(w.wirkung_grund)}</small>` : ''}` : ''; })}
    ${reihe(t('Was du davon übernimmst', 'What you adopt'), a => (a.du ? (zuerst ? `<b>${t('Zuerst', 'First')}: ${esc(zuerst)}</b>` : grau(t('siehe rechts', 'see right'))) : esc((strat(a) || {}).lernen || '')), 'sw-vt-nimm')}` : ''}
    </tbody></table></div>`;
    teile.push(`<section class="sw-plakat sw-strat" aria-labelledby="sw-st-h">
  <div class="sw-kopf sw-kopf2">
    <div><p class="sw-marke-klein">${t('Wettbewerb im Detail', 'Competition in detail')}</p>${h(2, 'sw-titel-m sw-abstand', t('Du im Vergleich', 'How you compare'), ' id="sw-st-h"')}</div>
    ${wett2.einordnung ? `<p class="sw-text">${esc(wett2.einordnung)}</p>` : ''}
  </div>
  ${vergleich}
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

  /* ---------- 9 Geschäftsmodell-Kompass; ältere Snapshots ohne typ zeigen nur den bisherigen Text ---------- */
  const gm = syn.geschaeftsmodell || {};
  const hebel = liste(gm.hebel);
  const SPR = EN ? 'en' : 'de', gmOpt = { sprache: SPR, firma: (ki.profil && ki.profil.firma) || r.domain };
  const kompass = gmKompassSvg(gm, gmOpt);
  const wege = kompass && gm.typ !== 'unklar' ? liste(gm.wege).filter(w => w && w.titel) : [];
  const felder = kompass ? ki.kundschaft_je_feld || {} : {};
  if (kompass || gm.einordnung || hebel.length) {
    const typ = x => gmTypName(x, SPR), z = kompass && gm.typ !== 'unklar' ? gm.ziel : null, gw = kompass ? liste(gm.wettbewerber).slice(0, 3) : [];
    const drei = z ? [[t('Was die Kundschaft sieht', 'What customers see'), z.frontend], [t('Was intern anders läuft', 'What changes internally'), z.backend], [t('Womit du Geld verdienst', 'How you earn money'), z.monetarisierung]].filter(x => x[1]) : [];
    teile.push(`<section class="sw-plakat sw-kompass${kompass ? '' : ' sw-kompass-alt'}" aria-labelledby="sw-gm-h">
  <div class="sw-kopf sw-kopf2">
    <div><p class="sw-marke-klein">${t('Geschäftsmodell-Kompass', 'Business model compass')}</p>${h(2, 'sw-titel-m sw-abstand', kompass ? t('Wo dein Geschäft steht', 'Where your business stands') : t('Wo mehr drin ist', 'Where there is more'), ' id="sw-gm-h"')}</div>
    ${gm.einordnung ? `<p class="sw-text">${esc(gm.einordnung)}</p>` : ''}
  </div>
  ${kompass ? `<div class="sw-gm-bild">${kompass}${gmKompassSvg(gm, { ...gmOpt, eng: true })}</div>
  <div class="sw-gm-zwei sw-n${z ? 2 : 1}">
    <div>${h(3, 'sw-h3', gm.typ === 'unklar' ? t('Einordnung nicht eindeutig', 'Classification not clear') : `${t('Heute', 'Today')}: ${typ(gm.typ)}`)}${gm.begruendung ? `<p>${esc(gm.begruendung)}</p>` : ''}</div>
    ${z ? `<div class="sw-gm-ziel">${h(3, 'sw-h3', `${t('Richtung', 'Direction')}: ${typ(z.typ)}`)}<p>${esc(z.begruendung)}</p></div>` : ''}
  </div>
  ${drei.length ? `<div class="sw-gm-drei sw-n${drei.length}">${drei.map(x => `<div>${h(3, 'sw-h-klein', x[0])}<p>${esc(x[1])}</p></div>`).join('')}</div>` : ''}
  ${gw.length ? `<div class="sw-gm-drei sw-n${gw.length}">${gw.map(w => `<div>${h(3, 'sw-h-klein', `${esc(w.name)}: ${typ(w.typ)}`)}<p>${esc(w.begruendung)}</p></div>`).join('')}</div>` : ''}
  <p class="sw-gm-quelle">${t('Die Lage der Punkte ist eine Einschätzung.', 'The position of the points is an assessment.')} ${esc(gmQuelle(SPR))}</p>` : ''}
  ${hebel.length && !wege.length ? `<ul class="sw-hebel">${hebel.slice(0, 4).map(x => `<li>${h(3, 'sw-h3', esc(x.titel))}<p class="sw-text">${esc(x.text)}</p></li>`).join('')}</ul>` : ''}
</section>`);

    /* ---------- 9a Vier Wege mit KI, je mit eigener Karte ---------- */
    const AUFW = { hoch: t('Hoch', 'High'), mittel: t('Mittel', 'Medium'), niedrig: t('Gering', 'Low') };
    if (wege.length) teile.push(`<section class="sw-plakat sw-wege" aria-labelledby="sw-wg-h">
  <div class="sw-kopf sw-kopf2">
    <div><p class="sw-marke-klein">${t('Ausbauen mit KI', 'Developing with AI')}</p>${h(2, 'sw-titel-m sw-abstand', t('Vier Wege, dein Geschäft auszubauen', 'Four ways to develop your business'), ' id="sw-wg-h"')}</div>
    <p class="sw-text">${t('Nach oben heißt mehr Leistung, nach rechts mehr nach Maß. Der Ring zeigt: Du bleibst, wo du bist, und schaffst mehr.', 'Up means more services, right means more made to measure. The ring shows: you stay where you are and get more done.')}</p>
  </div>
  <div class="sw-wg-raster">${wege.map(w => `<article class="sw-wg">
    <header>${gmWegSvg(gm.typ, gm.achsen, w.typ, SPR)}<div><p class="sw-wg-r">${gmRichtung(gm.typ, w.typ, SPR)}</p>${h(3, 'sw-wg-t', esc(w.titel))}<p class="sw-wg-n">${esc(w.nutzen)}</p></div></header>
    <div class="sw-wg-ki"><b>${t('Das übernimmt die KI', 'What the AI does')}</b><p>${esc(w.ki_loesung)}</p></div>
    <div class="sw-wg-test"><b>${t('Erster Test', 'First test')}</b><p>${esc(w.erster_test)}</p></div>
    <div class="sw-wg-fuss"><div><b>${t('Aufwand', 'Effort')}</b><p>${esc(AUFW[w.aufwand] || w.aufwand)}</p></div><div><b>${t('Darauf achten', 'Watch out for')}</b><p>${esc(w.risiko)}</p></div></div>
  </article>`).join('')}</div>
</section>`);

    /* ---------- 9a2 Kundschaft je Feld, angeordnet wie auf der Karte ---------- */
    const fl = ['plattform', 'loesung', 'produkt', 'projekt'].filter(k => felder[k] && felder[k].kundschaft);
    if (fl.length === 4) teile.push(`<section class="sw-plakat sw-navy sw-kunden" aria-labelledby="sw-kf-h">
  <div class="sw-kopf sw-kopf2">
    <div><p class="sw-marke-klein">${t('Kundschaft je Feld', 'Customers per field')}</p>${h(2, 'sw-titel-m sw-abstand', t('Wer in den anderen Feldern kauft', 'Who buys in the other fields'), ' id="sw-kf-h"')}</div>
    <p class="sw-text">${t('Angeordnet wie auf der Karte. Mint ist dein Feld heute.', 'Arranged like the map. Mint is your field today.')}</p>
  </div>
  <div class="sw-kf-raster">${fl.map(k => { const f = felder[k], z2 = (n, v) => `<div><dt>${n}</dt><dd>${esc(v)}</dd></div>`; return `<article class="sw-kf${k === gm.typ ? ' sw-kf-du' : ''}">
    <header>${h(3, 'sw-kf-t', typ(k))}<p>${esc(gmErklaert(k, SPR))}</p></header>
    <p class="sw-kf-wer">${esc(f.kundschaft)}</p>
    <dl>${z2(t('Was sie suchen', 'What they look for'), f.suchen)}${z2(t('Wofür sie zahlen', 'What they pay for'), f.zahlen)}${z2(t('Wo du sie triffst', 'Where you meet them'), f.erreichen)}</dl>
    <footer>${f.vorbild ? `<p><b>${t('Vorbild', 'Example')}: ${link(f.vorbild.url, f.vorbild.name)}</b> ${esc(f.vorbild.was)}</p>` : ''}${f.beleg ? `<p>${esc(f.beleg.text)} ${link(f.beleg.url, t('Quelle', 'Source'))}</p>` : ''}</footer>
  </article>`; }).join('')}</div>
  <p class="sw-kf-hinweis">${t('Kundschaft und Kanäle sind aus der Recherche abgeleitet. Vorbilder und Quellen sind verlinkt.', 'Customers and channels are inferred from the research. Examples and sources are linked.')}</p>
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
    const m = /^<section class="(?:sw-zwei|sw-plakat(?![^"]*sw-cover)[^"]*)"[^>]*aria-labelledby="([^"]+)"/.exec(tl);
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
  if (opt.seiten) return teile.filter(x => x.indexOf('<section') === 0).map(x => ohneStriche(x, EN)); // für die Slides: jede Seite einzeln
  return ohneStriche(`<div class="sw${DRUCK ? ' sw-druck' : ''}">${teile.join('\n')}</div>`, EN);
}

/* Alle Stile des Berichts. Nur Selektoren unter .sw, damit nichts mit der Website kollidiert.
   Hinweis für build.py: reines CSS ohne Backticks, Backslashes und ${…}; wird als report-swiss.css ausgeliefert. */
export const SWISS_CSS = `
.sw{container:sw/inline-size;--sw-navy:#0b1830;--sw-navy-line:#2a4672;--sw-mint:#5eead4;--sw-mint-dunkel:#0f766e;--sw-signal:#ff4a1c;
  --sw-stein:#e4e8ee;--sw-grau:#4a5568;--sw-hell:#c3cee0;--sw-grotesk:"Inter Tight","Helvetica Neue",Helvetica,Arial,sans-serif;
  --sw-serif:"Instrument Serif","Iowan Old Style",Georgia,serif;--sw-rand:clamp(18px,5cqi,60px);--sw-spalte:clamp(14px,2cqi,24px);
  display:block;background:#fff;color:var(--sw-navy);font:400 17px/1.55 var(--sw-grotesk);font-feature-settings:"tnum" 1;text-align:left;
  overflow-wrap:break-word;-webkit-text-size-adjust:100%;text-size-adjust:100%}
.sw *,.sw *::before,.sw *::after{box-sizing:border-box}
.sw :is(h1,h2,h3,h4,h5,h6,p,ul,ol,dl,dd,figure){margin:0;padding:0;max-width:none}
.sw :is(h1,h2,h3,h4,h5,h6){font:inherit;color:inherit;letter-spacing:inherit;line-height:inherit;text-transform:none}
.sw :is(ul,ol){list-style:none}
.sw a{color:inherit;text-underline-offset:3px}
.sw table{border-collapse:collapse;border-spacing:0}
.sw :focus-visible{outline:3px solid var(--sw-mint-dunkel);outline-offset:3px}
.sw .sw-navy :focus-visible,.sw .sw-leiste :focus-visible,.sw .sw-zahl-navy :focus-visible{outline-color:var(--sw-mint)}
.sw .sw-vh{position:absolute!important;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;border:0}

/* Leiste und Knöpfe (nur Web) */
.sw .sw-leiste{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px 20px;padding:14px var(--sw-rand);background:var(--sw-navy);color:#fff;border-bottom:1px solid var(--sw-navy-line)}
.sw .sw-leiste-marke{font-weight:800;font-size:16px;letter-spacing:-.01em}
.sw .sw-leiste-marke span{font-weight:400;color:var(--sw-hell)}
.sw .sw-knoepfe{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:flex-end}
.sw .sw-knopf{appearance:none;-webkit-appearance:none;border:2px solid var(--sw-mint);border-radius:10px;background:var(--sw-mint);color:var(--sw-navy);font:700 15px/1.1 var(--sw-grotesk);padding:11px 18px;min-height:44px;cursor:pointer;text-decoration:none;white-space:normal}
.sw .sw-knopf:hover{background:transparent;color:var(--sw-mint)}
.sw .sw-knopf-zweit{background:transparent;color:#fff;border-color:#fff}
.sw .sw-knopf-zweit:hover{background:#fff;color:var(--sw-navy)}
.sw .sw-knopf:disabled{opacity:.75;cursor:progress}
.sw .sw-hinweis{flex-basis:100%;text-align:right;font-size:14px;line-height:1.4;color:var(--sw-hell);margin:0}

/* Plakat-Grundraster */
.sw .sw-plakat{position:relative;padding:clamp(40px,7cqi,96px) var(--sw-rand);border-bottom:1px solid var(--sw-navy)}
.sw .sw-raster{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--sw-spalte);row-gap:32px}
.sw .sw-raster+.sw-raster,.sw .sw-kopf+*{margin-top:32px}
.sw .sw-strategien-titel{margin:40px 0 16px}
.sw .sw-ausbau-block{margin-top:8px}
.sw .sw-navy{background:var(--sw-navy);color:#fff;border-bottom-color:var(--sw-navy-line)}
.sw .sw-mint{background:var(--sw-mint);color:var(--sw-navy)}
.sw .sw-stein{background:var(--sw-stein);color:var(--sw-navy)}
.sw .sw-s-voll{grid-column:1/-1}
.sw .sw-s-links{grid-column:1/span 7}
.sw .sw-s-rechts{grid-column:8/-1}
.sw .sw-s-schmal{grid-column:1/span 4}
.sw .sw-s-breit{grid-column:5/-1}
.sw .sw-unten{align-self:end}
.sw .sw-abstand{margin:10px 0 18px}
.sw .sw-oben{margin-top:24px}

.sw .sw-marke-klein{font-weight:700;font-size:15px;letter-spacing:0}
.sw .sw-navy .sw-marke-klein{color:var(--sw-mint)}
.sw .sw-titel{font:800 clamp(34px,6.4cqi,88px)/.98 var(--sw-grotesk);letter-spacing:-.045em;text-wrap:balance}
.sw .sw-titel-m{font:800 clamp(26px,3.8cqi,46px)/1.04 var(--sw-grotesk);letter-spacing:-.035em;text-wrap:balance}
.sw .sw-titel-s{font:800 clamp(22px,2.6cqi,30px)/1.1 var(--sw-grotesk);letter-spacing:-.03em;margin:28px 0 14px}
.sw .sw-h3{font:800 clamp(19px,2cqi,25px)/1.15 var(--sw-grotesk);letter-spacing:-.025em;margin-bottom:10px}
.sw .sw-h-klein{font:700 18px/1.25 var(--sw-grotesk);margin:0 0 10px}
.sw .sw-lead{font-size:clamp(17px,1.8cqi,21px);line-height:1.5;max-width:36em}
.sw .sw-text{font-size:16px;line-height:1.55}
.sw .sw-klein{font-size:15px;margin-top:16px}
.sw .sw-ruhig{color:var(--sw-grau)}
.sw .sw-navy .sw-ruhig{color:var(--sw-hell)}
.sw .sw-band{display:inline-flex;gap:10px;align-items:center;justify-self:start;background:var(--sw-mint);color:var(--sw-navy);font-weight:800;font-size:15px;line-height:1.3;padding:8px 12px}

/* Riesenziffern */
.sw .sw-ziffer{display:block;font:900 clamp(92px,22cqi,300px)/.8 var(--sw-grotesk);letter-spacing:-.075em;font-variant-numeric:tabular-nums;white-space:nowrap}
.sw .sw-ziffer small{font-size:.42em;letter-spacing:-.02em;font-weight:800;vertical-align:top;margin-left:.1em}
.sw .sw-ziffer-signal{color:var(--sw-signal)}
.sw .sw-ziffer-mint{color:var(--sw-mint)}

/* Cover */
.sw .sw-cover{min-height:clamp(440px,64cqi,760px);display:flex;flex-direction:column;justify-content:space-between;overflow:hidden}
.sw .sw-cover::before{content:"";position:absolute;inset:0 var(--sw-rand);pointer-events:none;background:linear-gradient(90deg,rgba(94,234,212,.1) 1px,transparent 1px) 0 0/calc(100% / 12) 100%;border-right:1px solid rgba(94,234,212,.1)}
.sw .sw-cover .sw-raster{position:relative}
.sw .sw-cover-domain{font:900 clamp(40px,10cqi,150px)/.9 var(--sw-grotesk);letter-spacing:-.06em;overflow-wrap:anywhere;hyphens:none;-webkit-hyphens:none;color:#fff}
.sw .sw-cover-domain span{color:var(--sw-mint)}
.sw .sw-cover-domain:focus{outline:none}
.sw .sw-cover-domain:focus-visible{outline:3px solid var(--sw-mint)}
.sw .sw-cover-titel{font-family:var(--sw-serif);font-size:clamp(27px,3.6cqi,48px);line-height:1.1;color:#fff;text-wrap:balance}
.sw .sw-cover-fuss{display:flex;justify-content:space-between;gap:8px 24px;flex-wrap:wrap;border-top:2px solid var(--sw-mint);padding-top:16px;font-size:15px;color:var(--sw-hell)}

/* Drei Zahlen */
.sw .sw-zahlen{padding:0;border-bottom:0}
.sw .sw-zahlen-raster{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}
.sw .sw-zahl{padding:clamp(28px,4cqi,52px) clamp(18px,3cqi,40px);display:flex;flex-direction:column;justify-content:space-between;gap:28px;min-height:clamp(300px,44cqi,520px)}
.sw .sw-zahl:first-child{padding-left:var(--sw-rand)}
.sw .sw-zahl:last-child{padding-right:var(--sw-rand)}
.sw .sw-zahl .sw-ziffer{font-size:clamp(72px,11cqi,190px)}
.sw .sw-zahl-mint{background:var(--sw-mint)}
.sw .sw-zahl-weiss{background:#fff;border-left:1px solid var(--sw-navy);border-right:1px solid var(--sw-navy)}
.sw .sw-zahl-navy{background:var(--sw-navy);color:#fff}
.sw .sw-zahl-text{font:700 clamp(19px,2cqi,25px)/1.15 var(--sw-grotesk);letter-spacing:-.02em;max-width:15em}
.sw .sw-zahl-text span{display:block;font-weight:400;font-size:16px;letter-spacing:0;margin-top:8px;line-height:1.45}
.sw .sw-zahl-navy .sw-zahl-text span{color:var(--sw-hell)}

/* Statusquadrate */
.sw .sw-q{display:inline-block;width:1em;height:1em;vertical-align:-.12em;flex:none;font-style:normal}
.sw .sw-q-gut,.sw .sw-q-ok{background:var(--sw-mint-dunkel)}
.sw .sw-navy .sw-q-gut,.sw .sw-navy .sw-q-ok{background:var(--sw-mint)}
.sw .sw-mint .sw-q-gut{background:var(--sw-navy)}
.sw .sw-q-ausbaufaehig,.sw .sw-q-hinweis{background:linear-gradient(135deg,var(--sw-navy) 50%,transparent 50%);box-shadow:inset 0 0 0 2px var(--sw-navy)}
.sw .sw-navy .sw-q-ausbaufaehig,.sw .sw-navy .sw-q-hinweis{background:linear-gradient(135deg,#fff 50%,transparent 50%);box-shadow:inset 0 0 0 2px #fff}
.sw .sw-q-fehlt{background:var(--sw-signal)}
.sw .sw-q-unklar,.sw .sw-q-manuell,.sw .sw-q-nicht_geprueft,.sw .sw-q-na{background:transparent;box-shadow:inset 0 0 0 2px var(--sw-grau)}
.sw .sw-navy :is(.sw-q-unklar,.sw-q-manuell,.sw-q-nicht_geprueft,.sw-q-na){box-shadow:inset 0 0 0 2px var(--sw-hell)}
.sw .sw-quadrate{display:flex;flex-wrap:wrap;gap:6px;font-size:clamp(20px,2.6cqi,32px)}
.sw .sw-stat{display:inline-flex;align-items:center;gap:8px;font-weight:700;font-size:15px;line-height:1.2}
.sw .sw-stat .sw-q{font-size:15px}
.sw .sw-legende{display:flex;flex-wrap:wrap;gap:8px 20px;font-size:14px}
.sw .sw-legende span{display:inline-flex;gap:8px;align-items:center}
.sw .sw-legende .sw-q{font-size:14px}
.sw .sw-legende-abstand{margin-top:20px}

/* Stärken und Bremsen */
.sw .sw-zwei{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-bottom:1px solid var(--sw-navy)}
.sw .sw-zwei>div{padding:clamp(36px,6cqi,80px) var(--sw-rand)}
.sw .sw-kopf-zahl{display:flex;align-items:flex-end;justify-content:space-between;gap:20px;margin-bottom:28px}
.sw .sw-kopf-zahl .sw-titel{font-size:clamp(34px,4.6cqi,64px)}
.sw .sw-kopf-zahl .sw-ziffer{font-size:clamp(80px,11cqi,170px)}
.sw .sw-liste-gross li{display:grid;grid-template-columns:24px minmax(0,1fr);gap:14px;padding:16px 0;border-top:1px solid currentColor;font-size:17px;line-height:1.45}
.sw .sw-liste-gross li:last-child{border-bottom:1px solid currentColor}
.sw .sw-liste-gross .sw-q{font-size:20px;margin-top:2px}

/* KI-Sichtbarkeit */
.sw .sw-ki-kopf .sw-ziffer{font-size:clamp(110px,26cqi,380px)}
.sw .sw-fragen{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:2px solid #fff}
.sw .sw-ki-kopf+.sw-fragen{margin-top:40px}
.sw .sw-frage{padding:28px 28px 28px 0;border-bottom:1px solid var(--sw-navy-line);display:flex;flex-direction:column;gap:16px;min-width:0}
.sw .sw-frage:nth-child(even){padding-left:28px;padding-right:0;border-left:1px solid var(--sw-navy-line)}
.sw .sw-frage-kopf{display:flex;flex-direction:column;gap:16px}
.sw .sw-frage-nr{font:800 15px/1 var(--sw-grotesk);color:var(--sw-mint)}
.sw .sw-frage-text{font-family:var(--sw-serif);font-size:clamp(22px,2.4cqi,28px);line-height:1.18;font-weight:400}
.sw .sw-frage-status{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.sw .sw-block{display:inline-block;font:800 15px/1 var(--sw-grotesk);padding:9px 12px}
.sw .sw-block-fehlt{background:var(--sw-signal);color:var(--sw-navy)}
.sw .sw-block-gut{background:var(--sw-mint);color:var(--sw-navy)}
.sw .sw-block-unklar{background:transparent;color:inherit;box-shadow:inset 0 0 0 2px currentColor}
.sw .sw-unterzeile{font-size:14px;font-weight:700;color:var(--sw-hell);margin-bottom:8px}
.sw .sw-namen{display:flex;flex-wrap:wrap;gap:6px}
.sw .sw-name{border:1px solid #7d8fae;padding:5px 9px;font-size:14px;font-weight:600}
.sw .sw-antwort{background:rgba(255,255,255,.07);border-left:4px solid var(--sw-mint);padding:16px 18px;font-size:16px;line-height:1.6;white-space:pre-line;overflow-wrap:anywhere}

/* Klappblöcke */
.sw .sw-klapp{border-top:1px solid currentColor}
.sw details.sw-klapp>summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;font-weight:700;font-size:15px;min-height:44px}
.sw details.sw-klapp>summary::-webkit-details-marker{display:none}
.sw details.sw-klapp>summary::after{content:"+";font:400 26px/1 var(--sw-grotesk);flex:none}
.sw details.sw-klapp[open]>summary::after{transform:rotate(45deg)}
.sw .sw-klapp-titel{font-weight:700;font-size:15px;padding:12px 0 8px}
.sw .sw-klapp-inhalt{padding:0 0 16px}

/* Rangliste */
.sw .sw-rang{width:100%;font-variant-numeric:tabular-nums}
.sw .sw-rang th{text-align:left;font-size:14px;font-weight:700;padding:0 12px 10px 0;border-bottom:2px solid var(--sw-navy);color:var(--sw-grau)}
.sw .sw-rang td{padding:10px 12px 10px 0;border-bottom:1px solid var(--sw-navy);vertical-align:middle}
.sw .sw-rang :is(td,th):first-child{padding-left:12px}
.sw .sw-r-zahl{font:900 clamp(36px,5cqi,68px)/.9 var(--sw-grotesk);letter-spacing:-.05em;width:1%;padding-right:clamp(12px,2cqi,28px)!important}
.sw .sw-r-name{font:800 clamp(19px,2.2cqi,30px)/1.05 var(--sw-grotesk);letter-spacing:-.03em}
.sw .sw-rang .sw-r-domain{font-size:15px;color:var(--sw-grau);overflow-wrap:anywhere}
.sw .sw-r-frage{font-size:15px}
.sw .sw-rang .sw-r-balken{width:26%}
.sw .sw-balken{height:22px;background:var(--sw-navy);min-width:2px}
.sw .sw-r-du td{background:var(--sw-signal)}
.sw .sw-rang .sw-r-du .sw-r-domain{color:var(--sw-navy)}

/* Bereiche: Übersicht */
.sw .sw-uebersicht{width:100%}
.sw .sw-uebersicht :is(th,td){text-align:left;padding:16px 16px 16px 0;border-bottom:1px solid var(--sw-navy);vertical-align:middle}
.sw .sw-uebersicht thead th{font-size:14px;font-weight:700;color:var(--sw-grau);border-bottom-width:2px;padding-top:0}
.sw .sw-u-titel{font:800 clamp(20px,2.6cqi,32px)/1.05 var(--sw-grotesk);letter-spacing:-.03em}
.sw .sw-u-titel a{text-decoration:none}
.sw .sw-u-titel a:hover{text-decoration:underline}
.sw .sw-uebersicht .sw-u-zahl,.sw .sw-uebersicht .sw-u-zahl-kopf{text-align:right;padding-right:0}
.sw .sw-u-zahl{font:900 clamp(32px,4.6cqi,60px)/.9 var(--sw-grotesk);letter-spacing:-.05em;white-space:nowrap}
.sw .sw-u-zahl small{font-size:.5em;color:var(--sw-grau);letter-spacing:0;margin-left:.12em}

/* Bereiche einzeln */
.sw .sw-bereich-kopf{align-items:end}
.sw .sw-bereich-kopf .sw-ziffer{font-size:clamp(100px,18cqi,260px)}
.sw .sw-bereich-kopf .sw-quadrate{margin-bottom:16px}
.sw .sw-stand{font-size:17px}
.sw .sw-punkt{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--sw-spalte);row-gap:16px;padding:28px 0;border-top:2px solid var(--sw-navy)}
.sw .sw-punkt:last-child{border-bottom:2px solid var(--sw-navy)}
.sw .sw-punkt-kopf{grid-column:1/span 4;display:flex;flex-direction:column;align-items:flex-start;gap:12px}
.sw .sw-punkt-titel{font:800 clamp(21px,2.2cqi,27px)/1.1 var(--sw-grotesk);letter-spacing:-.025em}
.sw .sw-punkt-spalte{grid-column:span 4;font-size:16px;line-height:1.55}
.sw .sw-spalte-titel{font-size:14px;font-weight:800;margin-bottom:6px}
.sw .sw-punkt-besser .sw-spalte-titel{color:var(--sw-mint-dunkel)}
.sw .sw-punkt-technik{grid-column:5/-1}
.sw .sw-befund-zeile{display:grid;grid-template-columns:20px minmax(0,1fr);gap:10px;padding:8px 0;border-top:1px solid var(--sw-stein);font-size:15px}
.sw .sw-befund-zeile:first-child{border-top:0}
.sw .sw-befund-zeile .sw-q{font-size:15px;margin-top:3px}
.sw .sw-befund-zeile b{display:block}
.sw .sw-ausbau li{padding:16px 0;border-top:1px solid var(--sw-navy);display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--sw-spalte);row-gap:6px}
.sw .sw-ausbau-titel{grid-column:1/span 5;font-size:18px;font-weight:700;line-height:1.3;letter-spacing:-.01em}
.sw .sw-ausbau-titel .sw-tag{display:inline-block;margin-top:6px;font-size:13px}
.sw .sw-ausbau-text{grid-column:6/-1;font-size:16px;display:grid;gap:6px}
.sw .sw-tag{font-weight:700;font-size:14px;padding:3px 8px;border:2px solid var(--sw-navy);line-height:1.3}
.sw .sw-tag-hoch{background:var(--sw-navy);color:#fff}

/* Technischer Check */
.sw .sw-tech-kat{border-top:2px solid var(--sw-navy)}
.sw .sw-tech-kat>summary,.sw .sw-tech-kat-kopf{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;align-items:center;padding:18px 0;list-style:none;min-height:44px}
.sw .sw-tech-kat>summary{cursor:pointer}
.sw .sw-tech-kat>summary::-webkit-details-marker{display:none}
.sw .sw-tech-kat-titel{font:800 clamp(21px,2.6cqi,32px)/1.05 var(--sw-grotesk);letter-spacing:-.03em}
.sw .sw-tech-kat-zahl{font:900 clamp(28px,3.6cqi,48px)/.9 var(--sw-grotesk);letter-spacing:-.05em;white-space:nowrap}
.sw details.sw-tech-kat .sw-tech-kat-zahl::after{content:"+";font-weight:400;font-size:.6em;margin-left:16px;display:inline-block}
.sw details.sw-tech-kat[open] .sw-tech-kat-zahl::after{transform:rotate(45deg)}
.sw .sw-tabelle-wrap{overflow-x:auto;max-width:100%}
.sw .sw-tech-tabelle{width:100%;font-size:15px;margin-bottom:24px}
.sw .sw-tech-tabelle :is(th,td){text-align:left;vertical-align:top;padding:10px 12px 10px 0;border-top:1px solid rgba(11,24,48,.3)}
.sw .sw-tech-tabelle th{font-weight:700;width:30%}
.sw .sw-tech-st{width:170px}
.sw .sw-tipp{display:block;margin-top:6px}
.sw .sw-beleg{display:block;color:#33404f;font-size:13.5px;margin-top:6px;overflow-wrap:anywhere}
.sw .sw-liste-punkte li{padding:14px 0;border-top:1px solid currentColor;font-size:16px}

/* Wettbewerb */
.sw .sw-matrix{width:100%;min-width:560px}
.sw .sw-matrix :is(th,td){padding:10px;border-bottom:1px solid var(--sw-navy);text-align:center;font-size:15px}
.sw .sw-matrix thead th{vertical-align:bottom;border-bottom:2px solid var(--sw-navy);padding-bottom:14px}
.sw .sw-matrix :is(th,td):first-child{text-align:left;padding-left:0}
.sw .sw-matrix tbody th{font-weight:600}
.sw .sw-m-name{display:block;font:800 17px/1.1 var(--sw-grotesk);letter-spacing:-.02em;overflow-wrap:anywhere}
.sw .sw-m-wert{display:block;font:900 clamp(30px,4cqi,52px)/.9 var(--sw-grotesk);letter-spacing:-.05em;margin-top:8px;white-space:nowrap}
.sw .sw-m-wert small{font-size:.5em;letter-spacing:0;margin-left:.1em}
.sw .sw-m-eigen{background:var(--sw-mint)}
.sw .sw-matrix .sw-q{font-size:20px}
.sw .sw-matrix-wrap:focus-visible{outline-offset:2px}

/* Geschäftsmodell und Strategien */
.sw .sw-hebel{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));border-top:2px solid var(--sw-navy)}
.sw .sw-hebel li{padding:24px 24px 24px 0;border-bottom:1px solid var(--sw-navy)}
.sw .sw-hebel li:nth-child(even){padding-left:24px;padding-right:0;border-left:1px solid var(--sw-navy)}
.sw .sw-strategien{border-top:2px solid var(--sw-navy)}
.sw .sw-strategie{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--sw-spalte);row-gap:12px;padding:28px 0;border-bottom:1px solid var(--sw-navy)}
.sw .sw-strategie .sw-h3{grid-column:1/span 5}
.sw .sw-idee{grid-column:6/span 4;font-size:16px}
.sw .sw-erst{grid-column:10/-1;font-size:15px;background:var(--sw-mint);padding:14px 16px;align-self:start}
.sw .sw-erst b{display:block;margin-bottom:4px}
.sw .sw-warum{grid-column:6/-1}

/* Wettbewerb: Angebot und Preise, Lücken im Markt */
.sw .sw-pv{width:100%;border-collapse:collapse;table-layout:fixed;border-top:2px solid var(--sw-navy)}
.sw .sw-pv :is(th,td){padding:13px 12px;border-bottom:1px solid #c3cad6;text-align:left;vertical-align:top;font-size:15px;line-height:1.4;overflow-wrap:anywhere}
.sw .sw-pv :is(th,td):first-child{padding-left:0}
.sw .sw-pv thead th{font:800 18px/1.15 var(--sw-grotesk);letter-spacing:-.02em}
.sw .sw-pv tbody th{font-weight:800}
.sw .sw-pv .sw-pv-du{background:var(--sw-mint)}
.sw .sw-pv-q{font-size:12px;white-space:nowrap}
.sw .sw-pv-leer{color:var(--sw-grau)}
.sw .sw-pv-stern{margin-top:12px}
.sw .sw-lu-platz{max-width:24em;font:400 clamp(24px,3cqi,36px)/1.2 var(--sw-serif)}
.sw .sw-lu{margin-top:30px;border-top:2px solid var(--sw-navy)}
.sw .sw-lu li{display:grid;grid-template-columns:64px minmax(0,1fr) minmax(0,1fr);gap:20px;padding:18px 0;border-bottom:1px solid var(--sw-navy);break-inside:avoid;page-break-inside:avoid}
.sw .sw-lu-nr{font:900 52px/.85 var(--sw-grotesk);letter-spacing:-.06em}
.sw .sw-lu p{font-size:15.5px;line-height:1.45}
.sw .sw-lu-zug b{display:block;margin-bottom:3px}
.sw .sw-duell{margin-top:34px}
.sw .sw-duell thead th:first-child{width:24%}
.sw .sw-stimmen{margin-top:36px}
.sw .sw-stimmen-raster{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:20px var(--sw-spalte);margin:16px 0}
.sw .sw-stimmen li{display:grid;grid-template-columns:14px minmax(0,1fr);gap:9px;align-items:baseline;padding:7px 0;border-top:1px solid #b8c1d0;font-size:14.5px;line-height:1.4}
.sw .sw-stimmen .sw-q{font-size:11px}
@media screen{@container sw (max-width:860px){.sw .sw-pv{min-width:720px}.sw .sw-duell{min-width:560px}.sw .sw-lu li{grid-template-columns:44px minmax(0,1fr)}.sw .sw-lu-nr{font-size:40px}.sw .sw-lu-zug{grid-column:2}}}
@media print{.sw .sw-pv :is(th,td){font-size:8.6pt;padding:2.2mm 2.5mm}.sw .sw-pv thead th{font-size:10.5pt}.sw .sw-pv-q{font-size:7pt}.sw .sw-pv tr{break-inside:avoid;page-break-inside:avoid}.sw .sw-lu-platz{font-size:17pt}.sw .sw-lu{margin-top:6mm}.sw .sw-lu li{padding:3.5mm 0}.sw .sw-lu p{font-size:9pt}.sw .sw-duell,.sw .sw-stimmen{margin-top:7mm}.sw .sw-stimmen{break-inside:avoid;page-break-inside:avoid}.sw .sw-stimmen li{font-size:8.6pt}.sw .sw-stimmen-raster{grid-template-columns:repeat(4,minmax(0,1fr));gap:4mm}}

/* Die 3 wichtigsten Maßnahmen */
.sw .sw-top3 .sw-kopf .sw-s-links{grid-column:1/-1}
.sw .sw-top3 .sw-titel{hyphens:manual;-webkit-hyphens:manual;max-width:none}
.sw .sw-t3{border-top:2px solid var(--sw-navy)}
.sw .sw-t3 li{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--sw-spalte);row-gap:14px;padding:26px 0;border-bottom:1px solid var(--sw-navy);break-inside:avoid;page-break-inside:avoid}
.sw .sw-t3-nr{grid-column:1/span 2;font:900 clamp(64px,9cqi,124px)/.8 var(--sw-grotesk);letter-spacing:-.06em}
.sw .sw-t3-text{grid-column:3/span 6;font-size:16.5px;line-height:1.5}
.sw .sw-t3-los{grid-column:9/-1;font-size:15px;line-height:1.45}
.sw .sw-t3-los b{display:block;margin-bottom:3px}
.sw .sw-t3-meta{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:10px!important;font-weight:700}
.sw .sw-persoenlich{margin-top:32px;padding:24px 28px;background:var(--sw-navy);color:#fff;break-inside:avoid;page-break-inside:avoid}
.sw .sw-persoenlich .sw-h-klein{color:var(--sw-mint)}
.sw .sw-persoenlich p+p{margin-top:10px}
@media screen{@container sw (max-width:860px){.sw .sw-t3-nr{grid-column:1/span 3}.sw .sw-t3-text,.sw .sw-t3-los{grid-column:4/-1}}}

/* Nächste Schritte */
.sw .sw-schritte li{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:var(--sw-spalte);row-gap:10px;padding:22px 0;border-top:2px solid var(--sw-navy);align-items:start}
.sw .sw-schritte li:last-child{border-bottom:2px solid var(--sw-navy)}
.sw .sw-schritt-nr{grid-column:1/span 2;font:900 clamp(56px,8cqi,112px)/.8 var(--sw-grotesk);letter-spacing:-.06em}
.sw .sw-schritt-titel{grid-column:3/span 4;font:800 clamp(20px,2.2cqi,27px)/1.12 var(--sw-grotesk);letter-spacing:-.025em}
.sw .sw-schritt-text{grid-column:7/span 4;font-size:16px}
.sw .sw-schritt-meta{grid-column:11/-1;font-size:14px;display:flex;flex-direction:column;gap:6px;align-items:flex-start}

/* Methode und Quellen */
.sw .sw-hinweis-gross{font-family:var(--sw-serif);font-size:clamp(27px,3.6cqi,46px);line-height:1.1;color:var(--sw-mint)}
.sw .sw-methode .sw-klapp{margin-top:20px}
.sw .sw-profil{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 var(--sw-spalte)}
.sw .sw-profil>div{padding:12px 0;border-top:1px solid var(--sw-navy-line)}
.sw .sw-profil .sw-profil-voll{grid-column:1/-1}
.sw .sw-profil dt{font-weight:700;font-size:14px;color:var(--sw-mint);margin-bottom:4px}
.sw .sw-profil dd{font-size:15px;line-height:1.5}
.sw .sw-angebot li{padding:6px 0}
.sw .sw-eckdaten{margin-top:16px;font-size:15px}
.sw .sw-eckdaten>div{display:grid;grid-template-columns:minmax(0,10em) minmax(0,1fr);gap:12px;padding:8px 0;border-top:1px solid var(--sw-navy-line)}
.sw .sw-eckdaten dt{color:var(--sw-hell)}
.sw .sw-eckdaten dd{overflow-wrap:anywhere}
.sw .sw-quellen{columns:2;column-gap:var(--sw-spalte);font-size:14px}
.sw .sw-quellen li{break-inside:avoid;padding:8px 0;border-top:1px solid var(--sw-navy-line)}
.sw .sw-quellen a{overflow-wrap:anywhere}
.sw .sw-quellen span{display:block;color:var(--sw-hell)}

/* Bewegung: ein einziger Auftakt, nur wenn erwünscht */
@media (prefers-reduced-motion:no-preference){
  .sw .sw-cover-domain{animation:sw-auftakt .8s cubic-bezier(.2,.7,.1,1) both}
  .sw .sw-cover-titel{animation:sw-auftakt .8s .12s cubic-bezier(.2,.7,.1,1) both}
  .sw details.sw-klapp>summary::after,.sw details.sw-tech-kat .sw-tech-kat-zahl::after{transition:transform .2s}
  @keyframes sw-auftakt{from{transform:translateY(.25em);opacity:0}to{transform:none;opacity:1}}
}

/* Schmaler Bericht (Tablet, Handy); nur am Bildschirm, damit A4 das breite Raster behält */
@media screen{
@container sw (max-width:860px){
  .sw .sw-s-links,.sw .sw-s-rechts,.sw .sw-s-schmal,.sw .sw-s-breit{grid-column:1/-1}
  .sw .sw-zahlen-raster{grid-template-columns:minmax(0,1fr)}
  .sw .sw-zahl{min-height:0;padding:36px var(--sw-rand)}
  .sw .sw-zahl-weiss{border:0;border-top:1px solid var(--sw-navy);border-bottom:1px solid var(--sw-navy)}
  .sw .sw-zwei{grid-template-columns:minmax(0,1fr)}
  .sw .sw-fragen,.sw .sw-hebel{grid-template-columns:minmax(0,1fr)}
  .sw .sw-frage,.sw .sw-frage:nth-child(even),.sw .sw-hebel li,.sw .sw-hebel li:nth-child(even){padding-left:0;padding-right:0;border-left:0}
  .sw .sw-punkt-kopf,.sw .sw-punkt-spalte,.sw .sw-punkt-technik{grid-column:1/-1}
  .sw .sw-strategie .sw-h3,.sw .sw-idee,.sw .sw-erst,.sw .sw-warum{grid-column:1/-1}
  .sw .sw-ausbau-titel,.sw .sw-ausbau-text{grid-column:1/-1}
  .sw .sw-schritt-nr{grid-column:1/span 3}
  .sw .sw-schritt-titel,.sw .sw-schritt-text,.sw .sw-schritt-meta{grid-column:4/-1}
  .sw .sw-schritt-meta{flex-direction:row;flex-wrap:wrap;align-items:center}
  .sw .sw-profil{grid-template-columns:minmax(0,1fr)}
  .sw .sw-quellen{columns:1}
  .sw .sw-hinweis{text-align:left}
}
@container sw (max-width:620px){
  .sw .sw-rang .sw-r-balken,.sw .sw-rang thead .sw-r-domain{display:none}
  .sw .sw-rang :is(thead,tbody){display:block}
  .sw .sw-rang tr{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:0 12px;align-items:center;padding:9px 12px;border-bottom:1px solid var(--sw-navy)}
  .sw .sw-rang thead tr{border-bottom-width:2px}
  .sw .sw-rang thead th:first-child{font-size:0}
  .sw .sw-rang :is(td,th),.sw .sw-rang :is(td,th):first-child{padding:0!important;border:0;width:auto}
  .sw .sw-rang .sw-r-zahl{grid-row:1/span 2;font-size:32px}
  .sw .sw-rang td.sw-r-domain{grid-column:2;grid-row:2;font-size:14px}
  .sw .sw-rang .sw-r-frage{grid-column:3;grid-row:1/span 2}
  .sw .sw-rang .sw-r-du{background:var(--sw-signal)}
}
@container sw (max-width:520px){
  .sw .sw-leiste{padding:14px 18px}
  .sw .sw-knoepfe{justify-content:flex-start}
  .sw .sw-uebersicht .sw-u-quadrate{display:none}
  .sw .sw-cover{min-height:0}
  .sw .sw-tech-tabelle,.sw .sw-tech-tabelle tbody,.sw .sw-tech-tabelle tr,.sw .sw-tech-tabelle th,.sw .sw-tech-tabelle td{display:block;width:auto}
  .sw .sw-tech-tabelle tr{border-top:1px solid rgba(11,24,48,.3);padding:10px 0}
  .sw .sw-tech-tabelle :is(th,td){border:0;padding:2px 0}
  .sw .sw-eckdaten>div{grid-template-columns:minmax(0,1fr);gap:2px}
  .sw .sw-rang :is(td,th):first-child{padding-left:8px}
  .sw .sw-r-frage{font-size:14px}
}
}

/* Druck: eine Plakatserie in A4. @page-Regeln setzt die Druckfassung (lib/report-druck.mjs). */
/* Neue Abschnitte: Business, Markt, Branche, Methoden, Wachstum, Beispielrechnung */
.sw .sw-s-halb{grid-column:span 6}
.sw .sw-oben-s{margin-top:14px}
.sw .sw-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:20px}
.sw .sw-chips li{font-weight:700;font-size:14px;line-height:1.3;padding:5px 10px;border:2px solid var(--sw-navy)}
.sw .sw-chips li:first-child{background:var(--sw-navy);color:#fff}
.sw .sw-erloese{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:0;border-top:2px solid var(--sw-navy);margin:12px 0 8px}
.sw .sw-erloes{padding:18px 18px 18px 0;border-bottom:1px solid var(--sw-navy)}
.sw .sw-erloes+.sw-erloes{padding-left:18px;border-left:1px solid var(--sw-navy)}
.sw .sw-erloes:nth-child(3n+1){padding-left:0;border-left:0}
.sw .sw-erloes-rolle{font-weight:700;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--sw-grau)}
.sw .sw-erloes-haupt .sw-erloes-rolle{color:var(--sw-mint-dunkel)}
.sw .sw-erloes-potenzial .sw-erloes-rolle{color:var(--sw-signal)}
.sw .sw-erloes-name{font:400 clamp(22px,2.6cqi,28px)/1.15 var(--sw-serif);margin-top:6px}
.sw .sw-erloes-beleg{font-size:14px;color:var(--sw-grau);margin-top:6px}
.sw .sw-bm thead th{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--sw-grau);border-top:0}
.sw .sw-bm-wert{font:400 24px/1.1 var(--sw-serif);white-space:nowrap}
.sw .sw-bm-text{display:block;margin-top:4px;font-size:14px;color:var(--sw-grau)}
.sw .sw-bm-quelle{font-size:14px}
.sw .sw-methoden-liste>li{display:grid;grid-template-columns:56px minmax(0,1fr);column-gap:var(--sw-spalte);row-gap:8px;padding:24px 0;border-top:1px solid var(--sw-navy)}
.sw .sw-methoden-liste>li>*:not(.sw-schritt-nr){grid-column:2}
.sw .sw-methoden-liste .sw-schritt-nr{grid-column:1;grid-row:1/span 4;font-size:clamp(40px,5cqi,64px)}
.sw .sw-methode-kopf{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:8px 16px}
.sw .sw-methode-bsp{font-size:15px;color:var(--sw-grau)}
.sw .sw-wachstum-raster{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0;border-top:2px solid var(--sw-mint)}
.sw .sw-richtung{padding:22px 22px 22px 0;border-bottom:1px solid var(--sw-navy-line)}
.sw .sw-richtung+.sw-richtung{padding-left:22px;border-left:1px solid var(--sw-navy-line)}
.sw .sw-richtung:nth-child(odd){padding-left:0;border-left:0}
.sw .sw-richtung-name{font-weight:800;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--sw-mint)}
.sw .sw-richtung-text{font-size:14px;color:var(--sw-hell);margin-top:4px}
.sw .sw-richtung li{margin-top:18px}
.sw .sw-richtung li p{font-size:15px;margin-top:6px}
.sw .sw-richtung-warum{color:var(--sw-hell)}
.sw .sw-richtung-meta{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:13px!important;color:var(--sw-hell)}
.sw .sw-sz-ergebnis{font:400 clamp(30px,4.4cqi,48px)/1.08 var(--sw-serif)}
.sw .sw-sz-rechnung{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:15px;margin-top:14px}
.sw .sw-sz-annahmen{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));border-top:2px solid var(--sw-navy)}
.sw .sw-sz-annahmen>div{padding:14px 14px 14px 0;border-bottom:1px solid var(--sw-navy)}
.sw .sw-sz-annahmen dt{font-size:14px;font-weight:700}
.sw .sw-sz-annahmen dd{font:400 26px/1.1 var(--sw-serif);margin-top:4px}
.sw .sw-sz-annahmen dd span{display:block;font:600 12px/1.3 var(--sw-grotesk);letter-spacing:.06em;text-transform:uppercase;margin-top:6px}
.sw .sw-sz-hinweis{margin-top:16px}
.sw .sw-bm-du{display:block;font:400 22px/1.1 var(--sw-serif);margin-bottom:4px}
.sw .sw-top{display:inline-block;border:1px solid currentColor;color:var(--sw-mint);font:700 11px/1 var(--sw-grotesk);letter-spacing:.08em;text-transform:uppercase;padding:5px 8px}
.sw .sw-schritte .sw-top{color:var(--sw-navy)}
.sw .sw-top-schritt{display:table;margin-bottom:8px}
.sw .sw-loes{display:grid;grid-template-columns:1.35fr 1fr 1fr;gap:var(--sw-spalte);align-items:stretch}
.sw .sw-lo{display:flex;flex-direction:column;gap:10px;padding:18px;border:1px solid var(--sw-navy-line)}
.sw .sw-lo-top{border-color:var(--sw-mint)}
.sw .sw-lo-kopf{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.sw .sw-lo-art{font:700 12px/1 var(--sw-grotesk);letter-spacing:.08em;text-transform:uppercase;color:var(--sw-mint)}
.sw .sw-lo-titel{font:800 20px/1.15 var(--sw-grotesk);letter-spacing:-.01em}
.sw .sw-lo-top .sw-lo-titel{font-size:22px}
.sw .sw-lo-z{font:400 clamp(34px,4.4cqi,52px)/1 var(--sw-serif);color:var(--sw-mint)}
.sw .sw-lo-b{font-size:13px;color:var(--sw-hell)}
.sw .sw-lo-b a{color:var(--sw-hell)}
.sw .sw-lo-annahme{color:var(--sw-signal);font-weight:700}
.sw .sw-lo-p{font-size:14px;color:var(--sw-hell)}
.sw .sw-lo-p b{color:#fff}
.sw .sw-lo-ablauf{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;counter-reset:lo}
.sw .sw-lo-ablauf li{counter-increment:lo;display:grid;grid-template-columns:24px 1fr;gap:8px;align-items:center;font-size:14px}
.sw .sw-lo-ablauf li::before{content:counter(lo);display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:var(--sw-navy-line);font-weight:800;font-size:12px}
.sw .sw-lo-top .sw-lo-ablauf li::before{background:var(--sw-mint);color:var(--sw-navy)}
.sw .sw-lo-meter{display:flex;flex-wrap:wrap;gap:6px 18px;margin-top:auto;padding-top:6px}
.sw .sw-lo-warum{font-size:14px;font-weight:600;border-top:1px solid var(--sw-navy-line);padding-top:10px}
@container sw (max-width:700px){.sw .sw-loes{grid-template-columns:1fr}}
@media print{
  .sw .sw-loes{grid-template-columns:1.35fr 1fr 1fr;gap:4mm}
  .sw .sw-lo{padding:4mm;break-inside:avoid}
  .sw .sw-lo-titel{font-size:12pt}.sw .sw-lo-top .sw-lo-titel{font-size:13pt}
  .sw .sw-lo-z{font-size:22pt}
  .sw .sw-lo-p,.sw .sw-lo-ablauf li,.sw .sw-lo-warum{font-size:8.5pt}
  .sw .sw-lo-b{font-size:8pt}
}
@media print{
}
@container sw (max-width:700px){
  .sw .sw-s-halb{grid-column:1/-1}
  .sw .sw-erloese{grid-template-columns:minmax(0,1fr)}
  .sw .sw-erloes,.sw .sw-erloes+.sw-erloes{padding-left:0;border-left:0}
  .sw .sw-wachstum-raster{grid-template-columns:minmax(0,1fr)}
  .sw .sw-richtung,.sw .sw-richtung+.sw-richtung{padding-left:0;border-left:0}
  .sw .sw-methoden-liste>li{grid-template-columns:40px minmax(0,1fr)}
}
@media print{
  .sw .sw-erloes,.sw .sw-richtung li,.sw .sw-methoden-liste>li,.sw .sw-sz-annahmen>div,.sw .sw-bm tr{break-inside:avoid}
  .sw .sw-erloes-name{font-size:15pt}
  .sw .sw-erloes-beleg,.sw .sw-methode-bsp,.sw .sw-richtung li p,.sw .sw-bm-text,.sw .sw-bm-quelle{font-size:8.5pt}
  .sw .sw-chips li{font-size:8.5pt;padding:1mm 2mm}
  .sw .sw-bm-wert{font-size:14pt}
  .sw .sw-sz-ergebnis{font-size:26pt}
  .sw .sw-sz-annahmen dd{font-size:15pt}
  .sw .sw-methoden-liste>li{padding:3.5mm 0}
}
@media print{
  .sw,.sw *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .sw{--sw-rand:9mm;--sw-spalte:5mm;font-size:10pt;line-height:1.45}
  .sw .sw-leiste{display:none}
  .sw .sw-plakat{padding:8mm var(--sw-rand);border-bottom:0}
  .sw .sw-umbruch{break-before:page}
  .sw .sw-raster{row-gap:6mm}
  .sw .sw-raster+.sw-raster,.sw .sw-kopf+*{margin-top:6mm}
  .sw .sw-kopf{break-after:avoid}
  .sw .sw-strategien-titel{margin:6mm 0 3mm}
  .sw :is(.sw-rang-plakat,.sw-ueberblick,.sw-wett)>.sw-raster{display:block}
  .sw :is(.sw-rang-plakat,.sw-ueberblick,.sw-wett)>.sw-raster>*+*{margin-top:5mm}
  .sw :is(.sw-rang-plakat,.sw-ueberblick,.sw-wett) .sw-s-schmal{break-after:avoid}
  .sw a{text-decoration:none}
  .sw :is(h1,h2,h3,h4){break-after:avoid}
  .sw .sw-cover-domain,.sw .sw-cover-titel{animation:none}
  .sw details>summary::after,.sw details .sw-tech-kat-zahl::after{display:none}
  .sw details::details-content{content-visibility:visible;display:block}
  .sw .sw-tabelle-wrap{overflow:visible}

  .sw .sw-titel{font-size:30pt}
  .sw .sw-titel-m{font-size:20pt}
  .sw .sw-titel-s{font-size:14pt;margin:5mm 0 2mm}
  .sw .sw-h3{font-size:12.5pt}
  .sw .sw-h-klein{font-size:11pt}
  .sw .sw-lead{font-size:11pt}
  .sw .sw-text,.sw .sw-stand,.sw .sw-klein{font-size:10pt}
  .sw .sw-abstand{margin:2mm 0 4mm}
  .sw .sw-ziffer{font-size:80pt}

  .sw .sw-cover{min-height:0;justify-content:flex-start;gap:12mm}
  .sw .sw-cover-domain{font-size:50pt}
  .sw .sw-cover-titel{font-size:24pt}
  .sw .sw-cover-fuss{font-size:9.5pt}

  .sw .sw-zahl{min-height:0;padding:7mm 6mm;gap:6mm}
  .sw .sw-zahl:first-child{padding-left:var(--sw-rand)}
  .sw .sw-zahl:last-child{padding-right:var(--sw-rand)}
  .sw .sw-zahl .sw-ziffer{font-size:52pt}
  .sw .sw-zahl-text{font-size:12pt}
  .sw .sw-zahl-text span{font-size:9pt}

  .sw .sw-zwei{border-bottom:0;break-inside:avoid}
  .sw .sw-zwei>div{padding:7mm var(--sw-rand)}
  .sw .sw-kopf-zahl{margin-bottom:3mm}
  .sw .sw-kopf-zahl .sw-titel{font-size:24pt}
  .sw .sw-kopf-zahl .sw-ziffer{font-size:48pt}
  .sw .sw-liste-gross li{font-size:9.5pt;padding:2.2mm 0;gap:3mm;grid-template-columns:4mm minmax(0,1fr)}
  .sw .sw-liste-gross .sw-q{font-size:10pt}

  .sw .sw-ki-kopf .sw-ziffer{font-size:110pt}
  .sw .sw-frage{padding:5mm 5mm 5mm 0;gap:3mm}
  .sw .sw-frage:nth-child(even){padding-left:5mm}
  .sw .sw-frage-kopf{gap:3mm;break-inside:avoid;break-after:avoid}
  .sw .sw-frage-text{font-size:14pt}
  .sw .sw-block{font-size:9.5pt;padding:1.6mm 2.4mm}
  .sw .sw-name{font-size:8.5pt;padding:.8mm 1.8mm}
  .sw .sw-unterzeile{font-size:8.5pt;margin-bottom:1.5mm}
  .sw .sw-fragen-lang{grid-template-columns:minmax(0,1fr)}
  .sw .sw-fragen-lang .sw-frage{padding-left:0;padding-right:0;border-left:0}
  .sw .sw-antwort{font-size:9pt;line-height:1.45;padding:3mm 4mm}
  /* Kästen nie über zwei Seiten: Passt etwas nicht mehr, beginnt es auf der nächsten Seite */
  .sw :is(.sw-frage,.sw-antwort,.sw-erst,.sw-lernen,.sw-wirkung,.sw-paar-karte,.sw-ik-zahl,.sw-persoenlich,.sw-block,.sw-namen,.sw-uv li,.sw-eigene){break-inside:avoid}
  .sw :is(.sw-klapp-titel,.sw-unterzeile,.sw-frage-nr){break-after:avoid}
  .sw :is(p,li,dd,.sw-antwort){orphans:3;widows:3}
  /* Läuft ein Kapitel weiter, bekommt auch die Folgeseite den Rand oben und unten; eine Fußnote steht nie allein */
  .sw .sw-plakat:not(.sw-cover){-webkit-box-decoration-break:clone;box-decoration-break:clone}
  .sw .sw-plakat>:is(.sw-klein,.sw-gm-quelle):last-child{break-before:avoid}
  .sw .sw-idee-weitere{break-inside:avoid}
  .sw .sw-gm-svg{max-height:112mm}
  .sw .sw-klapp-titel{font-size:9.5pt;padding:2.5mm 0 1.5mm}
  .sw .sw-klapp-inhalt{padding-bottom:2mm}

  .sw .sw-rang-plakat .sw-s-schmal,.sw .sw-rang-plakat .sw-s-breit{grid-column:1/-1}
  .sw .sw-rang tr{break-inside:avoid}
  .sw .sw-rang td{padding-top:1.4mm;padding-bottom:1.4mm}
  .sw .sw-rang td{padding-top:.6mm;padding-bottom:.6mm}
  .sw .sw-r-zahl{font-size:13pt}
  .sw .sw-r-name{font-size:10pt}
  .sw .sw-r-frage,.sw .sw-rang .sw-r-domain{font-size:9pt}
  .sw .sw-balken{height:3mm}

  .sw .sw-ueberblick .sw-s-schmal,.sw .sw-ueberblick .sw-s-breit{grid-column:1/-1}
  .sw .sw-uebersicht{break-inside:avoid}
  .sw .sw-uebersicht :is(th,td){padding-top:2mm;padding-bottom:2mm}
  .sw .sw-u-titel{font-size:14pt}
  .sw .sw-u-zahl{font-size:26pt}
  .sw .sw-quadrate{font-size:15pt}

  .sw .sw-bereich{padding-top:7mm;padding-bottom:4mm}
  .sw .sw-bereich-kopf{break-after:avoid}
  .sw .sw-bereich-kopf .sw-s-links{grid-column:1/span 3}
  .sw .sw-bereich-kopf .sw-s-rechts{grid-column:4/-1}
  .sw .sw-bereich-kopf .sw-ziffer{font-size:54pt}
  .sw .sw-bereich-kopf .sw-quadrate{font-size:12pt;margin-bottom:3mm}
  .sw .sw-punkt{padding:3.5mm 0;row-gap:1.5mm;break-inside:avoid}
  .sw .sw-punkt-kopf{grid-column:1/-1;flex-direction:row;align-items:baseline;justify-content:space-between}
  .sw .sw-punkt-titel{font-size:12.5pt}
  .sw .sw-punkt-spalte{grid-column:span 6;font-size:9pt;line-height:1.42}
  .sw .sw-spalte-titel{font-size:8.5pt;margin-bottom:1mm}
  .sw .sw-punkt-technik{display:none}
  .sw .sw-stat{font-size:9pt}
  .sw .sw-stat .sw-q{font-size:9pt}
  .sw .sw-ausbau{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:var(--sw-spalte)}
  .sw .sw-ausbau li{display:block;padding:2.5mm 0;break-inside:avoid}
  .sw .sw-ausbau-titel{font-size:10pt;margin-bottom:1mm}
  .sw .sw-ausbau-text{font-size:9pt;gap:1mm}
  .sw .sw-tag{font-size:8pt;padding:.5mm 1.6mm}

  .sw .sw-tech-kat>summary,.sw .sw-tech-kat-kopf{padding:3mm 0;min-height:0}
  .sw .sw-tech-kat-titel{font-size:14pt}
  .sw .sw-tech-kat-zahl{font-size:20pt}
  .sw .sw-tech-tabelle{font-size:9pt;margin-bottom:3mm}
  .sw .sw-tech-tabelle tr{break-inside:avoid}
  .sw .sw-tech-tabelle :is(th,td){padding:1.8mm 3mm 1.8mm 0}
  .sw .sw-tech-st{width:30mm}
  .sw .sw-beleg{font-size:7.5pt;margin-top:.8mm;line-height:1.3}
  .sw .sw-tech-tabelle th{width:27%}
  .sw .sw-liste-punkte{columns:2;column-gap:var(--sw-spalte)}
  .sw .sw-liste-punkte li{font-size:9pt;padding:1.8mm 0;break-inside:avoid}
  .sw .sw-marke-klein{break-after:avoid}

  .sw .sw-wett .sw-s-schmal,.sw .sw-wett .sw-s-breit{grid-column:1/-1}
  .sw .sw-matrix{min-width:0}
  .sw .sw-matrix :is(th,td){padding:1.6mm 2mm;font-size:9pt}
  .sw .sw-matrix tr{break-inside:avoid}
  .sw .sw-m-name{font-size:10pt}
  .sw .sw-m-wert{font-size:22pt}
  .sw .sw-matrix .sw-q{font-size:10pt}
  .sw .sw-legende{font-size:9pt}
  .sw .sw-legende .sw-q{font-size:9pt}

  .sw .sw-hebel li{padding:4mm 4mm 4mm 0;break-inside:avoid}
  .sw .sw-hebel li:nth-child(even){padding-left:4mm}
  .sw .sw-strategie{padding:4mm 0;break-inside:avoid;row-gap:2mm}
  .sw .sw-strategie .sw-h3{grid-column:1/-1}
  .sw .sw-idee{grid-column:1/span 7;font-size:9.5pt}
  .sw .sw-erst{grid-column:8/-1;grid-row:2/span 2;font-size:9pt;padding:2.5mm 3mm}
  .sw .sw-warum{grid-column:1/span 7}
  .sw .sw-warum .sw-klapp{border-top:0}
  .sw .sw-warum .sw-klapp-titel{padding-top:0}

  .sw .sw-schritte li{padding:3mm 0;break-inside:avoid;row-gap:1mm}
  .sw .sw-schritt-nr{grid-column:1/span 1;grid-row:1/span 2;font-size:30pt}
  .sw .sw-schritt-titel{grid-column:2/span 8;font-size:12pt}
  .sw .sw-schritt-text{grid-column:2/span 8;font-size:9.5pt}
  .sw .sw-schritt-meta{grid-column:10/-1;grid-row:1/span 2;font-size:8.5pt}

  .sw .sw-methode .sw-s-links{grid-column:1/span 6}
  .sw .sw-methode .sw-s-rechts{grid-column:7/-1}
  .sw .sw-profil{grid-template-columns:repeat(3,minmax(0,1fr))}
  .sw .sw-hinweis-gross{font-size:20pt}
  .sw .sw-profil>div{padding:2mm 0;break-inside:avoid}
  .sw .sw-profil dt{font-size:8.5pt}
  .sw .sw-profil dd{font-size:8.5pt;line-height:1.4}
  .sw .sw-eckdaten{font-size:9pt}
  .sw .sw-eckdaten>div{padding:1.5mm 0}
  .sw .sw-quellen{font-size:8pt;columns:3}
  .sw .sw-quellen li{padding:1.2mm 0}
  .sw .sw-methode .sw-klapp{margin-top:3mm}
}

/* Eigenständige Druckfassung: Titelseite füllt Seite 1 */
@media print{
  .sw.sw-druck .sw-cover{height:296mm;min-height:0;justify-content:space-between;padding:20mm 16mm;break-after:page;overflow:hidden}
  .sw.sw-druck .sw-cover::before{inset:0 16mm}
  .sw.sw-druck .sw-cover-domain{font-size:56pt}
  .sw.sw-druck .sw-cover-titel{font-size:28pt}
}

/* Gliederung: Kapitelzeile, Inhaltsverzeichnis, ein Kapitel pro Druckseite */
.sw .sw-kapitel{display:flex;align-items:baseline;gap:8px;margin:0 0 22px;padding-bottom:10px;border-bottom:1px solid currentColor;font:500 12px/1.2 ui-monospace,"SF Mono",Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase;opacity:.75}
.sw .sw-kapitel b{font-weight:700;color:var(--sw-signal);opacity:1}
.sw .sw-kapitel i{font-style:normal;margin-left:auto;text-align:right}
.sw h2[id],.sw h3[id]{scroll-margin-top:150px}
.sw .sw-tabelle-wrap{position:relative}
.sw .sw-inhalt-liste{list-style:none;margin:18px 0 0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:var(--sw-spalte);border-top:2px solid var(--sw-navy)}
.sw .sw-inhalt-liste li{border-bottom:1px solid var(--sw-navy)}
.sw .sw-inhalt-liste a{display:grid;grid-template-columns:48px minmax(0,1fr);gap:10px;align-items:baseline;padding:14px 0;color:inherit;text-decoration:none;font-weight:700;font-size:17px;line-height:1.3}
.sw .sw-inhalt-liste a b{font:500 14px ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:var(--sw-signal)}
.sw .sw-inhalt-liste a:hover span{text-decoration:underline;text-decoration-color:var(--sw-signal);text-underline-offset:4px}
@container sw (max-width:700px){.sw .sw-inhalt-liste{grid-template-columns:minmax(0,1fr)}.sw .sw-kapitel i{display:none}}
@media print{
  .sw .sw-plakat:not(.sw-cover){break-before:page;box-sizing:border-box}
  .sw .sw-umsatz .sw-titel-m{font-size:16pt}
  .sw .sw-plakat.sw-navy.sw-wideen-plakat:not(.sw-cover){min-height:0;padding-bottom:6mm}

  .sw .sw-umsatz .sw-sz-annahmen dd{font-size:13pt}
  .sw .sw-umsatz .sw-sz-annahmen>div{padding:2mm 2mm 2mm 0}
  .sw .sw-umsatz .sw-titel-s.sw-oben{margin-top:4mm}
  .sw .sw-plakat:is(.sw-navy,.sw-mint,.sw-stein,.sw-inhalt):not(.sw-cover){min-height:272mm}
  .sw .sw-kapitel{margin-bottom:6mm;padding-bottom:2mm;font-size:7.5pt}
  .sw .sw-inhalt-liste a{padding:4mm 0;font-size:11pt}
  .sw .sw-inhalt-liste a b{font-size:9pt}
  .sw .sw-zahl,.sw .sw-zwei>*,.sw .sw-erloese,.sw .sw-chips{break-inside:avoid}
}

/* Social Media, Wettbewerber-Strategien, ausgearbeitete Wachstumsidee */
.sw .sw-social-tabelle{width:100%;border-collapse:collapse;border-top:2px solid var(--sw-navy);margin-top:8px}
.sw .sw-social-tabelle th,.sw .sw-social-tabelle td{text-align:left;vertical-align:top;padding:14px 16px 14px 0;border-bottom:1px solid var(--sw-navy);font-size:15px;line-height:1.45}
.sw .sw-social-tabelle thead th{font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--sw-grau);font-weight:700}
.sw .sw-social-tabelle tbody th{width:22%}
.sw .sw-social-tabelle td{width:39%}
.sw .sw-social-kanal{display:block;font-weight:800;font-size:17px}
.sw .sw-social-bew{display:flex;align-items:center;gap:6px;margin-top:6px;font-size:13px;font-weight:600}
.sw .sw-empfehlung{border-left:4px solid var(--sw-signal);padding:4px 0 4px 18px}
.sw .sw-empfehlung-label{font-weight:800;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--sw-signal);margin-bottom:6px}
.sw .sw-empfehlung p:last-child{font-size:16px;line-height:1.55}
.sw .sw-strat-raster{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--sw-spalte);margin-top:8px}
.sw .sw-strat-karte{border-top:3px solid var(--sw-navy);padding-top:16px;display:flex;flex-direction:column}
.sw .sw-strat-name{font-weight:800;font-size:22px;letter-spacing:-.02em;margin-bottom:10px}
.sw .sw-strat-daten>div{display:grid;grid-template-columns:110px minmax(0,1fr);gap:12px;padding:10px 0;border-top:1px solid var(--sw-linie,#d9deea)}
.sw .sw-strat-daten dt{font-size:13px;font-weight:700;color:var(--sw-grau)}
.sw .sw-strat-daten dd{margin:0;font-size:15px;line-height:1.5}
.sw .sw-lernen{margin-top:auto;padding:14px 16px;background:#fff4ef;border-left:4px solid var(--sw-signal);font-size:15px;line-height:1.5}
.sw .sw-lernen b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase;color:var(--sw-signal);margin-bottom:4px}
.sw .sw-idee-fakten,.sw .sw-idee-fuss{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:var(--sw-spalte);border-top:1px solid var(--sw-navy-line);margin:8px 0 0}
.sw .sw-idee-fuss{grid-template-columns:repeat(3,minmax(0,1fr));margin-top:28px}
.sw .sw-idee-fakten>div,.sw .sw-idee-fuss>div{padding:16px 0;border-bottom:1px solid var(--sw-navy-line)}
.sw .sw-idee-fakten dt,.sw .sw-idee-fuss dt{font-weight:800;font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:var(--sw-mint)}
.sw .sw-idee-fuss>div:last-child dt{color:var(--sw-signal)}
.sw .sw-idee-fakten dd,.sw .sw-idee-fuss dd{margin:6px 0 0;font-size:15px;line-height:1.5;color:#e6ecf5}
.sw .sw-idee-zw{margin-top:32px}
.sw .sw-idee-ablauf{list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:0;border-top:2px solid var(--sw-mint)}
.sw .sw-idee-ablauf li{padding:16px 16px 16px 0;border-right:1px solid var(--sw-navy-line)}
.sw .sw-idee-ablauf li+li{padding-left:16px}
.sw .sw-idee-ablauf li:last-child{border-right:0}
.sw .sw-idee-nr{display:block;font:500 13px ui-monospace,"SF Mono",Menlo,Consolas,monospace;color:var(--sw-mint);margin-bottom:8px}
.sw .sw-idee-ablauf b{display:block;font-size:16px;line-height:1.25}
.sw .sw-idee-ablauf p{margin-top:6px;font-size:14px;line-height:1.45;color:var(--sw-hell)}
.sw .sw-idee-meta{margin-top:18px}
.sw .sw-idee-weitere{margin-top:32px;padding-top:16px;border-top:2px solid var(--sw-navy-line)}
.sw .sw-idee-weitere ul{list-style:none;margin:10px 0 0;padding:0}
.sw .sw-idee-weitere li{padding:10px 0;border-bottom:1px solid var(--sw-navy-line);font-size:15px;color:var(--sw-hell)}
.sw .sw-idee-weitere li{display:grid;grid-template-columns:200px minmax(0,1fr);column-gap:12px}
.sw .sw-idee-weitere li span{display:block;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--sw-mint)}
.sw .sw-idee-weitere li b{color:#fff}
/* Navy-Flächen: keine türkisen Kästen mehr, ruhiger Hinweis mit Akzentlinie */
.sw .sw-navy .sw-erst{background:rgba(255,255,255,.06);color:#e6ecf5;border-left:3px solid var(--sw-signal)}
.sw .sw-navy .sw-erst b{color:#fff}
.sw .sw-wachstum-raster{grid-auto-rows:1fr}
@container sw (max-width:700px){
  .sw .sw-strat-raster,.sw .sw-idee-fakten,.sw .sw-idee-fuss{grid-template-columns:minmax(0,1fr)}
  .sw .sw-idee-ablauf{grid-template-columns:minmax(0,1fr)}
  .sw .sw-idee-ablauf li,.sw .sw-idee-ablauf li+li{padding:14px 0;border-right:0;border-bottom:1px solid var(--sw-navy-line)}
  .sw .sw-social-tabelle tbody th,.sw .sw-social-tabelle td{width:auto}
}
@media print{
  .sw .sw-social-tabelle th,.sw .sw-social-tabelle td,.sw .sw-strat-daten dd,.sw .sw-lernen,.sw .sw-idee-fakten dd,.sw .sw-idee-fuss dd,.sw .sw-idee-weitere li,.sw .sw-empfehlung p:last-child{font-size:8.5pt}
  .sw .sw-idee-ablauf p{font-size:8pt}.sw .sw-idee-ablauf b{font-size:10pt}
  .sw .sw-strat-name{font-size:14pt}.sw .sw-social-kanal{font-size:11pt}
  .sw .sw-strat-karte,.sw .sw-social-tabelle tr,.sw .sw-idee-ablauf li,.sw .sw-idee-fakten>div,.sw .sw-idee-fuss>div{break-inside:avoid}
  .sw .sw-strat-daten>div{grid-template-columns:22mm minmax(0,1fr);padding:2mm 0}
}

/* Kompakter Report: Übersicht mit Einschätzung, Wettbewerb als Deep Dive, Anhang */
.sw .sw-u-stand{display:block;font-weight:400;font-size:14px;line-height:1.45;color:var(--sw-grau);margin-top:4px;max-width:52ch}
.sw .sw-strat-liste{display:grid;gap:40px;margin-top:8px}
.sw .sw-strat .sw-strat-karte{border-top:3px solid var(--sw-navy);padding-top:20px}
.sw .sw-strat-kopf{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr);gap:var(--sw-spalte);align-items:start}
.sw .sw-strat .sw-strat-name{font-size:30px;margin-bottom:2px}
.sw .sw-strat-domain{font:500 13px ui-monospace,"SF Mono",Menlo,monospace;color:var(--sw-grau)}
.sw .sw-strat-pos{margin-top:10px;font-size:17px;line-height:1.5}
.sw .sw-wirkung{padding:12px 14px;border-left:4px solid var(--sw-grau);background:var(--sw-stein)}
.sw .sw-wirkung b{display:block;font-size:13px;letter-spacing:.06em;text-transform:uppercase}
.sw .sw-wirkung span{display:block;margin-top:4px;font-size:14px;line-height:1.45}
.sw .sw-wirkung-stark{border-color:var(--sw-mint-dunkel);background:#e6f7f4}
.sw .sw-wirkung-stark b{color:var(--sw-mint-dunkel)}
.sw .sw-wirkung-schwach{border-color:var(--sw-signal);background:#fff4ef}
.sw .sw-wirkung-schwach b{color:var(--sw-signal)}
.sw .sw-strat-kennzahlen{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));margin:18px 0 6px;border-top:1px solid var(--sw-navy);border-bottom:1px solid var(--sw-navy)}
.sw .sw-strat-kennzahlen li{padding:12px 12px 12px 0}
.sw .sw-strat-kennzahlen li+li{padding-left:12px;border-left:1px solid #d9deea}
.sw .sw-strat-kennzahlen b{display:block;font:400 30px/1.1 var(--sw-serif)}
.sw .sw-strat-kennzahlen span{display:block;margin-top:4px;font-size:13px;color:var(--sw-grau)}
.sw .sw-strat .sw-strat-daten{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:var(--sw-spalte)}
.sw .sw-strat .sw-strat-daten>div{grid-template-columns:minmax(0,1fr);gap:4px;align-content:start}
.sw .sw-strat .sw-lernen{margin-top:14px}
.sw .sw-wideen{margin-top:48px;padding-top:20px;border-top:3px solid var(--sw-signal)}
.sw .sw-wideen ol{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--sw-spalte)}
.sw .sw-wideen li{display:flex;flex-direction:column;gap:8px}
.sw .sw-wideen .sw-idee-nr{color:var(--sw-signal);margin:0}
.sw .sw-wideen-titel{font-weight:800;font-size:19px;line-height:1.25}
.sw .sw-wideen li p{font-size:15px;line-height:1.5}
.sw .sw-wideen-beleg{color:var(--sw-grau)}
.sw .sw-wideen-beleg b{color:var(--sw-navy)}
.sw .sw-wideen-schritt{margin-top:auto;padding-top:10px;border-top:1px solid #d9deea}
.sw .sw-anhang{border-top:1px solid #d9deea}
.sw .sw-anhang>summary{list-style:none;cursor:pointer;display:flex;align-items:baseline;gap:16px;padding:28px var(--sw-rand);background:var(--sw-stein)}
.sw .sw-anhang>summary::-webkit-details-marker{display:none}
.sw .sw-anhang>summary b{font-size:20px;flex:1}
.sw .sw-anhang>summary i{font-style:normal;font-size:26px}
.sw .sw-anhang[open]>summary i{transform:rotate(45deg)}
@container sw (max-width:700px){
  .sw .sw-strat-kopf,.sw .sw-strat .sw-strat-daten,.sw .sw-wideen ol{grid-template-columns:minmax(0,1fr)}
  .sw .sw-strat-kennzahlen b{font-size:22px}
  .sw .sw-idee-weitere li{grid-template-columns:minmax(0,1fr)}
}
@media print{
  .sw .sw-strat .sw-strat-name{font-size:16pt}.sw .sw-strat-pos{font-size:9.5pt}
  .sw .sw-strat-kennzahlen b{font-size:16pt}.sw .sw-strat-kennzahlen span,.sw .sw-wirkung span,.sw .sw-u-stand{font-size:8pt}
  .sw .sw-strat-liste{gap:8mm}.sw .sw-wideen{margin-top:8mm;break-inside:avoid}
  .sw .sw-wideen-titel{font-size:11pt}.sw .sw-wideen li p{font-size:8.5pt}
  .sw .sw-strat .sw-strat-karte{break-inside:avoid}
  .sw .sw-anhang{display:none}
}

/* Visuals: Kanal-Matrix, Vergleich, Karten, Ideen mit Kennzahl */
.sw .sw-kmatrix{width:100%;border-collapse:collapse;border-top:2px solid var(--sw-navy)}
.sw .sw-kmatrix th,.sw .sw-kmatrix td{padding:12px 10px;border-bottom:1px solid #c9d0dc;text-align:center;vertical-align:middle}
.sw .sw-kmatrix thead th{font-size:14px;font-weight:800;vertical-align:bottom}
.sw .sw-kmatrix tbody th{text-align:left;font-weight:700;font-size:15px;white-space:nowrap}
.sw .sw-km-du{background:rgba(255,255,255,.65)}
.sw .sw-km-icon{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;margin-right:10px;background:var(--sw-navy);color:#fff;font:700 11px ui-monospace,"SF Mono",Menlo,monospace;vertical-align:middle}
.sw .sw-sig{display:inline-flex;align-items:flex-end;gap:3px;height:20px;vertical-align:middle}
.sw .sw-sig i{display:block;width:7px;background:#c9d0dc}
.sw .sw-sig i:nth-child(1){height:8px}.sw .sw-sig i:nth-child(2){height:14px}.sw .sw-sig i:nth-child(3){height:20px}
.sw .sw-sig i.an{background:var(--sw-mint-dunkel)}
.sw .sw-sig-keins i{background:transparent;border:1px solid #9aa6b8}
.sw .sw-sig .sw-sig-q{width:auto;height:auto;background:none;font-style:normal;font-weight:700;color:#9aa6b8}
.sw .sw-sig-unklar{align-items:center;justify-content:center;width:27px}
.sw .sw-sig-f{display:block;margin-top:4px;font-size:12px;color:var(--sw-grau)}
.sw .sw-km-legende{margin-top:12px}
.sw .sw-km-legende .sw-sig{height:14px;margin-right:6px}
.sw .sw-km-legende .sw-sig i:nth-child(1){height:6px}.sw .sw-km-legende .sw-sig i:nth-child(2){height:10px}.sw .sw-km-legende .sw-sig i:nth-child(3){height:14px}
.sw .sw-paar{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--sw-spalte);margin-top:28px}
.sw .sw-paar-karte{background:#fff;padding:20px 22px;border-top:3px solid var(--sw-navy)}
.sw .sw-paar-akzent{border-top-color:var(--sw-signal)}
.sw .sw-paar-titel{font-weight:800;font-size:13px;letter-spacing:.08em;text-transform:uppercase;margin-bottom:8px}
.sw .sw-paar-akzent .sw-paar-titel{color:var(--sw-signal)}
.sw .sw-paar-karte p{font-size:15px;line-height:1.5}
.sw .sw-vb{display:block;height:6px;background:#e4e8ee;margin-top:8px;max-width:140px}
.sw .sw-vb i{display:block;height:100%;background:var(--sw-mint-dunkel)}
.sw .sw-vb-signal i{background:var(--sw-signal)}
.sw .sw-vb-grau i{background:var(--sw-navy)}
.sw .sw-ik-raster{list-style:none;margin:8px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--sw-spalte)}
.sw .sw-ik{display:flex;flex-direction:column;gap:14px;border-top:2px solid var(--sw-mint);padding-top:16px}
.sw .sw-ik-nr{font:500 13px ui-monospace,"SF Mono",Menlo,monospace;color:var(--sw-mint)}
.sw .sw-ik-zahl{padding:18px;background:rgba(255,255,255,.06);min-height:150px;display:flex;flex-direction:column}
.sw .sw-ik-zahl b{font:400 48px/1 var(--sw-serif);color:#fff}
.sw .sw-ik-zahl span{margin-top:8px;font-size:14px;line-height:1.4;color:var(--sw-hell)}
.sw .sw-ik-q{margin-top:auto;padding-top:10px;font-style:normal;font-size:12px;color:var(--sw-mint)}
.sw .sw-ik-q-annahme{color:#ffb39e}
.sw .sw-ik-titel{font-weight:800;font-size:19px;line-height:1.25;color:#fff}
.sw .sw-ik-text{font-size:14px;line-height:1.5;color:var(--sw-hell)}
.sw .sw-ik-fuss{margin-top:auto;display:grid;gap:10px;padding-top:12px;border-top:1px solid var(--sw-navy-line)}
.sw .sw-ik-meter{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.sw .sw-meter{display:flex;flex-direction:column;gap:5px}
.sw .sw-meter-l{font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--sw-hell)}
.sw .sw-meter-b{display:flex;gap:3px}
.sw .sw-meter-b i{flex:1;height:6px;background:var(--sw-navy-line)}
.sw .sw-meter-b i.an{background:var(--sw-mint)}
.sw .sw-ik-vorbild{font-size:13px;color:var(--sw-hell)}
.sw .sw-ik-vorbild b{color:#fff}
.sw .sw-ik-schritt{font-size:13px;line-height:1.45;color:#e6ecf5}
.sw .sw-ik-schritt b{display:block;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--sw-signal);margin-bottom:3px}
@container sw (max-width:700px){
  .sw .sw-paar,.sw .sw-wk-raster,.sw .sw-ik-raster{grid-template-columns:minmax(0,1fr)}
  .sw .sw-kmatrix{min-width:460px}
}
@media print{
  .sw .sw-kmatrix th,.sw .sw-kmatrix td{padding:2mm 2mm}
  .sw .sw-kmatrix thead th,.sw .sw-kmatrix tbody th{font-size:9pt}
  .sw .sw-paar-karte p,.sw .sw-wk-pos,.sw .sw-wk-grund,.sw .sw-wk-lernen,.sw .sw-ik-text,.sw .sw-ik-zahl span{font-size:8.5pt}
  .sw .sw-ik-zahl{min-height:34mm}.sw .sw-ik-zahl b{font-size:30pt}.sw .sw-ik-titel{font-size:11pt}
  .sw .sw-ik{break-inside:avoid}
}

/* Umsatz als Rechnung, Vergleichstabelle, große Karte, Wege und Kundschaft je Feld */
.sw .sw-kopf2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:var(--sw-spalte);align-items:end}
.sw .sw-kopf2 .sw-abstand{margin-bottom:0}
.sw .sw-ug{display:grid;gap:16px}
.sw .sw-n1{grid-template-columns:minmax(0,1fr)}.sw .sw-n2{grid-template-columns:repeat(2,minmax(0,1fr))}.sw .sw-n3{grid-template-columns:repeat(3,minmax(0,1fr))}.sw .sw-n4{grid-template-columns:repeat(4,minmax(0,1fr))}
.sw .sw-ug-mal{gap:36px}
.sw .sw-ug li{position:relative;background:#fff;padding:22px 14px;display:grid;grid-template-rows:subgrid;grid-row:span 4;gap:12px;justify-items:center;text-align:center}
.sw .sw-ug-mal li+li::before{content:"×";position:absolute;left:-36px;width:36px;top:50%;transform:translateY(-50%);font:800 26px/1 var(--sw-grotesk);text-align:center}
.sw .sw-ug-n{font-weight:800;font-size:16px;line-height:1.2}
.sw .sw-ug-w{align-self:center;font:900 40px/1.05 var(--sw-grotesk);letter-spacing:-.045em}
.sw .sw-uz-m{font-size:30px!important}.sw .sw-uz-s{font-size:25px!important;letter-spacing:-.03em!important}.sw .sw-uz-xs{font-size:18px!important;letter-spacing:-.02em!important;line-height:1.2!important}
.sw .sw-ug-g{font-size:14px;line-height:1.4;color:var(--sw-grau)}
.sw .sw-ug-h{display:flex;align-items:center;gap:7px;font-size:14px;font-weight:700}
.sw .sw-ug-h::before{content:"";width:10px;height:10px;background:var(--sw-mint-dunkel)}
.sw .sw-ug-h.sw-ug-annahme::before{background:var(--sw-signal)}
.sw .sw-ue{margin-top:16px;background:var(--sw-navy);color:#fff;padding:32px 20px;text-align:center}
.sw .sw-ue-n{font-weight:800;font-size:17px}
.sw .sw-ue-w{font:900 clamp(30px,6.8cqi,84px)/1.05 var(--sw-grotesk);letter-spacing:-.05em;color:var(--sw-mint);margin:10px 0 12px;text-wrap:balance}
.sw .sw-ue-b{font-weight:700;font-size:19px;line-height:1.3;margin-bottom:6px}
.sw .sw-ue-t{font-size:16px}
.sw .sw-uk-titel{margin-top:36px}
.sw .sw-uk{display:grid;gap:16px;margin:0;padding:0}
.sw .sw-uk li{background:#fff;padding:20px;display:grid;grid-template-rows:subgrid;grid-row:span 5;gap:10px;align-content:start}
.sw .sw-uk-n{font-weight:800;font-size:16px;line-height:1.25}
.sw .sw-uk-z{font:900 34px/1.05 var(--sw-grotesk);letter-spacing:-.045em;align-self:end}
.sw .sw-uk-b{display:block;height:14px;background:var(--sw-hell);border-radius:0 4px 4px 0}
.sw .sw-uk-b i{display:block;height:100%;background:var(--sw-navy);border-right:2px solid #fff}
.sw .sw-uk-leer{visibility:hidden}
.sw .sw-uk-t{font-size:14px;line-height:1.45;color:var(--sw-grau)}
.sw .sw-uk-du{font-size:14px;border-top:1px solid var(--sw-hell);padding-top:10px}

.sw .sw-vt{width:100%;min-width:var(--vt,860px);border-collapse:separate;border-spacing:6px 0;table-layout:fixed}
.sw .sw-vt th,.sw .sw-vt td{padding:14px 10px;text-align:center;vertical-align:middle;border-bottom:1px solid var(--sw-hell);font-size:14.5px;line-height:1.35}
.sw .sw-vt .sw-vt-l{width:112px}
.sw .sw-vt thead th{font-weight:800;font-size:17px;line-height:1.15;letter-spacing:-.02em;border-bottom:2px solid var(--sw-navy)}
.sw .sw-vt tbody th{text-align:left;font-weight:700;padding-left:0}
.sw .sw-vt strong{font-weight:900;font-size:26px;letter-spacing:-.04em}
.sw .sw-vt small{display:block;margin-top:4px;font-size:13px;line-height:1.35}
.sw .sw-vt-x{color:var(--sw-grau)}
.sw .sw-vt .sw-vt-du{background:var(--sw-mint);border-color:var(--sw-navy)}.sw .sw-vt-du .sw-vt-x{color:var(--sw-navy)}
.sw .sw-vt-w::before{content:"";display:inline-block;width:9px;height:9px;margin-right:6px;background:#7a8496}
.sw .sw-vt-stark::before{background:var(--sw-mint-dunkel)}.sw .sw-vt-schwach::before{background:var(--sw-signal)}
.sw .sw-vt .sw-vt-nimm td{background:var(--sw-navy);color:#fff;border:0;vertical-align:top;padding:16px 10px}
.sw .sw-vt .sw-vt-nimm .sw-vt-du{background:var(--sw-mint);color:var(--sw-navy)}

.sw .sw-gm-svg{display:block;width:100%;height:auto}
.sw .sw-gm-eng{display:none}
.sw .sw-gm-zwei,.sw .sw-gm-drei{display:grid;gap:var(--sw-spalte);margin-top:28px}
.sw .sw-gm-zwei>div{border-top:3px solid var(--sw-navy);padding-top:16px}
.sw .sw-gm-zwei>.sw-gm-ziel{border-color:var(--sw-signal)}
.sw .sw-gm-drei>div{border-top:1px solid var(--sw-navy);padding-top:14px}
.sw .sw-gm-drei .sw-h-klein{margin-bottom:6px}
.sw .sw-gm-drei p{font-size:15px;line-height:1.45}
.sw .sw-gm-quelle{margin-top:22px;font-size:13px;color:var(--sw-grau)}
.sw .sw-kompass .sw-hebel{margin-top:32px}

.sw .sw-wg-raster,.sw .sw-kf-raster{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
.sw .sw-wg{display:grid;grid-template-rows:subgrid;grid-row:span 4;gap:0;border:2px solid var(--sw-navy);background:#fff}
.sw .sw-wg>*{padding:18px 22px}
.sw .sw-wg header{display:grid;grid-template-columns:minmax(0,190px) minmax(0,1fr);gap:20px;align-items:center;padding:22px}
.sw .sw-weg-svg{display:block;width:100%;height:auto}
.sw .sw-wg-r{display:flex;align-items:center;gap:8px;font-weight:700;font-size:14.5px}
.sw .sw-wg-r::before{content:"";width:10px;height:10px;background:var(--sw-signal)}
.sw .sw-wg-t{font:800 27px/1.05 var(--sw-grotesk);letter-spacing:-.04em;margin:8px 0 10px;text-wrap:balance}
.sw .sw-wg-n{font-size:15.5px;line-height:1.45}
.sw .sw-wg b{display:block;font-weight:800;font-size:14.5px;margin-bottom:4px}
.sw .sw-wg-ki{background:var(--sw-navy);color:#fff}
.sw .sw-wg-ki b{color:var(--sw-mint)}
.sw .sw-wg :is(.sw-wg-ki,.sw-wg-test,.sw-wg-fuss) p{font-size:15.5px;line-height:1.45}
.sw .sw-wg-fuss{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:20px;border-top:1px solid var(--sw-hell)}

.sw .sw-kf{display:grid;grid-template-rows:subgrid;grid-row:span 4;gap:16px;border:2px solid var(--sw-navy-line);padding:24px}
.sw .sw-kf-du{background:var(--sw-mint);color:var(--sw-navy);border-color:var(--sw-mint)}
.sw .sw-kf header{display:flex;justify-content:space-between;align-items:baseline;gap:16px;flex-wrap:wrap}
.sw .sw-kf header p{font-size:14px}
.sw .sw-kf-t{font:800 30px/1 var(--sw-grotesk);letter-spacing:-.04em;color:var(--sw-mint)}.sw .sw-kf-du .sw-kf-t{color:inherit}
.sw .sw-kf-wer{font-weight:700;font-size:19px;line-height:1.3;letter-spacing:-.01em}
.sw .sw-kf dl{display:grid;gap:10px;align-content:start}
.sw .sw-kf dl>div{display:grid;grid-template-columns:132px minmax(0,1fr);gap:12px;border-top:1px solid var(--sw-navy-line);padding-top:10px}
.sw .sw-kf-du dl>div{border-color:var(--sw-navy)}
.sw .sw-kf dt{font-weight:700;font-size:14px;line-height:1.5}.sw .sw-kf dd{font-size:15px;line-height:1.45}
.sw .sw-kf footer{display:grid;gap:8px;align-content:start;font-size:14px;line-height:1.45;color:var(--sw-hell);border-top:2px solid var(--sw-mint);padding-top:12px}
.sw .sw-kf footer b{color:#fff}.sw .sw-kf-du footer,.sw .sw-kf-du footer b{color:inherit;border-color:var(--sw-navy)}
.sw .sw-kf-hinweis{margin-top:20px;font-size:14px;color:var(--sw-hell)}
@media screen{@container sw (max-width:860px){
  .sw .sw-kopf2,.sw .sw-ug,.sw .sw-uk,.sw .sw-gm-zwei,.sw .sw-gm-drei,.sw .sw-wg-raster,.sw .sw-kf-raster{grid-template-columns:minmax(0,1fr)}
  .sw .sw-kopf2{gap:16px}
  .sw .sw-ug li{grid-row:auto;grid-template-rows:none}.sw .sw-ug-mal li+li::before{left:0;right:0;width:auto;top:-31px;transform:none}
  .sw .sw-uk li,.sw .sw-wg,.sw .sw-kf{grid-row:auto;grid-template-rows:none}
  .sw .sw-uk-leer{display:none}
}
@container sw (max-width:620px){
  .sw .sw-gm-breit{display:none}.sw .sw-gm-eng{display:block}
  .sw .sw-wg header{grid-template-columns:minmax(0,1fr)}.sw .sw-weg-svg{max-width:210px}
  .sw .sw-kf{padding:20px}.sw .sw-kf dl>div{grid-template-columns:minmax(0,1fr);gap:2px}
}}
@media print{
  .sw .sw-kopf2{gap:7mm}
  .sw .sw-ug{gap:3mm}.sw .sw-ug-mal{gap:7mm}
  .sw .sw-ug li{padding:4mm 2mm;gap:2.5mm;break-inside:avoid}
  .sw .sw-ug-mal li+li::before{left:-7mm;width:7mm;font-size:15pt}
  .sw .sw-ug-n{font-size:9.5pt}.sw .sw-ug-w{font-size:23pt}.sw .sw-ug-g,.sw .sw-ug-h{font-size:8pt}
  .sw .sw-uz-m{font-size:17pt!important}.sw .sw-uz-s{font-size:14pt!important}.sw .sw-uz-xs{font-size:10pt!important}
  .sw .sw-umsatz .sw-kopf{margin-bottom:0}.sw .sw-umsatz .sw-kopf+*{margin-top:4mm}.sw .sw-umsatz .sw-sz-hinweis{margin-top:3mm;font-size:8pt}
  .sw .sw-ue{margin-top:3mm;padding:4mm;break-inside:avoid}.sw .sw-ue-n,.sw .sw-ue-t{font-size:10pt}.sw .sw-ue-b{font-size:11.5pt;margin-bottom:1mm}.sw .sw-ue-w{font-size:36pt;margin:1mm 0 2mm}
  .sw .sw-umsatz .sw-uk-titel{margin:5mm 0 3mm}.sw .sw-uk{gap:4mm}.sw .sw-uk li{padding:4mm;gap:2mm;break-inside:avoid}
  .sw .sw-uk-n{font-size:9.5pt}.sw .sw-uk-z{font-size:19pt}.sw .sw-uk-b{height:3mm}.sw .sw-uk-t,.sw .sw-uk-du{font-size:8.5pt}
  .sw .sw-vt{min-width:0;border-spacing:1mm 0}.sw .sw-vt .sw-vt-l{width:22mm}
  .sw .sw-vt th,.sw .sw-vt td{padding:4mm 1.5mm;font-size:8.5pt}.sw .sw-vt thead th{font-size:10pt}.sw .sw-vt strong{font-size:16pt}.sw .sw-vt small{font-size:7.5pt}
  .sw .sw-vt tr{break-inside:avoid}.sw .sw-vt .sw-vt-nimm td{padding:4mm 2mm}
  .sw .sw-gm-bild{break-inside:avoid}
  .sw .sw-gm-zwei,.sw .sw-gm-drei{gap:7mm;margin-top:5mm;break-inside:avoid}.sw .sw-gm-zwei>div,.sw .sw-gm-drei>div{padding-top:2.5mm}
  .sw .sw-gm-zwei p{font-size:9pt}.sw .sw-gm-drei p{font-size:8.5pt}.sw .sw-gm-drei .sw-h-klein{font-size:9.5pt;margin-bottom:1mm}
  .sw .sw-gm-quelle{margin-top:4mm;font-size:7.5pt}
  .sw .sw-kompass .sw-hebel{margin-top:5mm;break-inside:avoid}
  .sw .sw-wg-raster,.sw .sw-kf-raster{gap:5mm}
  .sw .sw-wg,.sw .sw-kf{break-inside:avoid}
  .sw .sw-wege .sw-kopf{margin-bottom:0}.sw .sw-wege .sw-titel-m{font-size:18pt}.sw .sw-wege .sw-wg-raster{gap:4mm 5mm}
  .sw .sw-wg>*{padding:2.2mm 3.5mm}.sw .sw-wg header{grid-template-columns:30mm minmax(0,1fr);gap:3.5mm;padding:3mm 3.5mm}
  .sw .sw-wg-r{font-size:8.5pt}.sw .sw-wg-t{font-size:14pt;margin:1.5mm 0 2mm}.sw .sw-wg b{font-size:8.5pt;margin-bottom:.8mm}
  .sw .sw-wg-n,.sw .sw-wg :is(.sw-wg-ki,.sw-wg-test,.sw-wg-fuss) p{font-size:8.5pt;line-height:1.4}
  .sw .sw-wg-fuss{gap:4mm}
  .sw .sw-kf{padding:5mm;gap:3.5mm}.sw .sw-kf-t{font-size:16pt}.sw .sw-kf header p{font-size:8pt}.sw .sw-kf-wer{font-size:10.5pt}
  .sw .sw-kf dl{gap:2.2mm}.sw .sw-kf dl>div{grid-template-columns:25mm minmax(0,1fr);gap:2mm;padding-top:2mm}.sw .sw-kf dt{font-size:8pt}.sw .sw-kf dd{font-size:8.5pt}
  .sw .sw-kf footer{font-size:8pt;gap:1.5mm;padding-top:2.5mm}.sw .sw-kf-hinweis{margin-top:4mm;font-size:8pt}
}

/* Eigene Antworten über den drei Maßnahmen */
.sw .sw-eigene{display:flex;flex-wrap:wrap;gap:8px 28px;margin-bottom:26px;font-size:16px;line-height:1.4}
.sw .sw-eigene dt{flex-basis:100%;font-weight:800;font-size:15px}
.sw .sw-eigene dd{font-weight:700;max-width:34em;overflow-wrap:anywhere}
.sw .sw-eigene dd span{display:block;font-weight:400;font-size:14px}
@media print{.sw .sw-eigene{gap:1.5mm 8mm;margin-bottom:5mm;font-size:9.5pt}.sw .sw-eigene dt{font-size:9pt}.sw .sw-eigene dd span{font-size:8pt}}

/* Umsatzvergleich, Erfolgsfaktoren, Stärken und Bremsen als ganze Seite */
.sw .sw-uv{border-top:2px solid var(--sw-navy)}
.sw .sw-uv li{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,5fr) minmax(0,3.4fr) 96px;gap:24px;align-items:center;padding:20px 0;border-bottom:1px solid var(--sw-hell);break-inside:avoid}
.sw .sw-uv-n b{display:block;font-weight:800;font-size:18px;line-height:1.2}
.sw .sw-uv-n small{display:block;margin-top:5px;font-size:13.5px;line-height:1.4;color:var(--sw-grau)}
.sw .sw-uv-b{position:relative;display:block;height:26px;background:var(--sw-stein)}
.sw .sw-uv-b i{position:absolute;top:0;bottom:0;background:var(--sw-navy);border-radius:0 4px 4px 0}
.sw .sw-uv-b .sw-uv-riese{border-radius:0;clip-path:polygon(0 0,calc(100% - 13px) 0,100% 50%,calc(100% - 13px) 100%,0 100%)}
.sw .sw-uv-du .sw-uv-b i{background:var(--sw-mint-dunkel)}
.sw .sw-uv-z{font:900 21px/1.15 var(--sw-grotesk);letter-spacing:-.035em;text-align:right;text-wrap:balance}
.sw .sw-uv-x{font-weight:400;font-size:16px;letter-spacing:0;color:var(--sw-grau)}
.sw .sw-uv-h{font-size:14px;font-weight:700}
.sw .sw-uv-fuss{margin-top:18px}
.sw .sw-ef{border-top:2px solid var(--sw-navy)}
.sw .sw-ef li{display:grid;grid-template-columns:44px minmax(0,1.1fr) minmax(0,1.2fr) minmax(0,1.2fr);gap:24px;padding:22px 0;border-bottom:1px solid var(--sw-navy);font-size:16px;line-height:1.5;break-inside:avoid}
.sw .sw-ef-nr{font:900 34px/1 var(--sw-grotesk);letter-spacing:-.04em}
.sw .sw-ef-e{margin-top:6px;font-size:15px;color:var(--sw-grau)}
.sw .sw-zwei{position:relative}
.sw .sw-zwei>.sw-kapitel{position:absolute;left:var(--sw-rand);right:var(--sw-rand);top:clamp(24px,4cqi,48px);opacity:1;border-image:linear-gradient(90deg,var(--sw-navy) 50%,#fff 50%) 1}
.sw .sw-zwei>.sw-kapitel b{color:inherit}
.sw .sw-zwei>.sw-kapitel i{color:#fff}
.sw .sw-zwei>div{padding-top:clamp(80px,10cqi,130px)}
@container sw (max-width:860px){
  .sw .sw-uv li{grid-template-columns:minmax(0,1fr) auto;gap:10px 16px}
  .sw .sw-uv-n{grid-column:1/-1}.sw .sw-uv-b{grid-column:1/-1}.sw .sw-uv-z{text-align:left}
  .sw .sw-ef li{grid-template-columns:36px minmax(0,1fr);gap:12px}
  .sw .sw-ef li>*{grid-column:2}.sw .sw-ef li>.sw-ef-nr{grid-column:1}
  .sw .sw-zwei>.sw-kapitel{border-image:none;border-color:var(--sw-navy)}
}
@media print{
  .sw .sw-zwei{break-before:page;grid-template-columns:repeat(2,minmax(0,1fr));height:270mm;break-inside:avoid}
  .sw .sw-zwei>div{padding-top:32mm}
  .sw .sw-zwei>.sw-kapitel{top:9mm}
  .sw .sw-zwei .sw-liste-gross li{font-size:11.5pt;padding:5mm 0}
  .sw .sw-uv li{grid-template-columns:42mm minmax(0,1fr) 52mm 18mm;gap:4mm;padding:6mm 0}
  .sw .sw-uv-n{grid-column:auto}.sw .sw-uv-b{grid-column:auto;height:7mm}
  .sw .sw-uv-n b{font-size:11pt}.sw .sw-uv-n small{font-size:8pt}.sw .sw-uv-z{font-size:12pt;text-align:right}.sw .sw-uv-x{font-size:9.5pt}.sw .sw-uv-h{font-size:8.5pt}
  .sw .sw-ef li{grid-template-columns:9mm minmax(0,1.1fr) minmax(0,1.2fr) minmax(0,1.2fr);gap:5mm;padding:5.5mm 0;font-size:9.5pt}
  .sw .sw-ef li>*,.sw .sw-ef li>.sw-ef-nr{grid-column:auto}.sw .sw-ef-nr{font-size:18pt}.sw .sw-ef-e{font-size:8.5pt;margin-top:1mm}
}
`;
