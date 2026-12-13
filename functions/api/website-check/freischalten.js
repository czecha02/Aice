/* POST /api/website-check/freischalten  {"token": "…", "email": "…"}
   Öffnet den versiegelten Snapshot erst mit gültiger E-Mail-Adresse.
   Die Adresse wird nur geprüft: nicht gespeichert, nicht geloggt, nicht weitergegeben, kein Versand. */
import { oeffnen, pruefeEmail, antwortJson, leseAnfrage } from '../../../lib/check-siegel.mjs';

export async function onRequestPost({ request, env }) {
  const { antwort, body } = await leseAnfrage(request, 400000);
  if (antwort) return antwort;
  const mail = pruefeEmail(body.email, env);
  if (!mail.ok) return antwortJson(422, { fehler: mail.grund, feld: 'email' });
  const s = await oeffnen(body.token, env);
  if (s.fehler === 'abgelaufen') return antwortJson(410, { fehler: 'Dieser Report ist abgelaufen. Bitte die Prüfung neu starten.' });
  if (s.fehler) return antwortJson(403, { fehler: 'Kein gültiger Report. Bitte die Prüfung neu starten.' });
  return antwortJson(200, s.report);
}

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'POST' } });
  return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' });
}
