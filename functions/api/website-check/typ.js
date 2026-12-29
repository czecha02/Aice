/* POST /api/website-check/typ  {"url": "dein-shop.de", "sprache": "de"|"en"}
   Antwort: {"typ": "s"|"t"|"p"|"a", "fragen": [Ziel, Menge, Bremse] | null}
   Ruft nur die Startseite ab, mit denselben Schutzregeln wie der Website-Check (nur öffentliche Ziele, Zeit- und Größenlimit).
   Die KI schneidet daraus drei Fragen zu (kiFragen, kleines Modell, ohne Websuche). Das Ergebnis liegt 7 Tage je Domain und
   Sprache im Cloudflare-Cache. Ohne KI-Schlüssel, bei Fehlern oder nach 12 Sekunden kommt nur die Art, dann gelten die festen
   Fragen aus lib/fragen.mjs: Die Bestellung darf daran nie hängen. */
import { seitenText } from '../../../lib/website-check.mjs';
import { erkenneTyp } from '../../../lib/fragen.mjs';
import { kiFragen, waehleAnbieter } from '../../../lib/ki-analyse.mjs';
import { antwortJson, leseAnfrage } from '../../../lib/check-siegel.mjs';

const KI_FRIST_MS = 12000;
const CACHE_SEK = 7 * 24 * 60 * 60;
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

function cacheSchluessel(request, url, sprache) {
  let host = '';
  try { host = new URL(/^https?:\/\//i.test(url) ? url : 'https://' + url).hostname.toLowerCase().replace(/^www\./, ''); } catch (e) { return null; }
  return new Request(new URL('/__fragen-cache/v1/' + sprache + '/' + encodeURIComponent(host), request.url).toString());
}

export async function onRequestPost({ request, env }) {
  const { antwort, body } = await leseAnfrage(request, 1024);
  if (antwort) return antwort;
  const url = typeof body.url === 'string' ? body.url.trim() : '', sprache = body.sprache === 'en' ? 'en' : 'de';
  if (!url || url.length > 300) return antwortJson(400, { typ: 'a' });
  const schluessel = cacheSchluessel(request, url, sprache), cache = typeof caches === 'undefined' ? null : caches.default;
  if (cache && schluessel) {
    const da = await cache.match(schluessel).catch(() => null);
    if (da) return antwortJson(200, await da.json());
  }
  if (zuViele(request.headers.get('cf-connecting-ip') || 'unbekannt')) return antwortJson(200, { typ: 'a' });
  const seite = await seitenText(url, { signal: request.signal }).catch(() => null);
  if (!seite || !seite.html) return antwortJson(200, { typ: 'a' });
  const typ = erkenneTyp(seite.html);
  if (!waehleAnbieter(env || {})) return antwortJson(200, { typ });
  const ab = new AbortController(), uhr = setTimeout(() => ab.abort(), KI_FRIST_MS);
  try {
    const ki = await kiFragen(seite.html, new URL(schluessel.url).pathname.split('/').pop(), env, { sprache, signal: ab.signal });
    if (!ki) return antwortJson(200, { typ });
    if (cache) await cache.put(schluessel, new Response(JSON.stringify(ki), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=' + CACHE_SEK } })).catch(() => {});
    return antwortJson(200, ki);
  } catch (e) {
    console.error('fragen: KI nicht nutzbar', String((e && (e.code || e.name)) || '').slice(0, 40));
    return antwortJson(200, { typ });
  } finally { clearTimeout(uhr); }
}

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'POST' } });
  return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' });
}
