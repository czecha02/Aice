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

  /* ---------------------------------------------------------------- Ergebnis: ein Bericht aus technischem Check und KI-Analyse */
  var LAIEN = window.AICE_LAIEN || {};
  var EINFACH = window.AICE_STATUS_EINFACH || STATUS;
  function einfachStatus(s) {
    var t = EINFACH[s] || STATUS[s] || ['·', s || 'Unbekannt'];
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
          '<div><dt>Was wir gesehen haben</dt><dd>' + esc(b.beobachtung) + '</dd></div>' +
          (b.status !== 'ok' && b.status !== 'na' && l[2] ? '<div><dt>So gehst du es an</dt><dd>' + esc(l[2]) + '</dd></div>' : '') +
        '</dl>' +
        '<details class="wc-technik"><summary>Technische Details für deine Agentur</summary><dl class="wc-beleg">' +
          '<div><dt>Prüfpunkt</dt><dd>' + esc(b.titel) + '</dd></div>' +
          '<div><dt>Messwert</dt><dd>' + esc(b.beleg || 'Nicht gemessen') + '</dd></div>' +
          '<div><dt>Fundstelle und Methode</dt><dd>' + esc(b.quelle || '–') + '</dd></div>' +
          (b.status !== 'ok' && b.naechster_schritt ? '<div><dt>Technischer nächster Schritt</dt><dd>' + esc(b.naechster_schritt) + '</dd></div>' : '') +
        '</dl></details></div></details></li>';
  }

  var BEREICH_NAME = { shop: 'Shop & Entwicklung', werbung: 'Werbung & SEO', ki: 'KI & Automatisierung', analytics: 'Analytics & BI', gestaltung: 'Gestaltung & Inhalte' };
  var BEWERTUNG = { gut: 'Gut', ausbaufaehig: 'Ausbaufähig', fehlt: 'Fehlt', unklar: 'Nicht erkennbar' };
  var WIRKUNG = { hoch: 'Hohe Wirkung', mittel: 'Mittlere Wirkung', niedrig: 'Kleinere Wirkung' };
  function wirkung(w) { return '<span class="wc-wirkung wc-wirkung-' + esc(w) + '">' + esc(WIRKUNG[w] || w) + '</span>'; }
  function bewertung(b) { return '<span class="wc-bew wc-bew-' + esc(b) + '">' + esc(BEWERTUNG[b] || b) + '</span>'; }
  function vergleichZelle(s) {
    if (s === 'fehler') return '<span class="wc-st wc-st-nicht_geprueft"><span class="wc-st-sym" aria-hidden="true">–</span>Nicht prüfbar</span>';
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
    var marke = !ki ? '' : (ki.beispiel || beispiel ? 'Beispiel · erfundene Daten' : (ki.testdaten ? 'Lokale Testdaten · keine echte KI-Analyse' : 'Erstellt mit KI (' + (ki.anbieter || 'Claude') + ') und Websuche · Einschätzung, bitte prüfen'));
    return (beispiel ? '<p class="wc-demo"><span aria-hidden="true">◆</span> Beispielreport / kein Live-Check. Erfundene Beispieldaten.</p>' : '') +
      '<header class="wc-kopf">' +
        '<p class="wc-ueber">AICE Website-Report' + (teil ? ' · <span class="wc-teil">Teilreport</span>' : '') + '</p>' +
        '<h2 class="wc-ergebnis-domain" tabindex="-1">' + esc(r.domain || r.eingabe) + '</h2>' +
        (marke ? '<p class="wc-ki-marke">' + esc(marke) + '</p>' : '') +
        '<dl class="wc-eckdaten">' +
          '<div><dt>Erstellt am</dt><dd>' + zeitText(r.erstellt) + '</dd></div>' +
          '<div><dt>Geprüfte Adresse</dt><dd class="wc-url">' + esc(r.final_url || '–') + '</dd></div>' +
          '<div><dt>Grundlage</dt><dd>' + (ki ? 'Technischer Check der Seite, Recherche im Web, Kundenfragen-Test, Wettbewerbsvergleich' : 'Technischer Check dieser einen Seite') + '</dd></div>' +
        '</dl>' +
        (sy && sy.titel ? '<p class="wc-ki-titel">' + esc(sy.titel) + '</p><p class="wc-ki-kurz">' + esc(sy.kurzbefund) + '</p>'
          : '<div class="wc-kurz"><p class="wc-kurz-titel">Kurzbefund</p><p>' + esc(r.kurzbefund) + '</p></div>') +
        '<div class="wc-knoepfe">' +
          '<button type="button" class="wc-btn js-wc-pdf">Report als PDF</button>' +
          '<button type="button" class="wc-btn wc-btn-zweit js-wc-neu">Andere Seite prüfen</button>' +
        '</div>' +
        '<p class="wc-hinweis js-wc-pdf-hinweis">Öffnet den Druckdialog. Dort „Als PDF sichern“ wählen.</p>' +
      '</header>';
  }

  function methodeHtml(r, ki) {
    return '<section class="wc-block wc-grenzen" aria-labelledby="wc-methode">' +
      '<h3 id="wc-methode">So ist dieser Report entstanden</h3>' +
      (ki ? '<p>Eine KI hat dein Angebot und deine Wettbewerber im Web recherchiert, typische Kundenfragen an eine KI mit Websuche gestellt und alles entlang derselben festen Prüfpunkte in fünf Bereichen bewertet. Die Bewertungen sind Einschätzungen und keine Garantie. Bitte prüfe sie, bevor du danach handelst.</p>' : '') +
      '<p><b>Technischer Check:</b> ' + esc(r.methode) + '</p>' +
      '<ul>' + (r.nicht_gemessen || []).map(function (n) { return '<li><b>' + esc(n.titel) + ':</b> ' + esc(n.grund) + '</li>'; }).join('') + '</ul>' +
      (ki && (ki.quellen || []).length ? '<details class="wc-ki-quellen"><summary>Quellen der Recherche (' + ki.quellen.length + ')<span class="wc-pfeil" aria-hidden="true"></span></summary><ul>' +
        ki.quellen.map(function (q) { return /^https?:\/\//.test(q.url) ? '<li><a href="' + esc(q.url) + '" target="_blank" rel="noopener noreferrer nofollow">' + esc(q.titel) + '</a></li>' : ''; }).join('') + '</ul></details>' : '') +
    '</section>';
  }

  /* Nur technischer Check (Beispiel ohne KI, KI nicht verfügbar oder fehlgeschlagen) */
  function technikHtml(r) {
    var kats = r.kategorien || [], prios = r.prioritaeten || [];
    return kapitel('01', 'wc-prios', 'Das solltest du zuerst angehen',
        (prios.length ? '<ol class="wc-ki-schritte-liste">' + prios.map(function (p) {
          var l = LAIEN[p.id] || [p.titel, p.grund, p.naechster_schritt];
          return '<li><div class="wc-ki-ausbau-kopf"><b>' + esc(l[0]) + '</b>' + einfachStatus(p.status) + '</div><p>' + esc(l[1] || p.grund) + '</p><p><b>So gehst du es an:</b> ' + esc(l[2] || p.naechster_schritt) + '</p></li>';
        }).join('') + '</ol>' : '<p>Keine der geprüften Grundlagen fehlt.</p>')) +
      kapitel('02', 'wc-bereiche', 'Alle Prüfpunkte',
        kats.map(function (k) {
          return '<div class="wc-bereich"><div class="wc-bereich-kopf"><h4>' + esc(k.titel) + '</h4><p>' +
            (k.geprueft ? '<b>' + esc(k.erfuellt) + '</b> von ' + esc(k.geprueft) + ' passen' : 'Nicht gemessen') + '</p></div>' +
            '<ul class="wc-befunde">' + (k.befunde || []).map(befundHtml).join('') + '</ul></div>';
        }).join(''), 'Jeder Punkt ist in einfachen Worten erklärt. Zum Aufklappen.');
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
          '<span class="wc-ueb-zahl">' + (k.bewertet ? '<b>' + esc(k.gut) + '</b> von ' + esc(k.bewertet) + ' gut' : 'Nicht bewertbar') + '</span></a></li>';
      }).join('') + '</ol>' +
      '<p class="wc-legende"><i class="wc-leiste-gut"></i>Gut <i class="wc-leiste-ausbaufaehig"></i>Ausbaufähig <i class="wc-leiste-fehlt"></i>Fehlt <i class="wc-leiste-unklar"></i>Nicht erkennbar</p>' +
      '<div class="wc-ki-zwei"><div><h4>Das läuft gut</h4><ul class="wc-ki-liste wc-plus">' + (sy.staerken || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>' +
        '<div><h4>Das bremst dich</h4><ul class="wc-ki-liste wc-minus">' + (sy.bremsen || []).map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div></div>';

    var geschaeft = '<dl class="wc-ki-profil">' +
        [['Unternehmen', p.firma], ['Was du anbietest', p.kurzbeschreibung], ['Zielgruppe', p.zielgruppe], ['Geschäftsmodell', p.geschaeftsmodell],
         ['Preisniveau', p.preisniveau], ['Was dich abhebt', p.usp]].filter(function (x) { return x[1]; })
          .map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' +
      ((p.angebot || []).length ? '<ul class="wc-ki-angebot">' + p.angebot.map(function (a) {
        return '<li><b>' + esc(a.name) + '</b>' + (a.preis ? ' <span class="wc-ki-preis">' + esc(a.preis) + '</span>' : '') + (a.beschreibung ? '<br>' + esc(a.beschreibung) : '') + '</li>';
      }).join('') + '</ul>' : '');

    var bereiche = kats.map(function (k, i) {
      return '<details class="wc-ki-bereich" id="wc-ber-' + esc(k.id) + '"' + (i === 0 ? ' open' : '') + '><summary><span class="wc-ki-nr">' + (i + 1) + '</span><span class="wc-ki-bereich-titel">' + esc(k.titel || BEREICH_NAME[k.id]) + '</span>' +
          '<span class="wc-ki-anzahl">' + (k.bewertet ? esc(k.gut) + ' von ' + esc(k.bewertet) + ' gut' : '') + '</span><span class="wc-pfeil" aria-hidden="true"></span></summary>' +
        '<div class="wc-ki-bereich-inhalt"><p class="wc-ki-stand">' + esc(k.stand) + '</p>' +
          '<ol class="wc-punkte">' + (k.punkte || []).map(function (pt) {
            var technik = (pt.technik || []).map(function (id) { return befundNach[id]; }).filter(Boolean);
            return '<li class="wc-punkt"><div class="wc-punkt-kopf"><b>' + esc(pt.titel) + '</b>' + bewertung(pt.bewertung) + '</div>' +
              (pt.befund ? '<p>' + esc(pt.befund) + '</p>' : '') +
              (pt.verbesserung ? '<p class="wc-besser"><span>So wird es besser</span>' + esc(pt.verbesserung) + '</p>' : '') +
              (technik.length ? '<p class="wc-ki-zwischen">Technisch geprüft</p><ul class="wc-befunde">' + technik.map(befundHtml).join('') + '</ul>' : '') +
            '</li>';
          }).join('') + '</ol>' +
          ((k.ausbau || []).length ? '<p class="wc-ki-zwischen">Was du ausbauen kannst</p><ul class="wc-ki-ausbau">' + k.ausbau.map(function (a) {
            return '<li><div class="wc-ki-ausbau-kopf"><b>' + esc(a.titel) + '</b>' + wirkung(a.wirkung) + '</div><dl class="wc-ki-raster"><div><dt>Warum</dt><dd>' + esc(a.warum) + '</dd></div><div><dt>Erster Schritt</dt><dd>' + esc(a.erster_schritt) + '</dd></div></dl></li>';
          }).join('') + '</ul>' : '') +
        '</div></details>';
    }).join('');

    var fragen = '<ul class="wc-ki-fragen">' + (sb.fragen || []).map(function (f) {
        var badge = f.genannt === null ? '<span class="wc-st wc-st-nicht_geprueft"><span class="wc-st-sym" aria-hidden="true">–</span>Nicht getestet</span>'
          : f.genannt ? '<span class="wc-st wc-st-ok"><span class="wc-st-sym" aria-hidden="true">✓</span>Genannt' + (f.platz ? ' · Platz ' + esc(f.platz) : '') + '</span>'
          : '<span class="wc-st wc-st-fehlt"><span class="wc-st-sym" aria-hidden="true">✕</span>Nicht genannt</span>';
        return '<li><div class="wc-ki-frage-kopf"><span>„' + esc(f.frage) + '“</span>' + badge + '</div>' +
          ((f.stattdessen || []).length ? '<p class="wc-ki-statt">Stattdessen genannt: ' + f.stattdessen.map(function (e) { return esc(e.name); }).join(', ') + '</p>' : '') + '</li>';
      }).join('') + '</ul>';

    var wettbewerb = (sy.wettbewerb && sy.wettbewerb.einordnung ? '<p>' + esc(sy.wettbewerb.einordnung) + '</p>' : '') +
      (v.spalten.length > 1 ? '<div class="wc-tabelle-rahmen" tabindex="0" role="region" aria-label="Vergleich mit Wettbewerbern"><table class="wc-vergleich"><thead><tr><th scope="col">Prüfpunkt</th>' +
          v.spalten.map(function (s) { return '<th scope="col"' + (s.eigen ? ' class="wc-eigen"' : '') + '>' + esc(s.eigen ? 'Du' : s.name) + '<span class="wc-dom">' + esc(s.domain) + '</span></th>'; }).join('') +
        '</tr></thead><tbody>' + v.zeilen.map(function (z) {
          return '<tr><th scope="row">' + esc((LAIEN[z.id] || [z.titel])[0]) + '</th>' + z.werte.map(function (w, i) { return '<td' + (v.spalten[i].eigen ? ' class="wc-eigen"' : '') + '>' + vergleichZelle(w) + '</td>'; }).join('') + '</tr>';
        }).join('') + '<tr class="wc-summe"><th scope="row">Passt</th>' + v.spalten.map(function (s) {
          return '<td' + (s.eigen ? ' class="wc-eigen"' : '') + '>' + (s.status === 'fehler' ? '–' : '<b>' + esc(s.erfuellt) + '</b> von ' + esc(s.gezaehlt)) + '</td>';
        }).join('') + '</tr></tbody></table></div>' : '') +
      ((sy.wettbewerb && sy.wettbewerb.punkte || []).length ? '<ul class="wc-ki-liste">' + sy.wettbewerb.punkte.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>' : '');

    var strategie = (sy.geschaeftsmodell && sy.geschaeftsmodell.einordnung ? '<p>' + esc(sy.geschaeftsmodell.einordnung) + '</p>' : '') +
      ((sy.geschaeftsmodell && sy.geschaeftsmodell.hebel || []).length ? '<ul class="wc-ki-liste">' + sy.geschaeftsmodell.hebel.map(function (h) { return '<li><b>' + esc(h.titel) + ':</b> ' + esc(h.text) + '</li>'; }).join('') + '</ul>' : '') +
      '<ol class="wc-ki-strategien">' + (sy.strategien || []).map(function (s, i) {
        return '<li class="wc-ki-strategie"><span class="wc-ki-strategie-nr" aria-hidden="true">' + (i < 9 ? '0' : '') + (i + 1) + '</span><div><p class="wc-ki-strategie-titel">' + esc(s.titel) + '</p><p class="wc-ki-strategie-idee">' + esc(s.idee) + '</p>' +
          '<dl class="wc-ki-raster"><div><dt>Warum</dt><dd>' + esc(s.warum) + '</dd></div><div><dt>Erster Schritt</dt><dd>' + esc(s.erster_schritt) + '</dd></div></dl></div></li>';
      }).join('') + '</ol>';

    var schritte = '<ol class="wc-ki-schritte-liste">' + (sy.naechste_schritte || []).map(function (s) {
        return '<li><div class="wc-ki-ausbau-kopf"><b>' + esc(s.titel) + '</b>' + wirkung(s.wirkung) + '</div><p class="wc-prio-bereich">' + esc(BEREICH_NAME[s.bereich] || '') + '</p><p>' + esc(s.text) + '</p></li>';
      }).join('') + '</ol>';

    return kapitel(nr(), 'wc-k-ueberblick', 'Überblick', uebersicht, 'Jeder Bereich wird an denselben festen Prüfpunkten gemessen. Klick auf einen Bereich, um zu den Details zu springen.') +
      kapitel(nr(), 'wc-k-geschaeft', 'Dein Geschäft auf einen Blick', geschaeft) +
      kapitel(nr(), 'wc-k-bereiche', 'Deine 5 Bereiche im Detail', bereiche, 'Pro Prüfpunkt: was wir gesehen haben, wie es besser wird und, wo vorhanden, die technischen Messungen in einfachen Worten.') +
      kapitel(nr(), 'wc-k-fragen', 'Was KI-Assistenten deinen Kunden antworten', fragen,
        'Wir haben ' + esc(sb.getestet) + ' typische Kundenfragen an eine KI mit Websuche gestellt, ohne deine Seite zu erwähnen. Genannt wurdest du in <b>' + esc(sb.genannt) + ' von ' + esc(sb.getestet) + '</b> Antworten. Gezählt wird im Code, nicht geschätzt.') +
      kapitel(nr(), 'wc-k-wettbewerb', 'Du im Vergleich', wettbewerb) +
      kapitel(nr(), 'wc-k-strategie', 'Geschäftsmodell und neue Strategien', strategie) +
      kapitel(nr(), 'wc-k-schritte', 'Deine nächsten Schritte', schritte);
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
    $('.js-wc-pdf', el.ergebnis).addEventListener('click', function () { pdf(beispiel ? { beispiel: true } : { token: z.token, email: z.email }, this); });
    Array.prototype.forEach.call(el.ergebnis.querySelectorAll('.js-wc-sprung'), function (a) {
      a.addEventListener('click', function () { var d = document.getElementById('wc-ber-' + a.getAttribute('data-ziel')); if (d) d.open = true; });
    });
    if (opt.echt) el.wartet.hidden = true;
    if (!opt.still) fokus($('.wc-ergebnis-domain', el.ergebnis));
    if (!daten.ki && opt.echt) { sage('Report freigeschaltet. Die Analyse läuft.'); starteKi(); }
    else sage((beispiel ? 'Beispielreport geöffnet. ' : 'Report fertig. ') + ((daten.ki && daten.ki.synthese && daten.ki.synthese.titel) || r.kurzbefund || ''));
  }

  /* ---------------------------------------------------------------- Analyse nach der Freischaltung: ein Fortschritt, am Ende ein Bericht */
  var KI_SCHRITTE = [
    { id: 'technik', name: 'Technischer Check der Seite' },
    { id: 'profil', name: 'Angebot, Geschäftsmodell und Wettbewerber recherchieren' },
    { id: 'fragen', name: 'Kundenfragen an eine KI mit Websuche stellen' },
    { id: 'wettbewerb', name: 'Wettbewerber technisch vergleichen' },
    { id: 'strategie', name: 'Alle 5 Bereiche bewerten und Strategie ausarbeiten' },
  ];

  function kiLaufHtml(fertig, aktiv) {
    return '<div class="wc-ki-lauf"><p class="wc-ueber">Dein Report wird erstellt</p>' +
      '<h3>Wir gehen dein Geschäft Punkt für Punkt durch</h3>' +
      '<p class="wc-erklaerung">Das dauert meist 3 bis 5 Minuten. Du kannst die Seite offen lassen und nebenbei weiterarbeiten.</p>' +
      '<ol class="wc-ki-schritte">' + KI_SCHRITTE.map(function (s) {
        var st = fertig[s.id] ? 'fertig' : (aktiv === s.id ? 'aktiv' : 'offen');
        var sym = st === 'fertig' ? '✓' : (st === 'aktiv' ? '●' : '○');
        var txt = st === 'fertig' ? 'Erledigt' : (st === 'aktiv' ? 'Läuft' : 'Wartet');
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
        body: JSON.stringify({ token: meins.token, email: meins.email, phase: name, zwischen: zwischen || undefined }),
      }).then(function (res) {
        if (!res.ok || !res.body) return res.json().catch(function () { return {}; }).then(function (d) { ende = true; kiFehler(meins, d.fehler || 'Die KI-Analyse ist gerade nicht verfügbar.'); });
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
                zeigeErgebnis(d, {});
              } else if (ev.e === 'fehler') {
                ende = true; kiFehler(meins, ev.meldung, ev.naechster);
              }
            });
            if (!teil.done) return lies();
            if (ende) return;
            if (weiter) return phase(weiter.name, weiter.zwischen);
            kiFehler(meins, 'Die KI-Analyse wurde ohne Ergebnis beendet.');
          });
        }
        return lies();
      });
    }
    phase('recherche').catch(function (e) {
      if (meins !== z || (e && e.name === 'AbortError')) return;
      kiFehler(meins, 'Keine Verbindung zur KI-Analyse.');
    });
  }

  /* Ohne KI-Ergebnis zeigen wir den technischen Check allein, mit Hinweis oben */
  function kiFehler(meins, meldung, naechster) {
    if (meins !== z || !meins.daten) return;
    zeigeErgebnis(meins.daten, { still: true, hinweis: '<div class="wc-ki-lauf" role="alert"><p class="wc-ueber">KI-Analyse</p><p><span class="wc-st wc-st-fehlt"><span class="wc-st-sym" aria-hidden="true">✕</span>Nicht möglich</span> ' + esc(meldung) + '</p>' +
      '<p class="wc-erklaerung">' + esc(naechster || 'Unten siehst du den technischen Check deiner Seite. Die KI-Analyse kannst du später mit einer neuen Prüfung erneut versuchen.') + '</p></div>' });
    sage('KI-Analyse nicht möglich. ' + meldung);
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
