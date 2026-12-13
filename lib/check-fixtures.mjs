/* Synthetische Testseiten für die lokale Vorschau des Website-Checks.
   Nur aktiv, wenn die Pages Function mit CHECK_FIXTURES=1 läuft (lokal über .dev.vars).
   Es wird nichts aus dem Netz geladen: Antworten kommen aus diesem Modul, mit festen
   Verzögerungen, damit sich die echten Meilensteine des Prüfmotors beobachten lassen.

   Hosts (alle unter .aice.test, einer reservierten Test-Endung):
   kurz.aice.test     kleine, ordentliche Seite, wenige Befunde
   lang.aice.test     viele Befunde, lange URLs, zwei Weiterleitungen
   langsam.aice.test  wie kurz, aber jeder Abruf dauert 2,5 s (zum Testen „E-Mail zuerst“)
   teil.aice.test     über 1,5 MB HTML: wird gekürzt gelesen, ergibt einen Teilreport
   fehler.aice.test   antwortet mit HTTP 503
   gesperrt.aice.test antwortet mit HTTP 403 */

const ENDUNG = '.aice.test';

const KURZ = `<!doctype html><html lang="de"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kurz-Shop · Handgemachte Keramik aus Wien</title>
<meta name="description" content="Handgemachte Tassen, Teller und Vasen aus unserer Werkstatt in Wien. Versand in DE, AT und CH.">
<link rel="canonical" href="https://kurz.aice.test/">
<meta property="og:title" content="Kurz-Shop"><meta property="og:image" content="https://kurz.aice.test/og.jpg">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","name":"Kurz-Shop"}</script>
</head><body><header><nav><a href="/">Start</a><a href="/shop">Shop</a><a href="/kontakt">Kontakt</a></nav></header>
<main><h1>Handgemachte Keramik</h1><h2>Unsere Werkstatt</h2>
<p>${'Wir drehen jedes Stück von Hand und brennen es in kleinen Serien. '.repeat(18)}</p>
<h2>Häufige Fragen</h2><p>${'Versand dauert zwei bis vier Werktage, Rücksendungen sind 30 Tage möglich. '.repeat(8)}</p>
<img src="/tasse.jpg" alt="Blaue Tasse"><img src="/deko.svg" alt=""></main>
<footer><a href="/impressum">Impressum</a> <a href="/datenschutz">Datenschutz</a></footer></body></html>`;

const LANG = `<!doctype html><html><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no">
<meta name="robots" content="noindex, nofollow">
</head><body><div class="seite">
<a href="/"><img src="/logo.png"></a><a href="/warenkorb"><svg></svg></a><a href="/suche"></a>
<h1>Willkommen</h1><h1>Angebote</h1><h3>Neu</h3>
<p>Kurzer Text.</p>
${Array.from({ length: 14 }, (_, i) => `<img src="/produkte/kategorie-${i}/sehr-langer-produktname-mit-vielen-woertern-${i}.jpg">`).join('')}
<a href="https://lang.aice.test/eine/sehr/lange/unterseite/mit/vielen/ebenen/und-noch-einem-sehr-langen-dateinamen-der-nicht-umbricht-${'x'.repeat(40)}.html">Mehr</a>
</div></body></html>`;

function seiteTeil() {
  const block = '<p>' + 'Füllinhalt für einen sehr großen Katalog. '.repeat(40) + '</p>\n';
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Teil-Shop · Großer Katalog</title><meta name="description" content="Ein sehr großer Katalog als synthetische Testseite für gekürztes Lesen."></head>
<body><nav><a href="/kontakt">Kontakt</a></nav><main><h1>Großer Katalog</h1>${block.repeat(1100)}</main></body></html>`;
}

const ROBOTS_OK = 'User-agent: *\nDisallow: /warenkorb\n\nUser-agent: GPTBot\nDisallow: /\n';

function seite(host, pfad) {
  const name = host.slice(0, -ENDUNG.length);
  const html = (body, extra = {}) => ({ status: 200, headers: { 'content-type': 'text/html; charset=utf-8', ...extra }, body });
  if (pfad === '/robots.txt') {
    if (name === 'teil') return { status: 500, headers: { 'content-type': 'text/plain' }, body: 'Fehler' };
    if (name === 'lang') return { status: 404, headers: { 'content-type': 'text/plain' }, body: 'nicht da' };
    return { status: 200, headers: { 'content-type': 'text/plain' }, body: ROBOTS_OK };
  }
  switch (name) {
    case 'kurz': case 'langsam': return html(KURZ.replaceAll('kurz.aice.test', host));
    case 'lang':
      if (pfad === '/') return { status: 301, headers: { location: 'https://lang.aice.test/start' }, body: '' };
      if (pfad === '/start') return { status: 302, headers: { location: '/de/startseite-mit-einem-sehr-langen-pfad-fuer-den-umbruch-im-report/index.html?quelle=fixture&kampagne=winter' }, body: '' };
      return html(LANG);
    case 'teil': return html(seiteTeil());
    case 'fehler': return { status: 503, headers: { 'content-type': 'text/html' }, body: '<h1>Wartung</h1>' };
    case 'gesperrt': return { status: 403, headers: { 'content-type': 'text/html' }, body: '<h1>Kein Zugriff</h1>' };
    default: return { status: 404, headers: { 'content-type': 'text/html' }, body: '<h1>Unbekannt</h1>' };
  }
}

function warte(ms, signal) {
  return new Promise((ok, nein) => {
    if (signal && signal.aborted) return nein(new Error('abgebrochen'));
    const t = setTimeout(ok, ms);
    if (signal) signal.addEventListener('abort', () => { clearTimeout(t); nein(new Error('abgebrochen')); }, { once: true });
  });
}

export const fixtures = {
  kennt(host) { return typeof host === 'string' && host.endsWith(ENDUNG) && host.length > ENDUNG.length; },
  async fetch(url, init = {}) {
    const u = new URL(url);
    const name = u.hostname.slice(0, -ENDUNG.length);
    await warte(name === 'langsam' ? 2500 : 450, init.signal);
    const s = seite(u.hostname, u.pathname);
    return new Response(s.body, { status: s.status, headers: s.headers });
  },
};
