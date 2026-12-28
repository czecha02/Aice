/* Drei Fragen vor dem Advanced Report: Code, Stripe-Referenz, Prompt und Anzeige im Report */
import test from 'node:test';
import assert from 'node:assert/strict';
import { FRAGEN, leseAntworten, antwortListe, antwortPrompt } from '../lib/fragen.mjs';
import { leseReferenz } from '../lib/bestellung.mjs';
import { beispielDaten } from '../lib/beispiel-daten.mjs';
import { swissHtml } from '../lib/report-swiss.mjs';

test('Genau drei Fragen, nur gültige Codes', () => {
  assert.equal(FRAGEN.length, 3);
  assert.equal(leseAntworten('130'), '130'); assert.equal(leseAntworten('455'), '455');
  for (const x of ['', null, undefined, '000', '13', '1300', '555', '160', 'abc', '1 0', {}, ['130', '1']]) assert.equal(leseAntworten(x), '', String(x));
  assert.deepEqual(antwortListe('103', 'de').map(x => x.antwort), ['Mehr neue Kundschaft gewinnen', 'Zu viel Handarbeit im Alltag']);
});

test('Referenz: mit und ohne Antworten, nur erlaubte Zeichen', () => {
  const zeit = Math.floor(Date.now() / 1000).toString(36), alt = 'dein-shop_de__' + zeit + '__de', neu = alt + '__231';
  assert.match(neu, /^[A-Za-z0-9_-]{1,200}$/);
  assert.equal('antworten' in leseReferenz(alt), false);
  assert.equal(leseReferenz(neu).antworten, '231'); assert.equal(leseReferenz(neu).domain, 'dein-shop.de'); assert.equal(leseReferenz(neu).sprache, 'de');
  assert.equal('antworten' in leseReferenz(alt + '__999'), false);
});

test('Prompt: leer ohne Antworten, Umsatz rechnet mit der Angabe', () => {
  assert.equal(antwortPrompt('', 'de'), ''); assert.equal(antwortPrompt('000', 'de', 'markt'), '');
  for (const sp of ['de', 'en']) {
    assert.match(antwortPrompt('133', sp), /herkunft angabe/);
    assert.match(antwortPrompt('113', sp), /0 €|€0/);
    assert.doesNotMatch(antwortPrompt('103', sp), /umsatz_schaetzung/);
    assert.doesNotMatch(antwortPrompt('133', sp) + antwortPrompt('133', sp, 'markt'), /[–—]/);
  }
});

test('Report zeigt die Antworten nur, wenn es welche gibt', () => {
  for (const sp of ['de', 'en']) {
    const d = structuredClone(beispielDaten(sp));
    assert.doesNotMatch(swissHtml(d, { sprache: sp }), /class="sw-eigene"/);
    d.ki.antworten = antwortListe('133', sp);
    d.ki.synthese.umsatz_schaetzung.annahmen[0].herkunft = 'angabe';
    const h = swissHtml(d, { sprache: sp });
    assert.match(h, /class="sw-eigene"/);
    assert.match(h, sp === 'en' ? /Your answer/ : /Deine Angabe/);
  }
});
