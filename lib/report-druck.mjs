import { swissHtml, SWISS_CSS } from './report-swiss.mjs';
import { kurzHtml, KURZ_CSS } from './report-kurz.mjs';

/* A4-Reports als druckfertiges HTML (Browser: „Als PDF sichern“), auf dem Server aus demselben Snapshot wie die Webansicht.
   - daten.ki mit Stufe „kurz“ oder ganz ohne KI: kostenloses Business Screening, höchstens 5 Seiten (lib/report-kurz.mjs)
   - sonst: Advanced Business Screening, der ausführliche Report (lib/report-swiss.mjs)
   opt: { sprache: 'de'|'en', einschaetzung: persönlicher Text von AICE (nur Advanced) } */

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function datumKurz(iso) {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toISOString().slice(0, 10);
}
export const istAdvanced = daten => !!(daten && daten.ki && daten.ki.stufe !== 'kurz');

export function druckHtml(daten, opt = {}) {
  const r = (daten.checks && daten.checks[0] && daten.checks[0].report) || {};
  const sprache = (opt.sprache || daten.sprache || r.sprache) === 'en' ? 'en' : 'de';
  return istAdvanced(daten) ? swissDokument(daten, sprache, opt.einschaetzung) : kurzDokument(daten, sprache);
}

/* Kurzreport: jede Seite ist genau ein Blatt, Fußzeile und Seitenzahl stehen im Dokument */
function kurzDokument(daten, sprache) {
  const r = daten.checks[0].report;
  return `<!DOCTYPE html>
<html lang="${sprache}"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com">
<meta name="robots" content="noindex">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(`AICE Business Screening ${r.domain || ''} ${datumKurz(r.erstellt)}`)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;600;700;800;900&family=Instrument+Serif&display=swap">
<style>
@page{size:A4 portrait;margin:0}
html,body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
${SWISS_CSS}
${KURZ_CSS}
@media screen{body{background:#e4e8ee}.sw.sw-druck{margin:0 auto;box-shadow:0 10px 40px rgba(11,24,48,.18)}}
</style></head>
<body>
${kurzHtml(daten, { sprache, druck: true })}
</body></html>`;
}

/* Bericht mit KI-Analyse: Swiss Poster als eigenständiges A4-Dokument (Seite 1 Titelplakat ohne Rand, danach Fußzeile mit Seitenzahl) */
function swissDokument(daten, sprache, einschaetzung) {
  const en = sprache === 'en';
  const t = (de, enText) => (en ? enText : de);
  const r = (daten.checks && daten.checks[0] && daten.checks[0].report) || {};
  const domain = r.domain || r.eingabe || '';
  const beispiel = !!(daten.beispiel || r.art === 'beispiel' || (daten.ki && daten.ki.beispiel));
  const test = !beispiel && !!(daten.ki && daten.ki.testdaten);
  const css = s => String(s).replace(/["\\\n\r]/g, ' ');
  const fuss = (beispiel ? t('Beispielreport / kein Live-Check · ', 'Sample report / not a live check · ') : (test ? t('Lokale Testdaten · ', 'Local test data · ') : '')) +
    'AICE Advanced Business Screening · ' + domain;
  const titel = t(`AICE Advanced Business Screening ${domain} ${datumKurz(r.erstellt)}${beispiel ? ' Beispiel' : ''}`, `AICE Advanced Business Screening ${domain} ${datumKurz(r.erstellt)}${beispiel ? ' sample' : ''}`);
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
${swissHtml(daten, { sprache: en ? 'en' : 'de', druck: true, einschaetzung })}
</body></html>`;
}
