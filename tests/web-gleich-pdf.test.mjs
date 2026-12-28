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
