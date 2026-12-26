/* AICE Website-Check: Start, echte Meilensteine, E-Mail-Freigabe, Ergebnis und PDF.
   - Der Fortschritt folgt nur Meilensteinen, die der Server meldet (kein Timer, kein künstlicher Anstieg).
   - Das E-Mail-Feld erscheint nach dem Meilenstein „Seite abgerufen“ (50 %) oder spätestens mit dem fertigen Report.
   - Report-Daten und PDF gibt es erst, wenn eine gültige E-Mail bestätigt UND der Report fertig ist.
     Vorher hält der Browser nur einen verschlüsselten Snapshot, den nur der Server öffnen kann.
   - E-Mail und Token bleiben nur im Arbeitsspeicher dieser Seite; nichts in URL, Storage oder Logs.
   - Sprache: <html lang="en"> zeigt alles auf Englisch und schickt sprache:'en' bei jedem POST mit; sonst Deutsch. */
(function () {
  'use strict';
  var wurzel = document.getElementById('check');
  if (!wurzel || !window.fetch) return;
  function $(s, w) { return (w || wurzel).querySelector(s); }
  function $$(s, w) { return Array.prototype.slice.call((w || wurzel).querySelectorAll(s)); }

  var EN = /^en\b/i.test(document.documentElement.lang || '');
  var SPRACHE = EN ? 'en' : 'de';
  function T(de, en) { return EN ? en : de; }
  /* Feste Server-Meldungen, die vor dem Lesen der Anfrage entstehen (Herkunft, Format, Größe) und daher noch ohne Sprache sind */
  var SERVER_EN = {
    'Nur von der AICE-Seite aus nutzbar.': 'Can only be used from the AICE website.', 'JSON erwartet.': 'JSON expected.',
    'Anfrage zu groß.': 'Request too large.', 'Ungültige Anfrage.': 'Invalid request.', 'Nur POST.': 'POST only.',
  };
  function serverText(t) { return (EN && t && SERVER_EN[t]) || t; }
  var LOKAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var MAIL_OK = /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
  var SCHRITTE = EN ? [
    { id: 'adresse', name: 'Checking address', fertig: 'Address checked' },
    { id: 'abruf', name: 'Fetching page', fertig: 'Page fetched' },
    { id: 'auswertung', name: 'Analysing signals', fertig: 'Signals analysed' },
    { id: 'fertig', name: 'Report ready', fertig: 'Report ready' },
  ] : [
    { id: 'adresse', name: 'Adresse prüfen', fertig: 'Adresse geprüft' },
    { id: 'abruf', name: 'Seite abrufen', fertig: 'Seite abgerufen' },
    { id: 'auswertung', name: 'Signale auswerten', fertig: 'Signale ausgewertet' },
    { id: 'fertig', name: 'Report fertig', fertig: 'Report fertig' },
  ];
  var STATUS = EN ? {
    ok: ['✓', 'Met'], fehlt: ['✕', 'Missing'], hinweis: ['!', 'Note'],
    nicht_geprueft: ['–', 'Not checked'], manuell: ['?', 'Check manually'], na: ['·', 'Not applicable'],
  } : {
    ok: ['✓', 'Erfüllt'], fehlt: ['✕', 'Fehlt'], hinweis: ['!', 'Hinweis'],
    nicht_geprueft: ['–', 'Nicht geprüft'], manuell: ['?', 'Manuell prüfen'], na: ['·', 'Nicht anwendbar'],
  };

  var el = {
    start: $('.js-wc-start'), form: $('.js-wc-form'), url: $('#check-url'), startBtn: $('.js-wc-start-btn'), urlFehler: $('.js-wc-url-fehler'),
    beispiel: $('.js-wc-beispiel'),
    lauf: $('.js-wc-lauf'), lauUeber: $('.js-wc-lauf-ueber'), domain: $('.js-wc-domain'), balken: $('.js-wc-balken'), prozent: $('.js-wc-prozent'), phase: $('.js-wc-phase'),
    live: $('.js-wc-live'), fehlerbox: $('.js-wc-fehlerbox'),
    mail: $('.js-wc-mail'), advanced: $('.js-wc-advanced'), mailTitel: $('.js-wc-mail-titel'), mailText: $('.js-wc-mail-text'), email: $('#wc-email'), mailBtn: $('.js-wc-mail-btn'),
    mailFehler: $('.js-wc-mail-fehler'), wartet: $('.js-wc-wartet'),
    abbrechen: $('.js-wc-abbrechen'), neuLauf: $('.js-wc-neu-lauf'), ergebnis: $('.js-wc-ergebnis'),
  };
  if (LOKAL) $('.js-wc-mail-vorschau').hidden = false;

  /* Swiss-Raster: 48 Kacheln, die sich mit dem echten Fortschritt füllen (feste Reihenfolge, kein Timer) */
  var RASTER_N = 48, RASTER_ORDNUNG = (function () { var a = [], s = 7; for (var i = 0; i < RASTER_N; i++) a.push(i); for (var j = RASTER_N - 1; j > 0; j--) { s = (s * 9301 + 49297) % 233280; var k = Math.floor(s / 233280 * (j + 1)); var x = a[j]; a[j] = a[k]; a[k] = x; } return a; })();
  function rasterFarbe(j) { return j % 7 === 3 ? 'b' : (j % 13 === 5 ? 'c' : 'a'); }
  function rasterHtml(anteil, vorher) {
    var z = Math.round(anteil * RASTER_N), v = Math.round((vorher || 0) * RASTER_N), k = new Array(RASTER_N);
    RASTER_ORDNUNG.forEach(function (idx, j) { k[idx] = j < z ? rasterFarbe(j) + (j >= v ? ' neu' : '') : (j === z ? 'jetzt' : ''); });
    return '<div class="wc-raster" aria-hidden="true">' + k.map(function (c, i) { return '<i class="' + c + '" style="--i:' + (i % 12) + '"></i>'; }).join('') + '</div>';
  }
  var rasterLauf = document.createElement('div');
  el.domain.insertAdjacentElement('afterend', rasterLauf);
  var rasterVorher = 0;

  /* Zustand eines Laufs. Jeder Start bekommt eine neue Nummer; Antworten alter Läufe werden verworfen. */
  var lauf = 0;
  var z = null;
  function neuerZustand() {
    return { nr: ++lauf, erreicht: {}, token: null, status: null, fehler: false, email: null, freigabeLaeuft: false, ac: new AbortController() };
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function zeitText(iso) {
    var d = new Date(iso);
    if (isNaN(d)) return esc(iso);
    try {
      return new Intl.DateTimeFormat(EN ? 'en-GB' : 'de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(d);
    } catch (e) { return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC'; }
  }
  function statusHtml(s) {
    var t = STATUS[s] || ['·', s || T('Unbekannt', 'Unknown')];
    return '<span class="wc-st wc-st-' + esc(s) + '"><span class="wc-st-sym" aria-hidden="true">' + t[0] + '</span>' + esc(t[1]) + '</span>';
  }
  function domainAus(eingabe) {
    var s = String(eingabe || '').trim();
    try { return new URL(s.indexOf('://') < 0 ? 'https://' + s : s).hostname; } catch (e) { return s; }
  }
  function sage(text) { el.live.textContent = ''; setTimeout(function () { el.live.textContent = text; }, 30); }
  function fokus(n) { if (n) { if (!n.hasAttribute('tabindex')) n.setAttribute('tabindex', '-1'); n.focus({ preventScroll: false }); } }

  /* ---------------------------------------------------------------- Ansichten */
  function zeige(name) {
    el.start.hidden = name !== 'start';
    el.lauf.hidden = name !== 'lauf';
    el.ergebnis.hidden = name !== 'ergebnis';
  }

  function setzeFortschritt() {
    var n = 0;
    SCHRITTE.forEach(function (s) { if (z.erreicht[s.id]) n++; });
    var p = n * 25;
    el.balken.style.setProperty('--wert', p / 100);
    el.balken.setAttribute('aria-valuenow', String(p));
    el.balken.setAttribute('aria-valuetext', p + T(' Prozent', ' percent'));
    el.prozent.textContent = p + ' %';
    rasterLauf.innerHTML = rasterHtml(p / 100, rasterVorher); rasterVorher = p / 100;
    el.lauf.classList.toggle('ist-fertig', p === 100);
    var erster = -1;
    SCHRITTE.forEach(function (s, i) { if (erster < 0 && !z.erreicht[s.id]) erster = i; });
    $$('.wc-schritte li', el.lauf).forEach(function (li, i) {
      var zustand = z.erreicht[SCHRITTE[i].id] ? 'erledigt' : (i === erster ? (z.fehler ? 'fehler' : 'aktiv') : 'offen');
      li.className = zustand === 'offen' ? '' : 'ist-' + zustand;
      li.querySelector('.wc-schritt-zustand').textContent = (EN ? { erledigt: 'done', aktiv: 'running', fehler: 'failed', offen: 'pending' } : { erledigt: 'erledigt', aktiv: 'läuft', fehler: 'fehlgeschlagen', offen: 'ausstehend' })[zustand];
    });
    if (erster < 0) el.phase.textContent = z.status === 'teilreport' ? T('Teilreport fertig', 'Partial report ready') : T('Report fertig', 'Report ready');
    else el.phase.textContent = EN ? SCHRITTE[erster].name + (z.fehler ? ' failed' : '') : SCHRITTE[erster].name + (z.fehler ? ' fehlgeschlagen' : ' läuft');
  }

  function zeigeMailfeld() {
    if (!el.mail.hidden || z.fehler) return;
    el.mail.hidden = false; if (el.advanced) el.advanced.hidden = false; // Kaufhinweis erscheint zusammen mit dem Mailfeld
    aktualisiereMailText();
  }
  function aktualisiereMailText() {
    if (z.token) {
      el.mailTitel.textContent = z.status === 'teilreport' ? T('Dein Teilreport ist fertig', 'Your partial report is ready') : T('Dein Check ist fertig', 'Your check is ready');
      el.mailText.textContent = T('Gib deine E-Mail-Adresse ein, um den Report und das PDF freizuschalten. Der Report öffnet sich hier.', 'Enter your email address to unlock the report and the PDF. The report opens right here.');
    } else {
      el.mailTitel.textContent = T('Dein Report ist gleich da', 'Your report is almost ready');
      el.mailText.textContent = T('Mit deiner E-Mail-Adresse schaltest du den vollständigen Report und das PDF frei. Der Report öffnet sich hier.', 'Enter your email address to unlock the full report and the PDF. The report opens right here.');
    }
  }

  /* ---------------------------------------------------------------- Lauf starten */
  function zuruecksetzen() {
    if (z) z.ac.abort();
    z = neuerZustand();
    el.urlFehler.hidden = true; el.url.removeAttribute('aria-invalid');
    el.fehlerbox.hidden = true;
    el.mail.hidden = true; if (el.advanced) el.advanced.hidden = true; el.mail.reset(); el.email.removeAttribute('aria-invalid');
    el.mailFehler.hidden = true; el.wartet.hidden = true;
    el.email.disabled = false; el.mailBtn.disabled = false;
    el.abbrechen.hidden = false; el.neuLauf.hidden = true;
    el.ergebnis.innerHTML = '';
    el.lauUeber.textContent = T('Prüfung läuft', 'Check in progress');
    rasterVorher = 0;
  }

  function urlFehler(text) {
    el.urlFehler.textContent = text; el.urlFehler.hidden = false;
    el.url.setAttribute('aria-invalid', 'true');
    el.url.setAttribute('aria-describedby', 'wc-url-fehler wc-url-hinweis');
    el.url.focus();
  }

  el.form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (z && z.laeuft) return; // Doppelklick
    var eingabe = el.url.value.trim();
    if (!eingabe) return urlFehler(T('Bitte gib die Adresse deiner Website ein, zum Beispiel dein-shop.de.', 'Please enter your website address, for example your-shop.com.'));
    if (/\s/.test(eingabe) || eingabe.indexOf('.') < 0) return urlFehler(T('Das sieht nicht wie eine Web-Adresse aus. Beispiel: dein-shop.de', 'That doesn\'t look like a web address. Example: your-shop.com'));
    el.url.setAttribute('aria-describedby', 'wc-url-hinweis');
    starte(eingabe);
  });

  function starte(eingabe) {
    zuruecksetzen();
    var meins = z;
    meins.laeuft = true;
    el.startBtn.disabled = true;
    el.domain.textContent = domainAus(eingabe);
    zeige('lauf');
    setzeFortschritt();
    fokus(el.domain);
    sage(T('Prüfung gestartet für ', 'Check started for ') + domainAus(eingabe) + '.');

    fetch('/api/website-check', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: eingabe, sprache: SPRACHE }), signal: meins.ac.signal, credentials: 'same-origin',
    }).then(function (res) {
      if (!res.ok) {
        return res.json().catch(function () { return {}; }).then(function (d) {
          ereignis(meins, { e: 'fehler', meldung: serverText(d.fehler) || T('Die Prüfung konnte nicht starten.', 'The check could not start.'), naechster: res.status === 429 ? T('In ein paar Minuten erneut versuchen.', 'Try again in a few minutes.') : T('Die Prüfung neu starten.', 'Start the check again.') });
        });
      }
      return lese(res, meins);
    }).catch(function () {
      if (meins.ac.signal.aborted || meins !== z) return;
      ereignis(meins, { e: 'fehler', meldung: T('Die Verbindung zur Prüfung ist abgebrochen.', 'The connection to the check was lost.'), naechster: T('Die Prüfung neu starten.', 'Start the check again.') });
    }).then(function () {
      if (meins === z) { meins.laeuft = false; el.startBtn.disabled = false; }
    });
  }

  /* NDJSON zeilenweise lesen; jede Zeile ist ein bestätigtes Ereignis des Servers */
  function lese(res, meins) {
    var reader = res.body.getReader();
    var dekoder = new TextDecoder();
    var puffer = '';
    function weiter() {
      return reader.read().then(function (teil) {
        if (meins !== z) { reader.cancel().catch(function () {}); return; }
        puffer += dekoder.decode(teil.value || new Uint8Array(0), { stream: !teil.done });
        var zeilen = puffer.split('\n');
        puffer = zeilen.pop();
        zeilen.forEach(function (zeile) {
          if (!zeile.trim()) return;
          try { ereignis(meins, JSON.parse(zeile)); } catch (e) { /* unlesbare Zeile ignorieren */ }
        });
        if (teil.done) {
          if (!meins.token && !meins.fehler) ereignis(meins, { e: 'fehler', meldung: T('Die Prüfung wurde ohne Ergebnis beendet.', 'The check ended without a result.'), naechster: T('Die Prüfung neu starten.', 'Start the check again.') });
          return;
        }
        return weiter();
      });
    }
    return weiter();
  }

  function ereignis(meins, ev) {
    if (meins !== z) return; // altes Ergebnis nie freigeben
    if (ev.e === 'schritt' && SCHRITTE.some(function (s) { return s.id === ev.id; }) && ev.id !== 'fertig') {
      z.erreicht[ev.id] = true;
      setzeFortschritt();
      var s = SCHRITTE.filter(function (x) { return x.id === ev.id; })[0];
      sage(s.fertig + '. ' + el.prozent.textContent.replace(' %', T(' Prozent', ' percent')) + '.');
      if (ev.id === 'abruf') { zeigeMailfeld(); sage(T('Seite abgerufen, 50 Prozent. Du kannst jetzt deine E-Mail-Adresse eingeben.', 'Page fetched, 50 percent. You can now enter your email address.')); }
    } else if (ev.e === 'fertig' && typeof ev.token === 'string') {
      SCHRITTE.forEach(function (x) { z.erreicht[x.id] = true; });
      z.token = ev.token; z.status = ev.status;
      setzeFortschritt();
      el.lauUeber.textContent = ev.status === 'teilreport' ? T('Teilreport fertig', 'Partial report ready') : T('Prüfung abgeschlossen', 'Check complete');
      el.abbrechen.hidden = true; el.neuLauf.hidden = false;
      zeigeMailfeld();
      aktualisiereMailText();
      if (z.email) { freischalten(z.email); }
      else { sage(EN ? (ev.status === 'teilreport' ? 'Your partial report is ready.' : 'Your check is ready.') + ' Enter your email address to unlock the report.' : (ev.status === 'teilreport' ? 'Dein Teilreport ist fertig.' : 'Dein Check ist fertig.') + ' Gib deine E-Mail-Adresse ein, um den Report freizuschalten.'); fokus(el.mailTitel); }
    } else if (ev.e === 'fehler') {
      z.fehler = true;
      setzeFortschritt();
      el.lauUeber.textContent = T('Prüfung nicht möglich', 'Check not possible');
      el.mail.hidden = true; if (el.advanced) el.advanced.hidden = true;
      $('.js-wc-fehler-meldung').textContent = ev.meldung || T('Die Prüfung ist fehlgeschlagen.', 'The check failed.');
      $('.js-wc-fehler-detail').textContent = ev.detail || '';
      $('.js-wc-fehler-detail').hidden = !ev.detail;
      $('.js-wc-fehler-naechster').textContent = ev.naechster || T('Die Prüfung neu starten.', 'Start the check again.');
      el.fehlerbox.hidden = false;
      el.abbrechen.hidden = true; el.neuLauf.hidden = false;
    }
  }

  /* ---------------------------------------------------------------- E-Mail-Freigabe */
  function mailFehler(text) {
    el.mailFehler.textContent = text; el.mailFehler.hidden = false;
    el.email.setAttribute('aria-invalid', 'true');
    el.email.setAttribute('aria-describedby', 'wc-mail-fehler wc-mail-hinweis');
    el.email.focus();
  }

  el.mail.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!z || z.freigabeLaeuft) return; // Doppelklick
    var adr = el.email.value.trim();
    if (!adr) return mailFehler(T('Bitte gib deine E-Mail-Adresse ein.', 'Please enter your email address.'));
    if (!MAIL_OK.test(adr)) return mailFehler(T('Bitte gib eine gültige E-Mail-Adresse ein, zum Beispiel name@firma.de.', 'Please enter a valid email address, for example name@company.com.'));
    el.mailFehler.hidden = true; el.email.removeAttribute('aria-invalid');
    el.email.setAttribute('aria-describedby', 'wc-mail-hinweis');
    z.email = adr;
    if (!z.token) {
      el.wartet.hidden = false;
      el.email.disabled = true; el.mailBtn.disabled = true;
      sage(T('Danke. Dein Check läuft noch. Der Report öffnet sich, sobald er fertig ist.', 'Thank you. Your check is still running. The report will open as soon as it\'s finished.'));
      return;
    }
    freischalten(adr);
  });

  function freischalten(adr) {
    var meins = z;
    meins.freigabeLaeuft = true;
    el.email.disabled = true; el.mailBtn.disabled = true;
    el.mailBtn.textContent = T('Wird freigeschaltet …', 'Unlocking …');
    fetch('/api/website-check/freischalten', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
      body: JSON.stringify({ token: meins.token, email: adr, sprache: SPRACHE }),
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (d) { return { ok: res.ok, d: d }; });
    }).then(function (a) {
      if (meins !== z) return;
      meins.freigabeLaeuft = false;
      el.mailBtn.textContent = T('Report freischalten', 'Unlock report');
      if (!a.ok || !a.d || !a.d.checks) {
        meins.email = null;
        el.wartet.hidden = true;
        el.email.disabled = false; el.mailBtn.disabled = false;
        mailFehler(serverText(a.d && a.d.fehler) || T('Der Report konnte nicht freigeschaltet werden. Bitte erneut versuchen.', 'The report could not be unlocked. Please try again.'));
        return;
      }
      benachrichtige(a.d, adr);
      zeigeErgebnis(a.d, { echt: true });
    }).catch(function () {
      if (meins !== z) return;
      meins.freigabeLaeuft = false; meins.email = null;
      el.mailBtn.textContent = T('Report freischalten', 'Unlock report');
      el.wartet.hidden = true; el.email.disabled = false; el.mailBtn.disabled = false;
      mailFehler(T('Keine Verbindung. Bitte erneut versuchen.', 'No connection. Please try again.'));
    });
  }

  /* Benachrichtigung an AICE (gleicher Versand wie das Kontaktformular): wer hat welche Seite geprüft.
     Nicht in der lokalen Vorschau; Fehler beim Versand stören den Report nicht. */
  function benachrichtige(daten, adr) {
    var ziel = document.querySelector('form[data-endpoint]');
    if (LOKAL || !ziel) return;
    var r = (daten.checks && daten.checks[0] && daten.checks[0].report) || {};
    var fd = new FormData();
    fd.append('_subject', 'Website-Check genutzt: ' + (r.domain || r.final_url || ''));
    fd.append('_template', 'table'); fd.append('_captcha', 'false');
    fd.append('E-Mail', adr);
    fd.append('Geprüfte Seite', r.final_url || r.domain || '');
    fd.append('Ergebnis', r.kurzbefund || '');
    fd.append('Sprache', EN ? 'Englisch' : 'Deutsch');
    fd.append('Zeitpunkt', new Date().toLocaleString('de-DE'));
    fetch(ziel.getAttribute('data-endpoint'), { method: 'POST', headers: { Accept: 'application/json' }, body: fd, keepalive: true }).catch(function () {});
  }

  /* Wenn die KI fertig ist: kompletten Report als PDF an AICE. Der Server (/api/website-check/report-mail)
     erzeugt das PDF und verschickt es selbst. Ist der Server-Versand nicht eingerichtet (503), geht wie
     bisher eine Mail über das Kontaktformular-Ziel raus (Anhang dort nur als HTML). Fehler stören den Report nicht. */
  function reportMail(meins, daten) {
    if (LOKAL || !meins.token || !meins.email) return;
    var body = JSON.stringify({ token: meins.token, email: meins.email, sprache: SPRACHE });
    fetch('/api/website-check/report-mail', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
      keepalive: body.length < 60000, body: body,
    }).then(function (res) {
      if (res.status === 503 || res.status === 404) reportMailFormular(meins, daten);
    }).catch(function () {});
  }

  function reportMailFormular(meins, daten) {
    var ziel = document.querySelector('form[data-endpoint]');
    if (!ziel) return;
    var r = (daten.checks && daten.checks[0] && daten.checks[0].report) || {};
    var syn = (daten.ki && daten.ki.synthese) || {};
    fetch('/api/website-check/pdf', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
      body: JSON.stringify({ token: meins.token, email: meins.email, sprache: SPRACHE }),
    }).then(function (res) { return res.ok ? res.text() : null; }).then(function (html) {
      if (!html) return;
      var fd = new FormData();
      fd.append('_subject', 'AICE-Report fertig: ' + (r.domain || r.final_url || ''));
      fd.append('_template', 'table'); fd.append('_captcha', 'false');
      fd.append('E-Mail', meins.email);
      fd.append('Geprüfte Seite', r.final_url || r.domain || '');
      fd.append('Titel', syn.titel || '');
      fd.append('Kurzbefund', syn.kurzbefund || r.kurzbefund || '');
      fd.append('Sprache', EN ? 'Englisch' : 'Deutsch');
      // FormSubmit (AJAX) nimmt keine Dateianhänge an: die Auswertung steht deshalb als Text in der Mail.
      var txt = function (x) { return typeof x === 'string' ? x : (x && (x.text || x.titel || x.name)) || ''; };
      var L = function (a) { return Array.isArray(a) ? a : []; };
      var kats = L(syn.kategorien), schritte = L(syn.naechste_schritte), sicht = (daten.ki && daten.ki.sichtbarkeit) || {};
      var fr = L(sicht.fragen), gen = fr.filter(function (f) { return f && f.genannt === true; }).length;
      if (kats.length) fd.append('1 · Bereiche', kats.map(function (k) { return (k.titel || k.id) + ': ' + (k.gut != null ? k.gut : '?') + ' von ' + (k.bewertet != null ? k.bewertet : '?') + ' gut'; }).join('\n'));
      if (fr.length) fd.append('2 · KI-Sichtbarkeit', 'Genannt in ' + gen + ' von ' + fr.length + ' Kundenfragen\n' + fr.map(function (f, i) { return (i + 1) + '. ' + txt(f.frage || f) + ' → ' + (f.genannt === true ? 'genannt' + (f.platz ? ' (Platz ' + f.platz + ')' : '') : 'nicht genannt'); }).join('\n'));
      if (L(syn.staerken).length) fd.append('3 · Was trägt', L(syn.staerken).map(function (x) { return '+ ' + txt(x); }).join('\n'));
      if (L(syn.bremsen).length) fd.append('4 · Was bremst', L(syn.bremsen).map(function (x) { return '– ' + txt(x); }).join('\n'));
      if (schritte.length) fd.append('5 · Nächste Schritte', schritte.map(function (x, i) { return (i + 1) + '. ' + (x.titel || '') + (x.text ? ': ' + x.text : ''); }).join('\n'));
      if (r.kurzbefund) fd.append('6 · Technischer Check', r.kurzbefund);
      return fetch(ziel.getAttribute('data-endpoint'), { method: 'POST', headers: { Accept: 'application/json' }, body: fd, keepalive: true });
    }).catch(function () {});
  }

  /* ---------------------------------------------------------------- Abbruch und Neustart */
  el.abbrechen.addEventListener('click', function () {
    if (!z) return;
    z.ac.abort();
    z = neuerZustand(); // alter Lauf ist damit wertlos, auch wenn noch Antworten eintreffen
    el.startBtn.disabled = false;
    zeige('start');
    sage(T('Prüfung abgebrochen.', 'Check cancelled.'));
    el.url.focus();
  });
  function neu() {
    if (z) z.ac.abort();
    z = neuerZustand();
    el.startBtn.disabled = false;
    el.ergebnis.innerHTML = '';
    zeige('start');
    el.url.select();
    el.url.focus();
  }
  el.neuLauf.addEventListener('click', neu);

  /* ---------------------------------------------------------------- Ergebnis: ein Bericht aus technischem Check und KI-Analyse */
  var LAIEN = (EN ? window.AICE_LAIEN_EN : window.AICE_LAIEN) || {};
  var EINFACH = (EN ? window.AICE_STATUS_EINFACH_EN : window.AICE_STATUS_EINFACH) || STATUS;
  function einfachStatus(s) {
    var t = EINFACH[s] || STATUS[s] || ['·', s || T('Unbekannt', 'Unknown')];
    return '<span class="wc-st wc-st-' + esc(s) + '"><span class="wc-st-sym" aria-hidden="true">' + t[0] + '</span>' + esc(t[1]) + '</span>';
  }
  function laie(b) { return LAIEN[b.id] || [b.titel, '', b.naechster_schritt || '']; }

  /* Ein technischer Prüfpunkt, in einfachen Worten; die Messdetails stehen darunter für Fachleute */
  function befundHtml(b) {
    var l = laie(b);
    return '<li class="wc-befund"><details>' +
      '<summary><span class="wc-befund-titel">' + esc(l[0]) + '</span>' + einfachStatus(b.status) + '<span class="wc-pfeil" aria-hidden="true"></span></summary>' +
      '<div class="wc-befund-inhalt">' +
        (l[1] ? '<p class="wc-laie-was">' + esc(l[1]) + '</p>' : '') +
        '<dl class="wc-ki-raster wc-laie">' +
          '<div><dt>' + T('Was wir gesehen haben', 'What we saw') + '</dt><dd>' + esc(b.beobachtung) + '</dd></div>' +
          (b.status !== 'ok' && b.status !== 'na' && l[2] ? '<div><dt>' + T('So gehst du es an', 'How to tackle it') + '</dt><dd>' + esc(l[2]) + '</dd></div>' : '') +
        '</dl>' +
        '<details class="wc-technik"><summary>' + T('Technische Details für deine Agentur', 'Technical details for your agency') + '</summary><dl class="wc-beleg">' +
          '<div><dt>' + T('Prüfpunkt', 'Checkpoint') + '</dt><dd>' + esc(b.titel) + '</dd></div>' +
          '<div><dt>' + T('Messwert', 'Measured value') + '</dt><dd>' + esc(b.beleg || T('Nicht gemessen', 'Not measured')) + '</dd></div>' +
          '<div><dt>' + T('Fundstelle und Methode', 'Where found and method') + '</dt><dd>' + esc(b.quelle || '–') + '</dd></div>' +
          (b.status !== 'ok' && b.naechster_schritt ? '<div><dt>' + T('Technischer nächster Schritt', 'Technical next step') + '</dt><dd>' + esc(b.naechster_schritt) + '</dd></div>' : '') +
        '</dl></details></div></details></li>';
  }

  function kapitel(nr, id, titel, inhalt, zusatz) {
    return '<section class="wc-block wc-kap" aria-labelledby="' + id + '"><p class="wc-kap-nr">' + nr + '</p><h3 id="' + id + '">' + esc(titel) + '</h3>' + (zusatz ? '<p class="wc-erklaerung">' + zusatz + '</p>' : '') + inhalt + '</section>';
  }
  /* Kopf der technischen Ansicht (ohne KI: Analyse läuft noch oder ist fehlgeschlagen) */
  function kopfHtml(r, beispiel) {
    var teil = r.status === 'teilreport';
    return (beispiel ? '<p class="wc-demo"><span aria-hidden="true">◆</span> ' + T('Beispielreport / kein Live-Check. Erfundene Beispieldaten.', 'Sample report / not a live check. Invented sample data.') + '</p>' : '') +
      '<header class="wc-kopf">' +
        '<p class="wc-ueber">' + T('AICE Website-Report', 'AICE website report') + (teil ? ' · <span class="wc-teil">' + T('Teilreport', 'Partial report') + '</span>' : '') + '</p>' +
        '<h2 class="wc-ergebnis-domain" tabindex="-1">' + esc(r.domain || r.eingabe) + '</h2>' +
        '<dl class="wc-eckdaten">' +
          '<div><dt>' + T('Erstellt am', 'Created on') + '</dt><dd>' + zeitText(r.erstellt) + '</dd></div>' +
          '<div><dt>' + T('Geprüfte Adresse', 'Address checked') + '</dt><dd class="wc-url">' + esc(r.final_url || '–') + '</dd></div>' +
          '<div><dt>' + T('Grundlage', 'Based on') + '</dt><dd>' + T('Technischer Check dieser einen Seite', 'Technical check of this one page') + '</dd></div>' +
        '</dl>' +
        '<div class="wc-kurz"><p class="wc-kurz-titel">' + T('Kurzbefund', 'Summary') + '</p><p>' + esc(r.kurzbefund) + '</p></div>' +
        '<div class="wc-knoepfe">' +
          '<button type="button" class="wc-btn js-wc-pdf">' + T('PDF herunterladen', 'Download PDF') + '</button>' +
          '<button type="button" class="wc-btn wc-btn-zweit js-wc-neu">' + T('Andere Seite prüfen', 'Check another page') + '</button>' +
        '</div>' +
        '<p class="wc-hinweis js-wc-pdf-hinweis">' + T('Öffnet den Druckdialog. Dort „Als PDF sichern“ wählen.', 'Opens the print dialog. Choose “Save as PDF” there.') + '</p>' +
      '</header>';
  }

  function methodeHtml(r) {
    return '<section class="wc-block wc-grenzen" aria-labelledby="wc-methode">' +
      '<h3 id="wc-methode">' + T('So ist dieser Report entstanden', 'How this report was created') + '</h3>' +
      '<p><b>' + T('Technischer Check', 'Technical check') + ':</b> ' + esc(r.methode) + '</p>' +
      '<ul>' + (r.nicht_gemessen || []).map(function (n) { return '<li><b>' + esc(n.titel) + ':</b> ' + esc(n.grund) + '</li>'; }).join('') + '</ul>' +
    '</section>';
  }

  /* Nur technischer Check (Beispiel ohne KI, KI nicht verfügbar oder fehlgeschlagen) */
  function technikHtml(r) {
    var kats = r.kategorien || [], prios = r.prioritaeten || [];
    return kapitel('01', 'wc-prios', T('Das solltest du zuerst angehen', 'What you should tackle first'),
        (prios.length ? '<ol class="wc-ki-schritte-liste">' + prios.map(function (p) {
          var l = LAIEN[p.id] || [p.titel, p.grund, p.naechster_schritt];
          return '<li><div class="wc-ki-ausbau-kopf"><b>' + esc(l[0]) + '</b>' + einfachStatus(p.status) + '</div><p>' + esc(l[1] || p.grund) + '</p><p><b>' + T('So gehst du es an', 'How to tackle it') + ':</b> ' + esc(l[2] || p.naechster_schritt) + '</p></li>';
        }).join('') + '</ol>' : '<p>' + T('Keine der geprüften Grundlagen fehlt.', 'None of the basics checked are missing.') + '</p>')) +
      kapitel('02', 'wc-bereiche', T('Alle Prüfpunkte', 'All checkpoints'),
        kats.map(function (k) {
          return '<div class="wc-bereich"><div class="wc-bereich-kopf"><h4>' + esc(k.titel) + '</h4><p>' +
            (k.geprueft ? '<b>' + esc(k.erfuellt) + '</b>' + T(' von ', ' of ') + esc(k.geprueft) + T(' passen', ' fine') : T('Nicht gemessen', 'Not measured')) + '</p></div>' +
            '<ul class="wc-befunde">' + (k.befunde || []).map(befundHtml).join('') + '</ul></div>';
        }).join(''), T('Jeder Punkt ist in einfachen Worten erklärt. Zum Aufklappen.', 'Every point is explained in plain words. Click to expand.'));
  }

  /* Bericht mit KI-Analyse: Swiss Poster (lib/report-swiss.mjs, von build.py als report-swiss.js bereitgestellt) */
  function swissKnoepfe() {
    return '<button type="button" class="sw-knopf js-wc-pdf">' + T('PDF herunterladen', 'Download PDF') + '</button>' +
      (window.AICE_SLIDES ? '<button type="button" class="sw-knopf sw-knopf-zweit js-wc-slides">' + T('Als Slides ansehen', 'View as slides') + '</button>' : '') +
      '<button type="button" class="sw-knopf sw-knopf-zweit js-wc-neu">' + T('Andere Seite prüfen', 'Check another page') + '</button>' +
      '<p class="sw-hinweis js-wc-pdf-hinweis">' + T('Öffnet den Druckdialog. Dort „Als PDF sichern“ wählen.', 'Opens the print dialog. Choose “Save as PDF” there.') + '</p>';
  }

  function zeigeErgebnis(daten, opt) {
    opt = opt || {};
    var r = daten.checks[0].report;
    var beispiel = !!(daten.beispiel || r.art === 'beispiel');
    z.daten = daten;
    var html, swiss = !!(daten.ki && window.AICE_SWISS);
    if (swiss) html = window.AICE_SWISS.html(daten, { sprache: SPRACHE, druck: false, knoepfe: swissKnoepfe() });
    else if (opt.echt) html = kopfHtml(r, beispiel).replace('<div class="wc-knoepfe">', '<div class="wc-knoepfe" hidden>').replace('<p class="wc-hinweis js-wc-pdf-hinweis">', '<p class="wc-hinweis js-wc-pdf-hinweis" hidden>') + '<section class="wc-block js-wc-ki" aria-live="polite"></section>';
    else html = kopfHtml(r, beispiel) + (opt.hinweis ? '<section class="wc-block js-wc-ki">' + opt.hinweis + '</section>' : '') + technikHtml(r) + methodeHtml(r);
    el.ergebnis.classList.toggle('ist-swiss', swiss);
    el.ergebnis.innerHTML = html;
    zeige('ergebnis');
    $('.js-wc-neu', el.ergebnis).addEventListener('click', neu);
    var slidesKnopf = $('.js-wc-slides', el.ergebnis);
    if (slidesKnopf) slidesKnopf.addEventListener('click', function () { slidesOeffnen(daten, this); });
    $('.js-wc-pdf', el.ergebnis).addEventListener('click', function () { pdf(beispiel ? { beispiel: true, sprache: SPRACHE } : { token: z.token, email: z.email, sprache: SPRACHE }, this); });
    if (opt.echt) el.wartet.hidden = true;
    if (!opt.still) fokus($('.wc-ergebnis-domain, .sw-domain', el.ergebnis));
    if (!daten.ki && opt.echt) { sage(T('Report freigeschaltet. Die Analyse läuft.', 'Report unlocked. The analysis is running.')); starteKi(); }
    else sage((beispiel ? T('Beispielreport geöffnet. ', 'Sample report opened. ') : T('Report fertig. ', 'Report ready. ')) + ((daten.ki && daten.ki.synthese && daten.ki.synthese.titel) || r.kurzbefund || ''));
  }

  /* ---------------------------------------------------------------- Analyse nach der Freischaltung: ein Fortschritt, am Ende ein Bericht */
  var KI_SCHRITTE = EN ? [
    { id: 'technik', name: 'Technical check of the page' },
    { id: 'profil', name: 'Researching offer, business model and competitors' },
    { id: 'fragen', name: 'Asking customer questions to an AI with web search' },
    { id: 'wettbewerb', name: 'Comparing competitors technically' },
    { id: 'strategie', name: 'Rating all 5 areas and working out a strategy' },
  ] : [
    { id: 'technik', name: 'Technischer Check der Seite' },
    { id: 'profil', name: 'Angebot, Geschäftsmodell und Wettbewerber recherchieren' },
    { id: 'fragen', name: 'Kundenfragen an eine KI mit Websuche stellen' },
    { id: 'wettbewerb', name: 'Wettbewerber technisch vergleichen' },
    { id: 'strategie', name: 'Alle 5 Bereiche bewerten und Strategie ausarbeiten' },
  ];

  var kiVorher = 0, kiZiel = 0, kiDeckel = 0, kiZeig = 0, kiUhr = null;
  // Zahl läuft weich: springt nie, zählt zum erreichten Stand hoch und kriecht innerhalb des laufenden
  // Schritts langsam weiter, bleibt aber immer unter dem nächsten Meilenstein (der kommt nur vom Server).
  function kiTick() {
    var b = document.querySelector('.js-ki-p');
    if (!b) { clearInterval(kiUhr); kiUhr = null; return; }
    if (kiZeig < kiZiel) kiZeig = Math.min(kiZiel, kiZeig + Math.max(.4, (kiZiel - kiZeig) * .12));
    else if (kiZeig < kiDeckel) kiZeig += (kiDeckel - kiZeig) * .006;
    b.textContent = Math.floor(kiZeig);
  }
  function kiLaufHtml(fertig, aktiv) {
    var n = KI_SCHRITTE.filter(function (s) { return fertig[s.id]; }).length;
    kiZiel = n / KI_SCHRITTE.length * 100;
    kiDeckel = n < KI_SCHRITTE.length ? (n + .85) / KI_SCHRITTE.length * 100 : 100;
    if (!kiUhr) kiUhr = setInterval(kiTick, 120);
    var dom = (z && z.daten && (z.daten.domain || z.daten.host)) || '';
    var zeilen = KI_SCHRITTE.map(function (s, i) {
      var st = fertig[s.id] ? 'fertig' : (aktiv === s.id ? 'aktiv' : 'offen');
      var txt = st === 'fertig' ? T('erledigt', 'done') : (st === 'aktiv' ? T('läuft', 'running') : T('wartet', 'waiting'));
      return '<li class="wc-term-' + st + '"><span class="wc-term-sym" aria-hidden="true"></span><span class="wc-term-name">' + esc(s.name) + '</span><span class="wc-term-st">' + txt + '</span></li>';
    }).join('');
    return '<div class="wc-ki-lauf wc-term"><div class="wc-term-links"><p class="wc-ueber">' + T('Dein Report wird erstellt', 'Your report is being created') + '</p>' +
      '<h3>' + T('Wir gehen dein Geschäft Punkt für Punkt durch', 'We go through your business point by point') + '</h3>' +
      '<p class="wc-erklaerung">' + T('Das dauert meist 3 bis 5 Minuten. Du kannst die Seite offen lassen und nebenbei weiterarbeiten.', 'This usually takes 3 to 5 minutes. You can leave the page open and keep working in the meantime.') + '</p>' +
      '<p class="wc-term-zahl" aria-hidden="true"><b class="js-ki-p">' + Math.floor(kiZeig) + '</b><small>%</small></p></div>' +
      '<div class="wc-term-fenster"><div class="wc-term-leiste" aria-hidden="true"><i></i><i></i><i></i><span>aice · business-report</span></div>' +
      '<p class="wc-term-prompt" aria-hidden="true"><span>$</span> aice report ' + esc(dom || T('deine-seite', 'your-site')) + '</p>' +
      '<ol class="wc-term-log">' + zeilen + '</ol>' +
      '<p class="wc-term-fuss">' + n + ' / ' + KI_SCHRITTE.length + ' ' + T('Bereiche erledigt', 'areas done') + '</p></div></div>';
  }

  function starteKi() {
    var meins = z;
    var platz = $('.js-wc-ki', el.ergebnis);
    if (!platz || !meins.token || !meins.email) return;
    kiVorher = 0; kiZeig = 0; kiZiel = 0;
    var fertig = { technik: true }, aktiv = 'profil';
    platz.innerHTML = kiLaufHtml(fertig, aktiv);
    // Drei Phasen nacheinander, jede als eigene Anfrage: recherche -> test -> bericht
    function phase(name, zwischen) {
      var weiter = null, ende = false;
      return fetch('/api/website-check/ki', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', signal: meins.ac.signal,
        body: JSON.stringify({ token: meins.token, email: meins.email, phase: name, zwischen: zwischen || undefined, sprache: SPRACHE }),
      }).then(function (res) {
        if (!res.ok || !res.body) return res.json().catch(function () { return {}; }).then(function (d) { ende = true; kiFehler(meins, serverText(d.fehler) || T('Die KI-Analyse ist gerade nicht verfügbar.', 'The AI analysis is not available right now.')); });
        var reader = res.body.getReader(), dek = new TextDecoder(), puffer = '';
        function lies() {
          return reader.read().then(function (teil) {
            if (meins !== z) { reader.cancel().catch(function () {}); ende = true; return; }
            puffer += dek.decode(teil.value || new Uint8Array(0), { stream: !teil.done });
            var zeilen = puffer.split('\n'); puffer = zeilen.pop();
            zeilen.forEach(function (zeile) {
              if (!zeile.trim()) return;
              var ev; try { ev = JSON.parse(zeile); } catch (e) { return; }
              if (ev.e === 'schritt') {
                for (var i = 0; i < KI_SCHRITTE.length && KI_SCHRITTE[i].id !== ev.id; i++) fertig[KI_SCHRITTE[i].id] = true;
                aktiv = ev.id;
                platz.innerHTML = kiLaufHtml(fertig, aktiv);
                var s = KI_SCHRITTE.filter(function (x) { return x.id === ev.id; })[0];
                if (s) sage(s.name + '.');
              } else if (ev.e === 'zwischen' && ev.zwischen) {
                weiter = { name: ev.weiter, zwischen: ev.zwischen };
              } else if (ev.e === 'fertig' && ev.ki) {
                ende = true;
                if (typeof ev.token === 'string') meins.token = ev.token;
                var d = meins.daten; d.ki = ev.ki;
                reportMail(meins, d);
                zeigeErgebnis(d, {});
              } else if (ev.e === 'fehler') {
                ende = true; kiFehler(meins, ev.meldung, ev.naechster);
              }
            });
            if (!teil.done) return lies();
            if (ende) return;
            if (weiter) return phase(weiter.name, weiter.zwischen);
            kiFehler(meins, T('Die KI-Analyse wurde ohne Ergebnis beendet.', 'The AI analysis ended without a result.'));
          });
        }
        return lies();
      });
    }
    phase('recherche').catch(function (e) {
      if (meins !== z || (e && e.name === 'AbortError')) return;
      kiFehler(meins, T('Keine Verbindung zur KI-Analyse.', 'No connection to the AI analysis.'));
    });
  }

  /* Ohne KI-Ergebnis zeigen wir den technischen Check allein, mit Hinweis oben */
  function kiFehler(meins, meldung, naechster) {
    if (meins !== z || !meins.daten) return;
    zeigeErgebnis(meins.daten, { still: true, hinweis: '<div class="wc-ki-lauf" role="alert"><p class="wc-ueber">' + T('KI-Analyse', 'AI analysis') + '</p><p><span class="wc-st wc-st-fehlt"><span class="wc-st-sym" aria-hidden="true">✕</span>' + T('Nicht möglich', 'Not possible') + '</span> ' + esc(meldung) + '</p>' +
      '<p class="wc-erklaerung">' + esc(naechster || T('Unten siehst du den technischen Check deiner Seite. Die KI-Analyse kannst du später mit einer neuen Prüfung erneut versuchen.', 'Below you can see the technical check of your page. You can try the AI analysis again later with a new check.')) + '</p></div>' });
    sage(T('KI-Analyse nicht möglich. ', 'AI analysis not possible. ') + meldung);
  }

  /* ---------------------------------------------------------------- PDF: A4-Report vom Server, gedruckt in einem unsichtbaren Rahmen */
  var rahmen = null;
  function pdf(body, knopf) {
    if (knopf.disabled) return;
    var meins = z;
    var hinweis = $('.js-wc-pdf-hinweis', el.ergebnis);
    knopf.disabled = true; knopf.textContent = T('PDF wird vorbereitet …', 'Preparing PDF …');
    fetch('/api/website-check/pdf', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body),
    }).then(function (res) {
      if (!res.ok) return res.json().catch(function () { return {}; }).then(function (d) { throw new Error(serverText(d.fehler) || T('Das PDF konnte nicht erstellt werden.', 'The PDF could not be created.')); });
      return res.text();
    }).then(function (text) {
      if (meins !== z) return;
      if (rahmen) { URL.revokeObjectURL(rahmen.src); rahmen.parentNode.removeChild(rahmen); }
      rahmen = document.createElement('iframe');
      rahmen.title = T('PDF-Vorschau', 'PDF preview'); rahmen.setAttribute('aria-hidden', 'true'); rahmen.tabIndex = -1;
      rahmen.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
      rahmen.onload = function () {
        var w = rahmen.contentWindow;
        var bereit = (w.document.fonts && w.document.fonts.ready) || Promise.resolve();
        Promise.race([bereit, new Promise(function (ok) { setTimeout(ok, 1500); })]).then(function () { w.focus(); w.print(); });
      };
      rahmen.src = URL.createObjectURL(new Blob([text], { type: 'text/html' }));
      document.body.appendChild(rahmen);
      hinweis.textContent = T('Druckdialog geöffnet. Dort „Als PDF sichern“ wählen.', 'Print dialog opened. Choose “Save as PDF” there.');
    }).catch(function (e) {
      hinweis.textContent = e.message || T('Das PDF konnte nicht erstellt werden.', 'The PDF could not be created.');
    }).then(function () {
      knopf.disabled = false; knopf.textContent = T('PDF herunterladen', 'Download PDF');
    });
  }

  /* ---------------------------------------------------------------- Slides: Vollbild, eine Folie pro Kategorie, nach rechts wischen */
  function slidesOeffnen(daten, ausloeser) {
    if (!window.AICE_SLIDES) return;
    var alt = document.querySelector('.sl'); if (alt) alt.parentNode.removeChild(alt);
    var box = document.createElement('div');
    box.className = 'sl';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', T('Report als Slides', 'Report as slides'));
    box.innerHTML = '<div class="sl-kopf"><p class="sl-kopf-marke">AICE <span>' + T('Slides', 'Slides') + '</span></p>' +
      '<p class="sl-zaehler" aria-live="polite"></p><button type="button" class="sl-zu" aria-label="' + T('Slides schließen', 'Close slides') + '">✕</button></div>' +
      window.AICE_SLIDES.html(daten, { sprache: SPRACHE }) +
      '<div class="sl-fuss"><button type="button" class="sl-pfeil sl-zurueck" aria-label="' + T('Vorherige Folie', 'Previous slide') + '">←</button>' +
      '<div class="sl-punkte-nav"></div><button type="button" class="sl-pfeil sl-vor" aria-label="' + T('Nächste Folie', 'Next slide') + '">→</button></div>';
    document.body.appendChild(box);
    var spur = $('.sl-spur', box), folien = Array.prototype.slice.call(box.querySelectorAll('.sl-folie'));
    var zaehler = $('.sl-zaehler', box), nav = $('.sl-punkte-nav', box), zurueck = $('.sl-zurueck', box), vor = $('.sl-vor', box);
    var aktuell = 0, ueberlauf = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    nav.innerHTML = folien.map(function (f, i) { return '<button type="button" aria-label="' + T('Folie ', 'Slide ') + (i + 1) + '"></button>'; }).join('');
    var punkte = Array.prototype.slice.call(nav.querySelectorAll('button'));
    function markiere(i) {
      aktuell = i;
      zaehler.textContent = (i + 1) + ' / ' + folien.length;
      punkte.forEach(function (p, j) { p.setAttribute('aria-current', j === i ? 'true' : 'false'); });
      zurueck.disabled = i === 0; vor.disabled = i === folien.length - 1;
      folien.forEach(function (f, j) { f.setAttribute('aria-hidden', j === i ? 'false' : 'true'); if ('inert' in f) f.inert = j !== i; });
    }
    function geh(i) {
      i = Math.max(0, Math.min(folien.length - 1, i));
      spur.scrollTo({ left: i * spur.clientWidth });
      markiere(i);
    }
    var warte = null;
    spur.addEventListener('scroll', function () {
      clearTimeout(warte);
      warte = setTimeout(function () { var i = Math.round(spur.scrollLeft / Math.max(1, spur.clientWidth)); if (i !== aktuell) markiere(i); }, 80);
    });
    punkte.forEach(function (p, i) { p.addEventListener('click', function () { geh(i); }); });
    zurueck.addEventListener('click', function () { geh(aktuell - 1); });
    vor.addEventListener('click', function () { geh(aktuell + 1); });
    function zu() {
      document.removeEventListener('keydown', taste, true);
      window.removeEventListener('resize', groesse);
      document.documentElement.style.overflow = ueberlauf;
      if (box.parentNode) box.parentNode.removeChild(box);
      if (ausloeser && ausloeser.focus) ausloeser.focus();
    }
    function taste(e) {
      if (e.key === 'Escape') { e.preventDefault(); zu(); }
      else if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); geh(aktuell + 1); }
      else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); geh(aktuell - 1); }
      else if (e.key === 'Home') { e.preventDefault(); geh(0); }
      else if (e.key === 'End') { e.preventDefault(); geh(folien.length - 1); }
      else if (e.key === 'Tab') {
        var f = Array.prototype.slice.call(box.querySelectorAll('button:not([disabled]), a[href]')).filter(function (x) { return !x.closest('[inert]'); });
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    }
    function groesse() { spur.scrollLeft = aktuell * spur.clientWidth; }
    document.addEventListener('keydown', taste, true);
    window.addEventListener('resize', groesse);
    $('.sl-zu', box).addEventListener('click', zu);
    markiere(0);
    $('.sl-zu', box).focus();
  }

  /* ---------------------------------------------------------------- Beispielreport (erfundene Daten, frei sichtbar) */
  el.beispiel.addEventListener('click', function () {
    var bsp = (EN && window.AICE_BEISPIEL_EN) || window.AICE_BEISPIEL;
    if (!bsp) return;
    if (z) z.ac.abort();
    z = neuerZustand();
    zeigeErgebnis(bsp, { echt: false });
  });

  z = neuerZustand();
})();
