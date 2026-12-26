/* AICE-Startseite: Panels, Anfragewege, Leistungen, Bewegung, Beispielreport, Formularversand.
   Versand nur beim Absenden durch die Person, an den Endpunkt aus site.json (data-endpoint).
   Lokal (localhost/127.0.0.1) wird nichts gesendet. Kein Tracking, kein Browser-Speicher.
   Sprache: <html lang="en"> zeigt alle Texte aus diesem Skript auf Englisch, sonst Deutsch. */
(function () {
  'use strict';
  var EN = /^en\b/i.test(document.documentElement.lang || '');
  function T(de, en) { return EN ? en : de; }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ------------------------------------------------------------ Versand */
  var LOKAL = location.protocol === 'file:' || ['localhost', '127.0.0.1', ''].indexOf(location.hostname) >= 0;
  var MAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var FELDER = EN ? { website: 'Website', leistung: 'Service', budget: 'Budget', zeitraum: 'Timeframe', thema: 'Topic',
    name: 'Name', email: 'Email', rueckruf: 'Callback', telefon: 'Phone', link: 'Website / Instagram', nachricht: 'Message' }
    : { website: 'Website', leistung: 'Leistung', budget: 'Budget', zeitraum: 'Zeitraum', thema: 'Thema',
    name: 'Name', email: 'E-Mail', rueckruf: 'Rückruf', telefon: 'Telefon', link: 'Website / Instagram', nachricht: 'Nachricht' };

  function sende(form) {
    if (form.getAttribute('data-mailto')) {
      var data = new FormData(form), zeilen = [];
      Object.keys(FELDER).forEach(function (k) {
        var w = data.getAll(k).map(function (v) { return String(v).trim(); }).filter(Boolean);
        if (w.length) zeilen.push(FELDER[k] + ': ' + w.join(', '));
      });
      location.href = 'mailto:' + form.getAttribute('data-mailto') + '?subject=' + encodeURIComponent(data.get('_subject') || T('Anfrage über myaice.de', 'Enquiry via myaice.de')) +
        '&body=' + encodeURIComponent(T('Hallo AICE,', 'Hello AICE,') + '\n\n' + zeilen.join('\n') + '\n');
      return Promise.resolve();
    }
    if (LOKAL || window.AICE_NICHT_SENDEN) return new Promise(function (r) { setTimeout(r, 300); });
    return fetch(form.getAttribute('data-endpoint'), { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
      .then(function (res) { if (!res.ok) throw new Error(String(res.status)); });
  }
  var MAIL = (document.querySelector('a[href^="mailto:"]') || {}).textContent || '';
  var FEHLER_TEXT = EN ? 'Sending didn\'t work. Please try again' + (MAIL ? ' or write directly to ' + MAIL : '') + '.'
    : 'Senden hat nicht geklappt. Bitte versuche es erneut' + (MAIL ? ' oder schreib direkt an ' + MAIL : '') + '.';

  // Einfache Formulare (Website-Check, Rückfrage): prüfen, senden, Danke zeigen
  $$('form.js-formular').forEach(function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var fehler = $('.js-formular-fehler', form);
      var leer = $$('[required]', form).filter(function (f) {
        var ok = f.type === 'email' ? MAIL_OK.test(f.value.trim()) : f.value.trim() !== '';
        f.setAttribute('aria-invalid', ok ? 'false' : 'true');
        return !ok;
      });
      if (leer.length) {
        fehler.textContent = leer[0].type === 'email' ? T('Bitte gib eine gültige E-Mail-Adresse an.', 'Please enter a valid email address.') : T('Bitte fülle die markierten Felder aus.', 'Please fill in the marked fields.');
        fehler.hidden = false; leer[0].focus(); return;
      }
      fehler.hidden = true;
      var btn = $('button[type="submit"]', form);
      btn.disabled = true;
      sende(form).then(function () {
        $('.js-formular-felder', form).hidden = true;
        var danke = $('.js-formular-danke', form);
        danke.hidden = false; danke.focus({ preventScroll: true });
      }, function () {
        btn.disabled = false; fehler.textContent = FEHLER_TEXT; fehler.hidden = false;
      });
    });
  });

  /* ------------------------------------------------------------ Dialoge: genau einer gleichzeitig */
  var Dialoge = (function () {
    var offen = null, ausloeser = null, scrollY = 0, naechstesZiel = null;

    function fokusErstes(dlg) {
      var ziel = dlg.querySelector('[data-autofokus]:not([hidden])') ||
        dlg.querySelector('.ansicht:not([hidden]) h3[tabindex], .ansicht:not([hidden]) legend[tabindex]') ||
        dlg.querySelector('.panel-titel, .popup-titel');
      if (ziel && !ziel.hasAttribute('tabindex')) ziel.setAttribute('tabindex', '-1');
      (ziel || dlg).focus({ preventScroll: true });
    }

    function oeffnen(id, trigger) {
      var dlg = document.getElementById(id);
      if (!dlg) return;
      if (offen === dlg) return;
      var weitergabe = !!offen;
      if (offen) schliessen({ fokusZurueck: false, scrollZurueck: false });
      if (!weitergabe) { ausloeser = trigger || document.activeElement; scrollY = window.scrollY; }
      document.documentElement.classList.add('dialog-offen');
      if (dlg._zu) { clearTimeout(dlg._zu); dlg._zu = null; dlg.classList.remove('schliesst'); }
      if (!dlg.open) dlg.showModal();
      offen = dlg;
      $$('[data-oeffnet="' + id + '"][aria-expanded]').forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
      fokusErstes(dlg);
      document.dispatchEvent(new CustomEvent('aice:dialog', { detail: { id: id, offen: true } }));
    }

    function schliessen(opt) {
      opt = opt || {};
      if (!offen) return;
      var dlg = offen;
      offen = null;
      if (dlg.open) {
        if (Bewegung.an()) {
          dlg.classList.add('schliesst');
          dlg._zu = setTimeout(function () { dlg._zu = null; dlg.classList.remove('schliesst'); if (dlg.open && offen !== dlg) dlg.close(); }, 220);
        } else dlg.close();
      }
      $$('[data-oeffnet="' + dlg.id + '"][aria-expanded]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
      if (opt.scrollZurueck === false) { document.dispatchEvent(new CustomEvent('aice:dialog', { detail: { id: dlg.id, offen: false } })); return; }
      document.documentElement.classList.remove('dialog-offen');
      if (naechstesZiel) {
        var z = naechstesZiel; naechstesZiel = null;
        var el = document.querySelector(z);
        if (el) {
          el.scrollIntoView({ behavior: 'instant', block: 'start' });
          var f = el.matches('h1,h2,h3,[tabindex]') ? el : el.querySelector('h1,h2');
          if (f) { if (!f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
          if (history.replaceState) history.replaceState(null, '', z);
        }
      } else {
        window.scrollTo({ top: scrollY, behavior: 'instant' });
        if (opt.fokusZurueck !== false && ausloeser && document.contains(ausloeser)) ausloeser.focus({ preventScroll: true });
      }
      ausloeser = null;
      document.dispatchEvent(new CustomEvent('aice:dialog', { detail: { id: dlg.id, offen: false } }));
    }

    // Fokus bleibt im offenen Dialog (Tab am Ende springt an den Anfang und umgekehrt)
    var FOKUSSIERBAR = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || !offen) return;
      var els = Array.prototype.filter.call(offen.querySelectorAll(FOKUSSIERBAR), function (el) {
        return el.offsetParent !== null || el === document.activeElement;
      }).filter(function (el) {
        if (el.type === 'radio' && !el.checked) {
          var grp = offen.querySelectorAll('input[type="radio"][name="' + el.name + '"]');
          var any = Array.prototype.some.call(grp, function (g) { return g.checked; });
          return !any && el === grp[0];
        }
        return true;
      });
      if (!els.length) return;
      var first = els[0], last = els[els.length - 1], a = document.activeElement;
      var drin = offen.contains(a);
      if (e.shiftKey && (a === first || !drin || a === offen || els.indexOf(a) < 0 && a.matches('h2,h3,legend'))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (a === last || !drin)) { e.preventDefault(); first.focus(); }
    });

    $$('dialog').forEach(function (dlg) {
      dlg.addEventListener('cancel', function (e) { e.preventDefault(); schliessen(); }); // Escape
      dlg.addEventListener('close', function () { if (offen === dlg && !dlg.open) schliessen(); }); // falls der Browser selbst schließt
      dlg.addEventListener('click', function (e) { if (e.target === dlg) schliessen(); }); // Klick auf Hintergrund
    });

    document.addEventListener('click', function (e) {
      var t = e.target.closest('[data-oeffnet]');
      if (t) { e.preventDefault(); oeffnen(t.getAttribute('data-oeffnet'), t); return; }
      t = e.target.closest('[data-schliesst]');
      if (t) { e.preventDefault(); schliessen(); return; }
      t = e.target.closest('[data-wechselt]');
      if (t) { e.preventDefault(); oeffnen(t.getAttribute('data-wechselt')); return; }
      t = e.target.closest('dialog a[data-sprung]');
      if (t) { e.preventDefault(); naechstesZiel = t.getAttribute('href'); schliessen(); }
    });

    return { oeffnen: oeffnen, schliessen: schliessen, offen: function () { return offen; }, springeNach: function (z) { naechstesZiel = z; } };
  })();

  /* ------------------------------------------------------------ Leistungen: Ziehharmonika mit + / − (immer nur einer offen) */
  (function () {
    var items = $$('.akk-item');
    function setze(item, an) {
      var kopf = $('.akk-kopf', item), inhalt = $('.akk-inhalt', item);
      item.classList.toggle('ist-offen', an);
      kopf.setAttribute('aria-expanded', an ? 'true' : 'false');
      if (an) inhalt.removeAttribute('inert'); else inhalt.setAttribute('inert', '');
    }
    items.forEach(function (item) {
      $('.akk-kopf', item).addEventListener('click', function () {
        var an = !item.classList.contains('ist-offen');
        items.forEach(function (i) { if (i !== item && i.parentNode === item.parentNode) setze(i, false); });
        setze(item, an);
        if (an && item.getBoundingClientRect().top < 70) {
          setTimeout(function () { item.scrollIntoView({ behavior: Bewegung.an() ? 'smooth' : 'instant', block: 'start' }); }, 60);
        }
      });
    });
  })();

  /* ------------------------------------------------------------ Bewegung: pausierbar, bei reduced motion aus */
  var Bewegung = (function () {
    var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    var an = !mq.matches;
    // Terminal-Zeile: tippt einmal, nur wenn Bewegung an ist; Text steht immer vollständig im DOM bereit
    var tippen = $('.js-tippen');
    var tippText = tippen ? tippen.textContent : '';
    var tippTimer = null;
    var getippt = false;
    function tippe() {
      if (!tippen || getippt) return;
      getippt = true;
      var i = 0;
      tippen.textContent = '';
      tippTimer = setInterval(function () {
        i += 1;
        tippen.textContent = tippText.slice(0, i);
        if (i >= tippText.length) clearInterval(tippTimer);
      }, 70);
    }
    function setze(wert) {
      an = wert;
      document.documentElement.classList.toggle('bewegung-aus', !an);
      $$('.js-bewegung').forEach(function (b) {
        b.setAttribute('aria-pressed', an ? 'true' : 'false');
        b.textContent = an ? T('Bewegung pausieren', 'Pause animation') : T('Bewegung abspielen', 'Play animation');
      });
      if (an) tippe();
      else if (tippen) { clearInterval(tippTimer); tippen.textContent = tippText; }
    }
    $$('.js-bewegung').forEach(function (b) { b.addEventListener('click', function () { setze(!an); }); });
    setze(an);
    return { an: function () { return an; }, setze: setze };
  })();

  /* ------------------------------------------------------------ Weg 1: vier Schritte, Versand im letzten Schritt */
  var Anfrage = (function () {
    var dlg = $('#projekt');
    var form = $('form.js-anfrage', dlg);
    var ansichten = $$('.ansicht', dlg);
    var schritt = 1;
    var sendet = false;

    function zeigeAnsicht(name) {
      ansichten.forEach(function (a) { a.hidden = a.getAttribute('data-ansicht') !== name; });
      var ziel = $('.ansicht[data-ansicht="' + name + '"]', dlg);
      var f = name === 'wege' ? $('.panel-lead', dlg) : ziel.querySelector('legend[tabindex]:not([hidden]), h3[tabindex]');
      if (name === 'projekt') return zeigeSchritt(schritt, true);
      if (name === 'orientierung') return zeigeO(1);
      if (f) { if (!f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
    }

    function wert(n) { var el = form.elements[n]; return el ? String(el.value || '').trim() : ''; }

    function zeigeSchritt(n, fokus) {
      form.setAttribute('data-richtung', n < schritt ? 'zurueck' : 'vor');
      schritt = n;
      $$('[data-schritt]', form).forEach(function (s) { s.hidden = Number(s.getAttribute('data-schritt')) !== n; });
      $('.js-schritt-nr', form).textContent = n <= 4 ? String(n) : (n === 5 ? T('Zusammenfassung', 'Summary') : T('Fertig', 'Done'));
      $('.schritt-zaehler', form).lastChild.textContent = n <= 4 ? T(' von 4', ' of 4') : '';
      $('.js-schritt-balken', form).style.width = (Math.min(n, 4) / 4 * 100) + '%';
      $$('.schritt-labels li', form).forEach(function (l, i) { l.classList.toggle('ist-aktiv', i + 1 === n); l.classList.toggle('ist-fertig', i + 1 < n || n > 4); });
      var zur = $('.js-zurueck', form), wei = $('.js-weiter', form), abb = $('.js-abbrechen', form);
      zur.hidden = n === 1 || n === 6;
      abb.hidden = n === 6;
      $('.link-zurueck', form).hidden = n === 6;
      wei.textContent = EN ? (n === 4 ? 'To summary' : n === 5 ? 'Send request' : n === 6 ? 'Close' : 'Next')
        : (n === 4 ? 'Zur Zusammenfassung' : n === 5 ? 'Anfrage senden' : n === 6 ? 'Schließen' : 'Weiter');
      if (n === 5) {
        var leistung = $$('input[name="leistung"]:checked', form).map(function (i) { return i.value; });
        var b = $('input[name="budget"]:checked', form), z = $('input[name="zeitraum"]:checked', form);
        var extra = $$('.nachfrage:not([hidden]) input:checked, .nachfrage:not([hidden]) input[type="text"]', form)
          .map(function (i) { return i.value.trim(); }).filter(Boolean);
        $('.js-zf-leistung', form).textContent = (leistung.join(', ') || '–') + (extra.length ? ' · ' + extra.join(' · ') : '');
        $('.js-zf-budget', form).textContent = b ? b.value : T('Keine Angabe', 'Not specified');
        $('.js-zf-zeitraum', form).textContent = z ? z.value : T('Noch offen', 'Still open');
        var rueckruf = form.elements.rueckruf.checked;
        $('.js-zf-kontakt', form).textContent = wert('email') + (wert('name') ? ', ' + wert('name') : '') +
          (rueckruf ? T(', Rückruf', ', callback') + (wert('telefon') ? ': ' + wert('telefon') : '') : '') +
          (wert('link') ? ' · ' + wert('link') : '') + (wert('nachricht') ? ' · ' + T('„', '“') + wert('nachricht') + T('“', '”') : '');
        $('.js-sende-fehler', form).hidden = true;
      }
      if (fokus) {
        var f = $('[data-schritt="' + n + '"] legend, [data-schritt="' + n + '"] h3', form);
        if (f) f.focus({ preventScroll: true });
      }
      var inner = $('.panel-in', dlg); if (inner) inner.scrollTop = 0;
    }

    function weiter() {
      if (sendet) return;
      if (schritt === 1) {
        var ok = $$('input[name="leistung"]:checked', form).length > 0;
        var err = $('#fehler-leistung', form);
        err.hidden = ok;
        var grp = $('[data-feld="leistung"]', form);
        if (!ok) { grp.setAttribute('aria-describedby', 'fehler-leistung'); grp.querySelector('input').focus(); return; }
        grp.removeAttribute('aria-describedby');
      }
      if (schritt === 4) {
        var mail = form.elements.email;
        var gut = MAIL_OK.test(mail.value.trim());
        $('#fehler-email', form).hidden = gut;
        mail.setAttribute('aria-invalid', gut ? 'false' : 'true');
        if (!gut) { mail.setAttribute('aria-describedby', 'fehler-email'); mail.focus(); return; }
        mail.removeAttribute('aria-describedby');
      }
      if (schritt === 5) {
        var btn = $('.js-weiter', form);
        sendet = true; btn.disabled = true; btn.textContent = T('Wird gesendet …', 'Sending …');
        sende(form).then(function () {
          sendet = false; btn.disabled = false; zeigeSchritt(6, true);
        }, function () {
          sendet = false; btn.disabled = false; btn.textContent = T('Erneut senden', 'Send again');
          var f = $('.js-sende-fehler', form); f.textContent = FEHLER_TEXT; f.hidden = false;
        });
        return;
      }
      if (schritt === 6) { Dialoge.schliessen(); zuruecksetzen(); return; }
      zeigeSchritt(schritt + 1, true);
    }

    function zuruecksetzen() {
      form.reset();
      $('.js-telefon-feld', form).hidden = true;
      $('#fehler-leistung', form).hidden = true;
      $('#fehler-email', form).hidden = true;
      $$('input[name="thema-wahl"]', dlg).forEach(function (i) { i.checked = false; });
      $$('form.js-formular', dlg).forEach(function (f) {
        f.reset(); $('.js-formular-felder', f).hidden = false; $('.js-formular-danke', f).hidden = true;
        $('.js-formular-fehler', f).hidden = true; $('button[type="submit"]', f).disabled = false;
      });
      schritt = 1;
      zeigeAnsicht('wege');
    }

    // "Noch unklar" schließt andere Leistungen aus und umgekehrt
    $$('input[name="leistung"]', form).forEach(function (i) {
      i.addEventListener('change', function () {
        if (!i.checked) return;
        var exkl = i.hasAttribute('data-exklusiv');
        $$('input[name="leistung"]', form).forEach(function (o) {
          if (o !== i && (exkl || o.hasAttribute('data-exklusiv'))) o.checked = false;
        });
        $('#fehler-leistung', form).hidden = true;
      });
    });
    form.elements.rueckruf.addEventListener('change', function (e) { $('.js-telefon-feld', form).hidden = !e.target.checked; });
    form.addEventListener('submit', function (e) { e.preventDefault(); weiter(); }); // Enter im Feld = Weiter

    $('.js-weiter', form).addEventListener('click', weiter);
    $('.js-zurueck', form).addEventListener('click', function () { zeigeSchritt(Math.max(1, schritt - 1), true); });
    $('.js-abbrechen', form).addEventListener('click', function () { zuruecksetzen(); Dialoge.schliessen(); });
    $$('[data-zu-schritt]', form).forEach(function (b) { b.addEventListener('click', function () { zeigeSchritt(Number(b.getAttribute('data-zu-schritt')), true); }); });
    $$('[data-zu]', dlg).forEach(function (b) { b.addEventListener('click', function () { zeigeAnsicht(b.getAttribute('data-zu')); }); });
    $$('[data-weg]', dlg).forEach(function (b) { b.addEventListener('click', function () { zeigeAnsicht(b.getAttribute('data-weg')); }); });

    /* Weg 2: Orientierung */
    function zeigeO(n) {
      var gewaehlt = !!$('input[name="thema-wahl"]:checked', dlg);
      $$('[data-o]', dlg).forEach(function (s) {
        var o = Number(s.getAttribute('data-o'));
        s.hidden = n === 1 ? !(o === 1 || (o === 2 && gewaehlt)) : o !== n;
      });
      var f = $('[data-o="' + n + '"] legend, [data-o="' + n + '"] h3', dlg);
      if (f) f.focus({ preventScroll: true });
    }
    $$('input[name="thema-wahl"]', dlg).forEach(function (i) {
      i.addEventListener('change', function () {
        $('.js-o-thema', dlg).textContent = i.value;
        $('.js-o-thema-feld', dlg).value = i.value;
        $('.js-o-titel', dlg).textContent = T('Thema: ', 'Topic: ') + i.value + T('. Hast du schon eine Website?', '. Do you already have a website?');
        $('[data-o="2"]', dlg).hidden = false;
      });
    });
    $('.js-o-check', dlg).addEventListener('click', function () {
      Dialoge.springeNach('#check-titel');
      Dialoge.schliessen();
    });
    $('.js-o-frage', dlg).addEventListener('click', function () { zeigeO(3); });

    document.addEventListener('aice:dialog', function (e) {
      if (e.detail.id === 'projekt' && e.detail.offen) {
        // Beim Öffnen: Auswahl bleibt erhalten, Ansicht bleibt, wo sie war
        if ($$('.ansicht', dlg).every(function (a) { return a.hidden; })) zeigeAnsicht('wege');
      }
    });

    return { zuruecksetzen: zuruecksetzen };
  })();

  // Links von Unterseiten (/#termin, /#anfrage) öffnen direkt die Anfrage
  /* ------------------------------------------------------------ Advanced Business Screening: Angaben an AICE, Zahlung bei Stripe */
  (function () {
    var form = $('.js-advanced'); if (!form) return;
    // Aus dem laufenden Check oder dem fertigen Kurzreport heraus ist die Website schon bekannt
    document.addEventListener('aice:dialog', function (e) {
      if (e.detail.id !== 'advanced' || !e.detail.offen) return;
      var lauf = $('.js-wc-lauf'), feld = form.elements.Website;
      var bekannt = lauf && !lauf.hidden ? $('.js-wc-domain').textContent.trim() : (($('.swk .sw-domain') || {}).textContent || '').trim();
      if (bekannt && !feld.value) feld.value = bekannt;
    });
    $('.js-advanced-beispiel').addEventListener('click', function () {
      Dialoge.schliessen({ fokusZurueck: false });
      $('.js-wc-beispiel').click();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      // Stripe erlaubt in der Referenz nur Buchstaben, Ziffern, - und _ : Punkte werden zu _
      var domain = form.elements.Website.value.trim().replace(/^https?:\/\//i, '').split('/')[0].toLowerCase();
      var ref = domain.replace(/\./g, '_').replace(/[^a-z0-9_-]/g, '-').slice(0, 200);
      var ziel = form.getAttribute('data-stripe') + '?locale=' + T('de', 'en') + '&client_reference_id=' + ref;
      $('.js-advanced-link a', form).href = ziel;
      $('.js-advanced-link', form).hidden = false;
      window.open(ziel, '_blank', 'noopener');
      sende(form).catch(function () {}); // Die Zahlung hängt nicht an der Benachrichtigung, die Website steht auch in Stripe
    });
  })();

  if (/^#(termin|anfrage)$/.test(location.hash)) Dialoge.oeffnen('projekt');
  addEventListener('hashchange', function () { if (/^#(termin|anfrage)$/.test(location.hash)) Dialoge.oeffnen('projekt'); });

  /* ------------------------------------------------------------ Effekte: Fortschritt, Kopfzeile, Einblenden, Licht */
  (function () {
    var bar = $('.js-fortschritt');
    var kopf = $('#kopf');
    var geplant = false;
    function aktualisiere() {
      geplant = false;
      var max = document.documentElement.scrollHeight - innerHeight;
      if (bar) bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
      if (kopf) kopf.classList.toggle('ist-gescrollt', kopf.getBoundingClientRect().top <= 0 && scrollY > 10);
    }
    addEventListener('scroll', function () { if (!geplant) { geplant = true; requestAnimationFrame(aktualisiere); } }, { passive: true });
    addEventListener('resize', aktualisiere);
    aktualisiere();

    // Einblenden: ohne JS und bei Bewegung aus ist alles sofort sichtbar
    var ziele = $$('.zeige, .zeige-gruppe');
    if ('IntersectionObserver' in window) {
      document.documentElement.classList.add('mit-einblenden');
      var io = new IntersectionObserver(function (eintraege) {
        eintraege.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ist-sichtbar'); io.unobserve(e.target); } });
      }, { rootMargin: '0px 0px -8% 0px' });
      ziele.forEach(function (z) { io.observe(z); });
    }

    // Klick-Welle auf Knöpfen und Auswahlfeldern
    document.addEventListener('pointerdown', function (e) {
      if (!Bewegung.an() || e.button > 0) return;
      var el = e.target.closest('.btn, .akk-kopf, .weg, .link-beispiel'); // Auswahlfelder (.chip, .option) ohne Welle: dort würde sie die Feldgröße verändern
      if (!el || el.disabled) return;
      var r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
      var w = document.createElement('span');
      w.className = 'welle';
      w.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
      el.appendChild(w);
      setTimeout(function () { if (w.parentNode) w.parentNode.removeChild(w); }, 650);
    });
  })();

  /* ------------------------------------------------------------ Zielgruppen-Funnels (Startseite, Karten in der Bühne)
     Ein Schritt pro Frage, Pflichtgruppen über data-pflicht, Versand im letzten Schritt wie die Projekt-Anfrage. */
  $$('dialog.js-funnel').forEach(function (dlg) {
    var form = $('.js-funnel-form', dlg);
    var alle = $$('.schritt[data-schritt]', form).filter(function (s) { return s.getAttribute('data-schritt') !== 'fertig'; });
    var schritte = alle;
    var fertig = $('[data-schritt="fertig"]', form);
    var zur = $('.js-f-zurueck', form), wei = $('.js-f-weiter', form);
    var n = schritte.length, aktuell = 1, sendet = false, erledigt = false;

    // Schritte mit data-bei erscheinen nur, wenn die passende Antwort in Schritt 1 gewählt ist.
    // Felder ausgelassener Schritte sind deaktiviert und werden nicht mitgesendet.
    function planen() {
      var gew = $$('input:checked', alle[0]).map(function (i) { return i.value; });
      schritte = alle.filter(function (s) {
        var bei = s.getAttribute('data-bei');
        var an = !bei || bei.split(',').some(function (v) { return gew.indexOf(v) > -1; });
        $$('input, textarea', s).forEach(function (i) { i.disabled = !an; });
        return an;
      });
      // Einzelne Felder mit data-bei (letzter Schritt) richten sich ebenso nach Schritt 1
      $$('.feld[data-bei]', form).forEach(function (f) {
        var an = f.getAttribute('data-bei').split(',').some(function (v) { return gew.indexOf(v) > -1; });
        f.hidden = !an; $$('input', f).forEach(function (i) { i.disabled = !an; });
      });
      n = schritte.length;
      $('.js-n', form).textContent = String(n);
      $('.js-balken', form).style.width = (aktuell / n * 100) + '%';
    }

    function zeige(i, fokus) {
      form.setAttribute('data-richtung', i < aktuell ? 'zurueck' : 'vor');
      aktuell = i;
      planen();
      alle.forEach(function (s) { s.hidden = s !== schritte[i - 1]; });
      fertig.hidden = true;
      $('.js-nr', form).textContent = String(i);
      $('.js-balken', form).style.width = (i / n * 100) + '%';
      zur.hidden = i === 1;
      wei.textContent = i === n ? T('Anfrage senden', 'Send enquiry') : T('Weiter', 'Next');
      knopf();
      if (fokus) { var l = $('legend', schritte[i - 1]); if (l) l.focus({ preventScroll: true }); }
      var inner = $('.panel-in', dlg); if (inner) inner.scrollTop = 0;
    }

    // Fragen gehen nach dem Antippen von selbst weiter. „Weiter“ erscheint nur im letzten Schritt,
    // bei schon beantworteten Fragen (nach „Zurück“) und bei Bedienung mit der Tastatur.
    function knopf() {
      var s = schritte[aktuell - 1];
      wei.hidden = !!$('input[type="radio"]', s) && !$('input:checked', s);
    }

    function fehler(s, text, el) {
      var f = $('.js-fehler', s);
      f.textContent = text; f.hidden = !text;
      if (text && el) el.focus();
    }

    function pruefe(s) {
      var gruppen = $$('[data-pflicht]', s);
      for (var g = 0; g < gruppen.length; g++) {
        if (!$('input:checked', gruppen[g])) {
          fehler(s, T('Bitte wähle eine Antwort aus.', 'Please choose an answer.'), $('input', gruppen[g]));
          return false;
        }
      }
      var mail = $('input[type="email"]', s);
      if (mail) {
        var ok = MAIL_OK.test(mail.value.trim());
        mail.setAttribute('aria-invalid', ok ? 'false' : 'true');
        if (!ok) { fehler(s, T('Bitte gib eine gültige E-Mail-Adresse an.', 'Please enter a valid email address.'), mail); return false; }
      }
      fehler(s, '');
      return true;
    }

    function weiter() {
      if (sendet) return;
      if (erledigt) { Dialoge.schliessen(); return; }
      var s = schritte[aktuell - 1];
      if (!pruefe(s)) return;
      if (aktuell < n) { zeige(aktuell + 1, true); return; }
      sendet = true; wei.disabled = true; wei.textContent = T('Wird gesendet …', 'Sending …');
      sende(form).then(function () {
        sendet = false; erledigt = true; wei.disabled = false;
        alle.forEach(function (x) { x.hidden = true; });
        fertig.hidden = false; zur.hidden = true; wei.hidden = false;
        $('.schritt-kopf', form).hidden = true; $('.schritt-balken', form).hidden = true;
        wei.textContent = T('Schließen', 'Close');
        $('h3', fertig).focus({ preventScroll: true });
      }, function () {
        sendet = false; wei.disabled = false; wei.textContent = T('Erneut senden', 'Send again');
        fehler(s, FEHLER_TEXT);
      });
    }

    form.addEventListener('submit', function (e) { e.preventDefault(); weiter(); });
    zur.addEventListener('click', function () { if (aktuell > 1) zeige(aktuell - 1, true); });

    form.addEventListener('change', function (e) {
      var i = e.target;
      if (!i.matches('input')) return;
      var s = i.closest('.schritt');
      if (i.checked) fehler(s, '');
      if (s === alle[0]) planen();
      if (i.type === 'radio' && document.documentElement.classList.contains('tastatur')) knopf();
    });

    // Antippen einer Antwort (auch der schon gewählten) führt zur nächsten Frage; Pfeiltasten wählen nur aus
    var springt = null;
    form.addEventListener('click', function (e) {
      var i = e.target;
      if (!i.matches('input[type="radio"]') || document.documentElement.classList.contains('tastatur')) return;
      var s = i.closest('.schritt');
      clearTimeout(springt);
      springt = setTimeout(function () { if (s === schritte[aktuell - 1] && dlg.open) weiter(); }, 280);
    });

    // Nach dem Schließen: abgeschickte Funnels zurücksetzen, offene behalten ihren Stand
    document.addEventListener('aice:dialog', function (e) {
      if (e.detail.id !== dlg.id) return;
      if (e.detail.offen) { if (!erledigt) zeige(aktuell, true); return; }
      if (erledigt) neuBeginnen();
    });

    function neuBeginnen() {
      erledigt = false; form.reset();
      $('.schritt-kopf', form).hidden = false; $('.schritt-balken', form).hidden = false;
      $$('.js-fehler', form).forEach(function (f) { f.hidden = true; });
      zeige(1, false);
    }

    // Klick auf eine Leistung: erste Frage ist damit beantwortet, weiter mit der zweiten
    document.addEventListener('click', function (e) {
      var el = e.target.closest('[data-funnel][data-dialog="' + dlg.id + '"]');
      if (!el || sendet || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      if (erledigt) neuBeginnen();
      $$('input', alle[0]).forEach(function (i) { i.checked = i.value === el.getAttribute('data-funnel'); });
      fehler(alle[0], '');
      planen();
      zeige(2, false);
      Dialoge.oeffnen(dlg.id, el);
    });

    zeige(1, false);
  });
})();

/* Fokusrahmen im Funnel nur zeigen, wenn mit der Tastatur bedient wird */
(function () {
  var h = document.documentElement;
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab' || e.key === ' ' || e.key.indexOf('Arrow') === 0) h.classList.add('tastatur'); }, true);
  document.addEventListener('pointerdown', function () { h.classList.remove('tastatur'); }, true);
})();

/* Funnel: Einträge mit data-funnel öffnen die Anfrage mit passender Vorauswahl;
   in Schritt 1 erscheinen Nachfragen passend zur gewählten Leistung */
(function () {
  var dlg = document.getElementById('projekt');
  if (!dlg) return;
  var form = dlg.querySelector('.js-anfrage');
  var fragen = [].slice.call(dlg.querySelectorAll('.nachfrage[data-bei]'));
  function nachfragen() {
    var gew = [].slice.call(form.querySelectorAll('input[name="leistung"]:checked')).map(function (i) { return i.value; });
    fragen.forEach(function (f) {
      var an = f.getAttribute('data-bei').split(',').some(function (v) { return gew.indexOf(v) > -1; });
      f.hidden = !an;
      [].slice.call(f.querySelectorAll('input')).forEach(function (i) { i.disabled = !an; });
    });
  }
  if (form) { form.addEventListener('change', nachfragen); nachfragen(); }
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-funnel]');
    if (!el || el.hasAttribute('data-dialog') || !form || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    var werte = el.getAttribute('data-funnel').split(',');
    [].slice.call(form.querySelectorAll('input[name="leistung"]')).forEach(function (i) { i.checked = werte.indexOf(i.value) > -1; });
    nachfragen();
    var oeffner = document.querySelector('[data-oeffnet="projekt"]');
    if (oeffner) oeffner.click();
    var weg = dlg.querySelector('[data-weg="projekt"]');
    if (weg) weg.click();
  });
})();
