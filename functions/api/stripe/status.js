/* GET /api/stripe/status?session_id=…  → {status:"neu"|"in_arbeit"|"versendet"|"manuell"}, ohne Personenbezug */
import { antwortJson } from '../../../lib/check-siegel.mjs';
import { oeffentlicherStatus, orderKv, SESSION } from '../../../lib/bestellung.mjs';

export async function onRequestGet({ request, env }) {
  const id = new URL(request.url).searchParams.get('session_id') || '';
  if (!SESSION.test(id)) return antwortJson(400, { fehler: 'Ungültige Anfrage.' });
  if (!orderKv(env)) return antwortJson(503, { fehler: 'Nicht eingerichtet.' });
  return antwortJson(200, { status: await oeffentlicherStatus(env, id) });
}

export function onRequest() { return antwortJson(405, { fehler: 'Nur GET.' }, { allow: 'GET' }); }
