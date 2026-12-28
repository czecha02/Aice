import { admin } from '../../lib/intern-login.mjs';
import { archivAktiv, ARCHIV_KEY } from '../../lib/check-archive.mjs';
import { listeBestellungen } from '../../lib/bestellung.mjs';
import { messungAktiv, kostenUsd, kostenEur, tarifeLesen, kursUsdJeEur, eingabeHost, EZB_KURS, TARIFE_QUELLEN } from '../../lib/check-usage.mjs';

const esc = (v) => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const headers = {
  'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'private, no-store',
  'X-Robots-Tag':'noindex, nofollow', 'X-Content-Type-Options':'nosniff',
  'Referrer-Policy':'no-referrer', 'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};

const fmtTime=new Intl.DateTimeFormat('de-AT',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Vienna'});
const ints=new Intl.NumberFormat('de-AT');
const usd=new Intl.NumberFormat('de-AT',{style:'currency',currency:'USD',minimumFractionDigits:3,maximumFractionDigits:6});
const eur=new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR',minimumFractionDigits:2,maximumFractionDigits:3});

const archivLink = (key) => {
  if (!ARCHIV_KEY.test(key||'')) return '';
  const ext=key.split(':').at(-1);
  return `<a href="?datei=${encodeURIComponent(key)}">${ext.toUpperCase()} herunterladen</a>`;
};

function archivZeile(entry) {
  const v=entry.metadata;
  if (!ARCHIV_KEY.test(entry.name||'') || !Number.isFinite(Date.parse(v?.zeit))) return '';
  return `<tr><td>${esc(fmtTime.format(new Date(v.zeit)))}<small>${esc(v.id)}</small></td><td>${esc(v.host||'k. A.')}</td><td>${v.typ==='deep_dive'?'Advanced':v.typ==='kurz'?'Screening':'Technik-Check'}</td><td>${archivLink(entry.name)}</td></tr>`;
}

const BESTELL_STATUS={neu:'Neu',in_arbeit:'In Arbeit',freigabe:'Wartet auf Freigabe',versendet:'Versendet',manuell:'Handgriff nötig'};
function bestellZeile(o) {
  const betrag=Number.isFinite(o.betrag) ? `${(o.betrag/100).toFixed(2).replace('.',',')} ${String(o.waehrung||'').toUpperCase()}` : 'k. A.';
  const schritt=o.status==='in_arbeit' ? ` (${o.schritt})` : '';
  const pruefen=`<a href="/intern/bestellung?id=${encodeURIComponent(o.id)}">${o.status==='freigabe'?'Prüfen und freigeben':'Ansehen'}</a>`;
  return `<tr><td>${Number.isFinite(Date.parse(o.erstellt))?esc(fmtTime.format(new Date(o.erstellt))):'k. A.'}</td><td>${esc(o.domain||'fehlt')}<small>${esc(o.mail)}</small></td><td><b>${esc((BESTELL_STATUS[o.status]||o.status)+schritt)}</b>${o.fehler?`<small>${esc(o.fehler)}</small>`:''}</td><td>${esc(betrag)}</td><td><small style="overflow-wrap:anywhere">${esc(o.id)}</small></td><td>${[pruefen,archivLink(o.archiv)].filter(Boolean).join('<br>')}</td></tr>`;
}

function historischZeile(entry) {
  const v=entry.metadata;
  if (!['bericht_mail','freischaltung_mail'].includes(v?.art) || !Number.isFinite(Date.parse(v.zeit))) return '';
  return `<tr><td>${esc(fmtTime.format(new Date(v.zeit)))}</td><td>${esc(v.host)}</td><td>${v.art==='bericht_mail'?'Report-fertig-Mail':'Freischaltungs-Mail'}</td><td>Nicht erfasst</td></tr>`;
}

// The Cloudflare console supports plain values without KV metadata.
function historieImport(raw) {
  if (typeof raw !== 'string' || raw.length > 30_000) return [];
  let rows;
  try { rows=JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(rows) || rows.length > 100) return [];
  return rows.filter(e=>/^history:\d{13}:[a-f0-9]{24}$/.test(e?.key||'') &&
    typeof e.metadata?.host === 'string' && eingabeHost(e.metadata.host) === e.metadata.host && e.metadata.host)
    .map(e=>({name:e.key,metadata:e.metadata}));
}

function zeile(row,rates,kurs) {
  const check=row.events.find(x=>x.art==='check');
  const ki=row.events.filter(x=>x.art==='ki');
  const print=row.events.filter(x=>x.art==='druck');
  const mails=row.events.filter(x=>x.art==='mail').sort((a,b)=>b.beobachtet.localeCompare(a.beobachtet));
  const m=mails[0];
  const measured=ki.flatMap(x=>x.modelle||[]);
  const input=measured.reduce((a,x)=>a+x.input,0), cached=measured.reduce((a,x)=>a+x.cached,0), output=measured.reduce((a,x)=>a+x.output,0);
  const searches=measured.reduce((a,x)=>a+x.searches,0);
  const complete=ki.some(x=>x.status==='fertig');
  const cachedRun=ki.some(x=>x.status==='cache');
  const ratesFor=measured.map(x=>kostenUsd(x,rates));
  const hasGaps=ki.some(x=>x.fehlend>0 || x.status==='abgebrochen') || (measured.length>0 && !complete);
  const usdSum=measured.length && !ratesFor.includes(null) ? ratesFor.reduce((a,b)=>a+b,0) : null;
  const estimate=usdSum!==null ? `${eur.format(usdSum/kurs)} (${usd.format(usdSum)})` : null;
  const price=estimate ? `${hasGaps?'Teilsumme':'Schätzung'} ${estimate}` : measured.length ? 'kein vollständiger Tarif hinterlegt' : cachedRun ? '0 € zusätzliche KI-Kosten (Cache)' : ki.length ? 'nicht messbar' : 'kein KI-Aufruf erfasst';
  let attachment=(m?.status==='angenommen') ? `${m.format.toUpperCase()} an Resend übergeben` : m ? 'Versand fehlgeschlagen' : 'kein Mailanhang erfasst';
  if (m?.renderMs !== null && m?.renderMs !== undefined) attachment += ` · Render-Anfrage ${ints.format(m.renderMs)} ms`;
  const mode=complete || cachedRun || print.some(x=>x.status==='deep_dive') ? 'KI-Report' : ki.length ? 'KI gestartet' : check?.status==='teilreport' ? 'Teilreport' : check?.status==='fehler' ? 'Check fehlgeschlagen' : 'Technik-Check';
  const tokens=measured.length ? `${ints.format(input)} Input · ${ints.format(cached)} Cache-Input · ${ints.format(output)} Output · ${ints.format(searches)} Suchaufrufe erfasst` : 'Keine Tokens erfasst';
  const ausgaben=row.events.map(e=>e.archiv).filter(Boolean);
  const links=[...new Set(ausgaben.filter(x=>x.status==='gespeichert').map(x=>x.key))].map(archivLink).filter(Boolean).join(' · ');
  const fehler=ausgaben.some(x=>!['gespeichert','aus'].includes(x.status));
  const html=`<tr><td>${esc(fmtTime.format(new Date(row.zeit)))}<small>${esc(row.id)}</small></td><td>${esc(check?.host||'k. A.')}</td><td>${esc(mode)}<small>${cachedRun?'Cache-Treffer':complete?'Neu berechnet':''}${print.length?` · ${print.length} Druckansicht(en)`:''}</small></td><td>${esc(tokens)}<small>${esc(price)}</small></td><td>${esc(attachment)}<small>${esc(m?.filename||'')}</small>${links?`<small>${links}</small>`:''}${fehler?'<small>Mindestens eine Datei konnte nicht archiviert werden.</small>':''}</td></tr>`;
  return {html,usd:usdSum,teilsumme:usdSum!==null&&hasGaps};
}

export async function onRequestGet({request,env}) {
  if (!messungAktiv(env)) return new Response('Nicht gefunden',{status:404,headers});
  if (!await admin(request,env.CHECK_USAGE_ADMIN_SECRET)) {
    return new Response('Anmeldung erforderlich',{status:401,headers:{...headers,'WWW-Authenticate':'Basic realm="AICE Website-Check", charset="UTF-8"'}});
  }
  const query=new URL(request.url).searchParams;
  const kv=env.CHECK_USAGE_KV;
  if (query.has('datei')) {
    const key=query.get('datei');
    if (!archivAktiv(env) || !ARCHIV_KEY.test(key)) return new Response('Nicht gefunden',{status:404,headers});
    let file;
    try { file=await env.CHECK_ARCHIVE_KV.getWithMetadata(key,{type:'stream'}); } catch { return new Response('Abruf nicht verfügbar',{status:503,headers}); }
    if (!file.value) return new Response('Datei nicht gefunden',{status:404,headers});
    const [, , id, typ, ext]=key.split(':');
    return new Response(file.value,{headers:{...headers,'Content-Type':'application/octet-stream',
      'Content-Disposition':`attachment; filename="AICE-Report-${id}-${typ}.${ext}"`,
      'Content-Security-Policy':"sandbox; default-src 'none'; frame-ancestors 'none'"}});
  }
  let data, archiv, historisch, uiImport, bestellungen;
  const cursor=query.get('archiv')||'';
  try {
    [data,archiv,historisch,uiImport,bestellungen]=await Promise.all([
      kv.list({prefix:'check:',limit:250}),
      archivAktiv(env) ? env.CHECK_ARCHIVE_KV.list({prefix:'archive:',limit:60,...(cursor&&cursor.length<2500?{cursor}:{})}) : {keys:[]},
      kv.list({prefix:'history:',limit:100}),
      kv.get('import:formsubmit:v1'),
      listeBestellungen(env),
    ]);
  } catch { return new Response('Dashboard-Daten gerade nicht verfügbar',{status:503,headers}); }
  const rows=new Map();
  for (const key of data.keys) {
    const e=key.metadata;
    if (!/^[0-9a-f]{12}$/.test(e?.id||'') || !Number.isFinite(Date.parse(e.zeit))) continue;
    if (!rows.has(e.id)) rows.set(e.id,{id:e.id,zeit:e.zeit,events:[]});
    rows.get(e.id).events.push(e);
  }
  const rates=tarifeLesen(env), kurs=kursUsdJeEur(env);
  const gezaehlt=[...rows.values()].filter(x=>x.events.some(e=>e.art==='check')).sort((a,b)=>b.zeit.localeCompare(a.zeit)).map(x=>zeile(x,rates,kurs));
  const body=gezaehlt.map(z=>z.html).join('');
  const mitPreis=gezaehlt.filter(z=>z.usd!==null);
  const summeUsd=mitPreis.reduce((a,z)=>a+z.usd,0);
  const summe=`Summe aus ${ints.format(mitPreis.length)} von ${ints.format(gezaehlt.length)} Checks: <b>${eur.format(summeUsd/kurs)}</b> (${usd.format(summeUsd)})${mitPreis.some(z=>z.teilsumme)?', teils unvollständig':''}`;
  const historie=new Map(historieImport(uiImport).map(e=>[e.name,e]));
  for (const e of historisch.keys) if (e.metadata) historie.set(e.name,e);
  const historischHtml=[...historie.values()].sort((a,b)=>String(b.metadata?.zeit).localeCompare(String(a.metadata?.zeit))).map(historischZeile).join('');
  const bestellHtml=bestellungen.reverse().slice(0,100).map(bestellZeile).join('');
  const archivHtml=archiv.keys.map(archivZeile).join('');
  const weiter=archiv.list_complete===false && archiv.cursor ? `<p><a href="?archiv=${encodeURIComponent(archiv.cursor)}#archiv">Ältere Archivdateien</a> · <a href="?#archiv">Neueste</a></p>` : '';
  return new Response(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>AICE Website-Check · Nutzung</title><style>
    *{box-sizing:border-box}body{font:16px system-ui,sans-serif;margin:0;background:#f5f7fb;color:#16253a}main{max-width:1250px;margin:auto;padding:32px 20px 48px}h2{margin:33px 0 8px;font-size:23px}a{color:#174eac;font-weight:600}h1{margin:0 0 8px;font-size:clamp(23px,4vw,34px)}p{max-width:80ch;color:#334965;margin:8px 0 20px;line-height:1.55}.table{overflow-x:auto;background:white;border:1px solid #d4dfef;border-radius:14px}table{border-collapse:collapse;width:100%;min-width:790px;text-align:left;font-size:14px}th,td{padding:13px 15px;vertical-align:top}thead{background:#e6eefb}tr+tr{border-top:1px solid #e4e9f2}small{display:block;color:#415873;margin-top:4px}footer{margin-top:18px}
  </style><main><h1>Website-Check · Nutzung</h1><p><a href="/intern/advanced">Advanced Screening erstellen</a></p><section id="bestellungen"><h2>Bezahlte Screenings</h2><p>Die neuesten 100 Bestellungen über Stripe. Ein Report geht erst nach deiner Freigabe an die Kundschaft.</p>
  <div class="table"><table><thead><tr><th>Datum</th><th>Domain</th><th>Status</th><th>Betrag</th><th>Stripe-Session</th><th>Report</th></tr></thead><tbody>${bestellHtml||'<tr><td colspan="6">Noch keine Bestellungen.</td></tr>'}</tbody></table></div></section>
  <h2>Website-Checks</h2><p>Jüngste erfasste Checks, Uhrzeit Wien. Verbrauchseinträge laufen nach 14 Tagen aus. Das private Dateiarchiv ist getrennt.</p><div class="table"><table><thead><tr><th>Zeit / Report-ID</th><th>Eingegebene Domain</th><th>Report</th><th>KI-Verbrauch / Kosten</th><th>Mailanhang / Rendering</th></tr></thead><tbody>${body||'<tr><td colspan="5">Noch keine Checks erfasst.</td></tr>'}</tbody>${mitPreis.length?`<tfoot><tr><td colspan="5">${summe}</td></tr></tfoot>`:''}</table></div>
  <section id="archiv"><h2>Privates Dateiarchiv</h2><p>Erzeugte Reportdateien ohne automatisches Ablaufdatum. Nur für den angemeldeten Zugriff.</p>
  <div class="table"><table><thead><tr><th>Zeit / Report-ID</th><th>Domain</th><th>Report</th><th>Datei</th></tr></thead><tbody>${archivHtml||'<tr><td colspan="4">Keine Dateien auf dieser Seite.</td></tr>'}</tbody></table></div>${weiter}</section>
  <section><h2>Historische Mailereignisse</h2><p>Vor Beginn der Messung aus FormSubmit. Zeit = Maileingang, nicht Prüfungsbeginn. Freischaltungs- und Report-Mails können zum selben Check gehören. Keine ursprünglichen Dateien oder Tokenwerte.</p>
  <div class="table"><table><thead><tr><th>Maileingang</th><th>Domain</th><th>Ereignis</th><th>Kosten</th></tr></thead><tbody>${historischHtml||'<tr><td colspan="4">Keine historischen Ereignisse importiert.</td></tr>'}</tbody></table></div></section><footer><p>Nur die neuesten 250 Messereignisse. Kosten sind Schätzungen aus erfassten Provider-Antworten; abgebrochene Anfragen können unvollständig sein. Umrechnung mit 1 EUR = ${kurs.toFixed(4)} USD (EZB-Referenzkurs ${EZB_KURS.stand}), überschreibbar mit CHECK_USAGE_USD_PER_EUR. Tarife: ${TARIFE_QUELLEN.map(q=>`${q.anbieter} (${q.stand})`).join(', ')}. Renderzeit ist keine Kostenabrechnung. „An Resend übergeben“ bestätigt keine Zustellung; eine Druckansicht bestätigt keinen Download.</p></footer></main></html>`,{headers});
}

export function onRequest() { return new Response(null,{status:405,headers:{...headers,Allow:'GET'}}); }
