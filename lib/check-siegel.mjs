/* Versiegelter Report-Snapshot für den Website-Check.

   Der fertige Report verlässt den Server vor der Freischaltung nur verschlüsselt (AES-GCM).
   Der Schlüssel liegt ausschließlich auf dem Server: aus dem Secret CHECK_SCHLUESSEL
   (32 Byte, Base64) oder, wenn keines gesetzt ist (lokale Vorschau), zufällig pro Isolate.
   Ohne Schlüssel kann der Browser den Inhalt nicht lesen; Freischalten und PDF entschlüsseln
   denselben unveränderlichen Snapshot erst nach gültiger E-Mail-Adresse.

   Die E-Mail-Adresse wird nur geprüft, nie gespeichert, geloggt oder weitergegeben. */

const GUELTIG_MS = 60 * 60 * 1000; // ein Snapshot ist eine Stunde lang freischaltbar
let zufallsSchluessel = null;

function b64urlKodieren(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDekodieren(text) {
  const s = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

async function schluessel(env) {
  const roh = env && env.CHECK_SCHLUESSEL;
  if (roh) {
    const bytes = Uint8Array.from(atob(roh), c => c.charCodeAt(0));
    if (bytes.length !== 32) throw new Error('CHECK_SCHLUESSEL muss 32 Byte (Base64) lang sein.');
    return crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  if (!zufallsSchluessel) zufallsSchluessel = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  return zufallsSchluessel;
}

export async function versiegeln(report, env) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const klar = new TextEncoder().encode(JSON.stringify({ v: 1, bis: Date.now() + GUELTIG_MS, report }));
  const geheim = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await schluessel(env), klar));
  const alles = new Uint8Array(iv.length + geheim.length);
  alles.set(iv); alles.set(geheim, iv.length);
  return b64urlKodieren(alles);
}

/* Liefert den Report oder einen Fehlercode: 'ungueltig' | 'abgelaufen' */
export async function oeffnen(token, env) {
  if (typeof token !== 'string' || token.length < 40 || token.length > 400000 || !/^[A-Za-z0-9_-]+$/.test(token)) return { fehler: 'ungueltig' };
  try {
    const alles = b64urlDekodieren(token);
    const klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: alles.subarray(0, 12) }, await schluessel(env), alles.subarray(12));
    const daten = JSON.parse(new TextDecoder().decode(klar));
    if (!daten || daten.v !== 1 || !daten.report) return { fehler: 'ungueltig' };
    if (Date.now() > daten.bis) return { fehler: 'abgelaufen' };
    return { report: daten.report };
  } catch (e) {
    return { fehler: 'ungueltig' };
  }
}

/* E-Mail-Prüfung. Modus aus CHECK_EMAIL_MODUS:
   - fehlt oder 'synthetisch' (Standard): nur reservierte Test-Adressen (example.com/.net/.org,
     *.example, *.test, *.invalid). So lassen sich lokal keine echten Adressen erfassen.
   - 'offen': jede formal gültige Adresse. Erst einschalten, wenn Zweck, Datenschutzhinweis,
     Speicherdauer und Freigabe geklärt sind. */
const MAIL = /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
const SYNTHETISCH = /@(?:(?:[a-z0-9-]+\.)*example\.(?:com|net|org)|(?:[a-z0-9-]+\.)+(?:example|test|invalid))$/i;

export function pruefeEmail(email, env) {
  if (typeof email !== 'string') return { ok: false, grund: 'Bitte gib eine E-Mail-Adresse ein.' };
  const e = email.trim();
  if (!e) return { ok: false, grund: 'Bitte gib eine E-Mail-Adresse ein.' };
  if (e.length > 254 || !MAIL.test(e)) return { ok: false, grund: 'Bitte gib eine gültige E-Mail-Adresse ein, zum Beispiel name@firma.de.' };
  const modus = (env && env.CHECK_EMAIL_MODUS) || 'synthetisch';
  if (modus !== 'offen' && !SYNTHETISCH.test(e)) {
    return { ok: false, grund: 'In dieser Vorschau sind nur Test-Adressen erlaubt, zum Beispiel name@example.com.' };
  }
  return { ok: true };
}

export function antwortJson(status, obj, extra = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...extra },
  });
}

/* Gemeinsame Vorprüfung für alle Check-Endpunkte: eigene Herkunft, JSON, Größe */
export async function leseAnfrage(request, maxBytes) {
  const eigen = new URL(request.url).origin;
  if (request.headers.get('origin') !== eigen) return { antwort: antwortJson(403, { fehler: 'Nur von der AICE-Seite aus nutzbar.' }) };
  if (!(request.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return { antwort: antwortJson(415, { fehler: 'JSON erwartet.' }) };
  try {
    const text = await request.text();
    if (text.length > maxBytes) return { antwort: antwortJson(413, { fehler: 'Anfrage zu groß.' }) };
    return { body: JSON.parse(text) || {} };
  } catch (e) {
    return { antwort: antwortJson(400, { fehler: 'Ungültige Anfrage.' }) };
  }
}
