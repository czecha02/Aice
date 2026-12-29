/* Google Ads: Klick- und Kauf-Conversions, die nicht schon in den Formularen stecken.
   Feuert nur nach Einwilligung ("Alle akzeptieren"); die Labels schreibt build.py aus site.json als window.AICE_ADS_LABELS.
   Gesendet wird über window.aiceConversion aus assets/consent.js - dieselbe Stelle wie bei den bestehenden Conversions. */
(function () {
  'use strict';
  var L = window.AICE_ADS_LABELS || {};

  function erlaubt() { try { return localStorage.getItem('aice-consent-v1') === 'alle'; } catch (e) { return false; } }
  function zaehle(ziel) { if (ziel && window.aiceConversion && erlaubt()) window.aiceConversion(ziel); }

  /* 1) Klick auf "Website prüfen" - der Start des Website-Checks */
  document.addEventListener('click', function (e) {
    if (e.target.closest('.js-wc-start-btn')) zaehle(L.klick_check);
  }, true);

  /* 2) Klick auf einen Link zum Kontaktformular (die Übergabe des Formulars zählt weiter separat) */
  document.addEventListener('click', function (e) {
    if (e.target.closest('a[href$="kontakt.html"]')) zaehle(L.klick_kontakt);
  }, true);

  /* 3) Kauf auf /check-danke: erst wenn der Server die Stripe-Session kennt, einmal je Session */
  var status = document.querySelector('.js-bestellstatus');
  var id = '';
  try { id = new URLSearchParams(location.search).get('session_id') || ''; } catch (e) { id = ''; }
  if (status && L.kauf && /^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) {
    var merker = 'aice-kauf-' + id, schon = false;
    try { schon = !!sessionStorage.getItem(merker); } catch (e) { /* gesperrter Speicher: dann zählt jeder Aufruf einmal */ }
    if (!schon) {
      fetch('/api/stripe/status?session_id=' + encodeURIComponent(id), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (d) {
          if (!d || !d.status) return;
          zaehle(L.kauf);
          try { sessionStorage.setItem(merker, '1'); } catch (e) { /* siehe oben */ }
        })
        .catch(function () { /* nächster Seitenaufruf versucht es erneut */ });
    }
  }
})();
