/* POST /api/website-check/freischalten  {"token": "…", "email": "…", "sprache": "de"|"en"}
   Öffnet den versiegelten Snapshot erst mit gültiger E-Mail-Adresse. Meldungen in der Sprache der Anfrage;
   der Report selbst ist bereits in der Sprache, mit der die Prüfung gestartet wurde (daten.sprache).
   Die Benachrichtigung an AICE (hallo@myaice.de) schickt der Browser nach der Freischaltung über das
   Kontaktformular-Ziel (FormSubmit); vom Server aus blockt FormSubmit (Rate Limit auf Cloudflare-Adressen). */
import { oeffnen, pruefeEmail, antwortJson, leseAnfrage } from '../../../lib/check-siegel.mjs';
import { spracheAus, serverText } from '../../../lib/website-check.mjs';

export async function onRequestPost({ request, env }) {
  const { antwort, body } = await leseAnfrage(request, 400000);
  if (antwort) return antwort;
  const S = (text) => serverText(text, spracheAus(body.sprache));
  const mail = pruefeEmail(body.email, env);
  if (!mail.ok) return antwortJson(422, { fehler: S(mail.grund), feld: 'email' });
  const s = await oeffnen(body.token, env);
  if (s.fehler === 'abgelaufen') return antwortJson(410, { fehler: S('Dieser Report ist abgelaufen. Bitte die Prüfung neu starten.') });
  if (s.fehler) return antwortJson(403, { fehler: S('Kein gültiger Report. Bitte die Prüfung neu starten.') });
  return antwortJson(200, s.report);
}

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'POST' } });
  return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' });
}
