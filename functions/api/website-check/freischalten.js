/* POST /api/website-check/freischalten  {"token": "…", "email": "…", "sprache": "de"|"en"}
   Öffnet den versiegelten Snapshot erst mit gültiger E-Mail-Adresse. Meldungen in der Sprache der Anfrage;
   der Report selbst ist bereits in der Sprache, mit der die Prüfung gestartet wurde (daten.sprache).
   Nach erfolgreicher Freischaltung geht eine Benachrichtigung an AICE (hallo@myaice.de, über denselben
   FormSubmit-Endpunkt wie das Kontaktformular): E-Mail, geprüfte Seite, Kurzbefund, Sprache, Zeitpunkt.
   Nicht bei lokalen Testdaten (*.aice.test) und nicht von localhost. Sonst nichts gespeichert oder geloggt. */
import { oeffnen, pruefeEmail, antwortJson, leseAnfrage } from '../../../lib/check-siegel.mjs';
import { spracheAus, serverText } from '../../../lib/website-check.mjs';

const MELDUNG_AN = 'https://formsubmit.co/ajax/hallo@myaice.de';

async function benachrichtige(report, email, sprache) {
  const r = (report.checks && report.checks[0] && report.checks[0].report) || {};
  try {
    const antwort = await fetch(MELDUNG_AN, {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json', origin: 'https://www.myaice.de', referer: 'https://www.myaice.de/' },
      body: JSON.stringify({
        _subject: 'Website-Check genutzt: ' + (r.domain || r.final_url || ''),
        _template: 'table', _captcha: 'false',
        'E-Mail': email,
        'Geprüfte Seite': r.final_url || r.domain || '',
        Ergebnis: r.kurzbefund || '',
        Sprache: sprache === 'en' ? 'Englisch' : 'Deutsch',
        Zeitpunkt: new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin' }),
      }),
    });
    // Nur Status und Antwort des Dienstes protokollieren, keine Adressen
    console.log('meldung', antwort.status, (await antwort.text()).slice(0, 300));
  } catch (e) { console.log('meldung-fehler', String(e).slice(0, 200)); }
}

export async function onRequestPost({ request, env, waitUntil }) {
  const { antwort, body } = await leseAnfrage(request, 400000);
  if (antwort) return antwort;
  const S = (text) => serverText(text, spracheAus(body.sprache));
  const mail = pruefeEmail(body.email, env);
  if (!mail.ok) return antwortJson(422, { fehler: S(mail.grund), feld: 'email' });
  const s = await oeffnen(body.token, env);
  if (s.fehler === 'abgelaufen') return antwortJson(410, { fehler: S('Dieser Report ist abgelaufen. Bitte die Prüfung neu starten.') });
  if (s.fehler) return antwortJson(403, { fehler: S('Kein gültiger Report. Bitte die Prüfung neu starten.') });
  const r0 = (s.report.checks && s.report.checks[0] && s.report.checks[0].report) || {};
  const lokal = /^(localhost|127\.0\.0\.1)$/.test(new URL(request.url).hostname) || /\.aice\.test$/.test(r0.domain || '');
  if (!lokal) waitUntil(benachrichtige(s.report, String(body.email).trim(), s.report.sprache || spracheAus(body.sprache)));
  return antwortJson(200, s.report);
}

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'POST' } });
  return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' });
}
