/* /intern/bestellung?id=<Stripe-Session>: bezahltes Screening prüfen und an die Kundschaft freigeben.
   GET zeigt die Bestellung, ?datei=1 lädt den Entwurf, POST verschickt. Anmeldung wie bei den anderen internen Seiten. */
import { antwortListe } from '../../lib/fragen.mjs';
import { admin } from '../../lib/intern-login.mjs';
import { ladeBestellung, ladeEntwurf, gibFrei, maskiereMail, orderKv } from '../../lib/bestellung.mjs';

const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const headers = {
  'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store',
  // same-origin statt no-referrer: sonst schickt der Browser beim Absenden „Origin: null“ und die Herkunftsprüfung greift nicht
  'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
};
const zeit = v => (v ? new Intl.DateTimeFormat('de-AT', { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Vienna' }).format(new Date(v)) : 'k. A.');
const STATUS = { neu: 'Neu', in_arbeit: 'In Arbeit', freigabe: 'Wartet auf deine Freigabe', versendet: 'Versendet', manuell: 'Braucht einen Handgriff' };

async function gesperrt(request, env) {
  if (!env.CHECK_USAGE_ADMIN_SECRET || !orderKv(env)) return new Response('Nicht gefunden', { status: 404, headers });
  if (!await admin(request, env.CHECK_USAGE_ADMIN_SECRET)) return new Response('Anmeldung erforderlich', { status: 401, headers: { ...headers, 'WWW-Authenticate': 'Basic realm="AICE Website-Check", charset="UTF-8"' } });
  return null;
}

function seite(inhalt, status = 200) {
  return new Response(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bestellung prüfen</title>
<style>*{box-sizing:border-box}body{font:17px/1.55 system-ui,sans-serif;margin:0;background:#f5f7fb;color:#16253a}main{max-width:680px;margin:auto;padding:48px 20px}h1{font-size:30px;line-height:1.15;overflow-wrap:anywhere}dl{display:grid;grid-template-columns:auto 1fr;gap:6px 20px;margin:20px 0}dt{color:#415873}dd{margin:0;overflow-wrap:anywhere}a{color:#174eac;font-weight:600}.k,button{display:inline-block;padding:14px 20px;border:0;background:#0b1830;color:#fff;font:700 17px system-ui,sans-serif;text-decoration:none;cursor:pointer}.k{background:#fff;color:#0b1830;box-shadow:inset 0 0 0 2px #0b1830}textarea{width:100%;min-height:130px;padding:12px;border:1px solid #9fb0c8;font:16px/1.5 system-ui,sans-serif}label{display:block;margin:18px 0}label.h{display:flex;gap:10px;align-items:flex-start}label.h input{width:20px;height:20px;flex:none;margin:3px 0 0}small{color:#415873}.f{padding:12px 16px;background:#fde8e4;color:#7a1c0c}.ok{padding:12px 16px;background:#d6f5ea;color:#0b4634}</style>
<main>${inhalt}<p><a href="/intern/check-usage#bestellungen">Zur Übersicht</a></p></main></html>`, { status, headers });
}

function ansicht(o, hinweis = '') {
  const daten = `<dl><dt>Status</dt><dd><b>${esc(STATUS[o.status] || o.status)}</b></dd><dt>Bestellt</dt><dd>${esc(zeit(o.erstellt))}</dd><dt>Kundschaft</dt><dd>${esc(maskiereMail(o.email) || 'keine Adresse')}</dd>
<dt>Betrag</dt><dd>${esc(((o.betrag || 0) / 100).toFixed(2).replace('.', ','))} ${esc(String(o.waehrung).toUpperCase())}</dd><dt>Zustimmung</dt><dd>${o.zustimmung ? esc(zeit(o.zustimmung)) + ' <small>(Häkchen im Bestellformular)</small>' : 'nicht erfasst'}</dd>${antwortListe(o.antworten, 'de').map(x => `<dt>${esc(x.thema)}</dt><dd>${esc(x.antwort)}</dd>`).join('')}${o.texte_fehlen ? '<dt>Hinweis</dt><dd>Selbst geschriebene Antworten wurden nicht gefunden</dd>' : ''}<dt>Stripe</dt><dd><small>${esc(o.id)}</small></dd></dl>`;
  const form = o.status !== 'freigabe' ? '' : `<p><a class="k" href="?id=${esc(o.id)}&amp;datei=1">Report herunterladen und prüfen</a></p>
<form method="post" action="/intern/bestellung?id=${esc(o.id)}">
<label>Persönliche Einschätzung <small>(erscheint im Report auf der Seite mit den 3 Maßnahmen, höchstens 1500 Zeichen)</small><textarea name="einschaetzung" maxlength="1500"></textarea></label>
<label class="h"><input type="checkbox" name="geprueft" value="1" required><span>Ich habe Zahlen, Quellen und Empfehlungen geprüft und gebe den Report frei.</span></label>
<label class="h"><input type="checkbox" name="vermerk" value="1"><span>Vermerk in die Mail aufnehmen: „Erstellt unter Verwendung von KI, geprüft und freigegeben.“</span></label>
<button>Freigeben und verschicken</button></form><p><small>Der Versand dauert bis zu einer Minute. Bitte nur einmal klicken.</small></p>`;
  return `<h1>${esc(o.domain || 'Ohne Domain')}</h1>${hinweis}${o.fehler ? `<p class="f">${esc(o.fehler)}</p>` : ''}${daten}${form}${o.status === 'manuell' ? '<p>Den Report kannst du unter <a href="/intern/advanced">Advanced Screening erstellen</a> von Hand anstoßen. Die Adresse steht in Stripe.</p>' : ''}`;
}

export async function onRequestGet({ request, env }) {
  const sperre = await gesperrt(request, env);
  if (sperre) return sperre;
  const q = new URL(request.url).searchParams;
  const o = await ladeBestellung(env, q.get('id'));
  if (!o) return seite('<h1>Bestellung nicht gefunden</h1>', 404);
  if (q.has('datei')) {
    const d = await ladeEntwurf(env, o.id);
    if (!d) return seite('<h1>Entwurf nicht mehr gespeichert</h1>', 404);
    return new Response(d.bytes, { headers: { ...headers, 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="Entwurf-${o.domain.replace(/[^a-z0-9.-]/g, '_')}.${d.format}"`, 'Content-Security-Policy': "sandbox; default-src 'none'; frame-ancestors 'none'" } });
  }
  return seite(ansicht(o));
}

export async function onRequestPost({ request, env }) {
  const sperre = await gesperrt(request, env);
  if (sperre) return sperre;
  const url = new URL(request.url);
  if (request.headers.get('origin') !== url.origin) return new Response('Nicht erlaubt', { status: 403, headers });
  const id = url.searchParams.get('id');
  const f = await request.formData();
  if (f.get('geprueft') !== '1') return seite('<h1>Bitte erst prüfen</h1><p class="f">Ohne das Häkchen zur Prüfung geht nichts raus.</p>', 422);
  const r = await gibFrei(env, id, { einschaetzung: String(f.get('einschaetzung') || ''), vermerk: f.get('vermerk') === '1' });
  const o = await ladeBestellung(env, id);
  if (!o) return seite('<h1>Bestellung nicht gefunden</h1>', 404);
  return seite(ansicht(o, r.ok ? `<p class="ok">Verschickt, mit ${r.format === 'pdf' ? 'PDF' : 'HTML-Datei (PDF-Erzeugung war nicht verfügbar)'}.</p>` : o.fehler ? '' : `<p class="f">${esc(r.fehler)}</p>`), r.ok ? 200 : 409);
}

export function onRequest() { return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, POST' } }); }
