/* Automatisch erzeugt von build.py aus lib/report-slides.mjs – nicht von Hand ändern. */
(function () {
'use strict';
const swissHtml = (d, o) => window.AICE_SWISS.html(d, o);
/* AICE Website-Report als Slides: genau die Seiten des Reports, eine Folie pro Seite.
   Website, PDF und Slides kommen damit aus einer Quelle (lib/report-swiss.mjs) und können nicht auseinanderlaufen.
   - slidesHtml(daten, opt) liefert nur das Folien-Band als HTML-String, opt: { sprache: 'de'|'en' }.
     Rahmen, Navigation, Tastatur und das Einpassen in den Bildschirm baut check.js.
   - SLIDES_CSS: Rahmen und Querformat, alles unter .sl gekapselt. Keine Backticks, kein Dollar-Klammer, keine Backslashes (build.py). */

function slidesHtml(daten, opt) {
  opt = opt || {};
  const EN = (opt.sprache || (daten || {}).sprache) === 'en';
  const seiten = swissHtml(daten, { sprache: EN ? 'en' : 'de', seiten: true });
  return `<div class="sl-spur" tabindex="-1">${seiten.map((s, i) => {
    // Der Report steht auf derselben Webseite: Kennungen in den Slides bekommen einen eigenen Vorsatz
    const html = s.replace(/ (id|aria-labelledby)="/g, ' $1="sl-');
    return `<div class="sl-folie" role="group" aria-roledescription="${EN ? 'slide' : 'Folie'}" aria-label="${i + 1} ${EN ? 'of' : 'von'} ${seiten.length}"><div class="sw sl-seite">${html}</div></div>`;
  }).join('')}</div>`;
}
window.AICE_SLIDES = { html: slidesHtml };
})();
