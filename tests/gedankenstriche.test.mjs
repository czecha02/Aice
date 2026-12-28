import test from 'node:test';
import assert from 'node:assert/strict';
import { ohneStriche } from '../lib/laien.mjs';
import { swissHtml } from '../lib/report-swiss.mjs';
import { kurzHtml } from '../lib/report-kurz.mjs';
import { slidesHtml } from '../lib/report-slides.mjs';
import { beispielDaten } from '../lib/beispiel-daten.mjs';
import { kiKurzBeispiel, bereinigeFelder } from '../lib/ki-analyse.mjs';

const sichtbar = h => h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, '\n');

test('Spannen, Einschübe und leere Werte werden ausgeschrieben', () => {
  const f = x => ohneStriche('<p>' + x + '</p>').slice(3, -4);
  assert.equal(f('3.400–13.400 €'), '3.400 bis 13.400 €');
  assert.equal(f('80 € – 120 €'), '80 € bis 120 €');
  assert.equal(f('1–2 %'), '1 bis 2 %');
  assert.equal(f('Gut – und günstig'), 'Gut, und günstig');
  assert.equal(f('–'), 'k. A.');
  assert.equal(ohneStriche('<p>1–2</p>', true), '<p>1 to 2</p>');
  assert.equal(ohneStriche('<a href="https://x.example/a–b">x</a>'), '<a href="https://x.example/a–b">x</a>');
});

for (const sprache of ['de', 'en']) test('Kein Report zeigt lange Gedankenstriche, auch nicht aus KI-Texten (' + sprache + ')', () => {
  const d = beispielDaten(sprache), k = structuredClone(d);
  d.ki.synthese.kurzbefund = 'Gut – aber 10–20 % — ausbaufähig'; d.ki.profil.usp = 'A – B';
  k.ki = kiKurzBeispiel(k.checks[0].report, sprache);
  for (const html of [swissHtml(d, { sprache }), slidesHtml(d, { sprache }), kurzHtml(k, { sprache })]) assert.ok(!/[–—]/.test(sichtbar(html)), (/.{20}[–—].{20}/.exec(sichtbar(html)) || [])[0]);
});

test('Kundschaft je Feld: tote Seiten, das eigene Unternehmen und unbelegte Zahlen fallen weg', async () => {
  const feld = (name, url, text, burl) => ({ kundschaft: 'Paare', suchen: 'a', zahlen: 'b', erreichen: 'c', vorbild: { name, was: 'x', url }, beleg: { text, url: burl } });
  const seiten = { 'https://gut.example/': { status: 200, html: '<p>Musterhaus fertigt nach Maß</p>' }, 'https://tot.example/': { status: 404, html: '' }, 'https://studie.example/': { status: 200, html: '<p>Rund 48 % kaufen online</p>' } };
  const f = await bereinigeFelder({
    produkt: feld('Musterhaus', 'https://gut.example/', '48 % kaufen online', 'https://studie.example/'),
    plattform: feld('Totgesagt', 'https://tot.example/', '71 % kaufen online', 'https://studie.example/'),
    projekt: feld('Ich selbst', 'https://www.eigene.example/', '', ''),
    loesung: feld('Fremdname', 'https://gut.example/', 'Ohne Adresse', ''),
  }, 'eigene.example', async u => seiten[u] || null);
  assert.equal(f.produkt.vorbild.name, 'Musterhaus');
  assert.equal(f.produkt.beleg.text, '48 % kaufen online');
  assert.deepEqual([f.plattform.vorbild, f.plattform.beleg, f.projekt.vorbild, f.loesung.vorbild, f.loesung.beleg], [null, null, null, null, null]);
});
