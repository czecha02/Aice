/* POST /api/stripe/antworten  {"antworten": "s242~…"}  →  {"id": "<24 Hex-Zeichen>"}
   Selbst geschriebene Antworten passen nicht in die Referenz von Stripe. Sie liegen deshalb bis zur Zahlung unter einer
   Zufallsnummer in KV (7 Tage, danach löscht Cloudflare sie) und der Webhook hängt sie an die Bestellung.
   Es gibt bewusst keinen Weg, sie über diese Adresse wieder auszulesen. Texte werden nie geloggt.
   Klappt etwas nicht, geht die Bestellung ohne die Texte weiter (src/assets/neu/bestellung.js). */
import { antwortJson, leseAnfrage } from '../../../lib/check-siegel.mjs';
import { leseAntworten, hatText } from '../../../lib/fragen.mjs';
import { merkeAntworten, orderKv } from '../../../lib/bestellung.mjs';

const FENSTER_MS = 10 * 60 * 1000;
const MAX_PRO_FENSTER = 10;
const zaehler = new Map(); // ip -> [Zeitstempel], nur im Speicher dieses Isolates

function zuViele(ip) {
  const jetzt = Date.now();
  const liste = (zaehler.get(ip) || []).filter(t => jetzt - t < FENSTER_MS);
  if (liste.length >= MAX_PRO_FENSTER) return true;
  if (zaehler.size > 5000) zaehler.clear();
  zaehler.set(ip, [...liste, jetzt]);
  return false;
}

export async function onRequestPost({ request, env }) {
  const { antwort, body } = await leseAnfrage(request, 4096);
  if (antwort) return antwort;
  const antworten = leseAntworten(body.antworten);
  if (!hatText(antworten)) return antwortJson(400, { fehler: 'Keine eigenen Texte.' });
  if (!orderKv(env)) return antwortJson(503, { fehler: 'Nicht eingerichtet.' });
  if (zuViele(request.headers.get('cf-connecting-ip') || 'unbekannt')) return antwortJson(429, { fehler: 'Zu viele Anfragen.' });
  try { return antwortJson(200, { id: await merkeAntworten(env, antworten) }); }
  catch (e) { console.error('antworten: nicht gespeichert'); return antwortJson(500, { fehler: 'Nicht gespeichert.' }); }
}

export function onRequest() { return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' }); }
