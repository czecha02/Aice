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
    mail: $('.js-wc-mail'), mailTitel: $('.js-wc-mail-titel'), mailText: $('.js-wc-mail-text'), email: $('#wc-email'), mailBtn: $('.js-wc-mail-btn'),
    mailFehler: $('.js-wc-mail-fehler'), wartet: $('.js-wc-wartet'),
    abbrechen: $('.js-wc-abbrechen'), neuLauf: $('.js-wc-neu-lauf'), ergebnis: $('.js-wc-ergebnis'),
  };
  if (LOKAL) $('.js-wc-mail-vorschau').hidden = false;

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
    el.mail.hidden = false;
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
    el.mail.hidden = true; el.mail.reset(); el.email.removeAttribute('aria-invalid');
    el.mailFehler.hidden = true; el.wartet.hidden = true;
    el.email.disabled = false; el.mailBtn.disabled = false;
    el.abbrechen.hidden = false; el.neuLauf.hidden = true;
    el.ergebnis.innerHTML = '';
    el.lauUeber.textContent = T('Prüfung läuft', 'Check in progress');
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
      el.mail.hidden = true;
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

  /* Wenn die KI fertig ist: kompletten Report (dieselbe Druckfassung wie „PDF herunterladen“) als Anhang an AICE.
     Der Anhang ist eine HTML-Datei: im Browser öffnen, als PDF drucken. Fehler stören den Report nicht. */
  function reportMail(meins, daten) {
    var ziel = document.querySelector('form[data-endpoint]');
    if (LOKAL || !ziel || !meins.token || !meins.email) return;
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
      fd.append('Anhang', 'Report als HTML-Datei: im Browser öffnen und als PDF drucken.');
      fd.append('attachment', new File([html], 'AICE-Report-' + String(r.domain || 'website').replace(/[^a-z0-9.-]/gi, '_') + '.html', { type: 'text/html' }));
      return fetch(ziel.getAttribute('data-endpoint'), { method: 'POST', headers: { Accept: 'application/json' }, body: fd, keepalive: html.length < 60000 });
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

  var BEREICH_NAME = EN ? { shop: 'Shop & development', werbung: 'Advertising & SEO', ki: 'AI & automation', analytics: 'Analytics & BI', gestaltung: 'Design & content' }
    : { shop: 'Shop & Entwicklung', werbung: 'Werbung & SEO', ki: 'KI & Automatisierung', analytics: 'Analytics & BI', gestaltung: 'Gestaltung & Inhalte' };
  var BEWERTUNG = EN ? { gut: 'Good', ausbaufaehig: 'Could be better', fehlt: 'Missing', unklar: 'Not recognisable' }
    : { gut: 'Gut', ausbaufaehig: 'Ausbaufähig', fehlt: 'Fehlt', unklar: 'Nicht erkennbar' };
  var WIRKUNG = EN ? { hoch: 'High impact', mittel: 'Medium impact', niedrig: 'Smaller impact' }
    : { hoch: 'Hohe Wirkung', mittel: 'Mittlere Wirkung', niedrig: 'Kleinere Wirkung' };
  function wirkung(w) { return '<span class="wc-wirkung wc-wirkung-' + esc(w) + '">' + esc(WIRKUNG[w] || w) + '</span>'; }
  function bewertung(b) { return '<span class="wc-bew wc-bew-' + esc(b) + '">' + esc(BEWERTUNG[b] || b) + '</span>'; }
  function vergleichZelle(s) {
    if (s === 'fehler') return '<span class="wc-st wc-st-nicht_geprueft"><span class="wc-st-sym" aria-hidden="true">–</span>' + T('Nicht prüfbar', 'Not checkable') + '</span>';
    return einfachStatus(s);
  }
  function kapitel(nr, id, titel, inhalt, zusatz) {
    return '<section class="wc-block wc-kap" aria-labelledby="' + id + '"><p class="wc-kap-nr">' + nr + '</p><h3 id="' + id + '">' + esc(titel) + '</h3>' + (zusatz ? '<p class="wc-erklaerung">' + zusatz + '</p>' : '') + inhalt + '</section>';
  }
  function punkteLeiste(k) {
    return '<span class="wc-leiste" aria-hidden="true">' + (k.punkte || []).map(function (p) { return '<i class="wc-leiste-' + esc(p.bewertung) + '"></i>'; }).join('') + '</span>';
  }

  function kopfHtml(r, ki, beispiel) {
    var teil = r.status === 'teilreport', sy = ki && ki.synthese;
    var marke = !ki ? '' : (ki.beispiel || beispiel ? T('Beispiel · erfundene Daten', 'Example · invented data') : (ki.testdaten ? T('Lokale Testdaten · keine echte KI-Analyse', 'Local test data · not a real AI analysis') : T('Erstellt mit KI (', 'Created with AI (') + (ki.anbieter || 'Claude') + T(') und Websuche · Einschätzung, bitte prüfen', ') and web search · an assessment, please check')));
    return (beispiel ? '<p class="wc-demo"><span aria-hidden="true">◆</span> ' + T('Beispielreport / kein Live-Check. Erfundene Beispieldaten.', 'Sample report / not a live check. Invented sample data.') + '</p>' : '') +
      '<header class="wc-kopf">' +
        '<p class="wc-ueber">' + T('AICE Website-Report', 'AICE website report') + (teil ? ' · <span class="wc-teil">' + T('Teilreport', 'Partial report') + '</span>' : '') + '</p>' +
        '<h2 class="wc-ergebnis-domain" tabindex="-1">' + esc(r.domain || r.eingabe) + '</h2>' +
        (marke ? '<p class="wc-ki-marke">' + esc(marke) + '</p>' : '') +
        '<dl class="wc-eckdaten">' +
          '<div><dt>' + T('Erstellt am', 'Created on') + '</dt><dd>' + zeitText(r.erstellt) + '</dd></div>' +
          '<div><dt>' + T('Geprüfte Adresse', 'Address checked') + '</dt><dd class="wc-url">' + esc(r.final_url || '–') + '</dd></div>' +
          '<div><dt>' + T('Grundlage', 'Based on') + '</dt><dd>' + (ki ? T('Technischer Check der Seite, Recherche im Web, Kundenfragen-Test, Wettbewerbsvergleich', 'Technical check of the page, web research, customer question test, competitor comparison') : T('Technischer Check dieser einen Seite', 'Technical check of this one page')) + '</dd></div>' +
        '</dl>' +
        (sy && sy.titel ? '<p class="wc-ki-titel">' + esc(sy.titel) + '</p><p class="wc-ki-kurz">' + esc(sy.kurzbefund) + '</p>'
          : '<div class="wc-kurz"><p class="wc-kurz-titel">' + T('Kurzbefund', 'Summary') + '</p><p>' + esc(r.kurzbefund) + '</p></div>') +
        '<div class="wc-knoepfe">' +
          '<button type="button" class="wc-btn js-wc-pdf">' + T('Report als PDF', 'Report as PDF') + '</button>' +
          '<button type="button" class="wc-btn wc-btn-zweit js-wc-neu">' + T('Andere Seite prüfen', 'Check another page') + '</button>' +
        '</div>' +
        '<p class="wc-hinweis js-wc-pdf-hinweis">' + T('Öffnet den Druckdialog. Dort „Als PDF sichern“ wählen.', 'Opens the print dialog. Choose “Save as PDF” there.') + '</p>' +
      '</header>';
  }

  function methodeHtml(r, ki) {
    return '<section class="wc-block wc-grenzen" aria-labelledby="wc-methode">' +
      '<h3 id="wc-methode">' + T('So ist dieser Report entstanden', 'How this report was created') + '</h3>' +
      (ki ? '<p>' + T('Eine KI hat dein Angebot und deine Wettbewerber im Web recherchiert, typische Kundenfragen an eine KI mit Websuche gestellt und alles entlang derselben festen Prüfpunkte in fünf Bereichen bewertet. Die Bewertungen sind Einschätzungen und keine Garantie. Bitte prüfe sie, bevor du danach handelst.', 'An AI researched your offer and your competitors on the web, asked typical customer questions to an AI with web search and rated everything along the same fixed checkpoints in five areas. The ratings are assessments and not a guarantee. Please check them before you act on them.') + '</p>' : '') +
      '<p><b>' + T('Technischer Check', 'Technical check') + ':</b> ' + esc(r.methode) + '</p>' +
      '<ul>' + (r.nicht_gemessen || []).map(function (n) { return '<li><b>' + esc(n.titel) + ':</b> ' + esc(n.grund) + '</li>'; }).join('') + '</ul>' +
      (ki && (ki.quellen || []).length ? '<details class="wc-ki-quellen"><summary>' + T('Quellen der Recherche', 'Research sources') + ' (' + ki.quellen.length + ')<span class="wc-pfeil" aria-hidden="true"></span></summary><ul>' +
        ki.quellen.map(function (q) { return /^https?:\/\//.test(q.url) ? '<li><a href="' + esc(q.url) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(q.titel) + '</a></li>' : ''; }).join('') + '</ul></details>' : '') +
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

  /* Der ganze Bericht mit KI-Analyse */
  function berichtHtml(r, ki) {
    var sy = ki.synthese || {}, p = ki.profil || {}, sb = ki.sichtbarkeit || { fragen: [] }, v = ki.vergleich || { spalten: [], zeilen: [] };
    var kats = sy.kategorien || [];
    var befundNach = {};
    (r.kategorien || []).forEach(function (k) { (k.befunde || []).forEach(function (b) { befundNach[b.id] = b; }); });
    var n = 0; function nr() { n++; return (n < 10 ? '0' : '') + n; }

    var uebersicht = '<ol class="wc-uebersicht">' + kats.map(function (k) {
        return '<li><a href="#wc-ber-' + esc(k.id) + '" class="js-wc-sprung" data-ziel="' + esc(k.id) + '"><span class="wc-ueb-name">' + esc(k.titel || BEREICH_NAME[k.id]) + '</span>' + punkteLeiste(k) +
          '<span class="wc-ueb-zahl">' + (k.bewertet ? '<b>' + esc(k.gut) + '</b>' + T(' von ', ' of ') + esc(k.bewertet) + T(' gut', ' good') : T('Nicht bewertbar', 'Cannot be rated')) + '</span></a></li>';
      }).join('') + '</ol>' +
      '<p class="wc-legende"><i class="wc-leiste-gut"></i>' + BEWERTUNG.gut + ' <i class="wc-leiste-ausbaufaehig"></i>' + BEWERTUNG.ausbaufaehig + ' <i class="wc-leiste-fehlt"></i>' + BEWERTUNG.fehlt + ' <i class="wc-leiste-unklar"></i>' + BEWERTUNG.unklar + '</p>' +
      '<div class="wc-ki-zwei"><div><h4>' + T('Das läuft gut', 'What works well') + '</h4><ul class="wc-ki-liste wc-plus">' + (sy.staerken || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
        '<div><h4>' + T('Das bremst dich', 'What holds you back') + '</h4><ul class="wc-ki-liste wc-minus">' + (sy.bremsen || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div></div>';

    var geschaeft = '<dl class="wc-ki-profil">' +
        [[T('Unternehmen', 'Company'), p.firma], [T('Was du anbietest', 'What you offer'), p.kurzbeschreibung], [T('Zielgruppe', 'Target group'), p.zielgruppe], [T('Geschäftsmodell', 'Business model'), p.geschaeftsmodell],
         [T('Preisniveau', 'Price level'), p.preisniveau], [T('Was dich abhebt', 'What sets you apart'), p.usp]].filter(function (x) { return x[1]; })
          .map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
      ((p.angebot || []).length ? '<ul class="wc-ki-angebot">' + p.angebot.map(function (a) {
        return '<li><b>' + esc(a.name) + '</b>' + (a.preis ? ' <span class="wc-ki-preis">' + esc(a.preis) + '</span>' : '') + (a.beschreibung ? '<br>' + esc(a.beschreibung) : '') + '</li>';
      }).join('') + '</ul>' : '');

    var bereiche = kats.map(function (k, i) {
      return '<details class="wc-ki-bereich" id="wc-ber-' + esc(k.id) + '"' + (i === 0 ? ' open' : '') + '><summary><span class="wc-ki-nr">' + (i + 1) + '</span><span class="wc-ki-bereich-titel">' + esc(k.titel || BEREICH_NAME[k.id]) + '</span>' +
          '<span class="wc-ki-anzahl">' + (k.bewertet ? esc(k.gut) + T(' von ', ' of ') + esc(k.bewertet) + T(' gut', ' good') : '') + '</span><span class="wc-pfeil" aria-hidden="true"></span></summary>' +
        '<div class="wc-ki-bereich-inhalt"><p class="wc-ki-stand">' + esc(k.stand) + '</p>' +
          '<ol class="wc-punkte">' + (k.punkte || []).map(function (pt) {
            var technik = (pt.technik || []).map(function (id) { return befundNach[id]; }).filter(Boolean);
            return '<li class="wc-punkt"><div class="wc-punkt-kopf"><b>' + esc(pt.titel) + '</b>' + bewertung(pt.bewertung) + '</div>' +
              (pt.befund ? '<p>' + esc(pt.befund) + '</p>' : '') +
              (pt.verbesserung ? '<p class="wc-besser"><span>' + T('So wird es besser', 'How to improve it') + '</span>' + esc(pt.verbesserung) + '</p>' : '') +
              (technik.length ? '<p class="wc-ki-zwischen">' + T('Technisch geprüft', 'Technically checked') + '</p><ul class="wc-befunde">' + technik.map(befundHtml).join('') + '</ul>' : '') +
            '</li>';
          }).join('') + '</ol>' +
          ((k.ausbau || []).length ? '<p class="wc-ki-zwischen">' + T('Was du ausbauen kannst', 'What you can build on') + '</p><ul class="wc-ki-ausbau">' + k.ausbau.map(function (a) {
            return '<li><div class="wc-ki-ausbau-kopf"><b>' + esc(a.titel) + '</b>' + wirkung(a.wirkung) + '</div><dl class="wc-ki-raster"><div><dt>' + T('Warum', 'Why') + '</dt><dd>' + esc(a.warum) + '</dd></div><div><dt>' + T('Erster Schritt', 'First step') + '</dt><dd>' + esc(a.erster_schritt) + '</dd></div></dl></li>';
          }).join('') + '</ul>' : '') +
        '</div></details>';
    }).join('');

    var fragen = '<ul class="wc-ki-fragen">' + (sb.fragen || []).map(function (f) {
        var badge = f.genannt === null ? '<span class="wc-st wc-st-nicht_geprueft"><span class="wc-st-sym" aria-hidden="true">–</span>' + T('Nicht getestet', 'Not tested') + '</span>'
          : f.genannt ? '<span class="wc-st wc-st-ok"><span class="wc-st-sym" aria-hidden="true">✓</span>' + T('Genannt', 'Mentioned') + (f.platz ? T(' · Platz ', ' · Rank ') + esc(f.platz) : '') + '</span>'
          : '<span class="wc-st wc-st-fehlt"><span class="wc-st-sym" aria-hidden="true">✕</span>' + T('Nicht genannt', 'Not mentioned') + '</span>';
        return '<li><div class="wc-ki-frage-kopf"><span>' + T('„', '“') + esc(f.frage) + T('“', '”') + '</span>' + badge + '</div>' +
          ((f.stattdessen || []).length ? '<p class="wc-ki-statt">' + (f.genannt ? T('Außerdem genannt: ', 'Also mentioned: ') : T('Stattdessen genannt: ', 'Mentioned instead: ')) + f.stattdessen.map(function (e) { return esc(e.name); }).join(', ') + '</p>' : '') +
          (f.antwort ? '<details class="wc-antwort"><summary>' + T('Die genaue Antwort der KI', 'The exact AI answer') + '</summary><p>' + esc(f.antwort) + '</p></details>' : '') + '</li>';
      }).join('') + '</ul>';

    var wettbewerb = (sy.wettbewerb && sy.wettbewerb.einordnung ? '<p>' + esc(sy.wettbewerb.einordnung) + '</p>' : '') +
      (v.spalten.length > 1 ? '<div class="wc-tabelle-rahmen" tabindex="0" role="region" aria-label="' + T('Vergleich mit Wettbewerbern', 'Comparison with competitors') + '"><table class="wc-vergleich"><thead><tr><th scope="col">' + T('Prüfpunkt', 'Checkpoint') + '</th>' +
          v.spalten.map(function (s) { return '<th scope="col"' + (s.eigen ? ' class="wc-eigen"' : '') + '>' + esc(s.eigen ? T('Du', 'You') : s.name) + '<span class="wc-dom">' + esc(s.domain) + '</span></th>'; }).join('') +
        '</tr></thead><tbody>' + v.zeilen.map(function (z) {
          return '<tr><th scope="row">' + esc((LAIEN[z.id] || [z.titel])[0]) + '</th>' + z.werte.map(function (w, i) { return '<td' + (v.spalten[i].eigen ? ' class="wc-eigen"' : '') + '>' + vergleichZelle(w) + '</td>'; }).join('') + '</tr>';
        }).join('') + '<tr class="wc-summe"><th scope="row">' + T('Passt', 'Fine') + '</th>' + v.spalten.map(function (s) {
          return '<td' + (s.eigen ? ' class="wc-eigen"' : '') + '>' + (s.status === 'fehler' ? '–' : '<b>' + esc(s.erfuellt) + '</b>' + T(' von ', ' of ') + esc(s.gezaehlt)) + '</td>';
        }).join('') + '</tr></tbody></table></div>' : '') +
      ((sy.wettbewerb && sy.wettbewerb.punkte || []).length ? '<ul class="wc-ki-liste">' + sy.wettbewerb.punkte.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '');

    var strategie = (sy.geschaeftsmodell && sy.geschaeftsmodell.einordnung ? '<p>' + esc(sy.geschaeftsmodell.einordnung) + '</p>' : '') +
      ((sy.geschaeftsmodell && sy.geschaeftsmodell.hebel || []).length ? '<ul class="wc-ki-liste">' + sy.geschaeftsmodell.hebel.map(function (h) { return '<li><b>' + esc(h.titel) + ':</b> ' + esc(h.text) + '</li>'; }).join('') + '</ul>' : '') +
      '<ol class="wc-ki-strategien">' + (sy.strategien || []).map(function (s, i) {
        return '<li class="wc-ki-strategie"><span class="wc-ki-strategie-nr" aria-hidden="true">' + (i < 9 ? '0' : '') + (i + 1) + '</span><div><p class="wc-ki-strategie-titel">' + esc(s.titel) + '</p><p class="wc-ki-strategie-idee">' + esc(s.idee) + '</p>' +
          '<dl class="wc-ki-raster"><div><dt>' + T('Warum', 'Why') + '</dt><dd>' + esc(s.warum) + '</dd></div><div><dt>' + T('Erster Schritt', 'First step') + '</dt><dd>' + esc(s.erster_schritt) + '</dd></div></dl></div></li>';
      }).join('') + '</ol>';

    var schritte = '<ol class="wc-ki-schritte-liste">' + (sy.naechste_schritte || []).map(function (s) {
        return '<li><div class="wc-ki-ausbau-kopf"><b>' + esc(s.titel) + '</b>' + wirkung(s.wirkung) + '</div><p class="wc-prio-bereich">' + esc(BEREICH_NAME[s.bereich] || '') + '</p><p>' + esc(s.text) + '</p></li>';
      }).join('') + '</ol>';

    return kapitel(nr(), 'wc-k-ueberblick', T('Überblick', 'Overview'), uebersicht, T('Jeder Bereich wird an denselben festen Prüfpunkten gemessen. Klick auf einen Bereich, um zu den Details zu springen.', 'Every area is measured against the same fixed checkpoints. Click an area to jump to the details.')) +
      kapitel(nr(), 'wc-k-geschaeft', T('Dein Geschäft auf einen Blick', 'Your business at a glance'), geschaeft) +
      kapitel(nr(), 'wc-k-bereiche', T('Deine 5 Bereiche im Detail', 'Your 5 areas in detail'), bereiche, T('Pro Prüfpunkt: was wir gesehen haben, wie es besser wird und, wo vorhanden, die technischen Messungen in einfachen Worten.', 'For each checkpoint: what we saw, how it can get better and, where available, the technical measurements in plain words.')) +
      kapitel(nr(), 'wc-k-fragen', T('Was KI-Assistenten deinen Kunden antworten', 'What AI assistants tell your customers'), fragen,
        EN ? 'We asked an AI with web search ' + esc(sb.getestet) + ' typical customer questions without mentioning your site. You were mentioned in <b>' + esc(sb.genannt) + ' of ' + esc(sb.getestet) + '</b> answers. Counted in code, not estimated.'
          : 'Wir haben ' + esc(sb.getestet) + ' typische Kundenfragen an eine KI mit Websuche gestellt, ohne deine Seite zu erwähnen. Genannt wurdest du in <b>' + esc(sb.genannt) + ' von ' + esc(sb.getestet) + '</b> Antworten. Gezählt wird im Code, nicht geschätzt.') +
      kapitel(nr(), 'wc-k-wettbewerb', T('Du im Vergleich', 'How you compare'), wettbewerb) +
      kapitel(nr(), 'wc-k-strategie', T('Geschäftsmodell und neue Strategien', 'Business model and new strategies'), strategie) +
      kapitel(nr(), 'wc-k-schritte', T('Deine nächsten Schritte', 'Your next steps'), schritte);
  }

  function zeigeErgebnis(daten, opt) {
    opt = opt || {};
    var r = daten.checks[0].report;
    var beispiel = !!(daten.beispiel || r.art === 'beispiel');
    z.daten = daten;
    var html;
    if (daten.ki) html = kopfHtml(r, daten.ki, beispiel) + berichtHtml(r, daten.ki) + methodeHtml(r, daten.ki);
    else if (opt.echt) html = kopfHtml(r, null, beispiel).replace('<div class="wc-knoepfe">', '<div class="wc-knoepfe" hidden>').replace('<p class="wc-hinweis js-wc-pdf-hinweis">', '<p class="wc-hinweis js-wc-pdf-hinweis" hidden>') + '<section class="wc-block js-wc-ki" aria-live="polite"></section>';
    else html = kopfHtml(r, null, beispiel) + (opt.hinweis ? '<section class="wc-block js-wc-ki">' + opt.hinweis + '</section>' : '') + technikHtml(r) + methodeHtml(r, null);
    el.ergebnis.innerHTML = html;
    zeige('ergebnis');
    $('.js-wc-neu', el.ergebnis).addEventListener('click', neu);
    $('.js-wc-pdf', el.ergebnis).addEventListener('click', function () { pdf(beispiel ? { beispiel: true, sprache: SPRACHE } : { token: z.token, email: z.email, sprache: SPRACHE }, this); });
    Array.prototype.forEach.call(el.ergebnis.querySelectorAll('.js-wc-sprung'), function (a) {
      a.addEventListener('click', function () { var d = document.getElementById('wc-ber-' + a.getAttribute('data-ziel')); if (d) d.open = true; });
    });
    if (opt.echt) el.wartet.hidden = true;
    if (!opt.still) fokus($('.wc-ergebnis-domain', el.ergebnis));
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

  function kiLaufHtml(fertig, aktiv) {
    return '<div class="wc-ki-lauf"><p class="wc-ueber">' + T('Dein Report wird erstellt', 'Your report is being created') + '</p>' +
      '<h3>' + T('Wir gehen dein Geschäft Punkt für Punkt durch', 'We go through your business point by point') + '</h3>' +
      '<p class="wc-erklaerung">' + T('Das dauert meist 3 bis 5 Minuten. Du kannst die Seite offen lassen und nebenbei weiterarbeiten.', 'This usually takes 3 to 5 minutes. You can leave the page open and keep working in the meantime.') + '</p>' +
      '<ol class="wc-ki-schritte">' + KI_SCHRITTE.map(function (s) {
        var st = fertig[s.id] ? 'fertig' : (aktiv === s.id ? 'aktiv' : 'offen');
        var sym = st === 'fertig' ? '✓' : (st === 'aktiv' ? '●' : '○');
        var txt = st === 'fertig' ? T('Erledigt', 'Done') : (st === 'aktiv' ? T('Läuft', 'Running') : T('Wartet', 'Waiting'));
        return '<li class="wc-ki-' + st + '"><span class="wc-ki-sym" aria-hidden="true">' + sym + '</span><span>' + esc(s.name) + '</span><span class="wc-ki-st">' + txt + '</span></li>';
      }).join('') + '</ol></div>';
  }

  function starteKi() {
    var meins = z;
    var platz = $('.js-wc-ki', el.ergebnis);
    if (!platz || !meins.token || !meins.email) return;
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
