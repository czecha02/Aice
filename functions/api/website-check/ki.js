import { checkEreignis, messungAktiv, usageSammler } from '../../../lib/check-usage.mjs';
/* POST /api/website-check/ki  {"token": "…", "email": "…", "phase": "kurz"|"recherche"|"test"|"detail"|"bericht", "zwischen": "…", "zugang": "…", "antworten": "130", "sprache": "de"|"en"}
   KI-Analyse nach der Freischaltung. Kostenloses Screening: eine kleine Anfrage, Phase „kurz“ (Standard).
   Advanced: vier Phasen (je eine Anfrage, damit keine das Zeitlimit von Cloudflare erreicht), nur mit Zugang aus /intern/advanced.
   Antwort im NDJSON-Format:
     {"e":"start"}
     {"e":"schritt","id":"kurz"|"vergleich"|"profil"|"fragen"|"wettbewerb"|"strategie"}
     {"e":"zwischen","zwischen":"…","weiter":"test"|"detail"|"bericht"}   versiegelter Zwischenstand für die nächste Phase
     {"e":"fertig","ki":{…},"token":"…"}   neuer versiegelter Snapshot (Check + Analyse) für das PDF
     {"e":"fehler","meldung":"…"}
   Ohne gültige E-Mail und gültigen Snapshot keine Analyse. Die E-Mail wird nicht an die KI übergeben,
   nicht gespeichert und nicht geloggt. Ohne Secret ANTHROPIC_API_KEY ist der Deep Dive abgeschaltet.
   Sprache: maßgeblich ist die im Snapshot versiegelte (daten.sprache); nur solange der Snapshot noch nicht
   geöffnet ist (E-Mail-/Siegel-Fehler), gilt die Sprache der Anfrage. Prompts, Texte und PDF folgen ihr. */
import { oeffnen, versiegeln, pruefeEmail, antwortJson, leseAnfrage } from '../../../lib/check-siegel.mjs';
import { hatAdvancedZugang } from '../../../lib/advanced-zugang.mjs';
import { kiKurz, kiKurzBeispiel, kiDetail, kiRecherche, kiTest, kiBericht, KiFehler, waehleAnbieter } from '../../../lib/ki-analyse.mjs';
import { kiBeispiel } from '../../../lib/ki-beispiel.mjs';
import { leseAntworten, antwortListe } from '../../../lib/fragen.mjs';
import { spracheAus, serverText } from '../../../lib/website-check.mjs';

const FENSTER_MS = 60 * 60 * 1000;
const MAX_PRO_FENSTER = 4;
const zaehler = new Map();
const verbraucht = new Map(); // Report-ID -> Zeitpunkt; ein Deep Dive pro Report und Isolate

/* Tageslimit je IP über den Cloudflare-Cache (gilt über alle Isolates eines Rechenzentrums).
   KI_LIMIT_PRO_TAG (Standard 3) Deep Dives pro IP und Tag; 0 schaltet das Limit ab. */
async function tageslimitErreicht(ip, env) {
  const max = env.KI_LIMIT_PRO_TAG === undefined ? 3 : Number(env.KI_LIMIT_PRO_TAG);
  if (!max || typeof caches === 'undefined') return false;
  try {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('aice-ki|' + ip)));
    const tag = new Date().toISOString().slice(0, 10);
    const key = new Request('https://ki-limit.aice.intern/' + tag + '/' + Array.from(h.slice(0, 12), b => b.toString(16).padStart(2, '0')).join(''));
    const alt = await caches.default.match(key);
    const n = alt ? Number(await alt.text()) || 0 : 0;
    if (n >= max) return true;
    await caches.default.put(key, new Response(String(n + 1), { headers: { 'cache-control': 'max-age=' + 26 * 60 * 60 } }));
    return false;
  } catch (e) { return false; }
}

function zuViele(ip) {
  const jetzt = Date.now();
  const l = (zaehler.get(ip) || []).filter(t => jetzt - t < FENSTER_MS);
  if (l.length >= MAX_PRO_FENSTER) { zaehler.set(ip, l); return true; }
  l.push(jetzt); zaehler.set(ip, l);
  if (zaehler.size > 5000) zaehler.clear();
  return false;
}

function lokalTest(request, env, report) {
  const host = new URL(request.url).hostname;
  return env && env.CHECK_FIXTURES === '1' && (host === 'localhost' || host === '127.0.0.1') && /\.aice\.test$/.test(report.domain || '');
}

const warte = (ms) => new Promise(ok => setTimeout(ok, ms));

/* Zwischenspeicher: dasselbe KI-Ergebnis pro Domain und Sprache 24 h wiederverwenden (Cloudflare Cache, nur Analyse der öffentlichen Seite, keine E-Mail) */
const CACHE_SEK = 7 * 24 * 60 * 60; // 7 Tage: dieselbe Seite kostet in dieser Zeit keinen weiteren KI-Aufruf
async function cacheSchluessel(request, report, sprache, kurz, antworten) {
  // Eigene Texte nur als Prüfsumme, damit kein Klartext in einer Adresse steht
  if (antworten && antworten.includes('~')) antworten = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(antworten)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const dom = String(report.domain || '').toLowerCase().replace(/^www\./, '');
  return new Request(new URL('/__ki-cache/v5/' + (kurz ? 'kurz3' : 'advanced4') + '/' + sprache + '/' + encodeURIComponent(dom) + (antworten ? '/' + antworten : ''), request.url).toString());
}
async function ausCache(request, report, sprache, kurz, antworten) {
  try {
    if (typeof caches === 'undefined') return null;
    const r = await caches.default.match(await cacheSchluessel(request, report, sprache, kurz, antworten));
    return r ? await r.json() : null;
  } catch (e) { return null; }
}
async function inCache(request, report, sprache, ki, kurz, antworten) {
  try {
    if (typeof caches === 'undefined') return;
    await caches.default.put(await cacheSchluessel(request, report, sprache, kurz, antworten), new Response(JSON.stringify({ ki, zeit: new Date().toISOString() }), { headers: { 'content-type': 'application/json', 'cache-control': 'public, max-age=' + CACHE_SEK } }));
  } catch (e) { /* ohne Cache weiter */ }
}

export async function onRequestPost({ request, env }) {
  const { antwort, body } = await leseAnfrage(request, 400000);
  if (antwort) return antwort;
  let sprache = spracheAus(body.sprache);
  const S = (text) => serverText(text, sprache);
  const mail = pruefeEmail(body.email, env);
  if (!mail.ok) return antwortJson(422, { fehler: S(mail.grund), feld: 'email' });
  const s = await oeffnen(body.token, env);
  if (s.fehler === 'abgelaufen') return antwortJson(410, { fehler: S('Dieser Report ist abgelaufen. Bitte die Prüfung neu starten.') });
  if (s.fehler) return antwortJson(403, { fehler: S('Kein gültiger Report. Bitte die Prüfung neu starten.') });
  const daten = s.report;
  const report = daten.checks[0].report;
  if (daten.sprache || report.sprache) sprache = spracheAus(daten.sprache || report.sprache);
  if (daten.ki) return antwortJson(409, { fehler: S('Für diesen Report gibt es bereits einen Deep Dive.') });

  const phase = ['recherche', 'test', 'detail', 'bericht'].includes(body.phase) ? body.phase : 'kurz';
  const kurz = phase === 'kurz';
  // Freiwillige Fragen vor dem Advanced Report (Auswahl und eigene Texte): nur beim Start übergeben, danach stehen sie im versiegelten Zwischenstand
  const antworten = phase === 'recherche' ? leseAntworten(body.antworten) : '';
  // Die ausführliche Analyse ist der kostenpflichtige Teil: Sperre auf dem Server, nicht nur in der Oberfläche
  if (!kurz && !await hatAdvancedZugang(body.zugang, env)) return antwortJson(403, { fehler: S(body.zugang ? 'Der Advanced-Zugang ist abgelaufen. Bitte unter /intern/advanced neu starten.' : 'Der ausführliche Report gehört zum Advanced Business Screening.') });
  const test = lokalTest(request, env, report);
  let stand = null;
  const VORHER = { test: 'recherche', detail: 'test', bericht: 'detail' };
  if (VORHER[phase]) {
    // Folgephasen nur mit dem eigenen, versiegelten Zwischenstand desselben Reports
    const z = await oeffnen(body.zwischen, env);
    const vorher = VORHER[phase];
    if (z.fehler || !z.report || z.report.art !== 'ki-zwischen' || z.report.rid !== report.id || z.report.phase !== vorher) {
      return antwortJson(403, { fehler: S('Der Zwischenstand der Analyse ist ungültig. Bitte die Prüfung neu starten.') });
    }
    stand = z.report.stand;
  } else if (!test) {
    const gemerkt = await ausCache(request, report, sprache, kurz, antworten);
    if (gemerkt && gemerkt.ki) {
      await checkEreignis(env, report, { art:'ki', status:'cache', phase });
      // Gleiche Seite in den letzten 7 Tagen schon analysiert: kein neuer KI-Aufruf
      const ki = { ...gemerkt.ki, zwischengespeichert: gemerkt.zeit };
      const token = await versiegeln({ ...daten, ki }, env);
      const zeilen = [{ e: 'start' }, { e: 'fertig', ki, token }].map(o => JSON.stringify(o)).join('\n') + '\n';
      return new Response(zeilen, { status: 200, headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' } });
    }
    if (!waehleAnbieter(env)) return antwortJson(503, { fehler: S('Der KI-Deep-Dive ist gerade nicht verfügbar.') });
    const ip = request.headers.get('cf-connecting-ip') || 'unbekannt';
    if (verbraucht.has(report.id)) return antwortJson(409, { fehler: S('Für diesen Report läuft bereits ein Deep Dive.') });
    if (kurz && (zuViele(ip) || await tageslimitErreicht(ip, env))) return antwortJson(429, { fehler: S('Zu viele Deep Dives in kurzer Zeit. Bitte später erneut versuchen.') }, { 'retry-after': '3600' });
    verbraucht.set(report.id, Date.now());
    if (verbraucht.size > 5000) verbraucht.clear();
  }

  const { readable, writable } = new TransformStream();
  const schreiber = writable.getWriter();
  const kod = new TextEncoder();
  let offen = true;
  const sende = (obj) => { if (!offen) return Promise.resolve(); return schreiber.write(kod.encode(JSON.stringify(obj) + '\n')).catch(() => { offen = false; }); };
  const abbruch = new AbortController();
  if (request.signal) request.signal.addEventListener('abort', () => { offen = false; abbruch.abort(); });

  let puls;
  const messung = !test && messungAktiv(env) ? usageSammler() : null;
  let messStatus = 'abgebrochen';
  (async () => {
    try {
      await sende({ e: 'start' });
      // Lebenszeichen: Cloudflare trennt Antworten, die länger als ~100 s nichts senden
      puls = setInterval(() => { sende({ e: 'puls' }); }, 20000);
      const opt = { signal: abbruch.signal, sprache, antworten, onUsage:messung?.add, onSchritt: (id) => { sende({ e: 'schritt', id }); } };
      const SCHRITTE = { kurz: ['kurz', 'fragen', 'vergleich'], recherche: ['profil'], test: ['fragen', 'wettbewerb'], detail: ['detail'], bericht: ['strategie'] };
      if (kurz) {
        let ki;
        if (test) {
          for (const id of SCHRITTE.kurz) { await sende({ e: 'schritt', id }); await warte(700); }
          ki = kiKurzBeispiel(report, sprache);
        } else {
          ki = await kiKurz(report, env, opt);
          await inCache(request, report, sprache, ki, true);
        }
        await sende({ e: 'fertig', ki, token: await versiegeln({ ...daten, ki }, env) });
      } else if (phase === 'bericht') {
        let ki;
        if (test) {
          await sende({ e: 'schritt', id: 'strategie' }); await warte(700);
          ki = kiBeispiel(report, sprache); ki.beispiel = false; ki.testdaten = true; ki.antworten = antwortListe(stand.antworten, sprache);
        } else {
          ki = await kiBericht(report, stand, env, opt);
          await inCache(request, report, sprache, ki, false, stand.antworten);
        }
        const token = await versiegeln({ ...daten, ki }, env);
        await sende({ e: 'fertig', ki, token });
      } else {
        let neu;
        if (test) {
          for (const id of SCHRITTE[phase]) { await sende({ e: 'schritt', id }); await warte(700); }
          neu = { ...stand, test: true, ...(antworten ? { antworten } : {}) };
        } else {
          neu = phase === 'recherche' ? await kiRecherche(report, env, opt) : phase === 'test' ? await kiTest(report, stand, env, opt) : await kiDetail(report, stand, env, opt);
        }
        const zwischen = await versiegeln({ art: 'ki-zwischen', rid: report.id, phase, stand: neu }, env);
        await sende({ e: 'zwischen', zwischen, weiter: { recherche: 'test', test: 'detail', detail: 'bericht' }[phase] });
      }
      messStatus = kurz || phase === 'bericht' ? 'fertig' : 'phase_fertig';
    } catch (e) {
      console.error('ki-fehler', e && e.status, e && e.code, e && e.name, String((e && e.message) || '').slice(0, 400));
      const en = sprache === 'en';
      const schluesselLimit = e && /spend_limit/.test(String(e.code || ''));
      const guthaben = e && !schluesselLimit && (e.code === 'insufficient_quota' || /credit|quota|billing/i.test(String(e.message)));
      const tempo = e && e.status === 429 && !guthaben;
      const art = e && e.status ? (en
        ? ` (AI service: error ${e.status}${e.status === 401 ? ', invalid key' : e.status === 404 ? ', model not available' : schluesselLimit ? ', spend limit of the API key reached' : guthaben ? ', credit used up' : tempo ? ', too many requests right now' : ''})`
        : ` (KI-Dienst: Fehler ${e.status}${e.status === 401 ? ', Schlüssel ungültig' : e.status === 404 ? ', Modell nicht verfügbar' : schluesselLimit ? ', Ausgabenlimit des API-Schlüssels erreicht' : guthaben ? ', Guthaben aufgebraucht' : tempo ? ', gerade zu viele Anfragen' : ''})`) : '';
      const meldung = e instanceof KiFehler ? e.text(sprache) : (en ? 'The AI deep dive failed' : 'Der KI-Deep-Dive ist fehlgeschlagen') + art + '.';
      await sende({ e: 'fehler', meldung, naechster: S('Der technische Check oben bleibt gültig. Den Deep Dive später mit einer neuen Prüfung erneut versuchen.') });
    } finally {
      clearInterval(puls);
      if (messung) await checkEreignis(env, report, { art:'ki', phase, status:messStatus, ...messung.result() });
      offen = false;
      try { await schreiber.close(); } catch (e) { /* zu */ }
    }
  })();

  return new Response(readable, { status: 200, headers: { 'content-type': 'application/x-ndjson; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' } });
}

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'POST' } });
  return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' });
}
