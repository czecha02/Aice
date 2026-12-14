import { LAIEN as LAIEN_DE, STATUS_EINFACH as STATUS_EINFACH_DE, LAIEN_EN, STATUS_EINFACH_EN } from './laien.mjs';
import { swissHtml, SWISS_CSS } from './report-swiss.mjs';

/* A4-Kundenreport des Website-Checks als druckfertiges HTML (Browser: „Als PDF sichern“).
   Wird auf dem Server aus demselben Snapshot erzeugt, den auch die Webansicht zeigt.
   Alle Texte aus dem Report werden maskiert: Teile stammen aus fremdem HTML.
   Sprache: opt.sprache ('de' Standard, 'en'). druckHtml läuft synchron; die Sprache gilt nur während eines Aufrufs.
   Mit KI-Analyse (daten.ki) kommt der Bericht im Design „Swiss Poster“ aus lib/report-swiss.mjs (derselbe Renderer wie im Web);
   ohne KI bleibt die schlichte Druckfassung des technischen Checks unten. */

const STATUS_DE = {
  ok: ['✓', 'Erfüllt'], fehlt: ['✕', 'Fehlt'], hinweis: ['!', 'Hinweis'],
  nicht_geprueft: ['–', 'Nicht geprüft'], manuell: ['?', 'Manuell prüfen'], na: ['·', 'Nicht anwendbar'],
};
const STATUS_EN = {
  ok: ['✓', 'Met'], fehlt: ['✕', 'Missing'], hinweis: ['!', 'Note'],
  nicht_geprueft: ['–', 'Not checked'], manuell: ['?', 'Check manually'], na: ['·', 'Not applicable'],
};
let EN = false;
const T = (de, en) => (EN ? en : de);
let LAIEN = LAIEN_DE, STATUS_EINFACH = STATUS_EINFACH_DE, STATUS = STATUS_DE;

export function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function zeitText(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return esc(iso);
  try {
    return new Intl.DateTimeFormat(EN ? 'en-GB' : 'de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(d).replace(',', ',') ;
  } catch (e) {
    return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  }
}

function datumKurz(iso) {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toISOString().slice(0, 10);
}

function status(s) {
  const [sym, txt] = STATUS_EINFACH[s] || STATUS[s] || ['·', s || T('Unbekannt', 'Unknown')];
  return `<span class="st st-${esc(s)}"><span class="st-sym" aria-hidden="true">${sym}</span>${esc(txt)}</span>`;
}

function zahl(k) {
  return k.geprueft ? T(`${k.erfuellt} von ${k.geprueft} passen`, `${k.erfuellt} of ${k.geprueft} fine`) : T('Nicht gemessen', 'Not measured');
}


const laie = b => LAIEN[b.id] || [b.titel, '', b.naechster_schritt || ''];

export function druckHtml(daten, opt = {}) {
  const sp = opt.sprache || daten.sprache || (daten.checks && daten.checks[0] && daten.checks[0].report && daten.checks[0].report.sprache);
  if (daten && daten.ki && typeof daten.ki === 'object') return swissDokument(daten, sp === 'en' ? 'en' : 'de');
  EN = sp === 'en';
  LAIEN = EN ? LAIEN_EN : LAIEN_DE; STATUS_EINFACH = EN ? STATUS_EINFACH_EN : STATUS_EINFACH_DE; STATUS = EN ? STATUS_EN : STATUS_DE;
  try { return druckHtmlSprache(daten, opt); } finally { EN = false; LAIEN = LAIEN_DE; STATUS_EINFACH = STATUS_EINFACH_DE; STATUS = STATUS_DE; }
}

function druckHtmlSprache(daten, opt) {
  const r = daten.checks[0].report;
  const beispiel = !!(daten.beispiel || r.art === 'beispiel');
  const origin = opt.origin || '';
  const domain = r.domain || r.eingabe || '';
  const teil = r.status === 'teilreport';
  const marke = beispiel ? T('Beispielreport / kein Live-Check', 'Sample report / not a live check') : (teil ? T('Teilreport', 'Partial report') : T('Website-Check', 'Website check'));
  const umfang = T('Eine Seite (die eingegebene Adresse nach Weiterleitungen) und robots.txt desselben Hosts. Kein Crawling, keine Skriptausführung.', 'One page (the address you entered, after redirects) and robots.txt on the same host. No crawling, no running of scripts.');
  const kats = r.kategorien || [];
  const prios = r.prioritaeten || [];

  const kopfzeile = `<div class="kopf"><img src="${esc(origin)}/assets/neu/img/wortmarke-weiss-gross.png" alt="AICE"><span>${esc(marke)} · ${esc(domain)}</span></div>`;

  const titelseite = `
  <section class="titel">
    <img class="titel-marke" src="${esc(origin)}/assets/neu/img/wortmarke-navy.png" alt="AICE">
    ${beispiel ? `<p class="demo-band">${T('Beispielreport / kein Live-Check · erfundene Beispieldaten', 'Sample report / not a live check · invented sample data')}</p>` : ''}
    <p class="ueber">${T('AICE Website-Report', 'AICE website report')}${teil ? T(' · Teilreport', ' · Partial report') : ''}</p>
    <h1>${esc(domain)}</h1>
    <table class="eckdaten">
      <tr><th scope="row">${T('Geprüfte Endadresse', 'Final address checked')}</th><td class="url">${esc(r.final_url || '–')}</td></tr>
      <tr><th scope="row">${T('Eingegeben', 'Entered')}</th><td class="url">${esc(r.eingabe || '–')}</td></tr>
      <tr><th scope="row">${T('Prüfzeitpunkt', 'Time of check')}</th><td>${zeitText(r.erstellt)}</td></tr>
      <tr><th scope="row">${T('Grundlage', 'Based on')}</th><td>${esc(umfang)}</td></tr>
      <tr><th scope="row">Status</th><td>${teil ? T('Teilreport: nicht alle Punkte konnten geprüft werden', 'Partial report: not all points could be checked') : T('Vollständig für den Prüfumfang', 'Complete for the scope of the check')}</td></tr>
      <tr><th scope="row">${T('Report-ID', 'Report ID')}</th><td class="mono">${esc(r.id)}</td></tr>
    </table>
    <div class="kurz"><p class="kurz-titel">${T('Kurzbefund', 'Summary')}</p><p>${esc(r.kurzbefund)}</p></div>
    <table class="uebersicht">
      <thead><tr><th scope="col">${T('Prüfbereich', 'Area checked')}</th><th scope="col" class="r">${T('Ergebnis', 'Result')}</th></tr></thead>
      <tbody>${kats.map(k => `<tr><td>${esc(k.titel)}</td><td class="r">${esc(zahl(k))}</td></tr>`).join('')}</tbody>
    </table>
    <p class="fein">${T('Gezählt werden nur Punkte mit Ergebnis „Passt“, „Fehlt“ oder „Verbesserbar“. Keine Punktzahl, keine Aussage über Rankings.', 'Only points with the result “Fine”, “Missing” or “Can be improved” are counted. No score, no statement about rankings.')}</p>
  </section>`;

  const prioTeil = prios.length ? `
  <section class="block">
    <h2>${T('Das solltest du zuerst angehen', 'What you should tackle first')}</h2>
    <p class="einleitung">${T('Belegte Punkte aus dieser Prüfung, sortiert nach Dringlichkeit.', 'Documented points from this check, sorted by urgency.')}</p>
    ${prios.map(p => `
    <article class="prio">
      <h3><span class="rang">${esc(p.rang)}</span>${esc((LAIEN[p.id] || [p.titel])[0])}</h3>
      <p class="meta">${status(p.status)} <span class="trenn">·</span> ${esc(p.kategorie)}</p>
      <p>${esc((LAIEN[p.id] || [0, p.grund])[1] || p.grund)}</p>
      <p><b>${T('So gehst du es an', 'How to tackle it')}:</b> ${esc((LAIEN[p.id] || [0, 0, p.naechster_schritt])[2] || p.naechster_schritt)}</p>
    </article>`).join('')}
  </section>` : `
  <section class="block"><h2>${T('Das solltest du zuerst angehen', 'What you should tackle first')}</h2><p>${T('Keine der geprüften Grundlagen fehlt. Es gibt keine belegte Maßnahme aus diesem Check.', 'None of the basics checked are missing. This check has not documented any action to take.')}</p></section>`;

  const befundTeil = kats.map(k => `
  <section class="block bereich">
    <h2>${esc(k.titel)} <span class="zahl">${esc(zahl(k))}</span></h2>
    <table class="befunde">
      <thead><tr><th scope="col" class="c-punkt">${T('Prüfpunkt', 'Checkpoint')} <span class="th-bereich">${esc(k.titel)}</span></th><th scope="col" class="c-status">Status</th><th scope="col">${T('Beobachtung und Beleg', 'Observation and evidence')}</th></tr></thead>
      <tbody>${(k.befunde || []).map(b => `
        <tr>
          <td class="c-punkt"><b>${esc(laie(b)[0])}</b></td>
          <td class="c-status">${status(b.status)}</td>
          <td>${laie(b)[1] ? `<p>${esc(laie(b)[1])}</p>` : ''}<p class="beleg"><span>${T('Gesehen', 'Seen')}</span> ${esc(b.beobachtung)}</p>
            <p class="beleg"><span>${T('Messwert', 'Measured value')}</span> ${esc(b.beleg || '–')}</p>
            <p class="beleg"><span>${T('Fundstelle', 'Found in')}</span> ${esc(b.quelle || '–')}</p>
            ${b.status !== 'ok' && b.naechster_schritt ? `<p class="beleg"><span>${T('Nächster Schritt', 'Next step')}</span> ${esc(b.naechster_schritt)}</p>` : ''}
          </td>
        </tr>`).join('')}
      </tbody>
    </table>
  </section>`).join('');

  const ketten = (r.weiterleitungen || []).map(w => `<li><span class="mono">HTTP ${esc(w.status)}</span> <span class="url">${esc(w.von)}</span> → <span class="url">${esc(w.nach)}</span></li>`).join('');
  const rob = r.robots || {};
  const methodeTeil = `
  <section class="block">
    <h2>${T('So ist dieser Report entstanden', 'How this report was created')}</h2>
    <h3>${T('Technischer Check', 'Technical check')}</h3>
    <p>${esc(r.methode)}</p>
    <table class="eckdaten klein">
      <tr><th scope="row">${T('HTTP-Status', 'HTTP status')}</th><td>${esc(r.http_status == null ? '–' : r.http_status)}</td></tr>
      <tr><th scope="row">${T('Gelesene Größe', 'Size read')}</th><td>${esc(r.bytes ? Math.round(r.bytes / 1024) + ' KB' : '–')}</td></tr>
      <tr><th scope="row">robots.txt</th><td><span class="url">${esc(rob.url || '–')}</span><br>${esc(rob.geprueft ? (rob.beleg || T('gelesen', 'read')) : (rob.grund || T('nicht gelesen', 'not read')))}</td></tr>
      <tr><th scope="row">${T('Weiterleitungen', 'Redirects')}</th><td>${ketten ? `<ul class="kette">${ketten}</ul>` : T('Keine', 'None')}</td></tr>
    </table>
    <h3>${T('Nicht gemessen', 'Not measured')}</h3>
    <ul class="grenzen">${(r.nicht_gemessen || []).map(n => `<li><b>${esc(n.titel)}:</b> ${esc(n.grund)}</li>`).join('')}</ul>
    <p class="fein">${T('Dieser Report beschreibt nur, was im ausgelieferten HTML und in robots.txt zum Prüfzeitpunkt gefunden wurde. „Fehlt“ heißt: nach erfolgreichem Abruf nicht gefunden. „Nicht geprüft“ heißt: keine Aussage möglich.', 'This report only describes what was found in the delivered HTML and in robots.txt at the time of the check. “Missing” means: not found after a successful fetch. “Not checked” means: no statement possible.')}</p>
  </section>`;

  const titel = T(`AICE Website-Report ${domain} ${datumKurz(r.erstellt)}${beispiel ? ' Beispiel' : ''}`, `AICE website report ${domain} ${datumKurz(r.erstellt)}${beispiel ? ' sample' : ''}`);

  return `<!DOCTYPE html>
<html lang="${EN ? 'en' : 'de'}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${esc(origin) || "'self'"} data:; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com">
<meta name="robots" content="noindex">
<title>${esc(titel)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif&display=swap">
<style>
@page{size:A4 portrait;margin:0 0 15mm 0;
  @bottom-left{content:"${beispiel ? T('Beispielreport / kein Live-Check · ', 'Sample report / not a live check · ') : ''}${T('AICE Website-Report', 'AICE website report')} · ${esc(domain).replace(/"/g, '')}";font:8.5pt/1 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#5b6577;padding-left:18mm}
  @bottom-right{content:"${T('Seite', 'Page')} " counter(page) " ${T('von', 'of')} " counter(pages);font:8.5pt/1 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#5b6577;padding-right:18mm}}
*{box-sizing:border-box}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:10.5pt/1.5 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#1d2433;background:#fff}
.kopf{position:fixed;top:0;left:0;right:0;height:13mm;background:#0f2a52;color:#e8edf5;display:flex;align-items:center;justify-content:space-between;padding:0 18mm;font-size:8.5pt;letter-spacing:.03em}
.kopf img{height:4.2mm;width:auto}
.rahmen{width:100%;border-collapse:collapse}
.rahmen>thead>tr>td{height:21mm;padding:0}
.rahmen>tbody>tr>td{padding:0 18mm}
h1,h2,h3,.ueber{font-family:"Instrument Serif",Georgia,"Times New Roman",serif;font-weight:400;color:#0f2a52}
h1{font-size:34pt;line-height:1.05;margin:2mm 0 8mm;overflow-wrap:anywhere}
h2{font-size:20pt;line-height:1.15;margin:0 0 3mm;break-after:avoid;page-break-after:avoid}
h3{font-size:13.5pt;line-height:1.2;margin:5mm 0 1.5mm;break-after:avoid;page-break-after:avoid}
p{margin:0 0 2mm;orphans:3;widows:3}
.titel{break-after:page;page-break-after:always;padding-top:6mm}
.titel-marke{height:12mm;width:auto;margin-bottom:12mm}
.ueber{font-size:15pt;margin:0;color:#3b4a66}
.demo-band{display:inline-block;margin:0 0 6mm;padding:1.5mm 3mm;border:1.2pt solid #0f2a52;font-weight:600;font-size:9.5pt;letter-spacing:.03em}
table{border-collapse:collapse;width:100%}
.eckdaten th{width:42mm;text-align:left;vertical-align:top;font-weight:600;color:#3b4a66;padding:1.8mm 4mm 1.8mm 0;border-bottom:.5pt solid #d9deea}
.eckdaten td{padding:1.8mm 0;border-bottom:.5pt solid #d9deea;vertical-align:top}
.eckdaten.klein{margin:2mm 0 4mm}
.url{overflow-wrap:anywhere;word-break:break-word;font-family:ui-monospace,Menlo,Consolas,monospace;font-size:9pt}
.mono{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:9pt}
.kurz{margin:5mm 0 6mm;padding:.5mm 0 .5mm 5mm;border-left:1.2pt solid #0f2a52}
.kurz-titel{font-weight:700;color:#0f2a52;margin-bottom:1mm}
.kurz p:last-child{margin:0;font-size:11.5pt}
.uebersicht th,.befunde th{text-align:left;font-weight:600;font-size:9pt;color:#fff;background:#0f2a52;padding:2mm 3mm}
.uebersicht td{padding:2mm 3mm;border-bottom:.5pt solid #d9deea}
.r{text-align:right}
.fein{font-size:9pt;color:#5b6577;margin-top:3mm}
.block{margin-bottom:9mm}
.bereich{break-before:auto}
.einleitung{color:#3b4a66;margin-bottom:4mm}
.prio{break-inside:avoid;page-break-inside:avoid;border-top:.5pt solid #d9deea;padding:3mm 0 2mm}
.prio h3{margin:0 0 1mm;display:flex;gap:3mm;align-items:baseline}
.rang{font-family:ui-monospace,Menlo,monospace;font-size:9pt;color:#0f2a52;border:.8pt solid #0f2a52;border-radius:50%;min-width:6mm;height:6mm;display:inline-flex;align-items:center;justify-content:center}
.meta{font-size:9.5pt;color:#3b4a66}
.trenn{color:#9aa5bb}
.zahl{font-family:-apple-system,"Segoe UI",Helvetica,Arial,sans-serif;font-size:10pt;color:#3b4a66;margin-left:2mm}
.befunde thead{display:table-header-group}
.befunde tr{break-inside:avoid;page-break-inside:avoid}
.befunde td{vertical-align:top;padding:2.5mm 3mm;border-bottom:.5pt solid #d9deea}
.c-punkt{width:44mm}.c-status{width:31mm}
.befunde td p{margin:0 0 1.2mm}
.beleg{font-size:9pt;color:#3b4a66;overflow-wrap:anywhere}
.beleg span{display:inline-block;min-width:24mm;font-weight:600;color:#0f2a52}
.st{display:inline-flex;align-items:center;gap:1.5mm;font-weight:600;font-size:9.5pt;white-space:nowrap}
.st-sym{display:inline-flex;align-items:center;justify-content:center;width:4.4mm;height:4.4mm;border-radius:50%;font-size:7.5pt;border:.8pt solid currentColor}
.st-ok{color:#166534}.st-fehlt{color:#9f1d1d}.st-hinweis{color:#8a5a00}.st-nicht_geprueft,.st-na{color:#4b5563}.st-manuell{color:#3b3f8f}
.kette{margin:0;padding-left:4mm}.kette li{margin-bottom:1mm;break-inside:avoid;page-break-inside:avoid}
.eckdaten tr{break-inside:avoid;page-break-inside:avoid}
.th-bereich{display:block;font-weight:400;font-size:8pt;color:#c9d4e8}
.grenzen{padding-left:4mm}.grenzen li{margin-bottom:1.5mm;break-inside:avoid}
</style></head>
<body>
${kopfzeile}
<table class="rahmen"><thead><tr><td></td></tr></thead><tbody><tr><td>
${titelseite}
${prioTeil}
<h2 class="abschnitt" style="margin-top:2mm">${T('Alle Prüfpunkte', 'All checkpoints')}</h2>
${befundTeil}
${methodeTeil}
</td></tr></tbody></table>
</body></html>`;
}

/* Bericht mit KI-Analyse: Swiss Poster als eigenständiges A4-Dokument (Seite 1 Titelplakat ohne Rand, danach Fußzeile mit Seitenzahl) */
function swissDokument(daten, sprache) {
  const en = sprache === 'en';
  const t = (de, enText) => (en ? enText : de);
  const r = (daten.checks && daten.checks[0] && daten.checks[0].report) || {};
  const domain = r.domain || r.eingabe || '';
  const beispiel = !!(daten.beispiel || r.art === 'beispiel' || (daten.ki && daten.ki.beispiel));
  const test = !beispiel && !!(daten.ki && daten.ki.testdaten);
  const css = s => String(s).replace(/["\\\n\r]/g, ' ');
  const fuss = (beispiel ? t('Beispielreport / kein Live-Check · ', 'Sample report / not a live check · ') : (test ? t('Lokale Testdaten · ', 'Local test data · ') : '')) +
    t('AICE Website-Report', 'AICE website report') + ' · ' + domain;
  const titel = t(`AICE Website-Report ${domain} ${datumKurz(r.erstellt)}${beispiel ? ' Beispiel' : ''}`, `AICE website report ${domain} ${datumKurz(r.erstellt)}${beispiel ? ' sample' : ''}`);
  return `<!DOCTYPE html>
<html lang="${en ? 'en' : 'de'}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titel)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;600;700;800;900&family=Instrument+Serif&display=swap">
<style>
@page{size:A4 portrait;margin:11mm 0 14mm 0;
  @bottom-left{content:"${css(fuss)}";font:8pt/1 "Inter Tight",Helvetica,Arial,sans-serif;color:#4a5568;padding-left:14mm}
  @bottom-right{content:"${t('Seite', 'Page')} " counter(page) " ${t('von', 'of')} " counter(pages);font:8pt/1 "Inter Tight",Helvetica,Arial,sans-serif;color:#4a5568;padding-right:14mm}}
@page:first{margin:0}
html,body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
${SWISS_CSS}
@media screen{body{background:#e4e8ee}.sw.sw-druck{max-width:210mm;margin:0 auto;box-shadow:0 10px 40px rgba(11,24,48,.18)}}
@media print{.sw.sw-druck{--sw-rand:14mm}}
</style></head>
<body>
${swissHtml(daten, { sprache: en ? 'en' : 'de', druck: true })}
</body></html>`;
}
