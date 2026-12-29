/* Fragen vor dem Advanced Report: Bögen je Art, Erkennung, Code, Stripe-Referenz, Prompt und Anzeige im Report */
import test from 'node:test';
import assert from 'node:assert/strict';
import { FRAGEN, FRAGEBOEGEN, TYPEN, leseAntworten, antwortListe, antwortPrompt, typVon, erkenneTyp, hatMenge } from '../lib/fragen.mjs';
import { leseReferenz } from '../lib/bestellung.mjs';
import { beispielDaten } from '../lib/beispiel-daten.mjs';
import { swissHtml } from '../lib/report-swiss.mjs';

test('Bögen: Shop, Termine, Projekte, allgemein; Mengenfrage beginnt mit „noch keine“', () => {
  assert.deepEqual(TYPEN, ['s', 't', 'p', 'a']);
  for (const [typ, b] of Object.entries(FRAGEBOEGEN)) {
    assert.ok(b.fragen.length >= 3 && b.fragen.length <= 9, typ);
    for (const f of b.fragen) {
      assert.ok(f.antworten.length >= 2 && f.antworten.length <= 9, typ + ': ' + f.frage[0]);
      for (const a of [...f.antworten, f.frage, f.kurz]) assert.ok(a[0] && a[1] && !/[–—]/.test(a.join(' ')), typ + ': ' + a[0]);
    }
    const m = b.fragen.filter(f => f.menge);
    assert.equal(m.length, 1, typ);
    assert.equal(m[0].antworten[0][0], 'Noch keine', typ);
  }
});

test('Neue Codes mit Art, alte dreistellige bleiben gültig', () => {
  assert.equal(leseAntworten('s2412'), 's2412'); assert.equal(typVon('s2412'), 's');
  assert.equal(leseAntworten('t1000'), 't1000'); assert.equal(leseAntworten('p0505'), 'p0505'); assert.equal(leseAntworten('a130'), 'a130');
  assert.equal(typVon('130'), 'a');
  for (const x of ['s0000', 's241', 's24120', 's7412', 'x1111', 'S2412', 't1161', 'p 505', 's24_1']) assert.equal(leseAntworten(x), '', x);
  assert.deepEqual(antwortListe('s2412', 'de').map(x => x.thema), ['Ziel', 'Bestellungen im Monat', 'Woher die Käufer kommen', 'Größte Bremse']);
  assert.equal(antwortListe('t0030', 'en')[0].antwort, 'Through platforms like Treatwell, Doctolib or OpenTable');
});

test('Art des Geschäfts aus dem HTML', () => {
  assert.equal(erkenneTyp('<script src="https://cdn.shopify.com/s.js"></script><button>In den Warenkorb</button>'), 's');
  assert.equal(erkenneTyp('<body class="woocommerce"><a href="/cart">Warenkorb</a>'), 's');
  assert.equal(erkenneTyp('<script type="application/ld+json">{"@type":"HairSalon"}</script>Termin buchen'), 't');
  assert.equal(erkenneTyp('<a href="https://www.opentable.de/r/x">Tisch reservieren</a> Speisekarte'), 't');
  assert.equal(erkenneTyp('<h2>Unsere Leistungen</h2><a>Angebot anfordern</a> Referenzen'), 'p');
  assert.equal(erkenneTyp('{"@type": "LegalService"}'), 'p');
  for (const x of ['', null, '<h1>Willkommen</h1>', '<p>checkout our blog</p>']) assert.equal(erkenneTyp(x), 'a', String(x));
});

test('Prompt nennt die bestätigte Art und rechnet je Art', () => {
  for (const sp of ['de', 'en']) {
    assert.match(antwortPrompt('s2412', sp), sp === 'en' ? /Online shop/ : /Online-Shop/);
    assert.match(antwortPrompt('s2412', sp), /herkunft angabe/);
    assert.match(antwortPrompt('p2300', sp), /annahme/);
    assert.match(antwortPrompt('t0100', sp), /0 €|€0/);
    assert.doesNotMatch(antwortPrompt('130', sp), /Online/);
    assert.doesNotMatch(antwortPrompt('s2412', sp) + antwortPrompt('t3333', sp, 'markt'), /[–—]/);
  }
});

test('Eigene Mengenangabe wird in jedem Format an der richtigen Stelle erkannt', () => {
  for (const x of ['s2412', 's0400', 't0100', 'p0505', 'a030', '133', '030']) assert.equal(hatMenge(x), true, x);
  for (const x of ['s2012', 't1000', 'p3011', 'a103', '103', '', null, 's9999']) assert.equal(hatMenge(x), false, String(x));
});

test('Allgemeiner Bogen: drei Fragen, nur gültige Codes', () => {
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
  assert.equal(leseReferenz(alt + '__s2412').antworten, 's2412');
  assert.match(alt + '__s2412', /^[A-Za-z0-9_-]{1,200}$/);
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
