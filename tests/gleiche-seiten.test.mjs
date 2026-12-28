import test from 'node:test';
import assert from 'node:assert/strict';
import { beispielDaten } from '../lib/beispiel-daten.mjs';
import { swissHtml } from '../lib/report-swiss.mjs';
import { slidesHtml } from '../lib/report-slides.mjs';

const text = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const seiten = h => h.split(/(?=<section )/).slice(1).map(s => s.slice(0, s.lastIndexOf('</section>')));

for (const sprache of ['de', 'en']) {
  test(`Website, PDF und Slides haben dieselben Seiten mit demselben Text (${sprache})`, () => {
    const d = beispielDaten(sprache);
    const web = seiten(swissHtml(d, { sprache })).map(text), pdf = seiten(swissHtml(d, { sprache, druck: true })).map(text), slides = seiten(slidesHtml(d, { sprache })).map(text);
    assert.ok(web.length > 20, String(web.length));
    assert.deepEqual(pdf, web);
    assert.deepEqual(slides, web);
  });
}

test('Umsatzvergleich: Seite ist da, ein Warenwert zählt nicht als Jahresumsatz', () => {
  const d = structuredClone(beispielDaten('de')), k = d.ki;
  k.wettbewerber.push({ name: 'Marktplatz Q' });
  k.synthese.wettbewerber_strategien.push({ name: 'Marktplatz Q', umsatz_von: '120 € Warenwert', umsatz_bis: '600 € Warenwert', umsatz_herkunft: 'schaetzung' });
  const s = seiten(swissHtml(d, { druck: true })).find(x => x.includes('sw-uvergleich'));
  assert.ok(s && /Marktplatz Q[\s\S]*nicht schätzbar/.test(s));
  assert.ok(!/Warenwert/.test(s));
});

test('Slides: Kennungen kommen nicht doppelt auf die Webseite', () => {
  const d = beispielDaten('de'), ids = h => [...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
  const web = new Set(ids(swissHtml(d, {})));
  assert.deepEqual(ids(slidesHtml(d, {})).filter(i => web.has(i)), []);
});

test('Umsatzvergleich: ein Riese macht die anderen Balken nicht unsichtbar', () => {
  const d = structuredClone(beispielDaten('de'));
  d.ki.wettbewerber.push({ name: 'Riese AG', umsatz: '90 Mio. €', umsatz_quelle_url: 'https://riese.example/' });
  const s = seiten(swissHtml(d, {})).find(x => x.includes('sw-uvergleich'));
  assert.ok(/Riese AG ist um ein Vielfaches größer/.test(s) && /sw-uv-riese/.test(s));
  assert.ok(/left:57\.1%/.test(s), 'Mitbewerber B behält seinen Platz auf der Skala');
});
