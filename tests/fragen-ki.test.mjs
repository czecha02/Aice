/* Auf die Startseite zugeschnittene Fragen und bester Umsatzwert. Ohne Netz: OpenAI und die Startseite sind nachgebaut. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { kiFragen, bereinigeFragen, seiteAlsText, bestwert, euroZahl } from '../lib/ki-analyse.mjs';
import { antwortPrompt } from '../lib/fragen.mjs';
import { beispielDaten } from '../lib/beispiel-daten.mjs';
import { swissHtml } from '../lib/report-swiss.mjs';
import { onRequestPost } from '../functions/api/website-check/typ.js';

const gut = () => ({ art: 's', ziel: { frage: 'Was soll dein Vasen-Shop als Nächstes schaffen?', antworten: ['Mehr Käufe bei Vasen', 'Mehr Firmenkunden – auch Hotels', 'Neue Serien schneller verkaufen'], beispiel: 'mehr Geschenksets' }, menge: { frage: 'Wie viele Vasen verschickst du im Monat?' }, bremse: { frage: 'Was bremst den Verkauf der Vasen am meisten?', antworten: ['Versand ist teuer', 'Zu wenige sehen die Vasen', 'Fotos kosten viel Zeit'], beispiel: 'zu viel Bruch' } });
const HTML = '<html><head><title>Vasen aus Japan</title><script>geheim()</script></head><body>' + '<p>Handgemachte Vasen &amp; Schalen für dein Zuhause.</p>'.repeat(5) + '</body></html>';

test('KI-Fragen: geprüft, sonst gelten die festen', () => {
  const f = bereinigeFragen(gut());
  assert.equal(f.typ, 's'); assert.equal(f.fragen.length, 3); assert.equal(f.fragen[1].antworten, undefined);
  assert.doesNotMatch(JSON.stringify(f), /[–—]/);
  for (const kaputt of [x => { x.art = 'z'; }, x => { x.ziel.antworten.pop(); }, x => { x.bremse.antworten[1] = x.bremse.antworten[0]; }, x => { x.menge.frage = ''; }, x => { x.ziel.frage = 'Kein Fragezeichen'; }, x => { x.bremse.antworten[0] = 'x'.repeat(200); }]) {
    const x = gut(); kaputt(x); assert.equal(bereinigeFragen(x), null);
  }
  assert.equal(bereinigeFragen(null), null);
});

test('KI-Fragen: bekommt nur Text der Seite, ein Aufruf ohne Websuche', async () => {
  const alt = globalThis.fetch; let body, n = 0;
  globalThis.fetch = async (u, i) => { n++; body = JSON.parse(i.body); return Response.json({ status: 'completed', output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(gut()) }] }], usage: {} }); };
  try {
    const f = await kiFragen(HTML, 'vasen.example', { OPENAI_API_KEY: 'test' }, { sprache: 'de' });
    assert.equal(f.fragen[0].antworten.length, 3); assert.equal(n, 1); assert.equal(body.tools, undefined);
    assert.match(body.input, /Vasen & Schalen/); assert.doesNotMatch(body.input, /geheim|<p>/);
    assert.equal(await kiFragen('<p>leer</p>', 'x.example', { OPENAI_API_KEY: 'test' }), null); assert.equal(n, 1);
  } finally { globalThis.fetch = alt; }
  assert.ok(seiteAlsText('<p>' + 'a '.repeat(50000)).length <= 7000);
});

test('Endpunkt: ohne erreichbare Seite oder KI immer eine brauchbare Antwort', async () => {
  const alt = globalThis.fetch; globalThis.fetch = async () => { throw new Error('offline'); };
  const ruf = (b, origin = 'http://localhost') => onRequestPost({ env: { OPENAI_API_KEY: 'test' }, request: new Request('http://localhost/api/website-check/typ', { method: 'POST', body: JSON.stringify(b), headers: { origin, 'content-type': 'application/json' } }) });
  try {
    const r = await ruf({ url: 'vasen.example', sprache: 'de' }); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { typ: 'a' });
    assert.equal((await ruf({ url: 'vasen.example' }, 'https://fremd.example')).status, 403);
  } finally { globalThis.fetch = alt; }
});

test('Umsatz: ein bester Wert, unplausible werden ersetzt, ohne Umsatz leer', () => {
  assert.equal(euroZahl('1,2 Mio. €'), 1200000); assert.equal(euroZahl('€6,800'), 6800); assert.equal(euroZahl('6.800 €'), 6800); assert.equal(euroZahl(''), null);
  assert.equal(bestwert({ wahrscheinlich: '6.800 €', von: '5.000 €', bis: '9.000 €' }, 'de'), '6.800 €');
  assert.equal(bestwert({ wahrscheinlich: '68.000 €', von: '1.700 €', bis: '17.000 €' }, 'de'), '5.400 €');
  assert.equal(bestwert({ von: '€1,700', bis: '€17,000' }, 'en'), '€5,400');
  assert.equal(bestwert({ wahrscheinlich: '500 €', von: '0 €', bis: '3.000 €' }, 'de'), ''); assert.equal(bestwert({}, 'de'), '');
  for (const sp of ['de', 'en']) {
    const d = structuredClone(beispielDaten(sp)), h = swissHtml(d, { sprache: sp });
    assert.match(h, sp === 'en' ? /about €31,000<\/p>\s*<p class="sw-ue-b">Realistic range: €24,000 to €40,000/ : /rund 31\.000 €<\/p>\s*<p class="sw-ue-b">Realistischer Bereich: 24\.000 € bis 40\.000 €/);
    assert.match(h, /sw-ug-mal/); // die Kästen ergeben malgenommen den besten Wert
    delete d.ki.synthese.umsatz_schaetzung.wahrscheinlich; assert.doesNotMatch(swissHtml(d, { sprache: sp }), /class="sw-ue-b"/); // ältere Reports
  }
});

test('Prompt: Spanne wird eingegrenzt, genaue Zahl übernommen, Analyse bleibt Grundlage', () => {
  const genau = 's000~' + btoa(JSON.stringify(['', '35', ''])).replace(/=+$/, '');
  assert.match(antwortPrompt('s020', 'de'), /NICHT beide Enden/); assert.match(antwortPrompt(genau, 'de'), /unverändert/); assert.doesNotMatch(antwortPrompt(genau, 'de'), /NICHT beide Enden/);
  assert.match(antwortPrompt('s242', 'de'), /NICHT erwähnen/); assert.match(antwortPrompt('s242', 'en'), /do NOT mention/);
});
