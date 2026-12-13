/* AICE Website-Check: Start, echte Meilensteine, E-Mail-Freigabe, Ergebnis und PDF.
   - Der Fortschritt folgt nur Meilensteinen, die der Server meldet (kein Timer, kein künstlicher Anstieg).
   - Das E-Mail-Feld erscheint nach dem Meilenstein „Seite abgerufen“ (50 %) oder spätestens mit dem fertigen Report.
   - Report-Daten und PDF gibt es erst, wenn eine gültige E-Mail bestätigt UND der Report fertig ist.
     Vorher hält der Browser nur einen verschlüsselten Snapshot, den nur der Server öffnen kann.
   - E-Mail und Token bleiben nur im Arbeitsspeicher dieser Seite; nichts in URL, Storage oder Logs. */
(function () {
  'use strict';
  var wurzel = document.getElementById('check');
  if (!wurzel || !window.fetch) return;
  function $(s, w) { return (w || wurzel).querySelector(s); }
  function $$(s, w) { return Array.prototype.slice.call((w || wurzel).querySelectorAll(s)); }

  var LOKAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var MAIL_OK = /^[^\s@<>()[\]\\,;:"]{1,64}@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i;
  var SCHRITTE = [
    { id: 'adresse', name: 'Adresse prüfen', fertig: 'Adresse geprüft' },
    { id: 'abruf', name: 'Seite abrufen', fertig: 'Seite abgerufen' },
    { id: 'auswertung', name: 'Signale auswerten', fertig: 'Signale ausgewertet' },
    { id: 'fertig', name: 'Report fertig', fertig: 'Report fertig' },
  ];
  var STATUS = {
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
      return new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' }).format(d);
    } catch (e) { return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC'; }
  }
  function statusHtml(s) {
    var t = STATUS[s] || ['·', s || 'Unbekannt'];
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
    el.balken.setAttribute('aria-valuetext', p + ' Prozent');
    el.prozent.textContent = p + ' %';
    var erster = -1;
    SCHRITTE.forEach(function (s, i) { if (erster < 0 && !z.erreicht[s.id]) erster = i; });
    $$('.wc-schritte li', el.lauf).forEach(function (li, i) {
      var zustand = z.erreicht[SCHRITTE[i].id] ? 'erledigt' : (i === erster ? (z.fehler ? 'fehler' : 'aktiv') : 'offen');
      li.className = zustand === 'offen' ? '' : 'ist-' + zustand;
      li.querySelector('.wc-schritt-zustand').textContent = { erledigt: 'erledigt', aktiv: 'läuft', fehler: 'fehlgeschlagen', offen: 'ausstehend' }[zustand];
    });
    if (erster < 0) el.phase.textContent = z.status === 'teilreport' ? 'Teilreport fertig' : 'Report fertig';
    else el.phase.textContent = SCHRITTE[erster].name + (z.fehler ? ' fehlgeschlagen' : ' läuft');
  }

  function zeigeMailfeld() {
    if (!el.mail.hidden || z.fehler) return;
    el.mail.hidden = false;
    aktualisiereMailText();
  }
  function aktualisiereMailText() {
    if (z.token) {
      el.mailTitel.textContent = z.status === 'teilreport' ? 'Dein Teilreport ist fertig' : 'Dein Check ist fertig';
      el.mailText.textContent = 'Gib deine E-Mail-Adresse ein, um den Report und das PDF freizuschalten. Der Report öffnet sich hier, wir verschicken nichts.';
    } else {
      el.mailTitel.textContent = 'Dein Report ist gleich da';
      el.mailText.textContent = 'Mit deiner E-Mail-Adresse schaltest du den vollständigen Report und das PDF frei. Der Report öffnet sich hier, wir verschicken nichts.';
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
    el.lauUeber.textContent = 'Prüfung läuft';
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
    if (!eingabe) return urlFehler('Bitte gib die Adresse deiner Website ein, zum Beispiel dein-shop.de.');
    if (/\s/.test(eingabe) || eingabe.indexOf('.') < 0) return urlFehler('Das sieht nicht wie eine Web-Adresse aus. Beispiel: dein-shop.de');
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
    sage('Prüfung gestartet für ' + domainAus(eingabe) + '.');

    fetch('/api/website-check', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: eingabe }), signal: meins.ac.signal, credentials: 'same-origin',
    }).then(function (res) {
      if (!res.ok) {
        return res.json().catch(function () { return {}; }).then(function (d) {
          ereignis(meins, { e: 'fehler', meldung: d.fehler || 'Die Prüfung konnte nicht starten.', naechster: res.status === 429 ? 'In ein paar Minuten erneut versuchen.' : 'Die Prüfung neu starten.' });
        });
      }
      return lese(res, meins);
    }).catch(function () {
      if (meins.ac.signal.aborted || meins !== z) return;
      ereignis(meins, { e: 'fehler', meldung: 'Die Verbindung zur Prüfung ist abgebrochen.', naechster: 'Die Prüfung neu starten.' });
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
          if (!meins.token && !meins.fehler) ereignis(meins, { e: 'fehler', meldung: 'Die Prüfung wurde ohne Ergebnis beendet.', naechster: 'Die Prüfung neu starten.' });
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
      sage(s.fertig + '. ' + el.prozent.textContent.replace(' %', ' Prozent') + '.');
      if (ev.id === 'abruf') { zeigeMailfeld(); sage('Seite abgerufen, 50 Prozent. Du kannst jetzt deine E-Mail-Adresse eingeben.'); }
    } else if (ev.e === 'fertig' && typeof ev.token === 'string') {
      SCHRITTE.forEach(function (x) { z.erreicht[x.id] = true; });
      z.token = ev.token; z.status = ev.status;
      setzeFortschritt();
      el.lauUeber.textContent = ev.status === 'teilreport' ? 'Teilreport fertig' : 'Prüfung abgeschlossen';
      el.abbrechen.hidden = true; el.neuLauf.hidden = false;
      zeigeMailfeld();
      aktualisiereMailText();
      if (z.email) { freischalten(z.email); }
      else { sage((ev.status === 'teilreport' ? 'Dein Teilreport ist fertig.' : 'Dein Check ist fertig.') + ' Gib deine E-Mail-Adresse ein, um den Report freizuschalten.'); fokus(el.mailTitel); }
    } else if (ev.e === 'fehler') {
      z.fehler = true;
      setzeFortschritt();
      el.lauUeber.textContent = 'Prüfung nicht möglich';
      el.mail.hidden = true;
      $('.js-wc-fehler-meldung').textContent = ev.meldung || 'Die Prüfung ist fehlgeschlagen.';
      $('.js-wc-fehler-detail').textContent = ev.detail || '';
      $('.js-wc-fehler-detail').hidden = !ev.detail;
      $('.js-wc-fehler-naechster').textContent = ev.naechster || 'Die Prüfung neu starten.';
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
    if (!adr) return mailFehler('Bitte gib deine E-Mail-Adresse ein.');
    if (!MAIL_OK.test(adr)) return mailFehler('Bitte gib eine gültige E-Mail-Adresse ein, zum Beispiel name@firma.de.');
    el.mailFehler.hidden = true; el.email.removeAttribute('aria-invalid');
    el.email.setAttribute('aria-describedby', 'wc-mail-hinweis');
    z.email = adr;
    if (!z.token) {
      el.wartet.hidden = false;
      el.email.disabled = true; el.mailBtn.disabled = true;
      sage('Danke. Dein Check läuft noch. Der Report öffnet sich, sobald er fertig ist.');
      return;
    }
    freischalten(adr);
  });

  function freischalten(adr) {
    var meins = z;
    meins.freigabeLaeuft = true;
    el.email.disabled = true; el.mailBtn.disabled = true;
    el.mailBtn.textContent = 'Wird freigeschaltet …';
    fetch('/api/website-check/freischalten', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin',
      body: JSON.stringify({ token: meins.token, email: adr }),
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (d) { return { ok: res.ok, d: d }; });
    }).then(function (a) {
      if (meins !== z) return;
      meins.freigabeLaeuft = false;
      el.mailBtn.textContent = 'Report freischalten';
      if (!a.ok || !a.d || !a.d.checks) {
        meins.email = null;
        el.wartet.hidden = true;
        el.email.disabled = false; el.mailBtn.disabled = false;
        mailFehler((a.d && a.d.fehler) || 'Der Report konnte nicht freigeschaltet werden. Bitte erneut versuchen.');
        return;
      }
      zeigeErgebnis(a.d, { echt: true });
    }).catch(function () {
      if (meins !== z) return;
      meins.freigabeLaeuft = false; meins.email = null;
      el.mailBtn.textContent = 'Report freischalten';
      el.wartet.hidden = true; el.email.disabled = false; el.mailBtn.disabled = false;
      mailFehler('Keine Verbindung. Bitte erneut versuchen.');
    });
  }

  /* ---------------------------------------------------------------- Abbruch und Neustart */
  el.abbrechen.addEventListener('click', function () {
    if (!z) return;
    z.ac.abort();
    z = neuerZustand(); // alter Lauf ist damit wertlos, auch wenn noch Antworten eintreffen
    el.startBtn.disabled = false;
    zeige('start');
    sage('Prüfung abgebrochen.');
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

  /* ---------------------------------------------------------------- Ergebnis */
  function befundHtml(b) {
    return '<li class="wc-befund"><details>' +
      '<summary><span class="wc-befund-titel">' + esc(b.titel) + '</span>' + statusHtml(b.status) + '<span class="wc-pfeil" aria-hidden="true"></span></summary>' +
      '<div class="wc-befund-inhalt">' +
        '<p>' + esc(b.beobachtung) + '</p>' +
        '<dl class="wc-beleg">' +
          '<div><dt>Messwert</dt><dd>' + esc(b.beleg || 'Nicht gemessen') + '</dd></div>' +
          '<div><dt>Fundstelle und Methode</dt><dd>' + esc(b.quelle || '–') + '</dd></div>' +
          (b.grund ? '<div><dt>Warum es zählt</dt><dd>' + esc(b.grund) + '</dd></div>' : '') +
          (b.status !== 'ok' && b.naechster_schritt ? '<div><dt>Nächster Schritt</dt><dd>' + esc(b.naechster_schritt) + '</dd></div>' : '') +
        '</dl></div></details></li>';
  }

  function zeigeErgebnis(daten, opt) {
    var r = daten.checks[0].report;
    var beispiel = !!(daten.beispiel || r.art === 'beispiel');
    var teil = r.status === 'teilreport';
    var kats = r.kategorien || [];
    var prios = r.prioritaeten || [];
    var html =
      (beispiel ? '<p class="wc-demo"><span aria-hidden="true">◆</span> Beispielreport / kein Live-Check. Erfundene Beispieldaten.</p>' : '') +
      '<header class="wc-kopf">' +
        '<p class="wc-ueber">Website-Check' + (teil ? ' · <span class="wc-teil">Teilreport</span>' : '') + '</p>' +
        '<h2 class="wc-ergebnis-domain" tabindex="-1">' + esc(r.domain || r.eingabe) + '</h2>' +
        '<dl class="wc-eckdaten">' +
          '<div><dt>Geprüft am</dt><dd>' + zeitText(r.erstellt) + '</dd></div>' +
          '<div><dt>Geprüfte Endadresse</dt><dd class="wc-url">' + esc(r.final_url || '–') + '</dd></div>' +
          '<div><dt>Umfang</dt><dd>' + (teil ? 'Teilreport: nicht alle Punkte konnten geprüft werden' : 'Diese eine Seite und ihre robots.txt') + '</dd></div>' +
        '</dl>' +
        '<div class="wc-kurz"><p class="wc-kurz-titel">Kurzbefund</p><p>' + esc(r.kurzbefund) + '</p></div>' +
        '<div class="wc-knoepfe">' +
          '<button type="button" class="wc-btn js-wc-pdf">PDF herunterladen</button>' +
          '<button type="button" class="wc-btn wc-btn-zweit js-wc-neu">Andere Seite prüfen</button>' +
        '</div>' +
        '<p class="wc-hinweis js-wc-pdf-hinweis">Öffnet den Druckdialog. Dort „Als PDF sichern“ wählen.</p>' +
      '</header>' +
      '<section class="wc-block" aria-labelledby="wc-prios">' +
        '<h3 id="wc-prios">Wichtigste Maßnahmen</h3>' +
        (prios.length ? '<ol class="wc-prios">' + prios.map(function (p) {
          return '<li><div class="wc-prio-kopf"><span class="wc-prio-titel">' + esc(p.titel) + '</span>' + statusHtml(p.status) + '</div>' +
            '<p class="wc-prio-bereich">' + esc(p.kategorie) + '</p>' +
            '<p><b>Warum:</b> ' + esc(p.grund) + '</p><p><b>Nächster Schritt:</b> ' + esc(p.naechster_schritt) + '</p></li>';
        }).join('') + '</ol>' : '<p>Keine der geprüften Grundlagen fehlt. Aus diesem Check ergibt sich keine belegte Maßnahme.</p>') +
      '</section>' +
      '<section class="wc-block" aria-labelledby="wc-bereiche">' +
        '<h3 id="wc-bereiche">Prüfbereiche</h3>' +
        '<p class="wc-erklaerung">Gezählt werden „Erfüllt“, „Fehlt“ und „Hinweis“. „Nicht geprüft“ zählt nicht mit und ist kein Fehler. Belege per Klick.</p>' +
        kats.map(function (k) {
          return '<div class="wc-bereich"><div class="wc-bereich-kopf"><h4>' + esc(k.titel) + '</h4><p>' +
            (k.geprueft ? '<b>' + esc(k.erfuellt) + '</b> von ' + esc(k.geprueft) + ' erfüllt' : 'Nicht gemessen') + '</p></div>' +
            '<ul class="wc-befunde">' + (k.befunde || []).map(befundHtml).join('') + '</ul></div>';
        }).join('') +
      '</section>' +
      '<section class="wc-block wc-grenzen" aria-labelledby="wc-methode">' +
        '<h3 id="wc-methode">Methode und Grenzen</h3>' +
        '<p>' + esc(r.methode) + '</p>' +
        '<ul>' + (r.nicht_gemessen || []).map(function (n) { return '<li><b>' + esc(n.titel) + ':</b> ' + esc(n.grund) + '</li>'; }).join('') + '</ul>' +
      '</section>';
    el.ergebnis.innerHTML = html;
    zeige('ergebnis');
    $('.js-wc-neu', el.ergebnis).addEventListener('click', neu);
    $('.js-wc-pdf', el.ergebnis).addEventListener('click', function () { pdf(beispiel ? { beispiel: true } : { token: z.token, email: z.email }, this); });
    fokus($('.wc-ergebnis-domain', el.ergebnis));
    sage((beispiel ? 'Beispielreport geöffnet. ' : 'Report freigeschaltet. ') + (r.kurzbefund || ''));
    if (opt && opt.echt) { el.wartet.hidden = true; }
  }

  /* ---------------------------------------------------------------- PDF: A4-Report vom Server, gedruckt in einem unsichtbaren Rahmen */
  var rahmen = null;
  function pdf(body, knopf) {
    if (knopf.disabled) return;
    var meins = z;
    var hinweis = $('.js-wc-pdf-hinweis', el.ergebnis);
    knopf.disabled = true; knopf.textContent = 'PDF wird vorbereitet …';
    fetch('/api/website-check/pdf', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body),
    }).then(function (res) {
      if (!res.ok) return res.json().catch(function () { return {}; }).then(function (d) { throw new Error(d.fehler || 'Das PDF konnte nicht erstellt werden.'); });
      return res.text();
    }).then(function (text) {
      if (meins !== z) return;
      if (rahmen) { URL.revokeObjectURL(rahmen.src); rahmen.parentNode.removeChild(rahmen); }
      rahmen = document.createElement('iframe');
      rahmen.title = 'PDF-Vorschau'; rahmen.setAttribute('aria-hidden', 'true'); rahmen.tabIndex = -1;
      rahmen.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
      rahmen.onload = function () {
        var w = rahmen.contentWindow;
        var bereit = (w.document.fonts && w.document.fonts.ready) || Promise.resolve();
        Promise.race([bereit, new Promise(function (ok) { setTimeout(ok, 1500); })]).then(function () { w.focus(); w.print(); });
      };
      rahmen.src = URL.createObjectURL(new Blob([text], { type: 'text/html' }));
      document.body.appendChild(rahmen);
      hinweis.textContent = 'Druckdialog geöffnet. Dort „Als PDF sichern“ wählen.';
    }).catch(function (e) {
      hinweis.textContent = e.message || 'Das PDF konnte nicht erstellt werden.';
    }).then(function () {
      knopf.disabled = false; knopf.textContent = 'PDF herunterladen';
    });
  }

  /* ---------------------------------------------------------------- Beispielreport (erfundene Daten, frei sichtbar) */
  el.beispiel.addEventListener('click', function () {
    if (!window.AICE_BEISPIEL) return;
    if (z) z.ac.abort();
    z = neuerZustand();
    zeigeErgebnis(window.AICE_BEISPIEL, { echt: false });
  });

  z = neuerZustand();
})();
