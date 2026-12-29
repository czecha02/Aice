/* Advanced Business Screening bestellen (.js-advanced, im Bestellfenster und auf /screening) und Status auf /check-danke.
   Die Angaben stehen in der Adresse der Stripe-Zahlungsseite. Nur selbst geschriebene Antworten gehen vorher an
   /api/stripe/antworten, Stripe bekommt dafür eine Zufallsnummer.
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

  /* Art des Geschäfts und drei Fragen, die die KI auf die Startseite zuschneidet (/api/website-check/typ). Je Domain nur ein Abruf.
     Dauert es zu lange oder klappt etwas nicht, kommen die festen Fragen aus dem HTML. */
  var typen = {};
  function holeFragen(domain) {
    if (!typen[domain]) {
      var ac = window.AbortController ? new AbortController() : null, uhr = setTimeout(function () { if (ac) ac.abort(); }, 20000);
      typen[domain] = fetch('/api/website-check/typ', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: domain, sprache: T('de', 'en') }), signal: ac ? ac.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : {}; })
        .then(function (d) { clearTimeout(uhr); return { typ: /^[stpa]$/.test(d && d.typ) ? d.typ : 'a', fragen: d && Array.isArray(d.fragen) && d.fragen.length === 3 ? d.fragen : null }; },
          function () { clearTimeout(uhr); delete typen[domain]; return { typ: 'a', fragen: null }; });
    }
    return typen[domain];
  }

  /* Setzt die Fragen der KI neben die festen und blendet diese aus; ohne Fragen wird alles zurückgesetzt */
  function setzeKi(box, typ, fragen) {
    box.querySelectorAll('.js-ki').forEach(function (n) { n.remove(); });
    box.querySelectorAll('.frage-text,.frage-wahl').forEach(function (n) { n.hidden = false; });
    box.querySelectorAll('[data-beispiel]').forEach(function (n) { n.placeholder = n.getAttribute('data-beispiel'); n.removeAttribute('data-beispiel'); });
    var bogen = fragen && box.querySelector('.fs-bogen[data-typ="' + typ + '"]');
    if (!bogen) return;
    bogen.querySelectorAll('.frage').forEach(function (s, j) {
      var f = fragen[j], alt = s.querySelector('.frage-text'), wahl = s.querySelector('.frage-wahl'), p = document.createElement('p'), art = document.createElement('span');
      p.className = 'frage-text js-ki'; p.tabIndex = -1; p.textContent = f.frage;
      alt.hidden = true; alt.after(p);
      art.className = 'fs-ki js-ki'; art.textContent = T('KI-Vorschlag', 'AI suggestion'); s.querySelector('.fs-nr').appendChild(art);
      if (!f.antworten) return;
      var eigen = s.querySelector('.js-fs-text');
      if (f.beispiel) { eigen.setAttribute('data-beispiel', eigen.placeholder); eigen.placeholder = T('z. B. ', 'e.g. ') + f.beispiel.replace(/^(z\. ?B\.|e\.g\.)\s*/i, ''); }
      var neu = document.createElement('div'); neu.className = 'frage-wahl js-ki';
      f.antworten.forEach(function (a, n) {
        var k = document.createElement('button'), z = document.createElement('span'), x = document.createElement('span');
        k.type = 'button'; k.setAttribute('data-wahl', n + 1); k.setAttribute('data-ki', a); k.setAttribute('aria-pressed', 'false');
        z.className = 'fs-ziffer'; z.setAttribute('aria-hidden', 'true'); z.textContent = n + 1; x.textContent = a;
        k.appendChild(z); k.appendChild(x); neu.appendChild(k);
      });
      wahl.hidden = true; wahl.after(neu);
    });
  }

  function packe(texte) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(texte)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  /* Freiwillige Fragen, passend zur Art des Geschäfts. Ein Klick auf eine Antwort geht von selbst weiter, eigener Text mit „Weiter“ oder Enter.
     fertig(code, typ): code = Buchstabe der Art + je Frage eine Ziffer, bei eigenen Texten dahinter ~ und die gepackten Texte,
     '' wenn nichts beantwortet. Bedeutung: lib/fragen.mjs */
  function fragen(box, domain, fertig) {
    var boegen = Array.prototype.slice.call(box.querySelectorAll('.fs-bogen')), wahlFeld = box.querySelector('.js-fs-typ');
    var lade = box.querySelector('.js-fs-lade'), nav = box.querySelector('.frage-nav'), kopf = box.querySelector('.js-fs-domain');
    var zurueck = box.querySelector('.js-frage-zurueck'), weiter = box.querySelector('.js-frage-weiter');
    var typ = '', bogen = null, seiten = [], wahl = [], vorschlag = [], i = 0, warte = null, aktiv = true;

    function art() { return wahlFeld.options[wahlFeld.selectedIndex] ? wahlFeld.options[wahlFeld.selectedIndex].text : ''; }
    function feld(j) { return seiten[j].querySelector('.js-fs-text'); }
    function text(j) { return feld(j).value.trim(); }
    function beschrifte() { weiter.firstChild.textContent = (wahl[i] || text(i) ? T('Weiter', 'Next') : T('Überspringen', 'Skip')) + ' '; }
    function zeige(n, fokus) {
      clearTimeout(warte); warte = null;
      i = n;
      seiten.forEach(function (s, j) { s.hidden = j !== n; });
      bogen.querySelectorAll('.fs-balken li').forEach(function (li, j) { li.className = j < n ? 'fertig' : j === n ? 'jetzt' : ''; });
      zurueck.hidden = n === 0;
      beschrifte();
      if (fokus) seiten[n].querySelector('.frage-text:not([hidden])').focus({ preventScroll: true });
    }
    function starte(t, fokus) {
      var texte = bogen ? seiten.map(function (s, j) { return text(j); }) : []; // beim Wechsel der Art bleibt Geschriebenes stehen
      typ = t; wahlFeld.value = t;
      bogen = boegen.filter(function (b) { return b.getAttribute('data-typ') === t; })[0] || boegen[boegen.length - 1];
      boegen.forEach(function (b) { b.hidden = b !== bogen; });
      seiten = Array.prototype.slice.call(bogen.querySelectorAll('.frage'));
      vorschlag = [];
      wahl = seiten.map(function (s, j) { feld(j).value = texte[j] || ''; return 0; });
      bogen.querySelectorAll('[aria-pressed]').forEach(function (k) { k.setAttribute('aria-pressed', 'false'); });
      lade.hidden = true; nav.hidden = false; wahlFeld.disabled = false;
      zeige(0, fokus);
    }
    function vor() {
      if (i < seiten.length - 1) return zeige(i + 1, true);
      clearTimeout(warte); warte = null; box.hidden = true;
      var texte = seiten.map(function (s, j) { return text(j); }), n = wahl.filter(function (w, j) { return w || texte[j]; }).length;
      // Vorschläge der KI haben keine feste Nummer, sie reisen als Text
      var ziffern = wahl.map(function (w, j) { return vorschlag[j] ? 0 : w; }).join('');
      texte = texte.map(function (x, j) { return [vorschlag[j], x].filter(Boolean).join('. '); });
      fertig(n ? typ + ziffern + (texte.join('') ? '~' + packe(texte) : '') : '', typ, n, seiten.length, art());
    }

    if (!box.getAttribute('data-bereit')) {
      box.setAttribute('data-bereit', '1');
      box.addEventListener('click', function (e) {
        var k = e.target.closest ? e.target.closest('[data-wahl]') : null;
        if (!k || !box.aice || box.aice.warte()) return;
        box.aice.waehle(k);
      });
      box.addEventListener('input', function (e) {
        if (!e.target.classList.contains('js-fs-text')) return;
        if (e.target.hasAttribute('data-menge')) e.target.value = e.target.value.replace(/[^\d.]/g, '');
        box.aice.tippt();
      });
      box.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter' || !e.target.classList.contains('js-fs-text')) return;
        e.preventDefault(); // sonst schickt Enter das Bestellformular ab
        if (!e.isComposing && !box.aice.warte()) box.aice.vor();
      });
    }
    box.aice = {
      vor: vor,
      tippt: function () { clearTimeout(warte); warte = null; beschrifte(); }, // wer tippt, wird nicht weitergeschoben
      warte: function () { return !!warte; }, // Doppelklick zählt einmal
      waehle: function (k) {
        var j = seiten.indexOf(k.closest('.frage'));
        if (j < 0) return;
        wahl[j] = Number(k.getAttribute('data-wahl')); vorschlag[j] = k.getAttribute('data-ki') || '';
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
    lade.textContent = T('Die KI liest ' + (domain || 'deine Website') + ' und stellt gleich drei passende Fragen …', 'The AI is reading ' + (domain || 'your website') + ' to ask three fitting questions …');
    lade.hidden = false; box.hidden = false;
    setzeKi(box);
    (domain ? holeFragen(domain) : Promise.resolve({ typ: 'a' })).then(function (d) { if (!aktiv) return; setzeKi(box, d.typ, d.fragen); starte(d.typ, true); });
    return {
      nochmal: function () { box.hidden = false; zeige(0, true); },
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
        info.firstElementChild.textContent = art + ' · ' + (n ? T(n + ' von ' + von + ' Fragen beantwortet. Der Report berücksichtigt sie zusätzlich zur Analyse.', n + ' of ' + von + ' questions answered. The report considers them in addition to the analysis.') : T('Keine Frage beantwortet.', 'No question answered.'));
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
      var teile = antworten.split('~'), code = /[1-9]/.test(teile[0]) ? teile[0] : '';
      var ref = domain.replace(/\./g, '_') + '__' + Math.floor(Date.now() / 1000).toString(36) + '__' + T('de', 'en') + (code ? '__' + code : '');
      website.setCustomValidity(domain && ref.length <= 170 ? '' : FALSCH);
      if (!form.reportValidity()) return;
      if (!teile[1]) return zahle(ref);
      // Eigene Texte zuerst sichern. Dauert das zu lange oder klappt es nicht, geht die Bestellung mit den angeklickten Antworten weiter.
      var knopf = form.querySelector('[type=submit]'), ac = window.AbortController ? new AbortController() : null, uhr = setTimeout(function () { if (ac) ac.abort(); }, 6000);
      if (knopf.disabled) return;
      knopf.disabled = true;
      var sichere = function () {
        return fetch('/api/stripe/antworten', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ antworten: antworten }), signal: ac ? ac.signal : undefined })
          .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
      };
      sichere().catch(sichere).catch(function () { return {}; })
        .then(function (d) {
          clearTimeout(uhr); knopf.disabled = false;
          zahle(/^[0-9a-f]{24}$/.test(d.id || '') ? (code ? ref : ref + '__' + teile[0]) + '-' + d.id : ref);
        });
    });
    function zahle(ref) {
      location.href = form.getAttribute('data-stripe') + '?client_reference_id=' + encodeURIComponent(ref) + '&prefilled_email=' + encodeURIComponent(email.value.trim()) + '&locale=' + T('de', 'en');
    }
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
