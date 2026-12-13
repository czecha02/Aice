/* POST /api/website-check  {"url": "dein-shop.de"}  ->  Report (gleiches Format wie der lokale Prüfmotor)
   Nur von der eigenen Seite aus (Origin-Prüfung), JSON, kleine Begrenzung pro IP und Isolate.
   Kein KI-Dienst, kein API-Key, keine Speicherung von Eingaben oder Reports. */
import { pruefe } from '../../lib/website-check.mjs';

const FENSTER_MS = 10 * 60 * 1000;
const MAX_PRO_FENSTER = 12;
const zaehler = new Map(); // ip -> [Zeitstempel]

function json(status, obj, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...extra },
  });
}

function zuViele(ip) {
  const jetzt = Date.now();
  const liste = (zaehler.get(ip) || []).filter(t => jetzt - t < FENSTER_MS);
  if (liste.length >= MAX_PRO_FENSTER) { zaehler.set(ip, liste); return true; }
  liste.push(jetzt);
  zaehler.set(ip, liste);
  if (zaehler.size > 5000) zaehler.clear();
  return false;
}

export async function onRequestPost({ request }) {
  const eigen = new URL(request.url).origin;
  const origin = request.headers.get('origin');
  if (origin !== eigen) return json(403, { fehler: 'Nur von der AICE-Seite aus nutzbar.' });
  if (!(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return json(415, { fehler: 'JSON erwartet.' });

  const ip = request.headers.get('cf-connecting-ip') || 'unbekannt';
  if (zuViele(ip)) return json(429, { fehler: 'Zu viele Prüfungen in kurzer Zeit. Bitte in ein paar Minuten erneut versuchen.' }, { 'retry-after': '600' });

  let body;
  try {
    const text = await request.text();
    if (text.length > 4096) return json(413, { fehler: 'Anfrage zu groß.' });
    body = JSON.parse(text);
  } catch (e) {
    return json(400, { fehler: 'Ungültige Anfrage.' });
  }
  const url = body && typeof body.url === 'string' ? body.url : '';
  if (!url.trim()) return json(400, { fehler: 'Bitte eine Adresse angeben.' });

  const ergebnis = await pruefe(url);
  return json(200, ergebnis);
}

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'POST' } });
  return json(405, { fehler: 'Nur POST.' }, { allow: 'POST' });
}
