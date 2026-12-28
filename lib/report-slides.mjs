import { swissHtml } from './report-swiss.mjs';
/* AICE Website-Report als Slides: genau die Seiten des Reports, eine Folie pro Seite.
   Website, PDF und Slides kommen damit aus einer Quelle (lib/report-swiss.mjs) und können nicht auseinanderlaufen.
   - slidesHtml(daten, opt) liefert nur das Folien-Band als HTML-String, opt: { sprache: 'de'|'en' }.
     Rahmen, Navigation, Tastatur und das Einpassen in den Bildschirm baut check.js.
   - SLIDES_CSS: Rahmen und Querformat, alles unter .sl gekapselt. Keine Backticks, kein Dollar-Klammer, keine Backslashes (build.py). */

export function slidesHtml(daten, opt) {
  opt = opt || {};
  const EN = (opt.sprache || (daten || {}).sprache) === 'en';
  const seiten = swissHtml(daten, { sprache: EN ? 'en' : 'de', seiten: true });
  return `<div class="sl-spur" tabindex="-1">${seiten.map((s, i) => {
    // Der Report steht auf derselben Webseite: Kennungen in den Slides bekommen einen eigenen Vorsatz
    const html = s.replace(/ (id|aria-labelledby)="/g, ' $1="sl-');
    return `<div class="sl-folie" role="group" aria-roledescription="${EN ? 'slide' : 'Folie'}" aria-label="${i + 1} ${EN ? 'of' : 'von'} ${seiten.length}"><div class="sw sl-seite">${html}</div></div>`;
  }).join('')}</div>`;
}

export const SLIDES_CSS = `
.sl{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;background:#0b1830;color:#fff;
  font:400 16px/1.45 "Inter Tight","Helvetica Neue",Helvetica,Arial,sans-serif;font-feature-settings:"tnum" 1;
  --sl-navy:#0b1830;--sl-navy-linie:#2a4672;--sl-mint:#5eead4;--sl-mint-dunkel:#0f766e;--sl-signal:#ff4a1c;--sl-stein:#e4e8ee;--sl-grau:#4a5568;--sl-hell:#c3cee0;
  --sl-serif:"Instrument Serif","Iowan Old Style",Georgia,serif}
.sl *{box-sizing:border-box;hyphens:manual;-webkit-hyphens:manual}
.sl :is(h2,p,ul,ol,dl,dd,dt){margin:0;padding:0}
.sl :is(ul,ol){list-style:none}
.sl[hidden]{display:none}
.sl-kopf{display:flex;align-items:center;gap:16px;padding:12px clamp(16px,4vw,40px);border-bottom:1px solid var(--sl-navy-linie)}
.sl-kopf-marke{font-weight:800;letter-spacing:-.01em}
.sl-kopf-marke span{color:var(--sl-hell);font-weight:400}
.sl-zaehler{margin-left:auto!important;font-weight:700;font-variant-numeric:tabular-nums;color:var(--sl-hell)}
.sl-zu{appearance:none;border:2px solid #fff;background:transparent;color:#fff;font-family:inherit;font-size:15px;font-weight:700;line-height:1;min-height:44px;min-width:44px;padding:0 14px;border-radius:0;cursor:pointer}
.sl-zu:hover,.sl-zu:focus-visible{background:#fff;color:var(--sl-navy)}
.sl-spur{flex:1;display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scroll-behavior:smooth;scrollbar-width:none;outline:0}
.sl-spur::-webkit-scrollbar{display:none}

/* Folie: eine Report-Seite, die den Bildschirm füllt */
.sl-folie{flex:0 0 100%;width:100%;height:100%;scroll-snap-align:start;scroll-snap-stop:always;overflow-x:hidden;overflow-y:auto;background:#fff}
.sl .sl-seite{--sw-rand:max(clamp(18px,4cqi,64px),calc((100cqi - 1860px) / 2));min-height:100%;display:grid;grid-template-columns:minmax(0,1fr)}
.sl .sl-seite>section{grid-column:1;border-bottom:0;min-width:0}
.sl .sl-seite>.sw-plakat{padding-top:36px;padding-bottom:40px}
.sl .sl-seite .sw-cover{min-height:0;padding-top:56px;padding-bottom:48px}
.sl .sl-seite .sw-zwei>div{padding-bottom:40px}
.sl .sl-seite .sw-zwei>.sw-kapitel{top:36px}
/* Querformat am Computer: hohe Seiten nebeneinander statt untereinander */
@container sw (min-width:1180px){
  .sl .sl-seite .sw-wg-raster{grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}
  .sl .sl-seite .sw-wg header{grid-template-columns:minmax(0,1fr);align-content:start}
  .sl .sl-seite .sw-weg-svg{max-width:180px}
  .sl .sl-seite .sw-bereich-kopf .sw-ziffer{font-size:130px}
  .sl .sl-seite .sw-ki-kopf .sw-ziffer{font-size:190px}
  .sl .sl-seite .sw-punkt{padding:16px 0}
  .sl .sl-seite .sw-wachstum{padding-top:28px;padding-bottom:28px}
  .sl .sl-seite .sw-ue-w{font-size:64px}
  .sl .sl-seite .sw-kompass{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);column-gap:48px;align-content:start}
  .sl .sl-seite .sw-kompass>*{grid-column:2;margin-top:0}
  .sl .sl-seite .sw-kompass>:is(.sw-kapitel,.sw-kopf){grid-column:1/-1}
  .sl .sl-seite .sw-kompass>.sw-kopf{margin-bottom:28px}
  .sl .sl-seite .sw-kompass>.sw-gm-bild{grid-column:1;grid-row:3/span 6}
  .sl .sl-seite .sw-kompass>:is(.sw-gm-zwei,.sw-gm-drei){grid-template-columns:minmax(0,1fr);gap:14px;margin-bottom:14px}
  .sl .sl-seite .sw-kompass :is(.sw-gm-zwei,.sw-gm-drei)>div{padding-top:10px}
}

/* Rahmen unten */
.sl-fuss{display:flex;align-items:center;justify-content:center;gap:16px;padding:10px clamp(16px,4vw,40px) 14px;border-top:1px solid var(--sl-navy-linie)}
.sl-pfeil{appearance:none;width:48px;height:48px;border-radius:0;border:2px solid #fff;background:transparent;color:#fff;font-family:inherit;font-size:20px;font-weight:700;line-height:1;cursor:pointer}
.sl-pfeil:hover,.sl-pfeil:focus-visible{background:var(--sl-mint);border-color:var(--sl-mint);color:var(--sl-navy)}
.sl-pfeil:disabled{opacity:.3;cursor:default;background:transparent;color:#fff;border-color:#fff}
.sl-punkte-nav{display:flex;flex-wrap:wrap;justify-content:center;gap:5px;max-width:60vw}
.sl-punkte-nav button{appearance:none;width:12px;height:6px;padding:0;border:0;border-radius:0;background:var(--sl-navy-linie);cursor:pointer;transition:width .2s}
.sl-punkte-nav button[aria-current="true"]{width:30px;background:var(--sl-mint)}
.sl a:focus-visible,.sl button:focus-visible,.sl [tabindex="0"]:focus-visible{outline:3px solid var(--sl-signal);outline-offset:2px}

@media (max-width:760px){.sl-punkte-nav{display:none}.sl-fuss{justify-content:space-between}}
@media (prefers-reduced-motion:reduce){.sl-spur{scroll-behavior:auto}.sl-punkte-nav button{transition:none}}
`;
