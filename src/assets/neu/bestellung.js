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

  /* Art des Geschäfts für eine Domain (lib/fragen.mjs, erkenneTyp). Je Domain nur ein Abruf; klappt etwas nicht, kommt der allgemeine Bogen. */
  var typen = {};
  function holeTyp(domain) {
    if (!typen[domain]) {
      var ac = window.AbortController ? new AbortController() : null, uhr = setTimeout(function () { if (ac) ac.abort(); }, 8000);
      typen[domain] = fetch('/api/website-check/typ', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: domain }), signal: ac ? ac.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : {}; })
        .then(function (d) { clearTimeout(uhr); return /^[stpa]$/.test(d && d.typ) ? d.typ : 'a'; }, function () { clearTimeout(uhr); delete typen[domain]; return 'a'; });
    }
    return typen[domain];
  }

  /* Freiwillige Fragen, passend zur Art des Geschäfts. Je Antwort geht es von selbst weiter.
     fertig(code, typ): code = Buchstabe der Art + je Frage eine Ziffer (0 = übersprungen), '' wenn nichts beantwortet. Bedeutung: lib/fragen.mjs */
  function fragen(box, domain, fertig) {
    var boegen = Array.prototype.slice.call(box.querySelectorAll('.fs-bogen')), wahlFeld = box.querySelector('.js-fs-typ');
    var lade = box.querySelector('.js-fs-lade'), nav = box.querySelector('.frage-nav'), kopf = box.querySelector('.js-fs-domain');
    var zurueck = box.querySelector('.js-frage-zurueck'), weiter = box.querySelector('.js-frage-weiter');
    var typ = '', bogen = null, seiten = [], wahl = [], i = 0, warte = null, aktiv = true;

    function art() { return wahlFeld.options[wahlFeld.selectedIndex] ? wahlFeld.options[wahlFeld.selectedIndex].text : ''; }
    function zeige(n, fokus) {
      clearTimeout(warte); warte = null;
      i = n;
      seiten.forEach(function (s, j) { s.hidden = j !== n; });
      bogen.querySelectorAll('.fs-balken li').forEach(function (li, j) { li.className = j < n ? 'fertig' : j === n ? 'jetzt' : ''; });
      zurueck.hidden = n === 0;
      weiter.firstChild.textContent = (wahl[n] ? T('Weiter', 'Next') : T('Überspringen', 'Skip')) + ' ';
      if (fokus) seiten[n].querySelector('.frage-text').focus({ preventScroll: true });
    }
    function starte(t, fokus) {
      typ = t; wahlFeld.value = t;
      bogen = boegen.filter(function (b) { return b.getAttribute('data-typ') === t; })[0] || boegen[boegen.length - 1];
      boegen.forEach(function (b) { b.hidden = b !== bogen; });
      seiten = Array.prototype.slice.call(bogen.querySelectorAll('.frage'));
      wahl = seiten.map(function () { return 0; });
      bogen.querySelectorAll('[aria-pressed]').forEach(function (k) { k.setAttribute('aria-pressed', 'false'); });
      lade.hidden = true; nav.hidden = false; wahlFeld.disabled = false;
      zeige(0, fokus);
    }
    function vor() {
      if (i < seiten.length - 1) return zeige(i + 1, true);
      clearTimeout(warte); warte = null; box.hidden = true;
      var z = wahl.join('');
      fertig(/[1-9]/.test(z) ? typ + z : '', typ, wahl.filter(Boolean).length, seiten.length, art());
    }

    if (!box.getAttribute('data-bereit')) {
      box.setAttribute('data-bereit', '1');
      box.addEventListener('click', function (e) {
        var k = e.target.closest ? e.target.closest('[data-wahl]') : null;
        if (!k || !box.aice || box.aice.warte()) return;
        box.aice.waehle(k);
      });
    }
    box.aice = {
      warte: function () { return !!warte; }, // Doppelklick zählt einmal
      waehle: function (k) {
        var j = seiten.indexOf(k.closest('.frage'));
        if (j < 0) return;
        wahl[j] = Number(k.getAttribute('data-wahl'));
        seiten[j].querySelectorAll('[data-wahl]').forEach(function (x) { x.setAttribute('aria-pressed', x === k ? 'true' : 'false'); });
        warte = setTimeout(vor, 280);
      },
    };
    zurueck.onclick = function () { zeige(i - 1, true); };
    weiter.onclick = vor;
    wahlFeld.onchange = function () { starte(wahlFeld.value, true); };

    box.querySelectorAll('[data-name]').forEach(function (x) { x.textContent = domain || T('deine Website', 'your website'); });
    kopf.textContent = domain || '';
    boegen.forEach(function (b) { b.hidden = true; });
    nav.hidden = true; wahlFeld.disabled = true;
    lade.textContent = T('Wir sehen uns ' + (domain || 'deine Website') + ' an …', 'Taking a look at ' + (domain || 'your website') + ' …');
    lade.hidden = false; box.hidden = false;
    (domain ? holeTyp(domain) : Promise.resolve('a')).then(function (t) { if (aktiv) starte(t, true); });
    return {
      nochmal: function () { box.hidden = false; starte(typ || 'a', true); },
      stopp: function () { aktiv = false; clearTimeout(warte); warte = null; box.hidden = true; },
    };
  }
  window.AICE_FRAGEN = fragen;

  document.querySelectorAll('.js-advanced').forEach(function (form) {
    var antworten = '', box = form.querySelector('.js-fragen'), felder = form.querySelector('.js-bestellfelder'), info = form.querySelector('.js-frage-fertig');
    var website = form.elements.Website, email = form.elements.Email, los = form.querySelector('.js-domain-los');
    var mitFragen = !!(box && felder && los && window.fetch), ablauf = null, aktiveDomain = '';
    var FALSCH = T('Bitte gib eine gültige Domain ein, zum Beispiel dein-shop.de.', 'Please enter a valid domain, for example your-shop.com.');

    function zuruecksetzen() {
      if (ablauf) ablauf.stopp();
      ablauf = null; aktiveDomain = ''; antworten = '';
      felder.hidden = true; info.hidden = true; los.hidden = false;
    }
    function starteFragen() {
      var d = domainAus(website.value);
      website.setCustomValidity(d ? '' : FALSCH);
      if (!website.reportValidity()) return;
      if (d === aktiveDomain && ablauf) return;
      zuruecksetzen();
      aktiveDomain = d; los.hidden = true;
      ablauf = fragen(box, d, function (code, typ, n, von, art) {
        antworten = code;
        info.firstElementChild.textContent = art + ' · ' + (n ? T(n + ' von ' + von + ' Fragen beantwortet. Der Report richtet sich danach.', n + ' of ' + von + ' questions answered. The report will be tailored to them.') : T('Keine Frage beantwortet.', 'No question answered.'));
        info.hidden = false; felder.hidden = false;
        email.focus({ preventScroll: true });
      });
    }

    if (mitFragen) {
      felder.hidden = true; los.hidden = false;
      los.addEventListener('click', starteFragen);
      website.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); starteFragen(); } });
      website.addEventListener('input', function () { if (aktiveDomain && domainAus(website.value) !== aktiveDomain) zuruecksetzen(); });
      info.querySelector('.js-frage-aendern').addEventListener('click', function () { felder.hidden = true; info.hidden = true; ablauf.nochmal(); });
    }
    website.addEventListener('input', function () { website.setCustomValidity(''); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (mitFragen && felder.hidden) return starteFragen();
      var domain = domainAus(website.value);
      // Stripe erlaubt in der Referenz nur Buchstaben, Ziffern, - und _ (höchstens 200 Zeichen), sonst fällt sie still weg
      var ref = domain.replace(/\./g, '_') + '__' + Math.floor(Date.now() / 1000).toString(36) + '__' + T('de', 'en') + (antworten ? '__' + antworten : '');
      website.setCustomValidity(domain && ref.length <= 200 ? '' : FALSCH);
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
