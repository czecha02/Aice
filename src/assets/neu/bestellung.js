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

  /* Drei freiwillige Fragen, je Antwort geht es von selbst weiter. fertig(code) bekommt je Frage eine Ziffer, 0 = übersprungen.
     Bedeutung der Ziffern: lib/fragen.mjs */
  function fragen(box, fertig) {
    var seiten = Array.prototype.slice.call(box.querySelectorAll('.frage')), wahl = seiten.map(function () { return 0; }), i = 0, warte = null;
    var zurueck = box.querySelector('.js-frage-zurueck'), weiter = box.querySelector('.js-frage-weiter'), balken = box.querySelector('.frage-balken i');
    function zeige(n, fokus) {
      clearTimeout(warte); warte = null;
      i = n;
      seiten.forEach(function (s, j) { s.hidden = j !== n; });
      zurueck.hidden = n === 0;
      weiter.textContent = wahl[n] ? T('Weiter', 'Next') : T('Überspringen', 'Skip');
      balken.style.width = ((n + 1) / seiten.length * 100) + '%';
      if (fokus) seiten[n].querySelector('.frage-text').focus({ preventScroll: true });
    }
    function vor() { if (i < seiten.length - 1) zeige(i + 1, true); else { clearTimeout(warte); warte = null; box.hidden = true; fertig(wahl.join('')); } }
    seiten.forEach(function (s, j) {
      var knoepfe = Array.prototype.slice.call(s.querySelectorAll('[data-wahl]'));
      knoepfe.forEach(function (k) {
        k.addEventListener('click', function () {
          if (warte) return; // Doppelklick zählt einmal
          wahl[j] = Number(k.getAttribute('data-wahl'));
          knoepfe.forEach(function (x) { x.setAttribute('aria-pressed', x === k ? 'true' : 'false'); });
          warte = setTimeout(vor, 260);
        });
      });
    });
    zurueck.addEventListener('click', function () { zeige(i - 1, true); });
    weiter.addEventListener('click', vor);
    box.hidden = false;
    zeige(0, false);
    return { nochmal: function () { box.hidden = false; zeige(0, true); } };
  }
  window.AICE_FRAGEN = fragen;

  document.querySelectorAll('.js-advanced').forEach(function (form) {
    var antworten = '000', box = form.querySelector('.js-fragen'), felder = form.querySelector('.js-bestellfelder'), info = form.querySelector('.js-frage-fertig');
    if (box && felder) {
      felder.hidden = true;
      var ablauf = fragen(box, function (code) {
        antworten = code;
        var n = code.replace(/0/g, '').length;
        info.firstElementChild.textContent = n ? T(n + ' von 3 Fragen beantwortet. Der Report richtet sich danach.', n + ' of 3 questions answered. The report will be tailored to them.') : T('Keine Frage beantwortet.', 'No question answered.');
        info.hidden = false; felder.hidden = false;
        form.elements.Website.focus({ preventScroll: true });
      });
      info.querySelector('.js-frage-aendern').addEventListener('click', function () { felder.hidden = true; ablauf.nochmal(); });
    }
    var website = form.elements.Website, email = form.elements.Email;
    website.addEventListener('input', function () { website.setCustomValidity(''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var domain = domainAus(website.value);
      // Stripe erlaubt in der Referenz nur Buchstaben, Ziffern, - und _ (höchstens 200 Zeichen), sonst fällt sie still weg
      var ref = domain.replace(/\./g, '_') + '__' + Math.floor(Date.now() / 1000).toString(36) + '__' + T('de', 'en') + (antworten === '000' ? '' : '__' + antworten);
      website.setCustomValidity(domain && ref.length <= 200 ? '' : T('Bitte gib eine gültige Domain ein, zum Beispiel dein-shop.de.', 'Please enter a valid domain, for example your-shop.com.'));
      if (!form.reportValidity()) return;
      location.href = form.getAttribute('data-stripe') + '?client_reference_id=' + encodeURIComponent(ref) + '&prefilled_email=' + encodeURIComponent(email.value.trim()) + '&locale=' + T('de', 'en');
    });
  });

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
    if (/^cs_(test|live)_[A-Za-z0-9]+$/.test(id)) { timer = setInterval(frage, 10000); frage(); }
  }
})();
