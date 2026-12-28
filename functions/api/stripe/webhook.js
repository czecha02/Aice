/* POST /api/stripe/webhook: Stripe meldet checkout.session.completed.
   Prüft die Signatur, legt die Bestellung in KV an und antwortet sofort. Die Arbeit macht /api/stripe/verarbeiten.
   Mit dem optionalen Secret GITHUB_DISPATCH_TOKEN (fein begrenzt: nur dieses Repo, „Actions: Read and write“) startet der
   Webhook den Workflow direkt. Ohne das Secret wartet die Bestellung auf den nächsten Zeitplan-Lauf, das kann dauern. */
import { antwortJson } from '../../../lib/check-siegel.mjs';
import { pruefeSignatur, legeAn, orderKv, SESSION } from '../../../lib/bestellung.mjs';

const WORKFLOW = 'https://api.github.com/repos/czecha02/Aice/actions/workflows/orders-cron.yml/dispatches';

async function starteWorkflow(env) {
  if (!env.GITHUB_DISPATCH_TOKEN) return;
  try {
    const r = await fetch(WORKFLOW, { method: 'POST', body: JSON.stringify({ ref: 'main' }), headers: {
      authorization: 'Bearer ' + env.GITHUB_DISPATCH_TOKEN, accept: 'application/vnd.github+json', 'content-type': 'application/json', 'user-agent': 'aice-bestellung' } });
    if (!r.ok) console.error('stripe-webhook: Workflow-Start fehlgeschlagen', r.status);
  } catch (e) { console.error('stripe-webhook: Workflow-Start fehlgeschlagen'); }
}

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.STRIPE_WEBHOOK_SECRET || !orderKv(env)) return antwortJson(503, { fehler: 'Nicht eingerichtet.' });
  const body = await request.text();
  if (body.length > 500000 || !await pruefeSignatur(body, request.headers.get('stripe-signature'), env.STRIPE_WEBHOOK_SECRET)) return antwortJson(400, { fehler: 'Ungültige Signatur.' });
  let ereignis;
  try { ereignis = JSON.parse(body); } catch (e) { return antwortJson(400, { fehler: 'Ungültige Anfrage.' }); }
  const session = ereignis && ereignis.data && ereignis.data.object;
  if (ereignis.type !== 'checkout.session.completed' || !session || !SESSION.test(session.id || '')) return antwortJson(200, { ok: true });
  try {
    const r = await legeAn(env, session);
    if (r.melden) waitUntil(r.melden());
    else if (r.bestellung) waitUntil(starteWorkflow(env));
  } catch (e) {
    console.error('stripe-webhook: Bestellung nicht gespeichert');
    return antwortJson(500, { fehler: 'Bitte erneut senden.' }); // Stripe wiederholt die Zustellung
  }
  return antwortJson(200, { ok: true });
}

export function onRequest() { return antwortJson(405, { fehler: 'Nur POST.' }, { allow: 'POST' }); }
