/* Bezahltes Screening: Signatur, Webhook, alle Schritte, Freigabe, Doppelungen, Fehler. Ohne Netz: KV und fetch sind nachgebaut. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { pruefeSignatur, leseReferenz, bereinigeDomain, maskiereMail, listeBestellungen, ladeBestellung } from '../lib/bestellung.mjs';
import * as webhook from '../functions/api/stripe/webhook.js';
import * as status from '../functions/api/stripe/status.js';
import * as verarbeiten from '../functions/api/stripe/verarbeiten.js';
import * as intern from '../functions/intern/bestellung.js';
import { onRequestGet as dashboard } from '../functions/intern/check-usage.js';

const SECRET = 'whsec_nur_fuer_tests', PASS = 'synthetic-test-password-not-for-production';
const sign = (body, t = Math.floor(Date.now() / 1000), s = SECRET) => `t=${t},v1=${createHmac('sha256', s).update(t + '.' + body).digest('hex')}`;

function kv() {
  const m = new Map();
  return { m,
    async put(k, v, o = {}) { m.set(k, { v: typeof v === 'string' ? v : new Uint8Array(v), metadata: o.metadata || null }); },
    async get(k, t) { const e = m.get(k); return !e ? null : t === 'json' ? JSON.parse(e.v) : e.v; },
    async getWithMetadata(k, o) { const e = m.get(k); return { value: !e ? null : o.type === 'arrayBuffer' ? new Response(e.v).arrayBuffer ? await new Response(e.v).arrayBuffer() : null : new Response(e.v).body, metadata: e ? e.metadata : null }; },
    async delete(k) { m.delete(k); },
    async list({ prefix }) { return { keys: [...m].filter(([k]) => k.startsWith(prefix)).map(([name, e]) => ({ name, metadata: e.metadata })), list_complete: true }; } };
}
function umgebung(extra = {}) {
  return { STRIPE_WEBHOOK_SECRET: SECRET, ORDER_CRON_KEY: 'cron-test', CHECK_ARCHIVE_KV: kv(), CHECK_USAGE_KV: kv(), CHECK_USAGE_ENABLED: '1', CHECK_ARCHIVE_ENABLED: '1',
    CHECK_USAGE_ADMIN_SECRET: PASS, CHECK_FIXTURES: '1', WEBSITE_CHECK_RESEND_API_KEY: 'test', CF_ACCOUNT_ID: 'test', CF_API_TOKEN: 'test', ...extra };
}
let mails = [], resendStatus = 200, pdfOk = true;
globalThis.fetch = async (url, init) => {
  if (String(url).includes('api.resend.com')) {
    if (resendStatus !== 200) return new Response('kaputt für kundin@example.com', { status: resendStatus });
    mails.push({ ...JSON.parse(init.body), key: init.headers['idempotency-key'] }); return Response.json({ id: 'x' });
  }
  if (String(url).includes('api.cloudflare.com')) return pdfOk ? new Response('%PDF-test', { headers: { 'content-type': 'application/pdf' } }) : new Response('', { status: 500 });
  throw new Error('Unerwarteter Aufruf: ' + url);
};
const session = (id, extra = {}) => ({ id, payment_status: 'paid', amount_total: 4900, currency: 'eur', client_reference_id: 'lang_aice_test__' + Math.floor(Date.now() / 1000).toString(36) + '__de', customer_details: { email: 'kundin@example.com' }, ...extra });
async function melde(env, s, type = 'checkout.session.completed', kopf) {
  const body = JSON.stringify({ type, data: { object: s } }), warte = [];
  const r = await webhook.onRequestPost({ env, waitUntil: p => warte.push(p), request: new Request('http://localhost/api/stripe/webhook', { method: 'POST', body, headers: { 'stripe-signature': kopf || sign(body) } }) });
  await Promise.all(warte); return r.status;
}
async function schritt(env, key = 'cron-test') {
  const r = await verarbeiten.onRequestPost({ env, waitUntil() {}, request: new Request('http://localhost/api/stripe/verarbeiten', { method: 'POST', headers: { 'x-aice-key': key } }) });
  return { code: r.status, ...await r.json() };
}
const stand = async (env, id) => (await status.onRequestGet({ env, request: new Request('http://localhost/api/stripe/status?session_id=' + id) })).json();
const auth = { authorization: 'Basic ' + btoa('aik:' + PASS) };
const freigabe = (env, id, felder, kopf = { origin: 'http://localhost' }) => intern.onRequestPost({ env, request: new Request('http://localhost/intern/bestellung?id=' + id, { method: 'POST', headers: { ...auth, ...kopf }, body: new URLSearchParams(felder) }) });
const reset = () => { mails = []; resendStatus = 200; pdfOk = true; };

test('Signatur: gültig, ungültig, abgelaufen', async () => {
  const body = '{"a":1}', jetzt = Math.floor(Date.now() / 1000);
  assert.equal(await pruefeSignatur(body, sign(body), SECRET), true);
  assert.equal(await pruefeSignatur(body, sign(body) + ',v1=' + '0'.repeat(64), SECRET), true);
  assert.equal(await pruefeSignatur(body + ' ', sign(body), SECRET), false);
  assert.equal(await pruefeSignatur(body, sign(body, jetzt, 'falsch'), SECRET), false);
  assert.equal(await pruefeSignatur(body, sign(body, jetzt - 301), SECRET), false);
  assert.equal(await pruefeSignatur(body, '', SECRET), false);
  assert.equal(await pruefeSignatur(body, sign(body), ''), false);
});

test('Domain, Referenz und Maske', () => {
  assert.equal(bereinigeDomain('https://Dein-Shop.de/pfad?x=1'), 'dein-shop.de');
  for (const x of ['', 'localhost', 'a b.de', 'x..de', 'dein-shop.de:80']) assert.equal(bereinigeDomain(x), '');
  const r = leseReferenz('www_dein-shop_de__' + Math.floor(Date.now() / 1000).toString(36) + '__en');
  assert.equal(r.domain, 'www.dein-shop.de'); assert.equal(r.sprache, 'en'); assert.ok(r.zustimmung);
  assert.deepEqual(leseReferenz(null), { domain: '', zustimmung: '', sprache: 'de' });
  assert.equal(maskiereMail('kundin@example.com'), 'ku…@example.com');
});

test('Ganzer Ablauf: Zahlung, sechs Schritte, Freigabe, genau eine Kundenmail', async () => {
  reset(); const env = umgebung(), id = 'cs_test_ablauf123';
  assert.equal(await melde(env, session(id)), 200);
  assert.ok((await ladeBestellung(env, id)).zustimmung);
  assert.deepEqual(await stand(env, id), { status: 'neu' });
  assert.equal((await schritt(env, 'falsch')).code, 403);
  for (let i = 0; i < 6; i++) { const r = await schritt(env); assert.equal(r.ok, true, 'Schritt ' + i); assert.equal(r.offen, i < 5); }
  assert.deepEqual(await stand(env, id), { status: 'in_arbeit' });
  assert.equal((await schritt(env)).bearbeitet, false);
  // Vor der Freigabe geht nur der Hinweis an AICE raus
  assert.deepEqual(mails.map(m => m.to[0]), ['hallo@myaice.de']);
  const entwurf = await intern.onRequestGet({ env, request: new Request('http://localhost/intern/bestellung?datei=1&id=' + id, { headers: auth }) });
  assert.equal(await entwurf.text(), '%PDF-test');
  assert.equal((await intern.onRequestGet({ env, request: new Request('http://localhost/intern/bestellung?id=' + id) })).status, 401);
  assert.equal((await freigabe(env, id, { geprueft: '1' }, { origin: 'https://fremd.example' })).status, 403);
  assert.equal((await freigabe(env, id, {})).status, 422);
  assert.equal(mails.length, 1);
  assert.equal((await freigabe(env, id, { geprueft: '1', einschaetzung: 'Gute Basis.' })).status, 200);
  assert.equal(mails.length, 2);
  const m = mails[1];
  assert.deepEqual([m.to, m.bcc, m.reply_to], [['kundin@example.com'], ['hallo@myaice.de'], 'hallo@myaice.de']);
  assert.ok(m.text.includes(id) && m.attachments[0].filename.endsWith('.pdf') && !m.text.includes('Verwendung von KI'));
  assert.deepEqual(await stand(env, id), { status: 'versendet' });
  // Zweiter Webhook und zweite Freigabe lösen nichts mehr aus
  assert.equal(await melde(env, session(id)), 200);
  assert.equal((await schritt(env)).bearbeitet, false);
  assert.equal((await freigabe(env, id, { geprueft: '1' })).status, 409);
  assert.equal(mails.length, 2);
  const html = await (await dashboard({ env, request: new Request('http://localhost/intern/check-usage', { headers: auth }) })).text();
  assert.ok(html.includes('Bezahlte Screenings') && html.includes(id) && html.includes('ku…@example.com') && !html.includes('kundin@example.com'));
  assert.match(html.split('id="bestellungen"')[1].split('</section>')[0], /datei=archive/);
});

test('Falscher Betrag, unbezahlt, ohne Domain oder Adresse: manuell mit einer Mail', async () => {
  const faelle = { betrag: { amount_total: 100 }, waehrung: { currency: 'usd' }, offen: { payment_status: 'unpaid' }, domain: { client_reference_id: null }, mail: { customer_details: null } };
  for (const [name, extra] of Object.entries(faelle)) {
    reset(); const env = umgebung(), id = 'cs_test_manuell' + name;
    assert.equal(await melde(env, session(id, extra)), 200);
    await melde(env, session(id, extra));
    assert.deepEqual(await stand(env, id), { status: 'manuell' }, name);
    assert.equal((await schritt(env)).bearbeitet, false);
    assert.equal(mails.length, 1, name); assert.deepEqual(mails[0].to, ['hallo@myaice.de']);
    assert.ok(!mails[0].text.includes('kundin@'));
  }
});

test('Falsche Signatur und andere Ereignisse legen nichts an', async () => {
  reset(); const env = umgebung();
  assert.equal(await melde(env, session('cs_test_falsch123'), undefined, 't=1,v1=00'), 400);
  assert.equal(await melde(env, session('cs_test_anders123'), 'checkout.session.expired'), 200);
  assert.equal((await listeBestellungen(env)).length, 0);
});

test('Fehler im Schritt: drei Versuche, dann manuell und genau eine Mail', async () => {
  reset(); const env = umgebung(), id = 'cs_test_fehler123';
  await melde(env, session(id, { client_reference_id: 'gibt-es-nicht_aice_test' }));
  for (let i = 1; i <= 3; i++) {
    assert.equal((await schritt(env)).ok, false);
    assert.equal(mails.length, i === 3 ? 1 : 0);
    assert.equal((await schritt(env)).bearbeitet, false); // Pause vor dem nächsten Versuch
    const e = env.CHECK_ARCHIVE_KV.m.get('order:' + id); if (e.metadata) e.metadata.nicht_vor = 0;
  }
  assert.deepEqual(await stand(env, id), { status: 'manuell' });
  assert.ok((await listeBestellungen(env))[0].fehler);
});

test('Versandfehler bleibt sichtbar und lässt sich wiederholen, ohne PDF geht HTML mit', async () => {
  reset(); const env = umgebung(), id = 'cs_test_versand123';
  await melde(env, session(id)); for (let i = 0; i < 6; i++) await schritt(env);
  resendStatus = 500; pdfOk = false;
  assert.equal((await freigabe(env, id, { geprueft: '1' })).status, 409);
  const [b] = await listeBestellungen(env);
  assert.equal(b.status, 'freigabe'); assert.match(b.fehler, /Resend 500/); assert.ok(!b.fehler.includes('kundin@'));
  resendStatus = 200;
  assert.equal((await freigabe(env, id, { geprueft: '1', vermerk: '1' })).status, 200);
  const m = mails.at(-1); assert.ok(m.attachments[0].filename.endsWith('.html') && m.text.includes('Verwendung von KI'));
});

test('Sperre: gleichzeitige Bearbeitung wird übersprungen', async () => {
  reset(); const env = umgebung(), id = 'cs_test_sperre123';
  await melde(env, session(id)); await env.CHECK_ARCHIVE_KV.put('order:' + id + ':lock', '1');
  assert.deepEqual(await schritt(env), { code: 200, bearbeitet: false, offen: true });
});

test('Antworten auf die drei Fragen kommen bis in die Bestellung und den Entwurf', async () => {
  reset(); const env = umgebung(), id = 'cs_test_fragen12345', ref = 'lang_aice_test__' + Math.floor(Date.now() / 1000).toString(36) + '__de__133';
  assert.equal(await melde(env, session(id, { client_reference_id: ref })), 200);
  assert.equal((await ladeBestellung(env, id)).antworten, '133');
  for (let i = 0; i < 6; i++) assert.equal((await schritt(env)).ok, true);
  const o = await ladeBestellung(env, id); assert.equal(o.status, 'freigabe');
  const s = JSON.parse(env.CHECK_ARCHIVE_KV.m.get('order:' + id + ':state').v);
  assert.equal(s.daten.ki.antworten[1].antwort, '11 bis 50');
  assert.ok(mails.some(m => JSON.stringify(m).includes('Zu viel Handarbeit im Alltag')));
});
