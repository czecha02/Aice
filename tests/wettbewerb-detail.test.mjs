import test from 'node:test';
import assert from 'node:assert/strict';
import { zahlenBelegt, bereinigeDetail } from '../lib/ki-analyse.mjs';

test('Zahlen werden unabhängig von der Schreibweise gefunden', () => {
  assert.equal(zahlenBelegt('ab 49 €', '<p>nur 49,00 €</p>'), true);
  assert.equal(zahlenBelegt('1.200 €', '<b>1200.00</b>'), true);
  assert.equal(zahlenBelegt('4,90 €', '<b>4.9</b>'), true);
  assert.equal(zahlenBelegt('39 €', '<p>nur 49,00 €</p>'), false);
  assert.equal(zahlenBelegt('39 €', '<style>a{width:39px}</style><p>49 €</p>'), false);
});

test('Nur Fundstellen auf der Website des Anbieters zählen, tote Seiten fallen weg', async () => {
  const f = (wert, url) => ({ wert, url });
  const x = { fakten: { einstieg: f('Becher 15 €', 'https://www.laden.example/a'), beispiel: f('Set 60 €', 'https://andere.example/a'), lieferung: f('2 Tage', 'https://laden.example/weg'), konditionen: f('nicht gefunden', 'https://laden.example/a'), zahlung: f('Karte', ''), extras: f('10 % Rabatt', 'https://www.laden.example/a') },
    lob: [{ text: 'schnell', url: 'https://bewertung.example/' }, { text: 'ohne Quelle', url: '' }], kritik: [{ text: 'x', url: 'javascript:alert(1)' }] };
  const d = await bereinigeDetail(x, { name: 'Laden', domain: 'laden.example' }, async u => (u.endsWith('/weg') ? { status: 404, html: '' } : { status: 200, html: '<p>Becher 15,00 €</p>' }));
  assert.deepEqual(Object.keys(d.fakten), ['einstieg', 'extras']);
  assert.equal(d.fakten.einstieg.belegt, true);
  assert.equal(d.fakten.extras.belegt, false);
  assert.equal(d.lob.length, 1);
  assert.equal(d.kritik.length, 0);
});

test('Nicht abrufbare Seite: Angabe bleibt, gilt aber nicht als belegt', async () => {
  const d = await bereinigeDetail({ fakten: { einstieg: { wert: '15 €', url: 'https://laden.example/' } } }, { name: 'L', domain: 'laden.example' }, async () => null);
  assert.equal(d.fakten.einstieg.belegt, false);
});
