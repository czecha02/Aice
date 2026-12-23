import { archivieren } from './check-archive.mjs';
import { interneBlindkopie } from './aice-mail-kopie.mjs';
/* Fertigen Website-Report als PDF per E-Mail an AICE schicken (nicht an die prüfende Person).

   PDF:     Cloudflare Browser Rendering (REST), aus derselben Druckfassung wie „PDF herunterladen“.
            Secrets CF_ACCOUNT_ID und CF_API_TOKEN (Berechtigung „Browser Run – Edit“).
            Fehlt eines oder schlägt das Rendern fehl, geht die HTML-Druckfassung als Anhang mit.
   Versand: Resend (Secret WEBSITE_CHECK_RESEND_API_KEY, Absender-Domain myaice.de bei Resend verifiziert).
   Empfänger steht fest auf dem Server (REPORT_MAIL_AN, Standard hallo@myaice.de); aus der Anfrage
   kommt nie ein Empfänger. Absender: REPORT_MAIL_VON, Standard „AICE Website-Check <report@myaice.de>“. */

const STANDARD_AN = 'hallo@myaice.de';
const STANDARD_VON = 'AICE Website-Check <report@myaice.de>';
const SPERRE_S = 60 * 60; // pro Report höchstens eine Mail in dieser Zeit

export function mailEingerichtet(env) {
  return !!(env && env.WEBSITE_CHECK_RESEND_API_KEY);
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function base64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function sha256(text) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));
  return Array.from(h, b => b.toString(16).padStart(2, '0')).join('');
}

/* true, wenn für diesen Report schon eine Mail rausging (Cloudflare-Cache als einfache Sperre) */
export async function schonGesendet(token) {
  if (typeof caches === 'undefined' || !caches.default) return false;
  const key = new Request('https://report-mail.aice.intern/' + (await sha256(token)));
  if (await caches.default.match(key)) return true;
  await caches.default.put(key, new Response('1', { headers: { 'cache-control': 'max-age=' + SPERRE_S } }));
  return false;
}

/* HTML → PDF über Cloudflare Browser Rendering. Liefert Uint8Array oder null. */
export async function htmlZuPdf(html, env) {
  if (!env.CF_ACCOUNT_ID || !env.CF_API_TOKEN) return null;
  try {
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CF_ACCOUNT_ID}/browser-run/pdf`, {
      method: 'POST',
      headers: { authorization: 'Bearer ' + env.CF_API_TOKEN, 'content-type': 'application/json' },
      body: JSON.stringify({
        html,
        gotoOptions: { waitUntil: 'networkidle0', timeout: 30000 },
        pdfOptions: { format: 'a4', printBackground: true, preferCSSPageSize: true },
      }),
    });
    if (!res.ok || !(res.headers.get('content-type') || '').includes('pdf')) {
      console.log('report-mail: PDF fehlgeschlagen', res.status, (await res.text()).slice(0, 300));
      return null;
    }
    return new Uint8Array(await res.arrayBuffer());
  } catch (e) {
    console.log('report-mail: PDF fehlgeschlagen', String(e));
    return null;
  }
}

/* Report-Mail zusammenbauen und über Resend senden. Wirft bei Versandfehler. */
export async function sendeReport({ daten, html, sprache, env, onArchiv }) {
  const r = (daten.checks && daten.checks[0] && daten.checks[0].report) || {};
  const syn = (daten.ki && daten.ki.synthese) || {};
  const domain = r.domain || r.final_url || 'website';
  const datei = 'AICE-Report-' + String(domain).replace(/[^a-z0-9.-]/gi, '_');

  const startRender = Date.now();
  const pdf = await htmlZuPdf(html, env);
  const renderMs = env.CF_ACCOUNT_ID && env.CF_API_TOKEN ? Date.now() - startRender : null;
  const archiv = await archivieren(env,daten,pdf ? 'pdf' : 'html',pdf || html);
  onArchiv?.(archiv);
  const anhang = pdf
    ? { filename: datei + '.pdf', content: base64(pdf) }
    : { filename: datei + '.html', content: base64(new TextEncoder().encode(html)) };

  const zeilen = [
    ['Geprüfte Seite', r.final_url || r.domain || ''],
    ['Titel', syn.titel || ''],
    ['Kurzbefund', syn.kurzbefund || r.kurzbefund || ''],
    ['Sprache', sprache === 'en' ? 'Englisch' : 'Deutsch'],
    ['Zeitpunkt', new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin' })],
    ['Anhang', pdf ? 'Report als PDF' : 'Report als HTML-Datei (PDF-Erzeugung nicht verfügbar): im Browser öffnen und als PDF drucken'],
  ];
  const tabelle = '<table cellpadding="6" style="border-collapse:collapse;font:14px/1.4 Arial,sans-serif">' +
    zeilen.map(([k, v]) => `<tr><td style="border:1px solid #ddd;font-weight:bold;vertical-align:top">${esc(k)}</td><td style="border:1px solid #ddd">${esc(v)}</td></tr>`).join('') + '</table>';

  const an = env.REPORT_MAIL_AN || STANDARD_AN;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + env.WEBSITE_CHECK_RESEND_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({
      from: env.REPORT_MAIL_VON || STANDARD_VON,
      to: [an],
      ...interneBlindkopie(env, an),
      subject: 'AICE-Report fertig: ' + domain,
      html: '<p style="font:14px Arial,sans-serif">Ein Website-Check wurde abgeschlossen. Der Report hängt an.</p>' + tabelle,
      text: zeilen.map(([k, v]) => k + ': ' + v).join('\n'),
      attachments: [anhang],
    }),
  });
  if (!res.ok) throw new Error('Resend ' + res.status + ': ' + (await res.text()).slice(0, 300));
  return { pdf: !!pdf, renderMs, filename: anhang.filename };
}
