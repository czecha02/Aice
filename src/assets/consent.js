/* Einwilligung für Google Ads (Consent Mode v2) und die einzige Stelle, die Conversions sendet.
   Die Standardwerte (alles „denied“) setzt build.py im <head>, dort steht auch window.AICE_ADS.
   Vor „Alle akzeptieren“ wird nichts vom Google-Tag geladen. Wahl im localStorage, kein Cookie.
   Soll später neu gefragt werden (z. B. weiterer Dienst): Version im Schlüssel erhöhen. */
(function () {
  'use strict';
  var SCHLUESSEL = 'aice-consent-v1', TAG = window.AICE_ADS;
  var banner = document.getElementById('consent');
  if (!banner || !TAG || !window.gtag) return;
  var wahl = '', geladen = false, warteschlange = [], gesendet = {}, zurueck = null;
  try { wahl = localStorage.getItem(SCHLUESSEL) || ''; } catch (e) { /* gesperrter Speicher: jede Seite fragt neu */ }
  if (wahl !== 'alle' && wahl !== 'notwendig') wahl = '';

  /* ---------------------------------------------------------------- Conversions: höchstens einmal pro Seitenaufruf */
  function sende(ziel) { gtag('event', 'conversion', { send_to: ziel }); }
  window.aiceConversion = function (ziel) {
    if (!ziel || gesendet[ziel] || wahl === 'notwendig') return false;
    gesendet[ziel] = true;
    if (wahl === 'alle') sende(ziel); else warteschlange.push(ziel);
    return true;
  };

  function erlaube() {
    gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted', analytics_storage: 'denied' });
    if (!geladen) {
      geladen = true;
      var s = document.createElement('script');
      s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(TAG);
      document.head.appendChild(s);
      gtag('js', new Date());
      gtag('config', TAG);
    }
    warteschlange.splice(0).forEach(sende);
  }

  // Widerruf: Werbe-Cookies von Google auf dieser Domain entfernen
  function loescheCookies() {
    var teile = location.hostname.split('.');
    document.cookie.split(';').map(function (c) { return c.split('=')[0].trim(); }).filter(function (n) { return /^_gcl|^_gac/.test(n); }).forEach(function (n) {
      var ende = n + '=; Max-Age=0; path=/';
      document.cookie = ende;
      for (var i = 0; i < teile.length - 1; i++) document.cookie = ende + '; domain=.' + teile.slice(i).join('.');
    });
  }

  /* ---------------------------------------------------------------- Banner */
  function platz() { // am Seitenende und beim Springen zu Feldern bleibt Platz für das Banner
    var h = banner.hidden ? '' : banner.offsetHeight + 24 + 'px';
    document.body.style.paddingBottom = h;
    document.documentElement.style.scrollPaddingBottom = h;
  }
  function zeige() { banner.hidden = false; platz(); }
  function schliesse() { banner.hidden = true; platz(); if (zurueck) { zurueck.focus(); zurueck = null; } }

  banner.addEventListener('click', function (e) {
    var knopf = e.target.closest('[data-consent]'); if (!knopf) return;
    wahl = knopf.getAttribute('data-consent');
    try { localStorage.setItem(SCHLUESSEL, wahl); } catch (x) { /* gilt dann nur für diese Seite */ }
    schliesse();
    if (wahl === 'alle') { erlaube(); return; }
    warteschlange = [];
    gtag('consent', 'update', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
    loescheCookies();
    if (geladen) location.reload(); // das bereits geladene Tag lässt sich nur so wieder entfernen
  });
  document.addEventListener('click', function (e) {
    var link = e.target.closest('.js-consent'); if (!link) return;
    zurueck = link; zeige(); banner.focus();
  });
  addEventListener('resize', platz);

  // Am Handy macht das Banner Platz, solange jemand tippt oder es über einem Check-Formular läge
  var klein = matchMedia('(max-width: 760px)'), tippt = false, darunter = new Set(), waechter = null;
  function weiche() { banner.classList.toggle('ist-weg', klein.matches && (tippt || darunter.size > 0)); }
  document.addEventListener('focusin', function (e) { tippt = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && !!e.target.closest('form'); weiche(); });
  document.addEventListener('focusout', function (e) { if (!e.relatedTarget) { tippt = false; weiche(); } });
  function beobachte() {
    if (waechter) waechter.disconnect();
    darunter.clear();
    if (klein.matches && window.IntersectionObserver) {
      // nur der Streifen am unteren Rand, in dem das Banner steht
      waechter = new IntersectionObserver(function (l) { l.forEach(function (x) { darunter[x.isIntersecting ? 'add' : 'delete'](x.target); }); weiche(); }, { rootMargin: '-' + Math.max(0, innerHeight - 190) + 'px 0px 0px 0px' });
      document.querySelectorAll('.hero-check-zeile, .js-wc-form, .js-wc-mail').forEach(function (f) { waechter.observe(f); });
    }
    weiche();
  }
  addEventListener('resize', beobachte);
  beobachte();

  if (wahl === 'alle') erlaube(); else if (!wahl) zeige();
})();
