/* Advanced Business Screening bestellen (.js-advanced, im Bestellfenster und auf /screening) und Status auf /check-danke.
   Beim Absenden geht nichts an uns: Die Angaben stehen nur in der Adresse der Stripe-Zahlungsseite.
   Aufbau der Referenz und Gegenstück auf dem Server: leseReferenz() in lib/bestellung.mjs */
(function () {
  'use strict';
  var EN = /^en\b/i.test(document.documentElement.lang || '');
  function T(de, en) { return EN ? en : de; }

  function domainAus(eingabe) {
    var d = '';
    try { d = new URL('https://' + String(eingabe).trim().replace(/^https?:\/\//i, '')).hostname.toLowerCase().replace(/\.$/, ''); } catch (e) { return ''; }
    return /^[a-z0-9.-]{3,253}$/.test(d) && /^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z][a-z0-9-]+$/.test(d) ? d : '';
  }

  document.querySelectorAll('.js-advanced').forEach(function (form) {
    var website = form.elements.Website, email = form.elements.Email;
    website.addEventListener('input', function () { website.setCustomValidity(''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var domain = domainAus(website.value);
      // Stripe erlaubt in der Referenz nur Buchstaben, Ziffern, - und _ (höchstens 200 Zeichen), sonst fällt sie still weg
      var ref = domain.replace(/\./g, '_') + '__' + Math.floor(Date.now() / 1000).toString(36) + '__' + T('de', 'en');
      website.setCustomValidity(domain && ref.length <= 200 ? '' : T('Bitte gib eine gültige Domain ein, zum Beispiel dein-shop.de.', 'Please enter a valid domain, for example your-shop.com.'));
      if (!form.reportValidity()) return;
      location.href = form.getAttribute('data-stripe') + '?client_reference_id=' + encodeURIComponent(ref) + '&prefilled_email=' + encodeURIComponent(email.value.trim()) + '&locale=' + T('de', 'en');
    });
  });

  /* Kauf-Conversion: feuert einmal je Stripe-Session, sobald die Danke-Seite mit gültiger session_id lädt.
     Label aus site.json (google_ads_label_kauf); ohne Label oder ohne Einwilligung passiert nichts. */
  function kaufZaehlen(id) {
    var ziel = window.AICE_ADS_KAUF;
    if (!ziel || typeof window.aiceConversion !== 'function') return;
    var schluessel = 'aice-kauf-' + id, schon = false;
    try { schon = !!sessionStorage.getItem(schluessel); } catch (e) { /* gesperrter Speicher: dann ohne Merker */ }
    if (schon) return;
    if (window.aiceConversion(ziel)) { try { sessionStorage.setItem(schluessel, '1'); } catch (e) { /* egal */ } }
  }

  var danke = document.querySelector('.js-bestellstatus');
  if (danke) {
    var id = new URLSearchParams(location.search).get('session_id') || '';
    var TEXTE = {
      neu: 'Die Bestellung ist vorgemerkt.',
      in_arbeit: 'Der Report wird gerade erstellt und danach persönlich geprüft.',
      versendet: 'Der Report ist verschickt. Schau in dein Postfach, notfalls auch in den Spam-Ordner.',
      manuell: 'Wir kümmern uns persönlich um deine Bestellung und melden uns per E-Mail.',
    };
    var timer, frage = function () {
      if (document.hidden) return;
      fetch('/api/stripe/status?session_id=' + encodeURIComponent(id), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
        if (!d || !TEXTE[d.status]) return;
        if (danke.textContent !== TEXTE[d.status]) danke.textContent = TEXTE[d.status];
        if (d.status === 'versendet' || d.status === 'manuell') clearInterval(timer);
      }).catch(function () { /* nächster Versuch in 10 Sekunden */ });
    };
    if (/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) { kaufZaehlen(id); timer = setInterval(frage, 10000); frage(); }
  }
})();
