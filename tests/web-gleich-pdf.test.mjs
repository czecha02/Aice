import test from 'node:test';
import assert from 'node:assert/strict';
import { kurzHtml } from '../lib/report-kurz.mjs';
import { swissHtml } from '../lib/report-swiss.mjs';
import { druckHtml } from '../lib/report-druck.mjs';
import { beispielDaten } from '../lib/beispiel-daten.mjs';
import { kiKurzBeispiel } from '../lib/ki-analyse.mjs';

/* Website und PDF zeigen denselben Inhalt. Erlaubt sind nur Fußzeile, Seitenzahl und Knopf statt Webadresse. */
const texte = h => h.replace(/<(style|title)[\s\S]*?<\/\1>/g, '').replace(/<p class="swk-fuss">.*?<\/p>/g, '').replace(/<p class="swk-url">.*?<\/p>/g, '')
  .replace(/<button[\s\S]*?<\/button>/g, '').replace(/<[^>]+>/g, '\n').split('\n').map(x => x.trim()).filter(Boolean);

for (const sprache of ['de', 'en']) {
  test('Advanced: Web = PDF (' + sprache + ')', () => {
    const d = beispielDaten(sprache), web = swissHtml(d, { sprache });
    assert.deepEqual(texte(web), texte(druckHtml(d, { sprache })));
    assert.ok(!web.includes('<details'), 'nichts eingeklappt');
  });
  test('Kostenlos: Web = PDF (' + sprache + ')', () => {
    const d = structuredClone(beispielDaten(sprache));
    d.ki = kiKurzBeispiel(d.checks[0].report, sprache);
    assert.deepEqual(texte(kurzHtml(d, { sprache })), texte(druckHtml(d, { sprache })));
  });
}

/* Geschäftsmodell-Kompass */
const { gmKompassSvg, gmAchsen } = await import('../lib/geschaeftsmodell.mjs');
const { bereinigeSynthese } = await import('../lib/ki-analyse.mjs');
const modell = () => structuredClone(beispielDaten('de').ki.synthese.geschaeftsmodell);
const saeubere = (g, namen) => bereinigeSynthese({ geschaeftsmodell: g }, null, 'de', namen).geschaeftsmodell;

test('Kompass: Punkt sitzt im Feld seines Typs', () => {
  assert.deepEqual(gmAchsen({ individualisierung: 10, inklusivitaet: 900 }, 'loesung'), { individualisierung: 56, inklusivitaet: 100 });
  assert.deepEqual(gmAchsen({ individualisierung: 80, inklusivitaet: 90 }, 'produkt'), { individualisierung: 44, inklusivitaet: 44 });
});
test('Kompass: nur Wettbewerber aus der Recherche, höchstens 3', () => {
  const g = modell(); g.wettbewerber.push({ ...g.wettbewerber[0], name: 'Erfunden GmbH' });
  assert.deepEqual(saeubere(g, ['Mitbewerber A']).wettbewerber.map(w => w.name), ['Mitbewerber A']);
});
test('Kompass: unklar ohne Ziel und Pfeil, ohne typ kein Schaubild', () => {
  const g = saeubere({ ...modell(), typ: 'unklar' });
  assert.equal(g.ziel, null);
  assert.ok(!gmKompassSvg(g, { firma: 'X' }).includes('<polygon'));
  const alt = saeubere({ einordnung: 'Alt', hebel: [] });
  assert.deepEqual(alt, { einordnung: 'Alt', hebel: [] });
  assert.equal(gmKompassSvg(alt, {}), '');
  const d = structuredClone(beispielDaten('de')); d.ki.synthese.geschaeftsmodell = alt;
  assert.ok(!swissHtml(d, { sprache: 'de' }).includes('sw-gm-svg'));
});
test('Kompass: Namen werden maskiert, nichts wird nachgeladen', () => {
  const svg = gmKompassSvg(modell(), { firma: '<script>x' });
  assert.ok(!svg.includes('<script') && !/href|url\(|@import/.test(svg));
});
