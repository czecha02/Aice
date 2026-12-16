/* AICE – Gratis-Vorlagen: E-Mail abfragen, Inhaber benachrichtigen (FormSubmit, wie benachrichtige() in check.js),
   danach sofort die Download-Links zeigen. Lokal (localhost/127.0.0.1) wird nichts verschickt. */
(function () {
  'use strict';
  var dlg = document.getElementById('vl-dialog');
  if (!dlg) return;
  var EN = document.documentElement.lang === 'en';
  var LOKAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var T = function (de, en) { return EN ? en : de; };

  var form = dlg.querySelector('form');
  var email = dlg.querySelector('#vl-email');
  var fehler = dlg.querySelector('#vl-fehler');
  var schritt1 = dlg.querySelector('[data-vl-schritt="1"]');
  var schritt2 = dlg.querySelector('[data-vl-schritt="2"]');
  var titelEl = dlg.querySelector('[data-vl-titel]');
  var fertigEl = dlg.querySelector('[data-vl-fertig]');
  var pdfLink = dlg.querySelector('[data-vl-pdf]');
  var htmlLink = dlg.querySelector('[data-vl-html]');
  /* Endpunkt übernehmen und die Markierungen entfernen, damit das allgemeine Formular-Script (main.js)
     dieses Formular nicht zusätzlich verschickt oder ausblendet. */
  var ENDPUNKT = form.getAttribute('data-endpoint');
  ['data-endpoint', 'data-mailto', 'data-netlify'].forEach(function (a) { form.removeAttribute(a); });
  var aktiv = null, ausloeser = null;
  var MERK = 'aice-vorlagen-email';

  function oeffne(a) {
    aktiv = { titel: a.getAttribute('data-titel'), pdf: a.getAttribute('data-pdf'), html: a.getAttribute('data-html') };
    ausloeser = a;
    titelEl.textContent = aktiv.titel;
    schritt1.hidden = false; schritt2.hidden = true;
    zeigeFehler('');
    try { if (!email.value) email.value = sessionStorage.getItem(MERK) || ''; } catch (e) {}
    if (typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
    document.documentElement.classList.add('vl-offen');
    email.focus();
  }

  function schliesse() {
    if (typeof dlg.close === 'function' && dlg.open) dlg.close(); else { dlg.removeAttribute('open'); nachSchliessen(); }
  }
  function nachSchliessen() {
    document.documentElement.classList.remove('vl-offen');
    if (ausloeser) ausloeser.focus();
  }

  function zeigeFehler(text) {
    fehler.textContent = text;
    fehler.hidden = !text;
    if (text) { email.setAttribute('aria-invalid', 'true'); fehler.setAttribute('role', 'alert'); }
    else { email.removeAttribute('aria-invalid'); fehler.removeAttribute('role'); }
  }

  function benachrichtige(adr) {
    var ziel = ENDPUNKT;
    var honig = form.querySelector('[name="_honey"],[name="_gotcha"],[name="bot-field"]');
    if (LOKAL || !ziel || (honig && honig.value)) return;
    var fd = new FormData();
    fd.append('_subject', 'Vorlage heruntergeladen: ' + aktiv.titel);
    fd.append('_template', 'table'); fd.append('_captcha', 'false');
    fd.append('E-Mail', adr);
    fd.append('Vorlage', aktiv.titel);
    fd.append('Sprache', EN ? 'Englisch' : 'Deutsch');
    fd.append('Zeitpunkt', new Date().toLocaleString('de-DE'));
    fetch(ziel, { method: 'POST', headers: { Accept: 'application/json' }, body: fd, keepalive: true }).catch(function () {});
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-vl-oeffnen]');
    if (a) { e.preventDefault(); oeffne(a); return; }
    if (e.target.closest && e.target.closest('[data-vl-zu]')) { e.preventDefault(); schliesse(); return; }
    if (e.target === dlg) schliesse(); /* Klick auf den abgedunkelten Hintergrund */
  });
  dlg.addEventListener('close', nachSchliessen);
  dlg.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !dlg.showModal) schliesse(); });
  email.addEventListener('input', function () { if (!fehler.hidden) zeigeFehler(''); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    var adr = email.value.trim();
    if (!adr) { zeigeFehler(T('Bitte gib deine E-Mail-Adresse ein.', 'Please enter your email address.')); email.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(adr)) {
      zeigeFehler(T('Diese E-Mail-Adresse sieht unvollständig aus. Beispiel: name@firma.de', 'This email address looks incomplete. Example: name@company.com'));
      email.focus(); return;
    }
    try { sessionStorage.setItem(MERK, adr); } catch (err) {}
    benachrichtige(adr);
    pdfLink.href = aktiv.pdf; htmlLink.href = aktiv.html;
    schritt1.hidden = true; schritt2.hidden = false;
    fertigEl.focus();
  });
})();
