import { admin } from '../../lib/intern-login.mjs';
import { advancedZugang } from '../../lib/advanced-zugang.mjs';

/* GET /intern/advanced: nach Anmeldung ein Link zur Startseite mit freigeschaltetem Advanced-Modus.
   Der Zugang steht hinter dem # und landet damit weder in Server-Logs noch im Referrer. */
const headers = {
  'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
  'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};

export async function onRequestGet({ request, env }) {
  if (!env.CHECK_USAGE_ADMIN_SECRET) return new Response('Nicht gefunden', { status: 404, headers });
  if (!await admin(request, env.CHECK_USAGE_ADMIN_SECRET)) {
    return new Response('Anmeldung erforderlich', { status: 401, headers: { ...headers, 'WWW-Authenticate': 'Basic realm="AICE Website-Check", charset="UTF-8"' } });
  }
  const z = await advancedZugang(env);
  return new Response(`<!doctype html><html lang="de"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Advanced Screening erstellen</title>
<style>body{font:17px/1.55 system-ui,sans-serif;margin:0;background:#f5f7fb;color:#16253a}main{max-width:640px;margin:auto;padding:48px 20px}h1{font-size:30px;line-height:1.15}a.k{display:inline-block;margin:6px 10px 6px 0;padding:14px 20px;background:#0b1830;color:#fff;text-decoration:none;font-weight:700}li{margin:8px 0}</style>
<main><h1>Advanced Screening erstellen</h1>
<p><a class="k" href="/#advanced=${z}">Auf Deutsch starten</a><a class="k" href="/en/#advanced=${z}">Auf Englisch starten</a></p>
<ol><li>In Stripe prüfen, ob die Bestellung bezahlt ist.</li><li>Website der Kundin oder des Kunden eingeben, dann deine eigene E-Mail-Adresse.</li><li>Report lesen, persönliche Einschätzung dazuschreiben, PDF sichern und selbst verschicken.</li></ol>
<p>Der Zugang gilt eine Stunde. Danach diese Seite neu laden.</p><p><a href="/intern/check-usage">Zur Nutzungsübersicht</a></p></main></html>`, { headers });
}

export function onRequest() { return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET' } }); }
