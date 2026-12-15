/* POST /api/website-check/report-mail  {"token": "…", "email": "…", "sprache": "de"|"en"}
   Schickt den fertigen Report (versiegelter Snapshot nach der KI-Analyse) als PDF an AICE.
   Empfänger kommt nur aus der Server-Konfiguration (lib/report-mail.mjs), nie aus der Anfrage.
   Antworten: 202 angenommen (Versand läuft im Hintergrund), 503 nicht eingerichtet (Browser nimmt
   dann den alten Weg über das Kontaktformular-Ziel), 4xx bei ungültiger Anfrage. */
import { oeffnen, pruefeEmail, antwortJson, leseAnfrage } from '../../../lib/check-siegel.mjs';
import { druckHtml } from '../../../lib/report-druck.mjs';
import { spracheAus } from '../../../lib/website-check.mjs';
import { mailEingerichtet, schonGesendet, sendeReport } from '../../../lib/report-mail.mjs';

export async function onRequestPost({ request, env, waitUntil }) {
  if (!mailEingerichtet(env)) return antwortJson(503, { fehler: 'Report-Mail nicht eingerichtet.' });
  const { antwort, body } = await leseAnfrage(request, 400000);
  if (antwort) return antwort;
  const mail = pruefeEmail(body.email, env);
  if (!mail.ok) return antwortJson(422, { fehler: mail.grund, feld: 'email' });
  const s = await oeffnen(body.token, env);
  if (s.fehler) return antwortJson(s.fehler === 'abgelaufen' ? 410 : 403, { fehler: 'Kein gültiger Report.' });
  if (!s.report.ki) return antwortJson(409, { fehler: 'Report noch nicht fertig.' });
  if (await schonGesendet(body.token)) return antwortJson(200, { ok: true, doppelt: true });

  const sprache = s.report.sprache ? spracheAus(s.report.sprache) : spracheAus(body.sprache);
  const html = druckHtml(s.report, { origin: new URL(request.url).origin, sprache });
  waitUntil(sendeReport({ daten: s.report, html, kunde: body.email.trim(), sprache, env })
    .catch(e => console.log('report-mail: Versand fehlgeschlagen', String(e))));
  return antwortJson(202, { ok: true });
}

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'POST' } });
  return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' });
}
