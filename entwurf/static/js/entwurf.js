/* AICE-Startseiten-Entwurf: Panels, Anfragewege (Demo), Leistungen, Bewegung, Beispielreport.
   Diese Datei sendet nichts: kein fetch, kein XHR, kein Formularversand, kein Browser-Speicher. */
(function () {
  'use strict';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ------------------------------------------------------------ Kontaktdaten (nur Anzeige) */
  var K = window.AICE_KONTAKT || {};
  $$('.js-email').forEach(function (el) { el.textContent = K.email || '[E-Mail aus site.json]'; el.setAttribute('data-live-href', K.email ? 'mailto:' + K.email : ''); });
  $$('.js-telefon').forEach(function (el) { el.textContent = K.telefon || '[Telefon aus site.json]'; el.setAttribute('data-live-href', K.telefon ? 'tel:' + K.telefon.replace(/\s+/g, '') : ''); });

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
      dlg.showModal();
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
      if (dlg.open) dlg.close();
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

  /* ------------------------------------------------------------ Leistungen: Tabs mit Pfeiltasten */
  (function () {
    var tabs = $$('.leistungen-liste [role="tab"]');
    function waehle(tab, fokus) {
      tabs.forEach(function (t) {
        var an = t === tab;
        t.setAttribute('aria-selected', an ? 'true' : 'false');
        t.tabIndex = an ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !an;
      });
      if (fokus) tab.focus();
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { waehle(t, false); });
      t.addEventListener('keydown', function (e) {
        var n = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') n = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') n = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') n = tabs[0];
        if (e.key === 'End') n = tabs[tabs.length - 1];
        if (n) { e.preventDefault(); waehle(n, true); }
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

  /* ------------------------------------------------------------ Weg 1: vier Schritte (nur Demo-Zustand im Speicher) */
  var Anfrage = (function () {
    var dlg = $('#projekt');
    var ansichten = $$('.ansicht', dlg);
    var schritt = 1;
    var laufend = false;

    function zeigeAnsicht(name) {
      ansichten.forEach(function (a) { a.hidden = a.getAttribute('data-ansicht') !== name; });
      var ziel = $('.ansicht[data-ansicht="' + name + '"]', dlg);
      var f = name === 'wege' ? $('.panel-lead', dlg) : ziel.querySelector('legend[tabindex]:not([hidden]), h3[tabindex]');
      if (name === 'projekt') return zeigeSchritt(schritt, true);
      if (name === 'orientierung') return zeigeO(1);
      if (f) { if (!f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
    }

    function werte() {
      var leistung = $$('[data-feld="leistung"] input:checked', dlg).map(function (i) { return i.value; });
      var b = $('input[name="budget"]:checked', dlg);
      var z = $('input[name="zeitraum"]:checked', dlg);
      var name = $('input[data-feld="name"]', dlg).checked;
      var rueckruf = $('input[data-feld="rueckruf"]', dlg).checked;
      var besch = $('input[name="beschreibung"]:checked', dlg);
      return {
        leistung: leistung, budget: b ? b.value : '', zeitraum: z ? z.value : '',
        name: name, rueckruf: rueckruf, beschreibung: besch ? besch.value : ''
      };
    }

    function zeigeSchritt(n, fokus) {
      schritt = n;
      laufend = n >= 1 && n <= 5;
      $$('[data-schritt]', dlg).forEach(function (s) { s.hidden = Number(s.getAttribute('data-schritt')) !== n; });
      $('.js-schritt-nr', dlg).textContent = n <= 4 ? String(n) : (n === 5 ? 'Zusammenfassung' : 'Fertig');
      $('.schritt-zaehler', dlg).lastChild.textContent = n <= 4 ? ' von 4' : '';
      $('.js-schritt-balken', dlg).style.width = (Math.min(n, 4) / 4 * 100) + '%';
      $$('.schritt-labels li', dlg).forEach(function (l, i) { l.classList.toggle('ist-aktiv', i + 1 === n); l.classList.toggle('ist-fertig', i + 1 < n); });
      var zur = $('.js-zurueck', dlg), wei = $('.js-weiter', dlg), abb = $('.js-abbrechen', dlg);
      zur.hidden = n === 1 || n === 6;
      abb.hidden = n === 6;
      wei.textContent = n === 4 ? 'Zur Zusammenfassung' : n === 5 ? 'Demo abschließen' : n === 6 ? 'Schließen' : 'Weiter';
      if (n === 5) {
        var w = werte();
        $('.js-zf-leistung', dlg).textContent = w.leistung.join(', ') || '–';
        $('.js-zf-budget', dlg).textContent = w.budget || 'Keine Angabe';
        $('.js-zf-zeitraum', dlg).textContent = w.zeitraum || 'Noch offen';
        $('.js-zf-kontakt', dlg).textContent = 'max.muster@example.com (Beispiel)' + (w.name ? ', Max Muster' : '') +
          (w.rueckruf ? ', Rückruf: +49 000 0000000' : ', kein Rückruf') + (w.beschreibung ? ' · ' + w.beschreibung : '');
      }
      if (fokus) {
        var f = $('[data-schritt="' + n + '"] legend, [data-schritt="' + n + '"] h3', dlg);
        if (f) f.focus({ preventScroll: true });
      }
      var inner = $('.panel-in', dlg); if (inner) inner.scrollTop = 0;
    }

    function weiter() {
      if (schritt === 1) {
        var ok = $$('[data-feld="leistung"] input:checked', dlg).length > 0;
        var err = $('#fehler-leistung', dlg);
        err.hidden = ok;
        var grp = $('[data-feld="leistung"]', dlg);
        if (!ok) { grp.setAttribute('aria-describedby', 'fehler-leistung'); grp.querySelector('input').focus(); return; }
        grp.removeAttribute('aria-describedby');
      }
      if (schritt === 6) { Dialoge.schliessen(); zuruecksetzen(); return; }
      zeigeSchritt(schritt + 1, true);
    }

    function zuruecksetzen() {
      $$('input[type="checkbox"]', dlg).forEach(function (i) { i.checked = false; });
      $$('input[name="budget"]', dlg).forEach(function (i) { i.checked = false; });
      $('input[name="zeitraum"][value="Noch offen"]', dlg).checked = true;
      $('input[name="beschreibung"][value=""]', dlg).checked = true;
      $$('input[name="thema"]', dlg).forEach(function (i) { i.checked = false; });
      $('.js-telefon-demo', dlg).hidden = true;
      $('#fehler-leistung', dlg).hidden = true;
      schritt = 1; laufend = false;
      zeigeAnsicht('wege');
    }

    // "Noch unklar" schließt andere Leistungen aus und umgekehrt
    $$('[data-feld="leistung"] input', dlg).forEach(function (i) {
      i.addEventListener('change', function () {
        if (!i.checked) return;
        var exkl = i.hasAttribute('data-exklusiv');
        $$('[data-feld="leistung"] input', dlg).forEach(function (o) {
          if (o !== i && (exkl || o.hasAttribute('data-exklusiv'))) o.checked = false;
        });
        $('#fehler-leistung', dlg).hidden = true;
      });
    });
    $('input[data-feld="rueckruf"]', dlg).addEventListener('change', function (e) { $('.js-telefon-demo', dlg).hidden = !e.target.checked; });

    $('.js-weiter', dlg).addEventListener('click', weiter);
    $('.js-zurueck', dlg).addEventListener('click', function () { zeigeSchritt(Math.max(1, schritt - 1), true); });
    $('.js-abbrechen', dlg).addEventListener('click', function () { zuruecksetzen(); Dialoge.schliessen(); });
    $$('[data-zu-schritt]', dlg).forEach(function (b) { b.addEventListener('click', function () { zeigeSchritt(Number(b.getAttribute('data-zu-schritt')), true); }); });
    $$('[data-zu]', dlg).forEach(function (b) { b.addEventListener('click', function () { zeigeAnsicht(b.getAttribute('data-zu')); }); });
    $$('[data-weg]', dlg).forEach(function (b) { b.addEventListener('click', function () { zeigeAnsicht(b.getAttribute('data-weg')); }); });

    /* Weg 2: Orientierung */
    function zeigeO(n) {
      var gewaehlt = !!$('input[name="thema"]:checked', dlg);
      $$('[data-o]', dlg).forEach(function (s) {
        var o = Number(s.getAttribute('data-o'));
        s.hidden = n === 1 ? !(o === 1 || (o === 2 && gewaehlt)) : o !== n;
      });
      var f = $('[data-o="' + n + '"] legend, [data-o="' + n + '"] h3', dlg);
      if (f) f.focus({ preventScroll: true });
    }
    $$('input[name="thema"]', dlg).forEach(function (i) {
      i.addEventListener('change', function () {
        $('.js-o-thema', dlg).textContent = i.value;
        $('.js-o-titel', dlg).textContent = 'Thema: ' + i.value + '. Hast du schon eine Website?';
        $('[data-o="2"]', dlg).hidden = false;
      });
    });
    $('.js-o-check', dlg).addEventListener('click', function () {
      Dialoge.springeNach('#check-titel');
      Dialoge.schliessen();
    });
    $('.js-o-frage', dlg).addEventListener('click', function () { zeigeO(3); });
    $('.js-o-demo', dlg).addEventListener('click', function () { zeigeO(4); });

    document.addEventListener('aice:dialog', function (e) {
      if (e.detail.id === 'projekt' && e.detail.offen) {
        // Beim Öffnen: Auswahl bleibt erhalten, Ansicht bleibt, wo sie war
        if ($$('.ansicht', dlg).every(function (a) { return a.hidden; })) zeigeAnsicht('wege');
      }
    });

    return { laufend: function () { return laufend && !$('.ansicht[data-ansicht="projekt"]', dlg).hidden; }, zuruecksetzen: zuruecksetzen };
  })();

  /* ------------------------------------------------------------ Gesprächs-Pop-up */
  (function () {
    // Vorgeschlagene Produktionsregel, bis zur Freigabe AUS:
    // einmal pro Sitzung beim Erreichen des Kontaktbereichs, nie beim Laden,
    // nicht während eines offenen Dialogs oder einer laufenden Anfrage, nach Schließen nicht erneut.
    var AUTOMATIK = false;
    var gezeigt = false;
    function zeigen(quelle) {
      if (Dialoge.offen()) return false;
      if (quelle === 'automatik' && (gezeigt || Anfrage.laufend())) return false;
      gezeigt = true;
      Dialoge.oeffnen('gespraech', quelle === 'test' ? $('#test-popup') : null);
      return true;
    }
    $('#test-popup').addEventListener('click', function () { zeigen('test'); });
    if (AUTOMATIK && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) { if (en.isIntersecting && performance.now() > 3000) zeigen('automatik'); });
      }, { threshold: 0.4 });
      io.observe($('#kontakt'));
    }
    window.AICE_POPUP = { zeigen: zeigen, automatik: AUTOMATIK };
  })();

  /* ------------------------------------------------------------ Website-Check: Beispielreport (ohne Abruf) */
  (function () {
    var btn = $('#check-beispiel');
    var box = $('#check-report');
    var lader = $('#check-lader');
    var balken = $('.js-lader');
    function zeigeReport() {
      lader.hidden = true;
      window.AICEReport.render(box, window.AICE_BEISPIEL, {});
      box.classList.add('report-rein');
      $('#check-aktionen').hidden = false;
      btn.textContent = 'Beispielreport wird angezeigt';
      btn.disabled = true;
      var h = box.querySelector('.report-domain');
      if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: false }); }
    }
    btn.addEventListener('click', function () {
      if (!window.AICE_BEISPIEL || !window.AICEReport || btn.disabled) return;
      btn.disabled = true;
      btn.textContent = 'Beispiel läuft …';
      // Ohne Bewegung: sofort anzeigen. Mit Bewegung: kurzer, klar als Vorschau markierter Ablauf.
      if (!Bewegung.an()) { zeigeReport(); return; }
      var schritte = $$('[data-schritt]', lader);
      lader.hidden = false;
      var i = 0;
      (function weiter() {
        schritte.forEach(function (s, n) { s.classList.toggle('ist-fertig', n < i); s.classList.toggle('ist-aktiv', n === i); });
        balken.style.transform = 'scaleX(' + (i / schritte.length) + ')';
        if (i >= schritte.length) { setTimeout(zeigeReport, 250); return; }
        i += 1;
        setTimeout(weiter, 380);
      })();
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

    // Licht folgt der Maus im Hero (nur feine Zeiger, nur mit Bewegung)
    var hero = $('.hero');
    if (hero && window.matchMedia('(pointer:fine)').matches) {
      hero.addEventListener('pointermove', function (e) {
        if (!Bewegung.an()) return;
        var r = hero.getBoundingClientRect();
        hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
        hero.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      });
    }
  })();
})();
