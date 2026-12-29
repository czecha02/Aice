/* POST /api/website-check/typ  {"url": "dein-shop.de"}
   Antwort: {"typ": "s"|"t"|"p"|"a"}  Art des Geschäfts für die passenden Fragen vor dem Advanced Report (lib/fragen.mjs).
   Ruft nur die Startseite ab, mit denselben Schutzregeln wie der Website-Check (nur öffentliche Ziele, Zeit- und Größenlimit).
   Kein KI-Dienst, keine Speicherung. Klappt etwas nicht, kommt "a" (allgemeiner Bogen): Die Bestellung darf daran nie hängen. */
import { seitenText } from '../../../lib/website-check.mjs';
import { erkenneTyp } from '../../../lib/fragen.mjs';
import { antwortJson, leseAnfrage } from '../../../lib/check-siegel.mjs';

const FENSTER_MS = 10 * 60 * 1000;
const MAX_PRO_FENSTER = 20;
const zaehler = new Map(); // ip -> [Zeitstempel], nur im Speicher dieses Isolates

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
  const { antwort, body } = await leseAnfrage(request, 1024);
  if (antwort) return antwort;
  const url = typeof body.url === 'string' ? body.url.trim() : '';
  if (!url || url.length > 300) return antwortJson(400, { typ: 'a' });
  if (zuViele(request.headers.get('cf-connecting-ip') || 'unbekannt')) return antwortJson(200, { typ: 'a' });
  const seite = await seitenText(url, { signal: request.signal }).catch(() => null);
  return antwortJson(200, { typ: seite && seite.html ? erkenneTyp(seite.html) : 'a' });
}

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'POST' } });
  return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' });
}
