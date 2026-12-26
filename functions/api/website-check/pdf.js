import { archivieren } from '../../../lib/check-archive.mjs';
import { checkEreignis } from '../../../lib/check-usage.mjs';
/* POST /api/website-check/pdf  {"token": "…", "email": "…", "sprache": "de"|"en"}  oder  {"beispiel": true, "sprache": …}
   Liefert den A4-Report als druckfertiges HTML aus demselben versiegelten Snapshot.
   Sprache: die im Snapshot versiegelte (daten.sprache), sonst die der Anfrage; Beispiel nach Anfrage.
   Ohne gültige E-Mail-Adresse kein Report. Kein neuer Scan, kein Versand; die Adresse steht nicht im Dokument. */
import { oeffnen, pruefeEmail, antwortJson, leseAnfrage } from '../../../lib/check-siegel.mjs';
import { hatAdvancedZugang } from '../../../lib/advanced-zugang.mjs';
import { druckHtml, istAdvanced } from '../../../lib/report-druck.mjs';
import { beispielDaten } from '../../../lib/beispiel-daten.mjs';
import { spracheAus, serverText } from '../../../lib/website-check.mjs';

function html(text) {
  return new Response(text, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff' },
  });
}

export async function onRequestPost({ request, env, waitUntil }) {
  const { antwort, body } = await leseAnfrage(request, 400000);
  if (antwort) return antwort;
  const sprache = spracheAus(body.sprache);
  const S = (text) => serverText(text, sprache);
  if (body.beispiel === true) return html(druckHtml(beispielDaten(sprache), { sprache }));
  const mail = pruefeEmail(body.email, env);
  if (!mail.ok) return antwortJson(422, { fehler: S(mail.grund), feld: 'email' });
  const s = await oeffnen(body.token, env);
  if (s.fehler === 'abgelaufen') return antwortJson(410, { fehler: S('Dieser Report ist abgelaufen. Bitte die Prüfung neu starten.') });
  if (s.fehler) return antwortJson(403, { fehler: S('Kein gültiger Report. Bitte die Prüfung neu starten.') });
  // Persönlicher Text von AICE: nur im Advanced-Report und nur mit gültigem Zugang
  const einschaetzung = typeof body.einschaetzung === 'string' && body.einschaetzung.trim() && istAdvanced(s.report) && await hatAdvancedZugang(body.zugang, env)
    ? body.einschaetzung.trim().slice(0, 1500) : '';
  const dokument = druckHtml(s.report, { sprache: s.report.sprache ? spracheAus(s.report.sprache) : sprache, einschaetzung });
  const speicherung = archivieren(env,s.report,'html',dokument).then(archiv =>
    checkEreignis(env,s.report.checks?.[0]?.report,{art:'druck',status:!s.report.ki ? 'technik' : istAdvanced(s.report) ? 'deep_dive' : 'kurz',archiv}));
  if (waitUntil) waitUntil(speicherung); else await speicherung;
  return html(dokument);
}

export function onRequest({ request }) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'POST' } });
  return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' });
}
