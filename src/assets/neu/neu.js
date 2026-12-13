/* AICE-Startseite: Panels, Anfragewege, Leistungen, Bewegung, Beispielreport, Formularversand.
   Versand nur beim Absenden durch die Person, an den Endpunkt aus site.json (data-endpoint).
   Lokal (localhost/127.0.0.1) wird nichts gesendet. Kein Tracking, kein Browser-Speicher. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ------------------------------------------------------------ Versand */
  var LOKAL = location.protocol === 'file:' || ['localhost', '127.0.0.1', ''].indexOf(location.hostname) >= 0;
  var MAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  var FELDER = { website: 'Website', leistung: 'Leistung', budget: 'Budget', zeitraum: 'Zeitraum', thema: 'Thema',
    name: 'Name', email: 'E-Mail', rueckruf: 'Rückruf', telefon: 'Telefon', link: 'Website / Instagram', nachricht: 'Nachricht' };

  function sende(form) {
    if (form.getAttribute('data-mailto')) {
      var data = new FormData(form), zeilen = [];
      Object.keys(FELDER).forEach(function (k) {
        var w = data.getAll(k).map(function (v) { return String(v).trim(); }).filter(Boolean);
        if (w.length) zeilen.push(FELDER[k] + ': ' + w.join(', '));
      });
      location.href = 'mailto:' + form.getAttribute('data-mailto') + '?subject=' + encodeURIComponent(data.get('_subject') || 'Anfrage über myaice.de') +
        '&body=' + encodeURIComponent('Hallo AICE,\n\n' + zeilen.join('\n') + '\n');
      return Promise.resolve();
    }
    if (LOKAL || window.AICE_NICHT_SENDEN) return new Promise(function (r) { setTimeout(r, 300); });
    return fetch(form.getAttribute('data-endpoint'), { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form) })
      .then(function (res) { if (!res.ok) throw new Error(String(res.status)); });
  }
  var MAIL = (document.querySelector('a[href^="mailto:"]') || {}).textContent || '';
  var FEHLER_TEXT = 'Senden hat nicht geklappt. Bitte versuche es erneut' + (MAIL ? ' oder schreib direkt an ' + MAIL : '') + '.';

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
        fehler.textContent = leer[0].type === 'email' ? 'Bitte gib eine gültige E-Mail-Adresse an.' : 'Bitte fülle die markierten Felder aus.';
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
      dlg.addEventListener('close', function () { if (offen === dlg) schliessen(); }); // falls der Browser selbst schließt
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
        items.forEach(function (i) { if (i !== item) setze(i, false); });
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
        b.textContent = an ? 'Bewegung pausieren' : 'Bewegung abspielen';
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
      $('.js-schritt-nr', form).textContent = n <= 4 ? String(n) : (n === 5 ? 'Zusammenfassung' : 'Fertig');
      $('.schritt-zaehler', form).lastChild.textContent = n <= 4 ? ' von 4' : '';
      $('.js-schritt-balken', form).style.width = (Math.min(n, 4) / 4 * 100) + '%';
      $$('.schritt-labels li', form).forEach(function (l, i) { l.classList.toggle('ist-aktiv', i + 1 === n); l.classList.toggle('ist-fertig', i + 1 < n || n > 4); });
      var zur = $('.js-zurueck', form), wei = $('.js-weiter', form), abb = $('.js-abbrechen', form);
      zur.hidden = n === 1 || n === 6;
      abb.hidden = n === 6;
      $('.link-zurueck', form).hidden = n === 6;
      wei.textContent = n === 4 ? 'Zur Zusammenfassung' : n === 5 ? 'Anfrage senden' : n === 6 ? 'Schließen' : 'Weiter';
      if (n === 5) {
        var leistung = $$('input[name="leistung"]:checked', form).map(function (i) { return i.value; });
        var b = $('input[name="budget"]:checked', form), z = $('input[name="zeitraum"]:checked', form);
        $('.js-zf-leistung', form).textContent = leistung.join(', ') || '–';
        $('.js-zf-budget', form).textContent = b ? b.value : 'Keine Angabe';
        $('.js-zf-zeitraum', form).textContent = z ? z.value : 'Noch offen';
        var rueckruf = form.elements.rueckruf.checked;
        $('.js-zf-kontakt', form).textContent = wert('email') + (wert('name') ? ', ' + wert('name') : '') +
          (rueckruf ? ', Rückruf' + (wert('telefon') ? ': ' + wert('telefon') : '') : '') +
          (wert('link') ? ' · ' + wert('link') : '') + (wert('nachricht') ? ' · „' + wert('nachricht') + '“' : '');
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
        sendet = true; btn.disabled = true; btn.textContent = 'Wird gesendet …';
        sende(form).then(function () {
          sendet = false; btn.disabled = false; zeigeSchritt(6, true);
        }, function () {
          sendet = false; btn.disabled = false; btn.textContent = 'Erneut senden';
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
        $('.js-o-titel', dlg).textContent = 'Thema: ' + i.value + '. Hast du schon eine Website?';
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
  if (/^#(termin|anfrage)$/.test(location.hash)) Dialoge.oeffnen('projekt');
  addEventListener('hashchange', function () { if (/^#(termin|anfrage)$/.test(location.hash)) Dialoge.oeffnen('projekt'); });

  /* ------------------------------------------------------------ Website-Check: Live-Prüfung und Beispielreport */
  (function () {
    var form = $('form.js-live-check');
    var feld = $('#check-url');
    var startBtn = $('.js-check-start');
    var fehler = $('.js-check-fehler');
    var box = $('#check-report');
    var lader = $('#check-lader');
    var balken = $('.js-lader');
    var schritte = $$('[data-schritt]', lader);
    var aktionen = $('#check-aktionen');
    var beispielBtn = $('#check-beispiel');
    var mailForm = $('form.check-mail');
    var letzter = null;
    var laeuft = false;

    function setzeSchritt(i) {
      schritte.forEach(function (s, n) { s.classList.toggle('ist-fertig', n < i); s.classList.toggle('ist-aktiv', n === i); });
      balken.style.transform = 'scaleX(' + Math.min(1, i / schritte.length) + ')';
    }

    function zeige(data) {
      letzter = data;
      lader.hidden = true;
      box.classList.remove('report-rein');
      window.AICEReport.render(box, data, {});
      void box.offsetWidth;
      box.classList.add('report-rein');
      var r = data.checks[0].report || {};
      var echt = r.art !== 'beispiel';
      aktionen.hidden = false;
      mailForm.hidden = !echt || r.status === 'fehler';
      $('.js-check-mail-url', mailForm).value = r.final_url || r.validierte_url || r.eingabe || '';
      $('.js-check-mail-befund', mailForm).value = r.kurzbefund || '';
      var h = box.querySelector('.report-domain') || box.querySelector('h3, h4');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: false }); }
    }

    function fehlerAnzeigen(text) {
      lader.hidden = true;
      fehler.textContent = text;
      fehler.hidden = false;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (laeuft) return;
      var url = feld.value.trim();
      if (!url) { fehler.textContent = 'Bitte gib die Adresse deiner Seite ein, z. B. dein-shop.de.'; fehler.hidden = false; feld.setAttribute('aria-invalid', 'true'); feld.focus(); return; }
      feld.setAttribute('aria-invalid', 'false');
      fehler.hidden = true;
      laeuft = true;
      startBtn.disabled = true;
      startBtn.textContent = 'Prüfung läuft …';
      aktionen.hidden = true;
      box.textContent = '';
      $('.js-lader-titel').textContent = 'Prüfung läuft: ' + url;
      lader.hidden = false;
      // Ablaufanzeige: wandert bis Schritt 3 und wartet dort auf die Antwort
      var i = 0; setzeSchritt(0);
      var takt = setInterval(function () { if (i < 2) { i += 1; setzeSchritt(i); } }, Bewegung.an() ? 700 : 0);
      fetch('/api/website-check', { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify({ url: url }) })
        .then(function (res) {
          return res.json().catch(function () { return {}; }).then(function (d) { if (!res.ok) throw new Error(d.fehler || 'Die Prüfung ist gerade nicht erreichbar.'); return d; });
        })
        .then(function (d) {
          clearInterval(takt);
          setzeSchritt(3);
          setTimeout(function () { setzeSchritt(4); setTimeout(function () { zeige(d); }, Bewegung.an() ? 250 : 0); }, Bewegung.an() ? 300 : 0);
        }, function (err) {
          clearInterval(takt);
          fehlerAnzeigen(err.message || 'Die Prüfung ist gerade nicht erreichbar. Bitte versuche es später erneut.');
        })
        .then(function () { laeuft = false; startBtn.disabled = false; startBtn.textContent = 'Jetzt prüfen'; });
    });

    beispielBtn.addEventListener('click', function () {
      if (!window.AICE_BEISPIEL || laeuft) return;
      fehler.hidden = true;
      zeige(window.AICE_BEISPIEL);
    });

    $('.js-check-neu').addEventListener('click', function () {
      box.textContent = ''; aktionen.hidden = true; letzter = null;
      feld.value = ''; feld.focus();
      $('#check').scrollIntoView({ behavior: Bewegung.an() ? 'smooth' : 'auto', block: 'start' });
    });

    // PDF: derselbe Report in der Druckansicht (nur in diesem Tab gespeichert, nichts geht an uns)
    $('.js-check-pdf').addEventListener('click', function () {
      if (!letzter) return;
      var beispiel = letzter.checks[0].report && letzter.checks[0].report.art === 'beispiel';
      if (beispiel) { window.open('/beispielreport.html?beispiel=1', '_blank', 'noopener'); return; }
      try { sessionStorage.setItem('aice-report', JSON.stringify(letzter)); } catch (e) { window.print(); return; }
      window.open('/beispielreport.html?bericht=1', '_blank');
    });
  })();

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
      var el = e.target.closest('.btn, .akk-kopf, .weg, .chip span, .option span, .link-beispiel');
      if (!el || el.disabled) return;
      var r = el.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2.2;
      var w = document.createElement('span');
      w.className = 'welle';
      w.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
      el.appendChild(w);
      setTimeout(function () { if (w.parentNode) w.parentNode.removeChild(w); }, 650);
    });
  })();
})();
