import { LAIEN as LAIEN_DE, STATUS_EINFACH as STATUS_EINFACH_DE, LAIEN_EN, STATUS_EINFACH_EN } from './laien.mjs';

/* Kostenloses Business Screening: Kurzreport mit höchstens 7 A4-Seiten im Swiss-Stil.
   1 Titel · 2 Technik auf einen Blick · 3 alle Prüfpunkte · 4 Google-Vorschau und nächste Schritte · 5 Wettbewerb und KI · 6 Fragen der Kundschaft · 7 Methode und Advanced.
   5 und 6 entfallen ohne KI-Ergebnis.
   - kurzHtml(daten, opt) liefert Web- und Druckfassung; opt: { sprache, druck, knoepfe, hinweis }.
   - Baut auf den Stilen aus report-swiss.mjs auf (Wurzel .sw), eigene Regeln stehen in KURZ_CSS unter .swk.
   - Reine Funktion ohne DOM-Zugriff; build.py erzeugt daraus src/assets/neu/report-kurz.js und .css.
   - Alle Texte aus fremdem HTML und aus KI-Antworten werden maskiert und gekürzt, damit jede Seite auf ein Blatt passt. */

function esc(v) {
  return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const liste = a => (Array.isArray(a) ? a : []);
const kurz = (v, n) => { const s = String(v == null ? '' : v).trim(); return s.length <= n ? s : s.slice(0, n - 1).replace(/[ ,;:.]+[^ ]*$/, '') + ' …'; };

function kurzHtml(daten, opt) {
  opt = opt || {};
  daten = daten || {};
  const EN = (opt.sprache || daten.sprache) === 'en';
  const DRUCK = !!opt.druck;
  const t = (de, en) => (EN ? en : de);
  const LAIEN = (EN ? LAIEN_EN : LAIEN_DE) || {};
  const EINFACH = (EN ? STATUS_EINFACH_EN : STATUS_EINFACH_DE) || {};
  const r = ((liste(daten.checks)[0] || {}).report) || {};
  const ki = daten.ki || {};
  const k = ki.kurz || null;
  const domain = r.domain || r.eingabe || '';
  const kats = liste(r.kategorien);
  const prios = liste(r.prioritaeten).slice(0, 3);
  const h = (n, cls, inhalt, attr) => { const lv = n + (DRUCK ? 0 : 1); return `<h${lv} class="${cls}"${attr || ''}>${inhalt}</h${lv}>`; };
  const q = st => `<i class="sw-q sw-q-${esc(st || 'na')}" aria-hidden="true"></i>`;
  const stat = st => `<span class="sw-stat">${q(st)}${esc((EINFACH[st] || ['', st])[1])}</span>`;
  const name = (id, titel) => (LAIEN[id] ? LAIEN[id][0] : titel);
  function datum(iso) {
    const d = new Date(iso);
    if (!iso || isNaN(d)) return '';
    return new Intl.DateTimeFormat(EN ? 'en-GB' : 'de-DE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Berlin' }).format(d);
  }
  const punkt = domain.lastIndexOf('.');
  const domainHtml = punkt > 0 ? esc(domain.slice(0, punkt)) + '<span>' + esc(domain.slice(punkt)) + '</span>' : esc(domain || t('Deine Website', 'Your website'));
  const erf = kats.reduce((a, x) => a + (x.erfuellt || 0), 0), gep = kats.reduce((a, x) => a + (x.geprueft || 0), 0);
  // Im Druck muss die Tabelle auf ein Blatt passen: bei vielen langen Beobachtungen einzeilig kürzen
  const lange = kats.reduce((a, x) => a + liste(x.befunde).filter(b => String(b.beobachtung || '').length > 58).length, 0);
  const beobachtung = b => kurz(b.beobachtung, DRUCK && lange > 4 ? 56 : 95);
  const adresse = v => { const a = String(v || ''); return a.length > 120 ? a.slice(0, 119) + '…' : a; };
  const marke = ki.testdaten ? t('Lokale Testdaten · keine echte KI-Analyse', 'Local test data · not a real AI analysis') : '';

  const seiten = [];
  const kopf = (klein, titel, id, text) => `<div class="sw-raster sw-kopf"><div class="sw-s-links"><p class="sw-marke-klein">${klein}</p>${h(2, 'sw-titel-m sw-abstand', titel, ` id="${id}"`)}</div>${text ? `<p class="sw-s-rechts sw-ruhig sw-unten">${text}</p>` : ''}</div>`;

  /* 1 Titel */
  seiten.push(['sw-navy sw-cover', 'swk-h1', `<div class="sw-raster">
    ${marke ? `<p class="sw-s-voll sw-band">${esc(marke)}</p>` : ''}
    <p class="sw-s-voll sw-marke-klein">Business Screening${r.status === 'teilreport' ? ' · ' + t('Teilreport', 'Partial report') : ''}</p>
    ${h(1, 'sw-s-voll sw-cover-domain sw-domain', domainHtml, ' id="swk-h1" tabindex="-1"')}
  </div>
  <div class="sw-raster swk-cover-unten">
    <div class="sw-s-links"><p class="sw-ziffer sw-ziffer-mint">${gep ? `${erf}<small>/${gep}</small>` : '–'}</p><p class="swk-cover-zahl">${t('technische Grundlagen erfüllt', 'technical basics met')}</p></div>
    <p class="sw-s-rechts sw-lead sw-ruhig sw-unten">${esc(kurz(r.kurzbefund, 420))}</p>
    <div class="sw-s-voll sw-cover-fuss"><span>${datum(r.erstellt) ? t('Erstellt am ', 'Created on ') + esc(datum(r.erstellt)) : ''}</span><span>${t('Technischer Kurzcheck von AICE', 'Technical short check by AICE')}</span></div>
  </div>`]);

  /* 2 Technik auf einen Blick */
  seiten.push(['', 'swk-h2', kopf(t('Technik', 'Technology'), t('Auf einen Blick', 'At a glance'), 'swk-h2', t('Jedes Quadrat ist ein Prüfpunkt.', 'Each square is one checkpoint.')) +
    `<ul class="swk-kats">${kats.map(x => `<li><b>${esc(x.titel)}</b><span class="sw-quadrate">${liste(x.befunde).map(b => q(b.status)).join('')}</span><span class="swk-kat-zahl">${x.geprueft ? `${esc(x.erfuellt)}<small>/${esc(x.geprueft)}</small>` : '–'}</span></li>`).join('')}</ul>
    <p class="sw-legende sw-legende-abstand">${['ok', 'hinweis', 'fehlt', 'manuell'].map(s => `<span>${q(s)}${esc((EINFACH[s] || ['', s])[1])}</span>`).join('')}</p>
    ${h(3, 'sw-titel-s swk-zuerst', t('Damit fängst du an', 'Where to start'))}
    ${prios.length ? `<ol class="swk-prios">${prios.map((p, i) => { const l = LAIEN[p.id] || [p.titel, p.grund, p.naechster_schritt]; return `<li><span aria-hidden="true">${i + 1}</span><div>${h(4, 'sw-h3', esc(l[0]))}<p>${esc(kurz(l[2] || p.naechster_schritt, 240))}</p></div></li>`; }).join('')}</ol>` : `<p>${t('Keine der geprüften Grundlagen fehlt.', 'None of the basics checked are missing.')}</p>`}`]);

  /* 3 Alle Prüfpunkte */
  seiten.push(['', 'swk-h3', kopf(t('Technik', 'Technology'), t('Alle Prüfpunkte', 'All checkpoints'), 'swk-h3', t('Gelesen aus dem HTML dieser Seite und aus robots.txt.', 'Read from the HTML of this page and from robots.txt.')) +
    `<table class="swk-tab"><thead class="sw-vh"><tr><th scope="col">${t('Prüfpunkt', 'Checkpoint')}</th><th scope="col">Status</th><th scope="col">${t('Gesehen', 'Seen')}</th></tr></thead>
    ${kats.map(x => `<tbody><tr class="swk-tab-kat"><th scope="colgroup" colspan="3">${esc(x.titel)}</th></tr>${liste(x.befunde).map(b => `<tr><th scope="row">${esc(name(b.id, b.titel))}</th><td>${stat(b.status)}</td><td>${esc(beobachtung(b))}</td></tr>`).join('')}</tbody>`).join('')}</table>`]);

  /* 4 So sieht Google die Seite, danach die Punkte nach den ersten drei */
  const v = r.vergleich || {};
  const wert = x => { const w = String((v[x] && v[x].wert) || '').trim(); return w === '–' ? '' : w; };
  const gTitel = wert('titel'), gText = wert('description');
  const laenge = (txt, von, bis) => { const n = [...txt].length; return !n ? t('fehlt', 'missing') : `${n} ${t('Zeichen', 'characters')}, ${n < von ? t('eher kurz', 'rather short') : n > bis ? t('wird vermutlich gekürzt', 'will probably be cut') : t('passt', 'fits')}`; };
  const weitere = liste(r.prioritaeten).slice(3, 7);
  const gut = kats.flatMap(x => liste(x.befunde)).filter(b => b.status === 'ok' && LAIEN[b.id]).slice(0, 4);
  const punkte = weitere.length ? weitere.map(p => { const l = LAIEN[p.id] || [p.titel, p.grund, p.naechster_schritt]; return [l[0], l[1] || p.grund, l[2] || p.naechster_schritt]; }) : gut.map(b => [LAIEN[b.id][0], LAIEN[b.id][1], '']);
  if (v.titel || v.description) {
    seiten.push(['', 'swk-h6', kopf(t('Sichtbarkeit', 'Visibility'), t('So könnte Google dich zeigen', 'How Google might show you'), 'swk-h6', t('Vorschau aus dem Titel und der Kurzbeschreibung deiner Seite. Google kann beides ändern.', 'Preview based on the title and short description of your page. Google can change both.')) +
      `<div class="swk-google"><p class="swk-g-url">${esc(kurz(domain, 70))}</p><p class="swk-g-titel">${esc(kurz(gTitel, 62)) || t('Kein Titel gefunden', 'No title found')}</p><p>${esc(kurz(gText, 158)) || t('Keine Kurzbeschreibung gefunden. Google wählt selbst einen Text von deiner Seite.', 'No short description found. Google picks a text from your page itself.')}</p></div>
      <p class="sw-klein sw-ruhig swk-g-werte">${t('Titel', 'Title')}: ${laenge(gTitel, 25, 62)} · ${t('Kurzbeschreibung', 'Short description')}: ${laenge(gText, 80, 160)}</p>
      ${punkte.length ? h(3, 'sw-titel-s swk-zuerst', weitere.length ? t('Danach kommt das', 'What comes next') : t('Das ist schon gut', 'What already works')) + `<ul class="swk-danach">${punkte.map(([a, b, c]) => `<li>${h(4, 'sw-h3', esc(kurz(a, 70)))}<div><p>${esc(kurz(b, 230))}</p>${c ? `<p><b>${t('So geht es', 'How to do it')}:</b> ${esc(kurz(c, 200))}</p>` : ''}</div></li>`).join('')}</ul>` : ''}`]);
  }

  /* 5 Wettbewerb und KI, bewusst klein */
  if (k) {
    const sp = liste(ki.vergleich && ki.vergleich.spalten).slice(0, 4);
    const warum = d => { const w = liste(k.wettbewerber).find(x => x.domain === d); return w ? w.warum : ''; };
    seiten.push(['sw-stein', 'swk-h4', kopf(t('Wettbewerb und KI', 'Competition and AI'), t('Ein kurzer Blick nach draußen', 'A quick look outside'), 'swk-h4', esc(kurz(k.branche, 90))) +
      (sp.length > 1 ? `<ul class="swk-wett">${sp.map(x => `<li${x.eigen ? ' class="swk-du"' : ''}><div><b>${esc(kurz(x.eigen ? t('Du', 'You') + ' · ' + x.name : x.name, 60))}</b>${x.eigen ? '' : `<p>${esc(kurz(warum(x.domain), 105))}</p>`}</div>
        <span class="swk-balken" aria-hidden="true"><i style="width:${x.gezaehlt ? Math.round(x.erfuellt / x.gezaehlt * 100) : 0}%"></i></span><span class="swk-kat-zahl">${x.gezaehlt ? `${esc(x.erfuellt)}<small>/${esc(x.gezaehlt)}</small>` : '–'}</span></li>`).join('')}</ul>
        <p class="sw-klein sw-ruhig">${t('Verglichen werden dieselben technischen Grundlagen auf der Startseite. „–“ heißt: Seite war nicht prüfbar.', 'The same technical basics on the home page are compared. “–” means the page could not be checked.')}</p>`
        : `<p>${t('Es konnte kein passender Wettbewerber geprüft werden.', 'No suitable competitor could be checked.')}</p>`) +
      `<div class="swk-ki">${h(3, 'sw-h-klein', t('Kurze KI-Einschätzung', 'Short AI assessment'))}<p class="swk-ki-text">${esc(kurz(k.einschaetzung, 340))}</p>${k.tipp ? `<p><b>${t('Ein Tipp', 'One tip')}:</b> ${esc(kurz(k.tipp, 190))}</p>` : ''}
        <p class="sw-klein sw-ruhig">${t('Erstellt mit KI und Websuche. Bitte prüfen.', 'Created with AI and web search. Please check.')}</p></div>`]);
  }

  /* 6 Fragen der Kundschaft (fehlt bei älteren gespeicherten Ergebnissen) */
  const fragen = k ? liste(k.fragen).slice(0, 5) : [];
  if (fragen.length) {
    const ANT = { ja: ['ok', t('Beantwortet', 'Answered')], teilweise: ['hinweis', t('Teilweise', 'Partly')], nein: ['fehlt', t('Fehlt', 'Missing')] };
    const spalte = (titel, l, st) => (liste(l).length ? `<div>${h(3, 'sw-h-klein', titel)}<ul>${liste(l).slice(0, 3).map(x => `<li>${q(st)}<span>${esc(kurz(x, 105))}</span></li>`).join('')}</ul></div>` : '');
    seiten.push(['', 'swk-h7', kopf(t('Inhalt', 'Content'), t('Was deine Kundschaft wissen will', 'What your customers want to know'), 'swk-h7', t('Typische Fragen in deiner Branche und ob deine Website sie beantwortet.', 'Typical questions in your industry and whether your website answers them.')) +
      `<ul class="swk-fragen">${fragen.map(f => { const a = ANT[f.beantwortet] || ANT.teilweise; return `<li><div><b>${esc(kurz(f.frage, 110))}</b><p>${esc(kurz(f.hinweis, 130))}</p></div><span class="sw-stat">${q(a[0])}${a[1]}</span></li>`; }).join('')}</ul>
      <div class="swk-zwei">${spalte(t('Das macht deine Seite gut', 'What your site does well'), k.staerken, 'ok')}${spalte(t('Das fehlt noch', 'What is still missing'), k.luecken, 'fehlt')}</div>
      <p class="sw-klein sw-ruhig swk-g-werte">${t('Erstellt mit KI anhand der gelesenen Seiten. Unterseiten können fehlen. Bitte prüfen.', 'Created with AI based on the pages read. Subpages may be missing. Please check.')}</p>`]);
  }

  /* 7 Methode und Advanced */
  const mehr = EN ? ['The 3 most important actions, with effort and first step', 'Personal assessment by AICE', 'Competitors in detail: strategy, prices, marketing', 'Test whether AI assistants recommend you', 'Industry, revenue estimate and growth ideas']
    : ['Die 3 wichtigsten Maßnahmen, mit Aufwand und erstem Schritt', 'Persönliche Einschätzung von AICE', 'Wettbewerber im Detail: Strategie, Preise, Marketing', 'Test, ob KI-Assistenten dich empfehlen', 'Branche, Umsatzschätzung und Wachstumsideen'];
  const quellen = liste(ki.quellen).filter(x => x && /^https?:\/\//i.test(x.url || '')).slice(0, 5);
  seiten.push(['sw-navy', 'swk-h5', kopf('Advanced Business Screening', t('Wenn du es genauer wissen willst', 'If you want to know more'), 'swk-h5', t('49 €, einmalig. Für Unternehmen und Selbstständige.', '€49, one-off. For businesses and the self-employed.')) +
    `<ul class="swk-mehr">${mehr.map(x => `<li>${q('ok')}<span>${esc(x)}</span></li>`).join('')}</ul>
    ${DRUCK ? '<p class="swk-url">www.myaice.de</p>' : `<button type="button" class="sw-knopf swk-get" data-oeffnet="advanced" aria-haspopup="dialog">Get it →</button>`}
    <div class="swk-methode">${h(3, 'sw-h-klein', t('So ist dieser Report entstanden', 'How this report was created'))}<p class="sw-ruhig">${esc(kurz(r.methode, 420))}</p>
      <p class="sw-ruhig">${t('Geprüfte Adresse', 'Address checked')}: ${esc(adresse(r.final_url || r.eingabe))} · ${t('Report-ID', 'Report ID')}: ${esc(r.id)}</p>
      ${quellen.length ? `<p class="sw-ruhig">${t('Quellen der KI', 'AI sources')}: ${quellen.map(x => `<a href="${esc(x.url)}"${DRUCK ? '' : ' target="_blank" rel="noopener noreferrer nofollow"'}>${esc(new URL(x.url).hostname.replace(/^www\./, ''))}</a>`).join(', ')}</p>` : ''}</div>`]);

  const leiste = !DRUCK && opt.knoepfe ? `<div class="sw-leiste"><p class="sw-leiste-marke">AICE <span>Business Screening</span></p><div class="sw-knoepfe">${opt.knoepfe}</div></div>` : '';
  return `<div class="sw swk${DRUCK ? ' sw-druck' : ''}">${leiste}${!DRUCK && opt.hinweis ? `<div class="swk-hinweis" role="alert">${opt.hinweis}</div>` : ''}${seiten.map(([cls, id, inhalt], i) =>
    `<section class="sw-plakat swk-seite ${cls}" aria-labelledby="${id}">${inhalt}${DRUCK && i ? `<p class="swk-fuss"><span>AICE Business Screening · ${esc(domain)}</span><span>${i + 1} / ${seiten.length}</span></p>` : ''}</section>`).join('\n')}</div>`;
}

/* Nur Selektoren unter .swk. Keine Backticks, Backslashes und kein Dollar-Klammer (build.py). */
export const KURZ_CSS = `
.sw.swk .swk-cover-unten{align-items:end}
.sw.swk .swk-cover-unten .sw-ziffer{font-size:clamp(80px,17cqi,220px)}
.sw.swk .swk-cover-zahl{margin-top:18px;font:700 clamp(18px,2cqi,24px)/1.2 var(--sw-grotesk)}
.sw.swk .swk-kats{border-top:2px solid var(--sw-navy)}
.sw.swk .swk-kats li{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) auto;gap:16px;align-items:center;padding:12px 0;border-bottom:1px solid var(--sw-navy)}
.sw.swk .swk-kats b,.sw.swk .swk-wett b{font:800 clamp(18px,2cqi,23px)/1.15 var(--sw-grotesk);letter-spacing:-.02em;overflow-wrap:anywhere}
.sw.swk .swk-kats .sw-quadrate{font-size:19px;gap:5px}
.sw.swk .swk-kat-zahl{font:900 clamp(28px,3.4cqi,40px)/.9 var(--sw-grotesk);letter-spacing:-.05em;min-width:2.4em;text-align:right;white-space:nowrap}
.sw.swk .swk-kat-zahl small{font-size:.5em;letter-spacing:0;margin-left:.1em}
.sw.swk .swk-zuerst{margin-top:40px}
.sw.swk .swk-prios li{display:grid;grid-template-columns:64px minmax(0,1fr);gap:12px;padding:16px 0;border-top:1px solid var(--sw-navy)}
.sw.swk .swk-prios li>span{font:900 52px/.85 var(--sw-grotesk);letter-spacing:-.06em}
.sw.swk .swk-prios .sw-h3{margin-bottom:4px}
.sw.swk .swk-prios p{font-size:16px;line-height:1.5}
.sw.swk .swk-tab{width:100%;font-size:15px;line-height:1.35}
.sw.swk .swk-tab :is(th,td){text-align:left;vertical-align:top;padding:8px 14px 8px 0;border-top:1px solid #b8c1d0}
.sw.swk .swk-tab tbody th[scope=row]{font-weight:600;width:33%}
.sw.swk .swk-tab td:nth-child(2){width:142px}
.sw.swk .swk-tab .sw-stat{font-size:14px}
.sw.swk .swk-tab .swk-tab-kat th{font:800 18px/1.2 var(--sw-grotesk);padding-top:18px;border-top:2px solid var(--sw-navy)}
.sw.swk .swk-wett{border-top:2px solid var(--sw-navy)}
.sw.swk .swk-wett li{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr) auto;gap:20px;align-items:center;padding:14px 12px;border-bottom:1px solid var(--sw-navy)}
.sw.swk .swk-wett p{font-size:14.5px;line-height:1.4;color:var(--sw-grau);margin-top:3px}
.sw.swk .swk-du{background:var(--sw-mint)}
.sw.swk .swk-balken{height:16px;background:rgba(11,24,48,.14)}
.sw.swk .swk-balken i{display:block;height:100%;background:var(--sw-navy)}
.sw.swk .swk-ki{margin-top:36px;padding-top:20px;border-top:2px solid var(--sw-navy)}
.sw.swk .swk-ki-text{font:400 clamp(21px,2.5cqi,29px)/1.25 var(--sw-serif);margin-bottom:14px}
.sw.swk .swk-google{padding:22px 24px;border:2px solid var(--sw-navy);background:#fff;font-size:16px;line-height:1.5;overflow-wrap:anywhere}
.sw.swk .swk-g-url{font-size:14px;color:var(--sw-grau)}
.sw.swk .swk-g-titel{font:700 clamp(20px,2.3cqi,26px)/1.25 var(--sw-grotesk);margin:4px 0 6px}
.sw.swk .swk-g-werte{margin-top:12px}
.sw.swk .swk-danach li{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,1.6fr);gap:8px 24px;padding:14px 0;border-top:1px solid var(--sw-navy)}
.sw.swk .swk-danach p{font-size:15.5px;line-height:1.45}
.sw.swk .swk-danach p+p{margin-top:5px}
.sw.swk .swk-fragen{border-top:2px solid var(--sw-navy)}
.sw.swk .swk-fragen li{display:grid;grid-template-columns:minmax(0,1fr) 130px;gap:8px 20px;align-items:center;padding:13px 0;border-bottom:1px solid var(--sw-navy)}
.sw.swk .swk-fragen b{font:800 clamp(17px,1.9cqi,21px)/1.2 var(--sw-grotesk);letter-spacing:-.01em}
.sw.swk .swk-fragen p{font-size:15px;line-height:1.4;color:var(--sw-grau);margin-top:3px}
.sw.swk .swk-zwei{display:grid;grid-template-columns:1fr 1fr;gap:28px 36px;margin-top:36px}
.sw.swk .swk-zwei li{display:grid;grid-template-columns:18px minmax(0,1fr);gap:10px;align-items:baseline;padding:9px 0;border-top:1px solid #b8c1d0;font-size:16px;line-height:1.4}
.sw.swk .swk-zwei .sw-q{font-size:13px}
.sw.swk .swk-mehr{border-top:2px solid var(--sw-mint)}
.sw.swk .swk-mehr li{display:grid;grid-template-columns:22px minmax(0,1fr);gap:14px;align-items:baseline;padding:13px 0;border-bottom:1px solid var(--sw-navy-line);font:700 clamp(18px,2cqi,22px)/1.25 var(--sw-grotesk)}
.sw.swk .swk-mehr .sw-q{font-size:15px}
.sw.swk .swk-get,.sw.swk .swk-url{margin-top:26px}
.sw.swk .swk-url{font:800 24px/1 var(--sw-grotesk);color:var(--sw-mint)}
.sw.swk .swk-methode{margin-top:56px;font-size:14.5px;line-height:1.5}
.sw.swk .swk-methode p+p{margin-top:6px;overflow-wrap:anywhere}
.sw.swk .swk-hinweis{padding:16px var(--sw-rand);background:var(--sw-stein);font-size:16px}
@media screen{
@container sw (max-width:620px){
  .sw.swk .swk-kats li,.sw.swk .swk-wett li{grid-template-columns:minmax(0,1fr) auto}
  .sw.swk .swk-kats .sw-quadrate{grid-column:1/-1;grid-row:2}
  .sw.swk .swk-balken{display:none}
  .sw.swk :is(.swk-danach li,.swk-fragen li,.swk-zwei){grid-template-columns:minmax(0,1fr)}
  .sw.swk .swk-prios li{grid-template-columns:40px minmax(0,1fr)}
  .sw.swk .swk-prios li>span{font-size:38px}
  .sw.swk .swk-tab :is(tbody,tr,th,td){display:block;width:auto!important;border:0;padding:0}
  .sw.swk .swk-tab tbody tr{padding:10px 0;border-top:1px solid #b8c1d0}
  .sw.swk .swk-tab tbody .swk-tab-kat{padding-top:20px;border-top:2px solid var(--sw-navy)}
  .sw.swk .swk-tab .sw-stat{margin:5px 0}
}
}
.sw.swk.sw-druck{width:210mm;font-size:10.5pt}
.sw.swk.sw-druck .swk-seite{width:210mm;height:297mm;padding:17mm 15mm 18mm;border:0;overflow:hidden;break-after:page;page-break-after:always}
.sw.swk.sw-druck .swk-seite:last-child{break-after:auto;page-break-after:auto}
.sw.swk.sw-druck .sw-kopf+*{margin-top:9mm}
.sw.swk.sw-druck .sw-titel-m{font-size:27pt}
.sw.swk.sw-druck .sw-cover-domain{font-size:54pt}
.sw.swk.sw-druck .swk-cover-unten .sw-ziffer{font-size:120pt}
.sw.swk.sw-druck :is(.swk-danach p,.swk-fragen p,.swk-zwei li){font-size:9.6pt}
.sw.swk.sw-druck .swk-danach li{padding:3mm 0}
.sw.swk.sw-druck .swk-fragen li{padding:2.4mm 0}
.sw.swk.sw-druck .swk-zwei{margin-top:7mm}
.sw.swk.sw-druck .swk-zwei li{padding:1.8mm 0}
.sw.swk.sw-druck .swk-tab{font-size:8.6pt;line-height:1.25}
.sw.swk.sw-druck .swk-tab :is(th,td){padding:.95mm 3mm .95mm 0}
.sw.swk.sw-druck .swk-tab .sw-stat{font-size:8.4pt;gap:5px}
.sw.swk.sw-druck .swk-tab .sw-stat .sw-q{font-size:8pt}
.sw.swk.sw-druck .swk-tab td:nth-child(2){width:30mm}
.sw.swk.sw-druck .swk-tab .swk-tab-kat th{font-size:11pt;padding-top:2.4mm}
.sw.swk.sw-druck .swk-fuss{position:absolute;left:15mm;right:15mm;bottom:9mm;display:flex;justify-content:space-between;font-size:8pt;color:var(--sw-grau)}
.sw.swk.sw-druck .sw-navy .swk-fuss{color:var(--sw-hell)}
`;

export { kurzHtml };
