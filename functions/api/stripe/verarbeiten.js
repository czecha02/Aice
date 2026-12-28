/* POST /api/stripe/verarbeiten, Header x-aice-key = ORDER_CRON_KEY (GitHub Actions, .github/workflows/orders-cron.yml).
   Bearbeitet genau eine Bestellung um einen Schritt. Antwort: {bearbeitet, ok, offen}, ohne Angaben zur Bestellung.
   Leerzeichen vorab halten die Verbindung offen, Cloudflare trennt sonst nach etwa 100 Sekunden ohne Daten. */
import { antwortJson } from '../../../lib/check-siegel.mjs';
import { fixtures } from '../../../lib/check-fixtures.mjs';
import { schluesselGleich, verarbeiteEine, orderKv } from '../../../lib/bestellung.mjs';

export async function onRequestPost({ request, env, waitUntil }) {
  if (!await schluesselGleich(request.headers.get('x-aice-key'), env.ORDER_CRON_KEY)) return antwortJson(403, { fehler: 'Nicht erlaubt.' });
  if (!orderKv(env)) return antwortJson(503, { fehler: 'Nicht eingerichtet.' });
  const lokal = env.CHECK_FIXTURES === '1' && ['localhost', '127.0.0.1'].includes(new URL(request.url).hostname);
  const { readable, writable } = new TransformStream();
  const schreiber = writable.getWriter(), kod = new TextEncoder();
  const sende = t => schreiber.write(kod.encode(t)).catch(() => {});
  waitUntil((async () => {
    const puls = setInterval(() => sende(' '), 15000);
    let ergebnis;
    try { ergebnis = await verarbeiteEine(env, { fixtures: lokal ? fixtures : null }); }
    catch (e) { console.error('verarbeiten: unerwarteter Fehler', e && e.name); ergebnis = { bearbeitet: false, ok: false, offen: true }; }
    clearInterval(puls);
    await sende(JSON.stringify(ergebnis));
    try { await schreiber.close(); } catch (e) { /* zu */ }
  })());
  return new Response(readable, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}

export function onRequest() { return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' }); }
