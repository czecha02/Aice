/* POST /api/website-check  {"url": "dein-shop.de"}
   Antwort: Zeilen im NDJSON-Format, eine pro bestätigtem Meilenstein des Prüfmotors:
     {"e":"start"}
     {"e":"schritt","id":"adresse"}     Adresse aufgelöst und als öffentlich bestätigt
     {"e":"schritt","id":"abruf"}       HTML-Seite abgerufen
     {"e":"schritt","id":"auswertung"}  robots.txt gelesen, HTML ausgewertet
     {"e":"fertig","status":"vollstaendig"|"teilreport","token":"…"}   versiegelter Snapshot
     {"e":"fehler","code":"…","meldung":"…","detail":"…","naechster":"…"}
   Befunde und Report-Daten werden hier nie im Klartext geliefert; erst /freischalten öffnet den Snapshot.
   Kein KI-Dienst in diesem Schritt (der KI-Deep-Dive läuft erst nach der Freischaltung über /ki), keine Speicherung. */
import { pruefe, FEHLER } from '../../../lib/website-check.mjs';
import { fixtures } from '../../../lib/check-fixtures.mjs';
import { versiegeln, antwortJson, leseAnfrage } from '../../../lib/check-siegel.mjs';

const FENSTER_MS = 10 * 60 * 1000;
const MAX_PRO_FENSTER = 12;
const zaehler = new Map(); // ip -> [Zeitstempel], nur im Speicher dieses Isolates

const NAECHSTER = {
  ungueltige_url: 'Bitte die Adresse prüfen, zum Beispiel dein-shop.de oder https://dein-shop.de.',
  privates_ziel: 'Bitte eine öffentlich erreichbare Adresse eingeben.',
  nicht_erreichbar: 'Schreibweise prüfen und es in ein paar Minuten noch einmal versuchen.',
  gesperrt: 'Die Seite blockiert automatische Abrufe. Gern schauen wir sie uns persönlich an.',
  zeitueberschreitung: 'Später noch einmal versuchen; die Seite war zu langsam.',
  kein_html: 'Bitte die Adresse einer Webseite eingeben, nicht die einer Datei.',
  zu_viele_weiterleitungen: 'Die Zieladresse direkt eingeben, ohne Umwege.',
  tls_fehler: 'Das HTTPS-Zertifikat der Seite prüfen lassen.',
  abgebrochen: 'Die Prüfung neu starten.',
  http_fehler: 'Prüfen, ob die Seite gerade erreichbar ist, und es später erneut versuchen.',
};

function zuViele(ip) {
  const jetzt = Date.now();
  const liste = (zaehler.get(ip) || []).filter(t => jetzt - t < FENSTER_MS);
  if (liste.length >= MAX_PRO_FENSTER) { zaehler.set(ip, liste); return true; }
  liste.push(jetzt);
  zaehler.set(ip, liste);
  if (zaehler.size > 5000) zaehler.clear();
  return false;
}

function fixturesErlaubt(request, env) {
  const host = new URL(request.url).hostname;
  return env && env.CHECK_FIXTURES === '1' && (host === 'localhost' || host === '127.0.0.1');
}

export async function onRequestPost({ request, env }) {
  const { antwort, body } = await leseAnfrage(request, 4096);
  if (antwort) return antwort;
  const ip = request.headers.get('cf-connecting-ip') || 'unbekannt';
  const url0 = typeof body.url === 'string' ? body.url.trim().toLowerCase() : '';
  const nurTestseite = fixturesErlaubt(request, env) && /^(https?:\/\/)?[a-z0-9-]+\.aice\.test(\/|$)/.test(url0);
  if (!nurTestseite && zuViele(ip)) return antwortJson(429, { fehler: 'Zu viele Prüfungen in kurzer Zeit. Bitte in ein paar Minuten erneut versuchen.' }, { 'retry-after': '600' });
  const url = typeof body.url === 'string' ? body.url : '';
  if (!url.trim()) return antwortJson(400, { fehler: 'Bitte eine Adresse angeben.' });

  const { readable, writable } = new TransformStream();
  const schreiber = writable.getWriter();
  const kodierer = new TextEncoder();
  let offen = true;
  const sende = (obj) => { if (!offen) return Promise.resolve(); return schreiber.write(kodierer.encode(JSON.stringify(obj) + '\n')).catch(() => { offen = false; }); };

  const abbruch = new AbortController();
  if (request.signal) request.signal.addEventListener('abort', () => { offen = false; abbruch.abort(); });

  (async () => {
    try {
      await sende({ e: 'start' });
      const ergebnis = await pruefe(url, {
        signal: abbruch.signal,
        fixtures: fixturesErlaubt(request, env) ? fixtures : null,
        onSchritt: (id) => { sende({ e: 'schritt', id }); },
      });
      const r = ergebnis.checks[0].report;
      if (r.status === 'fehler') {
        await sende({ e: 'fehler', code: r.code, meldung: r.meldung || FEHLER[r.code] || 'Die Prüfung ist fehlgeschlagen.', detail: r.detail || '', naechster: NAECHSTER[r.code] || 'Die Prüfung neu starten.' });
      } else {
        await sende({ e: 'fertig', status: r.status, token: await versiegeln(ergebnis, env) });
      }
    } catch (e) {
      await sende({ e: 'fehler', code: 'intern', meldung: 'Die Prüfung ist unerwartet fehlgeschlagen.', detail: '', naechster: 'Die Prüfung neu starten.' });
    } finally {
      offen = false;
      try { await schreiber.close(); } catch (e) { /* Verbindung schon zu */ }
    }
  })();

  return new Response(readable, {
    status: 200,
    headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' },
  });
}

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'POST' } });
  return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' });
}
