/* Lokaler Prüfmotor: Start, Status an echte Prüfschritte gekoppelt, Abbruch, Neustart,
   Report, PDF, optionaler Testversand. Keine Speicherung im Browser. */
(function () {
  'use strict';
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var R = window.AICEReport;

  var form = $('#pm-form'), url = $('#pm-url'), start = $('#pm-start'), abbr = $('#pm-abbrechen');
  var status = $('#pm-status'), reportBox = $('#pm-report'), nach = $('#pm-nach');
  var aktuellerLauf = null;   // nur Antworten zu diesem Lauf werden angezeigt
  var timer = null;
  var ORDER = ['adresse', 'laden', 'auswerten', 'fertig'];

  function api(method, path, body) {
    return fetch(path, {
      method: method, headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) { return r.json().then(function (d) { return { status: r.status, data: d }; }); });
  }

  fetch('/api/status').then(function (r) { return r.json(); }).then(function (s) {
    if (s.test_ports && s.test_ports.length) {
      var ex = 'http://127.0.0.1:' + s.test_ports[0] + '/voll';
      $$('.js-fixture-beispiel').forEach(function (e) { e.textContent = ex; });
    }
  }).catch(function () {});

  function ansage(t) { $('#pm-ansage').textContent = t; }

  function zeigeSchritte(c) {
    var seen = c.stages_seen || [];
    var stage = c.stage;
    $$('.pm-schritte li').forEach(function (li) {
      var s = li.getAttribute('data-stage');
      li.className = '';
      var idx = ORDER.indexOf(s);
      var erreicht = seen.indexOf(s) >= 0;
      if (stage === 'fertig' && erreicht) li.className = 'ist-erledigt';
      else if ((stage === 'fehler' || stage === 'abgebrochen') && erreicht && seen[seen.length - 1] === s) li.className = 'ist-fehler';
      else if (erreicht && seen[seen.length - 1] === s) li.className = 'ist-aktiv';
      else if (erreicht) li.className = 'ist-erledigt';
    });
    $('.js-pm-validiert').textContent = c.validierte_url ? 'Geprüfte Adresse: ' + c.validierte_url : '';
  }

  function zeigeVergleich(checks) {
    var ul = $('.js-pm-vstatus');
    ul.textContent = '';
    checks.slice(1).forEach(function (c) {
      var li = document.createElement('li');
      li.textContent = 'Vergleich ' + c.eingabe + ': ' + c.stage_label;
      ul.appendChild(li);
    });
  }

  function fehlerAktionen() {
    var d = document.createElement('div');
    d.className = 'pm-knoepfe';
    var a = document.createElement('button'); a.type = 'button'; a.className = 'btn btn-navy'; a.textContent = 'Adresse korrigieren';
    a.addEventListener('click', function () { url.focus(); url.select(); });
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-umriss'; b.textContent = 'Erneut prüfen';
    b.addEventListener('click', function () { starte(); });
    d.appendChild(a); d.appendChild(b);
    return d;
  }

  function poll(lauf) {
    api('GET', '/api/pruefung/' + lauf).then(function (res) {
      if (lauf !== aktuellerLauf) return; // veraltete Antwort verwerfen
      var d = res.data, c = d.checks[0];
      zeigeSchritte(c);
      zeigeVergleich(d.checks);
      if (d.fertig) {
        laufEnde();
        R.render(reportBox, d, { aktionen: fehlerAktionen });
        var rep = c.report;
        if (rep.status === 'fehler') {
          ansage(rep.code === 'abgebrochen' ? 'Prüfung abgebrochen.' : 'Kein Report: ' + rep.meldung);
          nach.hidden = true;
        } else {
          ansage('Report fertig für ' + rep.domain + '.');
          nach.hidden = false;
          $('#pm-pdf').href = '/druck.html?lauf=' + lauf;
          versandZuruecksetzen();
          var h = reportBox.querySelector('.report-domain');
          if (h) { h.setAttribute('tabindex', '-1'); h.focus(); }
        }
        return;
      }
      timer = setTimeout(function () { poll(lauf); }, 250);
    }).catch(function () {
      if (lauf !== aktuellerLauf) return;
      laufEnde();
      reportBox.textContent = 'Verbindung zum lokalen Server verloren.';
    });
  }

  function laufEnde() {
    clearTimeout(timer);
    start.textContent = 'Prüfung starten';
    abbr.hidden = true;
  }

  function starte() {
    var u = url.value.trim();
    var err = $('#pm-url-fehler');
    if (!u) {
      err.textContent = 'Bitte eine Adresse eingeben.'; err.hidden = false; url.setAttribute('aria-invalid', 'true'); url.focus(); return;
    }
    err.hidden = true; url.removeAttribute('aria-invalid');
    var vergleich = [$('#pm-v1').value.trim(), $('#pm-v2').value.trim()].filter(Boolean);
    // Laufenden Lauf abbrechen; seine Antworten werden ab jetzt verworfen
    if (aktuellerLauf) api('DELETE', '/api/pruefung/' + aktuellerLauf).catch(function () {});
    clearTimeout(timer);
    aktuellerLauf = null;
    reportBox.textContent = '';
    nach.hidden = true;
    status.hidden = false;
    zeigeSchritte({ stages_seen: [], stage: null });
    $('.js-pm-vstatus').textContent = '';
    start.textContent = 'Neu starten';
    abbr.hidden = false;
    ansage('Prüfung gestartet.');
    api('POST', '/api/pruefung', { url: u, vergleich: vergleich }).then(function (res) {
      if (res.status !== 202) { laufEnde(); reportBox.textContent = res.data.fehler || 'Start nicht möglich.'; return; }
      aktuellerLauf = res.data.lauf;
      poll(aktuellerLauf);
    }).catch(function () { laufEnde(); reportBox.textContent = 'Lokaler Server nicht erreichbar.'; });
  }

  form.addEventListener('submit', function (e) { e.preventDefault(); starte(); });
  abbr.addEventListener('click', function () {
    if (!aktuellerLauf) return;
    api('DELETE', '/api/pruefung/' + aktuellerLauf).catch(function () {});
    abbr.hidden = true;
    ansage('Abbruch angefordert.');
  });

  /* ---------------------------------------------------------------- Versand an Test-Postfach */
  var mailForm = $('#pm-mail'), mailAuf = $('#pm-mail-auf'), senden = $('#pm-senden'), erneut = $('#pm-erneut');
  var idem = null, versandLaeuft = false;

  function neuerSchluessel() {
    idem = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2);
  }
  function versandZuruecksetzen() {
    mailForm.hidden = true;
    mailAuf.setAttribute('aria-expanded', 'false');
    $('#pm-versand').hidden = true;
    $$('#pm-versand li').forEach(function (li) { li.className = ''; });
    $('.js-pm-versand-detail').textContent = '';
    erneut.hidden = true;
    senden.disabled = false;
    neuerSchluessel();
  }
  mailAuf.addEventListener('click', function () {
    var auf = mailForm.hidden;
    mailForm.hidden = !auf;
    mailAuf.setAttribute('aria-expanded', auf ? 'true' : 'false');
    if (auf) $('#pm-email').focus();
  });

  function zeigeVersand(v) {
    $('#pm-versand').hidden = false;
    var stati = (v.verlauf || []).map(function (x) { return x.status; });
    $$('#pm-versand li').forEach(function (li) {
      var s = li.getAttribute('data-v');
      li.className = stati.indexOf(s) >= 0 ? 'ist-ok' : '';
    });
    if (v.status === 'fehlgeschlagen') {
      var first = $$('#pm-versand li').filter(function (li) { return li.className !== 'ist-ok'; })[0];
      if (first) first.className = 'ist-fehler';
      erneut.hidden = false;
    }
    $('.js-pm-versand-detail').textContent = v.detail || '';
  }

  mailForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (versandLaeuft) return; // Doppelklick: kein zweiter Auftrag
    var em = $('#pm-email'), fe = $('#pm-email-fehler');
    if (!em.value.trim() || !em.checkValidity()) {
      fe.textContent = 'Bitte eine gültige E-Mail-Adresse eingeben.'; fe.hidden = false; em.setAttribute('aria-invalid', 'true'); em.focus(); return;
    }
    fe.hidden = true; em.removeAttribute('aria-invalid');
    versandLaeuft = true; senden.disabled = true;
    api('POST', '/api/versand', {
      lauf: aktuellerLauf, email: em.value.trim(), name: $('#pm-name').value.trim() || null,
      rueckmeldung: $('#pm-rueckmeldung').checked, idem: idem
    }).then(function (res) {
      versandLaeuft = false;
      if (res.status !== 200) {
        senden.disabled = false;
        fe.textContent = res.data.fehler || 'Versand nicht möglich.'; fe.hidden = false; em.setAttribute('aria-invalid', 'true');
        return;
      }
      zeigeVersand(res.data);
      if (res.data.status === 'zugestellt') { senden.textContent = 'Gesendet (Test)'; }
      ladePostfach();
    }).catch(function () {
      versandLaeuft = false; senden.disabled = false;
      $('.js-pm-versand-detail').textContent = 'Lokaler Server nicht erreichbar. Report bleibt sichtbar.';
      erneut.hidden = false;
    });
  });
  erneut.addEventListener('click', function () {
    neuerSchluessel();
    erneut.hidden = true;
    senden.disabled = false;
    senden.textContent = 'Report senden (Test)';
    $$('#pm-versand li').forEach(function (li) { li.className = ''; });
    $('#pm-email').focus();
  });

  function ladePostfach() {
    fetch('/api/testpostfach').then(function (r) { return r.json(); }).then(function (d) {
      var box = $('#pm-postfach-inhalt');
      box.textContent = '';
      if (!d.nachrichten.length) { box.textContent = 'Keine Nachrichten.'; return; }
      d.nachrichten.forEach(function (m) {
        var pre = document.createElement('pre');
        pre.textContent = 'An: ' + m.an.join(', ') + '\nBetreff: ' + m.betreff + '\nReport-ID: ' + m.report_id + '\nEmpfangen: ' + m.empfangen + '\n\n' + m.text;
        box.appendChild(pre);
      });
    });
  }
  document.querySelector('.pm-postfach').addEventListener('toggle', function (e) { if (e.target.open) ladePostfach(); });
})();
