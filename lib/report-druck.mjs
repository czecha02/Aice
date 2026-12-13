import { LAIEN, STATUS_EINFACH } from './laien.mjs';

/* A4-Kundenreport des Website-Checks als druckfertiges HTML (Browser: „Als PDF sichern“).
   Wird auf dem Server aus demselben Snapshot erzeugt, den auch die Webansicht zeigt.
   Alle Texte aus dem Report werden maskiert: Teile stammen aus fremdem HTML. */

const STATUS = {
  ok: ['✓', 'Erfüllt'], fehlt: ['✕', 'Fehlt'], hinweis: ['!', 'Hinweis'],
  nicht_geprueft: ['–', 'Nicht geprüft'], manuell: ['?', 'Manuell prüfen'], na: ['·', 'Nicht anwendbar'],
};

export function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function zeitText(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return esc(iso);
  try {
    return new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(d).replace(',', ',') ;
  } catch (e) {
    return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
  }
}

function datumKurz(iso) {
  const d = new Date(iso);
  return isNaN(d) ? '' : d.toISOString().slice(0, 10);
}

function status(s) {
  const [sym, txt] = STATUS_EINFACH[s] || STATUS[s] || ['·', s || 'Unbekannt'];
  return `<span class="st st-${esc(s)}"><span class="st-sym" aria-hidden="true">${sym}</span>${esc(txt)}</span>`;
}

function zahl(k) {
  return k.geprueft ? `${k.erfuellt} von ${k.geprueft} passen` : 'Nicht gemessen';
}


const BEREICH_NAME = { shop: 'Shop & Entwicklung', werbung: 'Werbung & SEO', ki: 'KI & Automatisierung', analytics: 'Analytics & BI', gestaltung: 'Gestaltung & Inhalte' };
const WIRKUNG_TXT = { hoch: 'Hohe Wirkung', mittel: 'Mittlere Wirkung', niedrig: 'Kleinere Wirkung' };
const wirk = w => `<span class="wk wk-${esc(w)}">${esc(WIRKUNG_TXT[w] || w)}</span>`;

const BEWERTUNG = { gut: 'Gut', ausbaufaehig: 'Ausbaufähig', fehlt: 'Fehlt', unklar: 'Nicht erkennbar' };
const bew = b => `<span class="bew bew-${esc(b)}">${esc(BEWERTUNG[b] || b)}</span>`;
const laie = b => LAIEN[b.id] || [b.titel, '', b.naechster_schritt || ''];
const leiste = k => `<span class="leiste">${(k.punkte || []).map(p => `<i class="l-${esc(p.bewertung)}"></i>`).join('')}</span>`;

/* Ein technischer Prüfpunkt in einfachen Worten, Messdetails klein darunter */
function technikZeile(b) {
  const l = laie(b);
  return `<div class="tz"><p class="tz-kopf"><b>${esc(l[0])}</b> ${status(b.status)}</p>
    ${l[1] ? `<p>${esc(l[1])}</p>` : ''}
    <p class="beleg"><span>Gesehen</span> ${esc(b.beobachtung)}</p>
    ${b.status !== 'ok' && b.status !== 'na' && l[2] ? `<p class="beleg"><span>So gehst du es an</span> ${esc(l[2])}</p>` : ''}
    <p class="tech">Technisch: ${esc(b.titel)} · ${esc(b.beleg || '–')}</p></div>`;
}

function kapitel(nr, titel, inhalt, einleitung) {
  return `<section class="block kap"><p class="kap-nr">${nr}</p><h2>${esc(titel)}</h2>${einleitung ? `<p class="einleitung">${einleitung}</p>` : ''}${inhalt}</section>`;
}

function berichtTeil(r, ki) {
  const sy = ki.synthese || {}, p = ki.profil || {}, sb = ki.sichtbarkeit || { fragen: [] }, v = ki.vergleich || { spalten: [], zeilen: [] };
  const kats = sy.kategorien || [];
  const befundNach = {};
  for (const k of r.kategorien || []) for (const b of k.befunde || []) befundNach[b.id] = b;
  const profilZeilen = [['Unternehmen', p.firma], ['Was du anbietest', p.kurzbeschreibung], ['Zielgruppe', p.zielgruppe], ['Geschäftsmodell', p.geschaeftsmodell], ['Preisniveau', p.preisniveau], ['Was dich abhebt', p.usp]]
    .filter(x => x[1]).map(x => `<tr><th scope="row">${esc(x[0])}</th><td>${esc(x[1])}</td></tr>`).join('');
  const zelle = s => (s === 'fehler' ? '<span class="st st-nicht_geprueft"><span class="st-sym">–</span>Nicht prüfbar</span>' : status(s));
  let n = 1; const nr = () => String(++n).padStart(2, '0');

  const zwei = `<div class="zwei">
      <div><h3>Das läuft gut</h3><ul class="grenzen">${(sy.staerken || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>
      <div><h3>Das bremst dich</h3><ul class="grenzen">${(sy.bremsen || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul></div></div>`;

  const geschaeft = `<table class="eckdaten">${profilZeilen}</table>
    ${(p.angebot || []).length ? `<table class="liste-tab"><thead><tr><th scope="col">Angebot</th><th scope="col">Beschreibung</th><th scope="col">Preis</th></tr></thead><tbody>${p.angebot.map(a => `<tr><td><b>${esc(a.name)}</b></td><td>${esc(a.beschreibung)}</td><td>${esc(a.preis)}</td></tr>`).join('')}</tbody></table>` : ''}`;

  const bereiche = kats.map((k, i) => `
    <div class="ki-bereich${i ? ' neu-bereich' : ''}">
      <h3 class="bereich-titel"><span class="rang">${i + 1}</span>${esc(k.titel)} <span class="zahl">${k.bewertet ? `${esc(k.gut)} von ${esc(k.bewertet)} gut` : ''}</span></h3>
      <p class="stand">${esc(k.stand)}</p>
      ${(k.punkte || []).map(pt => {
        const t = (pt.technik || []).map(id => befundNach[id]).filter(Boolean);
        return `<div class="punkt"><p class="punkt-kopf"><b>${esc(pt.titel)}</b> ${bew(pt.bewertung)}</p>
          ${pt.befund ? `<p>${esc(pt.befund)}</p>` : ''}
          ${pt.verbesserung ? `<p class="besser"><span>So wird es besser</span>${esc(pt.verbesserung)}</p>` : ''}
          ${t.length ? `<div class="technik"><p class="zwischen">Technisch geprüft</p>${t.map(technikZeile).join('')}</div>` : ''}</div>`;
      }).join('')}
      ${(k.ausbau || []).length ? `<p class="zwischen">Was du ausbauen kannst</p>${k.ausbau.map(a => `<div class="ausbau"><p class="ausbau-kopf"><b>${esc(a.titel)}</b> ${wirk(a.wirkung)}</p><p><b>Warum:</b> ${esc(a.warum)}</p><p><b>Erster Schritt:</b> ${esc(a.erster_schritt)}</p></div>`).join('')}` : ''}
    </div>`).join('');

  const fragen = (sb.fragen || []).map(f => `<div class="frage"><p class="frage-kopf">${f.genannt === null ? '<span class="st st-nicht_geprueft"><span class="st-sym">–</span>Nicht getestet</span>' : f.genannt ? `<span class="st st-ok"><span class="st-sym">✓</span>Genannt${f.platz ? ' · Platz ' + esc(f.platz) : ''}</span>` : '<span class="st st-fehlt"><span class="st-sym">✕</span>Nicht genannt</span>'} „${esc(f.frage)}“</p>${(f.stattdessen || []).length ? `<p class="beleg"><span>Stattdessen</span> ${f.stattdessen.map(e => esc(e.name)).join(', ')}</p>` : ''}</div>`).join('');

  const wettbewerb = `${sy.wettbewerb && sy.wettbewerb.einordnung ? `<p>${esc(sy.wettbewerb.einordnung)}</p>` : ''}
    ${v.spalten.length > 1 ? `<table class="vergleich"><thead><tr><th scope="col">Prüfpunkt</th>${v.spalten.map(s => `<th scope="col">${esc(s.eigen ? 'Du' : s.name)}<span class="th-bereich">${esc(s.domain)}</span></th>`).join('')}</tr></thead>
    <tbody>${v.zeilen.map(z => `<tr><td>${esc((LAIEN[z.id] || [z.titel])[0])}</td>${z.werte.map(w => `<td>${zelle(w)}</td>`).join('')}</tr>`).join('')}
    <tr class="summe"><td><b>Passt</b></td>${v.spalten.map(s => `<td>${s.status === 'fehler' ? '–' : `<b>${esc(s.erfuellt)}</b> von ${esc(s.gezaehlt)}`}</td>`).join('')}</tr></tbody></table>` : ''}
    ${(sy.wettbewerb && sy.wettbewerb.punkte || []).length ? `<ul class="grenzen">${sy.wettbewerb.punkte.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}`;

  const strategie = `${sy.geschaeftsmodell && sy.geschaeftsmodell.einordnung ? `<p>${esc(sy.geschaeftsmodell.einordnung)}</p>` : ''}
    ${(sy.geschaeftsmodell && sy.geschaeftsmodell.hebel || []).length ? `<ul class="grenzen">${sy.geschaeftsmodell.hebel.map(h => `<li><b>${esc(h.titel)}:</b> ${esc(h.text)}</li>`).join('')}</ul>` : ''}
    ${(sy.strategien || []).map((s, i) => `<div class="ausbau strat"><p class="ausbau-kopf"><b><span class="strat-nr">${String(i + 1).padStart(2, '0')}</span>${esc(s.titel)}</b></p><p>${esc(s.idee)}</p><p><b>Warum:</b> ${esc(s.warum)}</p><p><b>Erster Schritt:</b> ${esc(s.erster_schritt)}</p></div>`).join('')}`;

  const schritte = (sy.naechste_schritte || []).map((s, i) => `<article class="prio"><h3><span class="rang">${i + 1}</span>${esc(s.titel)}</h3><p class="meta">${wirk(s.wirkung)} <span class="trenn">·</span> ${esc(BEREICH_NAME[s.bereich] || '')}</p><p>${esc(s.text)}</p></article>`).join('');

  return kapitel('01', 'Überblick', zwei) +
    kapitel(nr(), 'Dein Geschäft auf einen Blick', geschaeft) +
    '<div class="neue-seite"></div>' +
    kapitel(nr(), 'Deine 5 Bereiche im Detail', bereiche, 'Jeder Bereich wird an denselben festen Prüfpunkten gemessen: was wir gesehen haben, wie es besser wird und, wo vorhanden, die technischen Messungen in einfachen Worten.') +
    '<div class="neue-seite"></div>' +
    kapitel(nr(), 'Was KI-Assistenten deinen Kunden antworten', fragen, `${esc(sb.getestet)} typische Kundenfragen gingen an eine KI mit Websuche, ohne Hinweis auf deine Seite. Genannt in <b>${esc(sb.genannt)} von ${esc(sb.getestet)}</b> Antworten. Gezählt im Code, nicht geschätzt.`) +
    kapitel(nr(), 'Du im Vergleich', wettbewerb) +
    kapitel(nr(), 'Geschäftsmodell und neue Strategien', strategie) +
    kapitel(nr(), 'Deine nächsten Schritte', schritte) +
    ((ki.quellen || []).length ? `<section class="block"><h3>Quellen der Recherche</h3><ul class="grenzen quellen">${ki.quellen.map(q => `<li>${esc(q.titel)}<br><span class="url">${esc(q.url)}</span></li>`).join('')}</ul></section>` : '');
}

export function druckHtml(daten, opt = {}) {
  const r = daten.checks[0].report;
  const beispiel = !!(daten.beispiel || r.art === 'beispiel');
  const origin = opt.origin || '';
  const domain = r.domain || r.eingabe || '';
  const teil = r.status === 'teilreport';
  const marke = beispiel ? 'Beispielreport / kein Live-Check' : (teil ? 'Teilreport' : 'Website-Check');
  const umfang = 'Eine Seite (die eingegebene Adresse nach Weiterleitungen) und robots.txt desselben Hosts. Kein Crawling, keine Skriptausführung.';
  const kats = r.kategorien || [];
  const prios = r.prioritaeten || [];
  const ki = daten.ki && daten.ki.synthese && Array.isArray(daten.ki.synthese.kategorien) && daten.ki.synthese.kategorien[0] && daten.ki.synthese.kategorien[0].punkte ? daten.ki : null;
  const kiMarke = !ki ? '' : (ki.beispiel || beispiel ? 'Beispiel · erfundene Daten' : (ki.testdaten ? 'Lokale Testdaten · keine echte KI-Analyse' : `Erstellt mit KI (${ki.anbieter || 'Claude'}) und Websuche · Einschätzung, bitte prüfen`));

  const kopfzeile = `<div class="kopf"><img src="${esc(origin)}/assets/neu/img/wortmarke-weiss-gross.png" alt="AICE"><span>${esc(marke)} · ${esc(domain)}</span></div>`;

  const titelseite = `
  <section class="titel">
    <img class="titel-marke" src="${esc(origin)}/assets/neu/img/wortmarke-navy.png" alt="AICE">
    ${beispiel ? '<p class="demo-band">Beispielreport / kein Live-Check · erfundene Beispieldaten</p>' : ''}
    <p class="ueber">AICE Website-Report${teil ? ' · Teilreport' : ''}</p>
    <h1>${esc(domain)}</h1>
    <table class="eckdaten">
      <tr><th scope="row">Geprüfte Endadresse</th><td class="url">${esc(r.final_url || '–')}</td></tr>
      <tr><th scope="row">Eingegeben</th><td class="url">${esc(r.eingabe || '–')}</td></tr>
      <tr><th scope="row">Prüfzeitpunkt</th><td>${zeitText(r.erstellt)}</td></tr>
      <tr><th scope="row">Grundlage</th><td>${ki ? 'Technischer Check der Seite, Recherche im Web, Kundenfragen-Test, Wettbewerbsvergleich' : esc(umfang)}</td></tr>
      <tr><th scope="row">Status</th><td>${teil ? 'Teilreport: nicht alle Punkte konnten geprüft werden' : 'Vollständig für den Prüfumfang'}</td></tr>
      <tr><th scope="row">Report-ID</th><td class="mono">${esc(r.id)}</td></tr>
    </table>
    ${ki ? `${beispiel ? '' : `<p class="ki-marke">${esc(kiMarke)}</p>`}<p class="ki-titel">${esc(ki.synthese.titel)}</p><div class="kurz"><p>${esc(ki.synthese.kurzbefund)}</p></div>
    <table class="uebersicht">
      <thead><tr><th scope="col">Bereich</th><th scope="col">Prüfpunkte</th><th scope="col" class="r">Gut bewertet</th></tr></thead>
      <tbody>${(ki.synthese.kategorien || []).map(k => `<tr><td>${esc(k.titel)}</td><td>${leiste(k)}</td><td class="r">${k.bewertet ? `${esc(k.gut)} von ${esc(k.bewertet)}` : '–'}</td></tr>`).join('')}</tbody>
    </table>
    <p class="fein legende"><i class="l-gut"></i>Gut <i class="l-ausbaufaehig"></i>Ausbaufähig <i class="l-fehlt"></i>Fehlt <i class="l-unklar"></i>Nicht erkennbar · Bewertungen durch KI, bitte prüfen.</p>`
    : `<div class="kurz"><p class="kurz-titel">Kurzbefund</p><p>${esc(r.kurzbefund)}</p></div>
    <table class="uebersicht">
      <thead><tr><th scope="col">Prüfbereich</th><th scope="col" class="r">Ergebnis</th></tr></thead>
      <tbody>${kats.map(k => `<tr><td>${esc(k.titel)}</td><td class="r">${esc(zahl(k))}</td></tr>`).join('')}</tbody>
    </table>
    <p class="fein">Gezählt werden nur Punkte mit Ergebnis „Passt“, „Fehlt“ oder „Verbesserbar“. Keine Punktzahl, keine Aussage über Rankings.</p>`}
  </section>`;

  const prioTeil = prios.length ? `
  <section class="block">
    <h2>Das solltest du zuerst angehen</h2>
    <p class="einleitung">Belegte Punkte aus dieser Prüfung, sortiert nach Dringlichkeit.</p>
    ${prios.map(p => `
    <article class="prio">
      <h3><span class="rang">${esc(p.rang)}</span>${esc((LAIEN[p.id] || [p.titel])[0])}</h3>
      <p class="meta">${status(p.status)} <span class="trenn">·</span> ${esc(p.kategorie)}</p>
      <p>${esc((LAIEN[p.id] || [0, p.grund])[1] || p.grund)}</p>
      <p><b>So gehst du es an:</b> ${esc((LAIEN[p.id] || [0, 0, p.naechster_schritt])[2] || p.naechster_schritt)}</p>
    </article>`).join('')}
  </section>` : `
  <section class="block"><h2>Das solltest du zuerst angehen</h2><p>Keine der geprüften Grundlagen fehlt. Es gibt keine belegte Maßnahme aus diesem Check.</p></section>`;

  const befundTeil = kats.map(k => `
  <section class="block bereich">
    <h2>${esc(k.titel)} <span class="zahl">${esc(zahl(k))}</span></h2>
    <table class="befunde">
      <thead><tr><th scope="col" class="c-punkt">Prüfpunkt <span class="th-bereich">${esc(k.titel)}</span></th><th scope="col" class="c-status">Status</th><th scope="col">Beobachtung und Beleg</th></tr></thead>
      <tbody>${(k.befunde || []).map(b => `
        <tr>
          <td class="c-punkt"><b>${esc(laie(b)[0])}</b></td>
          <td class="c-status">${status(b.status)}</td>
          <td>${laie(b)[1] ? `<p>${esc(laie(b)[1])}</p>` : ''}<p class="beleg"><span>Gesehen</span> ${esc(b.beobachtung)}</p>
            <p class="beleg"><span>Messwert</span> ${esc(b.beleg || '–')}</p>
            <p class="beleg"><span>Fundstelle</span> ${esc(b.quelle || '–')}</p>
            ${b.status !== 'ok' && b.naechster_schritt ? `<p class="beleg"><span>Nächster Schritt</span> ${esc(b.naechster_schritt)}</p>` : ''}
          </td>
        </tr>`).join('')}
      </tbody>
    </table>
  </section>`).join('');

  const ketten = (r.weiterleitungen || []).map(w => `<li><span class="mono">HTTP ${esc(w.status)}</span> <span class="url">${esc(w.von)}</span> → <span class="url">${esc(w.nach)}</span></li>`).join('');
  const rob = r.robots || {};
  const methodeTeil = `
  <section class="block">
    <h2>So ist dieser Report entstanden</h2>
    ${ki ? '<p>Eine KI hat dein Angebot und deine Wettbewerber im Web recherchiert, typische Kundenfragen an eine KI mit Websuche gestellt und alles entlang derselben festen Prüfpunkte in fünf Bereichen bewertet. Die Bewertungen sind Einschätzungen, keine Garantie. Bitte prüfe sie, bevor du danach handelst.</p>' : ''}
    <h3>Technischer Check</h3>
    <p>${esc(r.methode)}</p>
    <table class="eckdaten klein">
      <tr><th scope="row">HTTP-Status</th><td>${esc(r.http_status == null ? '–' : r.http_status)}</td></tr>
      <tr><th scope="row">Gelesene Größe</th><td>${esc(r.bytes ? Math.round(r.bytes / 1024) + ' KB' : '–')}</td></tr>
      <tr><th scope="row">robots.txt</th><td><span class="url">${esc(rob.url || '–')}</span><br>${esc(rob.geprueft ? (rob.beleg || 'gelesen') : (rob.grund || 'nicht gelesen'))}</td></tr>
      <tr><th scope="row">Weiterleitungen</th><td>${ketten ? `<ul class="kette">${ketten}</ul>` : 'Keine'}</td></tr>
    </table>
    <h3>Nicht gemessen</h3>
    <ul class="grenzen">${(r.nicht_gemessen || []).map(n => `<li><b>${esc(n.titel)}:</b> ${esc(n.grund)}</li>`).join('')}</ul>
    <p class="fein">Dieser Report beschreibt nur, was im ausgelieferten HTML und in robots.txt zum Prüfzeitpunkt gefunden wurde. „Fehlt“ heißt: nach erfolgreichem Abruf nicht gefunden. „Nicht geprüft“ heißt: keine Aussage möglich.</p>
  </section>`;

  const titel = `AICE Website-Report ${domain} ${datumKurz(r.erstellt)}${beispiel ? ' Beispiel' : ''}`;

  return `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src ${esc(origin) || "'self'"} data:; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com">
<meta name="robots" content="noindex">
<title>${esc(titel)}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif&display=swap">
<style>
@page{size:A4 portrait;margin:0 0 15mm 0;
  @bottom-left{content:"${beispiel ? 'Beispielreport / kein Live-Check · ' : ''}AICE Website-Report · ${esc(domain).replace(/"/g, '')}";font:8.5pt/1 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#5b6577;padding-left:18mm}
  @bottom-right{content:"Seite " counter(page) " von " counter(pages);font:8.5pt/1 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#5b6577;padding-right:18mm}}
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
.ki-marke{margin:3mm 0 0;font:600 8pt/1.3 ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:.05em;color:#5b6577}
.ki-titel{font-size:24pt;margin:2mm 0 0}
.ki .kurz{margin:4mm 0 5mm}
.liste-tab{margin-top:4mm}.liste-tab th,.vergleich th{text-align:left;font-weight:600;font-size:9pt;color:#fff;background:#0f2a52;padding:2mm 3mm}
.liste-tab thead,.vergleich thead{display:table-header-group}
.liste-tab td,.vergleich td{padding:2mm 3mm;border-bottom:.5pt solid #d9deea;vertical-align:top;font-size:9.5pt}
.liste-tab tr,.vergleich tr{break-inside:avoid;page-break-inside:avoid}
.vergleich .st{font-size:8.5pt}
.vergleich .summe td{border-top:1.2pt solid #0f2a52;border-bottom:0}
.frage{break-inside:avoid;page-break-inside:avoid;border-top:.5pt solid #d9deea;padding:2.5mm 0 1.5mm}
.frage-kopf{font-weight:600;color:#0f2a52;margin-bottom:1mm}
.zwei{display:flex;gap:6mm;break-inside:avoid;page-break-inside:avoid}.zwei>div{flex:1;background:#f3f5fb;padding:3mm 4mm}.zwei h3{margin-top:0}
.ki-bereich{margin-bottom:6mm}
.ki-bereich h3{display:flex;gap:3mm;align-items:baseline}
.ausbau{break-inside:avoid;page-break-inside:avoid;border-top:.5pt solid #d9deea;padding:3mm 0 2mm;margin:0}
.ausbau p{margin:0 0 1mm}
.ausbau-kopf{display:flex;justify-content:space-between;gap:3mm;color:#0f2a52}
.wk{font-size:8pt;font-weight:600;padding:.6mm 2mm;border:.8pt solid #0f2a52;border-radius:3mm;white-space:nowrap;color:#0f2a52}
.wk-hoch{background:#c6ff3a;border-color:#c6ff3a}
.wk-niedrig{color:#5b6577;border-color:#9aa5bb}
.quellen li{font-size:9pt}
.neue-seite{break-after:page;page-break-after:always;height:0}
.kap-nr{margin:0 0 1mm;font:600 8.5pt/1 ui-monospace,Menlo,monospace;letter-spacing:.06em;color:#5b6577}
.ki-titel{font-family:"Instrument Serif",Georgia,serif;font-size:20pt;line-height:1.15;color:#0f2a52;margin:4mm 0 0}
.leiste{display:inline-flex;gap:1.2mm}
.leiste i,.legende i{display:inline-block;width:9mm;height:2.2mm;border-radius:.5mm;background:#d5dbe6}
.legende i{width:4mm;margin:0 1mm 0 2.5mm;vertical-align:0}
.l-gut{background:#1f7a4d!important}.l-ausbaufaehig{background:#d99a1e!important}.l-fehlt{background:#b42318!important}.l-unklar{background:#d5dbe6!important}
.bereich-titel{display:flex;align-items:baseline;gap:3mm;font-size:15pt;border-top:1.2pt solid #0f2a52;padding-top:3mm}
.bereich-titel .zahl{margin-left:auto;font:600 9pt/1 -apple-system,"Segoe UI",Helvetica,Arial,sans-serif;color:#3b4a66}
.stand{font-size:11pt;margin:1mm 0 3mm}
.punkt{break-inside:avoid;page-break-inside:avoid;border-top:.5pt solid #d9deea;padding:3mm 0 2mm}
.punkt p{margin:0 0 1.2mm}
.punkt-kopf{display:flex;justify-content:space-between;gap:3mm;color:#0f2a52}
.bew{font:600 8pt/1.3 ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:.04em;color:#3b4a66;white-space:nowrap}
.bew::before{content:"";display:inline-block;width:2.2mm;height:2.2mm;border-radius:.4mm;margin-right:1.5mm;background:#d5dbe6}
.bew-gut::before{background:#1f7a4d}.bew-ausbaufaehig::before{background:#d99a1e}.bew-fehlt::before{background:#b42318}
.besser{border-left:1.5pt solid #c6ff3a;padding-left:3mm}
.besser span{display:block;font:600 7.5pt/1.3 ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:.05em;color:#5b6577}
.zwischen{font:600 7.5pt/1.3 ui-monospace,Menlo,monospace;text-transform:uppercase;letter-spacing:.05em;color:#5b6577;margin:3mm 0 1mm}
.technik{margin-left:3mm}
.tz{border-top:.5pt dotted #d9deea;padding:1.8mm 0 1mm;font-size:9.5pt}
.tz-kopf{display:flex;justify-content:space-between;gap:3mm}
.tech{font-size:7.5pt;color:#7b8598;overflow-wrap:anywhere}
.strat-nr{font:600 8.5pt ui-monospace,Menlo,monospace;color:#5b6577;margin-right:3mm}
.zwei>div{background:none!important;border-top:1.2pt solid #0f2a52;padding:2mm 0 0!important}

</style></head>
<body>
${kopfzeile}
<table class="rahmen"><thead><tr><td></td></tr></thead><tbody><tr><td>
${titelseite}
${ki ? berichtTeil(r, ki) + '<div class="neue-seite"></div>' + methodeTeil : `${prioTeil}
<h2 class="abschnitt" style="margin-top:2mm">Alle Prüfpunkte</h2>
${befundTeil}
${methodeTeil}`}
</td></tr></tbody></table>
</body></html>`;
}
