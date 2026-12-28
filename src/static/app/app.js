/* AICE Monitor: Oberfläche (eine Seite, Navigation über den Hash).
   #            Projekte bzw. Login
   #neu         Projekt anlegen
   #projekt/ID  Dashboard eines Projekts
   #admin       Admin-Übersicht */
(function () {
  'use strict';
  var API = '/api/monitor/';
  var inhalt = document.getElementById('m-inhalt');
  var ich = null;
  var abfrage = null; // laufendes Abarbeiten eines Laufs

  /* ---------------------------------------------------------- Helfer */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function datum(ms, mitZeit) {
    if (!ms) return 'k. A.';
    var d = new Date(ms);
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) + (mitZeit ? ', ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : '');
  }
  function api(weg, opt) {
    opt = opt || {};
    var init = { method: opt.method || 'GET', credentials: 'same-origin', headers: {} };
    if (opt.body !== undefined || (init.method !== 'GET')) {
      init.headers['content-type'] = 'application/json';
      init.body = JSON.stringify(opt.body || {});
    }
    return fetch(API + weg, init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (d) {
        if (!r.ok) { var e = new Error(d.fehler || 'Fehler ' + r.status); e.status = r.status; throw e; }
        return d;
      });
    });
  }
  function zeige(html) { inhalt.innerHTML = html; window.scrollTo(0, 0); }
  function meldung(el, text, art) {
    if (!el) return;
    el.textContent = text || '';
    el.className = 'm-meldung' + (art ? ' m-meldung-' + art : '');
    el.hidden = !text;
  }
  function knopfLaedt(btn, an, text) {
    if (!btn) return;
    if (an) { btn.dataset.text = btn.textContent; btn.textContent = text || 'Bitte warten …'; btn.disabled = true; }
    else { btn.textContent = btn.dataset.text || btn.textContent; btn.disabled = false; }
  }
  function stopAbfrage() { if (abfrage) { clearTimeout(abfrage); abfrage = null; } }
  var ANBIETER = { openai: 'ChatGPT', claude: 'Claude' };

  /* ---------------------------------------------------------- Start */
  function start() {
    var p = new URLSearchParams(location.search);
    var token = p.get('login');
    if (token) {
      history.replaceState(null, '', '/app/' + location.hash);
      zeige('<p class="m-laedt">Du wirst angemeldet …</p>');
      api('login/bestaetigen', { method: 'POST', body: { token: token } })
        .then(laden)
        .catch(function (e) { loginAnsicht(e.message, 'fehler'); });
      return;
    }
    laden();
  }

  function laden() {
    return api('ich').then(function (d) {
      ich = d;
      var nav = document.getElementById('m-nav');
      nav.hidden = !d.angemeldet;
      document.getElementById('m-email').textContent = d.email || '';
      document.getElementById('m-nav-admin').hidden = !d.admin;
      route();
    }).catch(function (e) { zeige('<div class="m-karte"><h1>Monitor nicht erreichbar</h1><p>' + esc(e.message) + '</p></div>'); });
  }

  function route() {
    stopAbfrage();
    if (!ich || !ich.angemeldet) return loginAnsicht();
    if (ich.status !== 'aktiv' && !ich.admin) return warteAnsicht();
    var h = location.hash.replace(/^#/, '');
    if (h === 'admin' && ich.admin) return adminAnsicht();
    if (h === 'neu') return neuAnsicht();
    var m = h.match(/^projekt\/(\d+)$/);
    if (m) return projektAnsicht(m[1]);
    if (ich.projekte.length === 1 && h !== 'liste') { location.replace('#projekt/' + ich.projekte[0].id); return; }
    if (!ich.projekte.length) return neuAnsicht(true);
    return listeAnsicht();
  }
  window.addEventListener('hashchange', function () { if (ich) laden(); });

  document.getElementById('m-logout').addEventListener('click', function () {
    api('logout', { method: 'POST' }).finally(function () { location.hash = ''; laden(); });
  });

  /* ---------------------------------------------------------- Login */
  function loginAnsicht(text, art) {
    zeige(
      '<section class="m-login m-karte">' +
      '<p class="m-eyebrow">AICE Monitor</p>' +
      '<h1>Wirst du von ChatGPT &amp; Co. empfohlen?</h1>' +
      '<p class="m-lead">Melde dich mit deiner E-Mail-Adresse an. Wir schicken dir einen Link, ganz ohne Passwort.</p>' +
      '<form id="m-login-form" novalidate>' +
      '<label for="m-login-email">E-Mail-Adresse</label>' +
      '<div class="m-zeile"><input id="m-login-email" type="email" autocomplete="email" required placeholder="du@firma.de">' +
      '<button class="m-btn" type="submit">Link senden</button></div>' +
      '<p class="m-meldung" id="m-login-meldung" hidden></p>' +
      '</form>' +
      '<p class="m-klein">Neu hier? Nach der ersten Anmeldung schalten wir deinen Zugang frei. Mehr zum Monitor auf <a href="/abos.html">myaice.de/abos</a>.</p>' +
      '</section>');
    var mel = document.getElementById('m-login-meldung');
    if (text) meldung(mel, text, art);
    document.getElementById('m-login-form').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var email = document.getElementById('m-login-email').value.trim();
      var btn = ev.target.querySelector('button');
      knopfLaedt(btn, true, 'Wird gesendet …');
      api('login/anfordern', { method: 'POST', body: { email: email } }).then(function (d) {
        if (d.devLink) { meldung(mel, 'Lokaler Test ohne Mailversand: ', 'ok'); var a = document.createElement('a'); a.href = d.devLink; a.textContent = 'Anmelde-Link öffnen'; mel.appendChild(a); return; }
        meldung(mel, 'Fertig. Sieh in dein Postfach: Der Link gilt 20 Minuten.', 'ok');
      }).catch(function (e) { meldung(mel, e.message, 'fehler'); }).finally(function () { knopfLaedt(btn, false); });
    });
  }

  function warteAnsicht() {
    zeige('<section class="m-karte m-login"><p class="m-eyebrow">Fast geschafft</p><h1>Dein Zugang wird gerade freigeschaltet.</h1>' +
      '<p class="m-lead">Wir starten den Monitor mit einer kleinen Gruppe von Unternehmen und schalten jeden Zugang persönlich frei. Du bekommst eine Mail, sobald es losgehen kann.</p>' +
      '<p class="m-klein">Angemeldet als ' + esc(ich.email) + '. Fragen? <a href="mailto:hallo@myaice.de">hallo@myaice.de</a></p></section>');
  }

  /* ---------------------------------------------------------- Projektliste */
  function listeAnsicht() {
    var zeilen = ich.projekte.map(function (p) {
      return '<a class="m-projekt" href="#projekt/' + p.id + '"><span><b>' + esc(p.name) + '</b><small>' + esc(p.domain) + (p.aktiv ? '' : ' · pausiert') + '</small></span>' +
        '<span class="m-projekt-wert">' + (p.laeuft ? 'läuft …' : p.wert == null ? 'k. A.' : Math.round(p.wert) + ' %') + '</span></a>';
    }).join('');
    zeige('<div class="m-kopfzeile"><h1>Deine Projekte</h1><a class="m-btn" href="#neu">Neues Projekt</a></div><div class="m-liste">' + zeilen + '</div>');
  }

  /* ---------------------------------------------------------- Projekt anlegen */
  function neuAnsicht(erstes) {
    zeige(
      '<section class="m-karte m-neu">' +
      '<p class="m-eyebrow">' + (erstes ? 'Willkommen' : 'Neues Projekt') + '</p>' +
      '<h1>Welche Website sollen wir beobachten?</h1>' +
      '<p class="m-lead">Die KI sieht sich deine Seite an und schlägt 15 Fragen vor, die deine Kundschaft ChatGPT stellen würde. Du kannst alles anpassen.</p>' +
      '<form id="m-neu-1" novalidate><label for="m-neu-url">Website</label>' +
      '<div class="m-zeile"><input id="m-neu-url" type="text" inputmode="url" placeholder="deine-firma.de" required>' +
      '<select id="m-neu-sprache" aria-label="Sprache der Fragen"><option value="de">Deutsch</option><option value="en">English</option></select>' +
      '<button class="m-btn" type="submit">Fragen vorschlagen</button></div>' +
      '<p class="m-klein">Dauert etwa eine halbe Minute. <button type="button" class="m-link" id="m-neu-selbst">Fragen lieber selbst eintragen</button></p>' +
      '<p class="m-meldung" id="m-neu-meldung" hidden></p></form>' +
      '<div id="m-neu-2" hidden></div>' +
      '</section>');
    var mel = document.getElementById('m-neu-meldung');
    function schritt2(v) {
      var box = document.getElementById('m-neu-2');
      box.hidden = false;
      box.innerHTML =
        '<hr class="m-trenner"><h2>Prüf die Angaben</h2>' +
        '<div class="m-felder"><label>Name des Projekts<input id="m-neu-name" value="' + esc(v.firma || v.domain || '') + '"></label>' +
        '<label>Firmenname, wie Kunden ihn kennen<input id="m-neu-firma" value="' + esc(v.firma || '') + '"></label>' +
        '<label>Wie oft prüfen?<select id="m-neu-intervall"><option value="30">Monatlich</option><option value="14">Alle 2 Wochen</option><option value="7">Wöchentlich</option></select></label></div>' +
        (v.branche ? '<p class="m-klein">Erkannt: ' + esc(v.branche) + (v.standort ? ', ' + esc(v.standort) : '') + '</p>' : '') +
        '<h3>Kundenfragen <small>(ohne deinen Firmennamen, eine pro Zeile, 3 bis 20)</small></h3>' +
        '<textarea id="m-neu-fragen" rows="14">' + esc((v.fragen || []).join('\n')) + '</textarea>' +
        '<div class="m-aktionen"><button class="m-btn" id="m-neu-start" type="button">Monitor starten</button><span class="m-klein">Der erste Lauf startet sofort.</span></div>' +
        '<p class="m-meldung" id="m-neu-meldung2" hidden></p>';
      document.getElementById('m-neu-start').addEventListener('click', function (ev) {
        var btn = ev.target;
        var mel2 = document.getElementById('m-neu-meldung2');
        var fragen = document.getElementById('m-neu-fragen').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        knopfLaedt(btn, true, 'Wird angelegt …');
        api('projekte', { method: 'POST', body: {
          url: v.url || document.getElementById('m-neu-url').value,
          name: document.getElementById('m-neu-name').value,
          firma: document.getElementById('m-neu-firma').value,
          sprache: document.getElementById('m-neu-sprache').value,
          intervall_tage: Number(document.getElementById('m-neu-intervall').value),
          fragen: fragen,
        } }).then(function (d) {
          location.hash = '#projekt/' + d.id;
        }).catch(function (e) { meldung(mel2, e.message, 'fehler'); knopfLaedt(btn, false); });
      });
    }
    document.getElementById('m-neu-1').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var btn = ev.target.querySelector('button[type=submit]');
      meldung(mel, '');
      knopfLaedt(btn, true, 'KI liest deine Seite …');
      api('vorschlag', { method: 'POST', body: { url: document.getElementById('m-neu-url').value, sprache: document.getElementById('m-neu-sprache').value } })
        .then(schritt2)
        .catch(function (e) { meldung(mel, e.message, 'fehler'); })
        .finally(function () { knopfLaedt(btn, false); });
    });
    document.getElementById('m-neu-selbst').addEventListener('click', function () {
      var u = document.getElementById('m-neu-url').value.trim();
      if (!u) { meldung(mel, 'Bitte trag zuerst die Website ein.', 'fehler'); return; }
      schritt2({ url: u, domain: u.replace(/^https?:\/\//, '').replace(/\/.*$/, ''), fragen: [] });
    });
  }

  /* ---------------------------------------------------------- Dashboard */
  function projektAnsicht(id) {
    zeige('<p class="m-laedt">Lädt …</p>');
    api('projekte/' + id).then(function (d) { dashboard(d); }).catch(function (e) {
      zeige('<div class="m-karte"><h1>Projekt nicht gefunden</h1><p>' + esc(e.message) + '</p><p><a href="#liste">Zu deinen Projekten</a></p></div>');
    });
  }

  function verlaufHtml(verlauf) {
    if (!verlauf.length) return '';
    var n = verlauf.length;
    var balken = verlauf.map(function (v, i) {
      var h = Math.max(v.wert || 0, 1);
      var letzter = i === n - 1;
      return '<button type="button" class="m-balken' + (letzter ? ' ist-aktiv' : '') + '" data-lauf="' + v.id + '" aria-label="' + esc(datum(v.start) + ': ' + v.wert + ' %, genannt in ' + v.genannt + ' von ' + v.gesamt) + '">' +
        '<span class="m-balken-tip">' + esc(datum(v.start)) + '<b>' + v.wert + ' %</b>' + v.genannt + ' von ' + v.gesamt + ' genannt</span>' +
        '<i style="height:' + h + '%">' + (letzter || n <= 6 ? '<em>' + v.wert + ' %</em>' : '') + '</i>' + '<small>' + esc(new Date(v.start).toLocaleDateString('de-DE', { month: 'short', year: '2-digit' })) + '</small></button>';
    }).join('');
    var tabelle = '<table class="m-sr"><caption>KI-Sichtbarkeit je Lauf</caption><thead><tr><th>Datum</th><th>Sichtbarkeit</th><th>Genannt</th></tr></thead><tbody>' +
      verlauf.map(function (v) { return '<tr><td>' + esc(datum(v.start)) + '</td><td>' + v.wert + ' %</td><td>' + v.genannt + ' von ' + v.gesamt + '</td></tr>'; }).join('') + '</tbody></table>';
    return '<section class="m-karte"><h2>KI-Sichtbarkeit im Verlauf</h2><p class="m-klein">Anteil der KI-Antworten, in denen du genannt wurdest. Klick auf einen Balken zeigt die Ergebnisse dieses Laufs.</p>' +
      '<div class="m-chart" role="group" aria-label="KI-Sichtbarkeit im Verlauf">' + balken + '</div>' + tabelle + '</section>';
  }

  function ergebnisseHtml(a, titel) {
    if (!a) return '';
    var fragen = a.fragen.map(function (f, i) {
      var badges = f.anbieter.map(function (x) {
        var t = x.status === 'fehler' ? '<span class="m-badge m-badge-ng">nicht getestet</span>' :
          x.status !== 'fertig' ? '<span class="m-badge m-badge-ng">offen</span>' :
          x.genannt ? '<span class="m-badge m-badge-ok">✓ genannt' + (x.platz ? ', Platz ' + x.platz : '') + '</span>' : '<span class="m-badge m-badge-bad">✕ nicht genannt</span>';
        return '<span class="m-anb">' + esc(ANBIETER[x.anbieter] || x.anbieter) + ' ' + t + '</span>';
      }).join('');
      var details = f.anbieter.filter(function (x) { return x.status === 'fertig'; }).map(function (x) {
        var statt = x.stattdessen.length ? '<p><b>Stattdessen empfohlen:</b> ' + x.stattdessen.map(function (s) { return esc(s.name) + (s.domain ? ' <span class="m-dom">' + esc(s.domain) + '</span>' : ''); }).join(', ') + '</p>' : '';
        return '<div class="m-antwort"><p class="m-eyebrow">' + esc(ANBIETER[x.anbieter] || x.anbieter) + ' antwortet</p>' + statt + '<p class="m-antwort-text">' + esc(x.antwort) + '</p></div>';
      }).join('');
      return '<details class="m-frage"><summary><span class="m-frage-nr">' + (i + 1) + '</span><span class="m-frage-text">' + esc(f.frage) + '</span><span class="m-frage-st">' + badges + '</span></summary>' + (details || '<p class="m-klein">Keine Antwort gespeichert.</p>') + '</details>';
    }).join('');
    var maxK = a.konkurrenten.length ? a.konkurrenten[0].anzahl : 1;
    var konk = a.konkurrenten.length ? '<ol class="m-rang">' + a.konkurrenten.map(function (k) {
      return '<li><span class="m-rang-name">' + esc(k.name) + (k.domain ? ' <span class="m-dom">' + esc(k.domain) + '</span>' : '') + '</span><span class="m-rang-bar"><i style="width:' + Math.round(k.anzahl / maxK * 100) + '%"></i></span><span class="m-rang-zahl">' + k.anzahl + '×</span></li>';
    }).join('') + '</ol>' : '<p class="m-klein">Keine anderen Anbieter genannt.</p>';
    var maxQ = a.quellen.length ? a.quellen[0].anzahl : 1;
    var quellen = a.quellen.length ? '<ol class="m-rang">' + a.quellen.map(function (q) {
      return '<li><span class="m-rang-name"><a href="' + esc(q.beispiel) + '" target="_blank" rel="noopener nofollow">' + esc(q.domain) + '</a></span><span class="m-rang-bar"><i style="width:' + Math.round(q.anzahl / maxQ * 100) + '%"></i></span><span class="m-rang-zahl">' + q.anzahl + '×</span></li>';
    }).join('') + '</ol>' : '<p class="m-klein">Keine Quellen angegeben.</p>';
    return '<section class="m-karte" id="m-ergebnisse"><h2>' + esc(titel || 'Ergebnisse je Frage') + '</h2><div class="m-fragen">' + fragen + '</div></section>' +
      '<div class="m-zwei"><section class="m-karte"><h2>Wer stattdessen empfohlen wird</h2><p class="m-klein">So oft nannte die KI diese Anbieter in deinen Fragen.</p>' + konk + '</section>' +
      '<section class="m-karte"><h2>Welche Quellen die KI nutzt</h2><p class="m-klein">Auf diese Seiten stützt sie ihre Antworten. Hier lohnt es sich, präsent zu sein.</p>' + quellen + '</section></div>';
  }

  function dashboard(d) {
    var p = d.projekt;
    var letzter = d.letzter;
    var vorher = d.verlauf.length > 1 ? d.verlauf[d.verlauf.length - 2] : null;
    var diff = letzter && vorher ? letzter.wert - vorher.wert : null;
    var wert = letzter ? '<p class="m-wert">' + letzter.wert + '<span>%</span></p><p class="m-wert-text">In <b>' + letzter.genannt + ' von ' + letzter.gesamt + '</b> KI-Antworten genannt' +
      (diff == null ? '' : diff > 0 ? ' · <b class="m-plus">+' + diff + ' Punkte</b>' : diff < 0 ? ' · <b class="m-minus">' + diff + ' Punkte</b>' : ' · unverändert') + '</p><p class="m-klein">Stand ' + esc(datum(letzter.ende || letzter.start, true)) + '</p>' :
      '<p class="m-wert m-wert-leer">k. A.</p><p class="m-wert-text">Noch kein Lauf abgeschlossen.</p>';
    var lauf = d.laufend ? '<div class="m-lauf"><p><b>Lauf läuft:</b> <span id="m-lauf-text">' + d.laufend.erledigt + ' von ' + d.laufend.alle + ' Antworten geprüft</span></p><div class="m-fortschritt"><i id="m-lauf-bar" style="width:' + Math.round((d.laufend.erledigt / Math.max(d.laufend.alle, 1)) * 100) + '%"></i></div><p class="m-klein">Du kannst die Seite offen lassen oder schließen. Wir schicken dir das Ergebnis per Mail.</p></div>' : '';
    zeige(
      '<div class="m-kopfzeile"><div><p class="m-eyebrow">' + esc(p.domain) + (p.aktiv ? '' : ' · pausiert') + '</p><h1>' + esc(p.name) + '</h1></div>' +
      '<div class="m-aktionen">' + (ich.projekte.length > 1 || ich.admin ? '<a class="m-link" href="#liste">Alle Projekte</a>' : '') +
      '<button type="button" class="m-btn m-btn-umriss" id="m-einst-auf">Einstellungen</button>' +
      '<button type="button" class="m-btn" id="m-jetzt"' + (d.darf_starten ? '' : ' disabled title="Ein neuer Lauf ist einmal pro Tag möglich"') + '>Jetzt prüfen</button></div></div>' +
      '<p class="m-meldung" id="m-dash-meldung" hidden></p>' +
      '<section class="m-karte m-held"><div><p class="m-eyebrow">KI-Sichtbarkeit</p>' + wert + '</div><div class="m-held-info">' +
      '<p><b>Getestet in:</b> ' + esc(d.fragen.length + ' Kundenfragen') + '</p><p><b>Nächster Lauf:</b> ' + esc(p.aktiv ? datum(p.naechster_lauf) : 'pausiert') + '</p>' +
      '<p><b>Rhythmus:</b> ' + ({ 7: 'wöchentlich', 14: 'alle 2 Wochen', 30: 'monatlich' }[p.intervall_tage] || p.intervall_tage + ' Tage') + '</p></div>' + lauf + '</section>' +
      verlaufHtml(d.verlauf) +
      '<div id="m-ergebnis-bereich">' + ergebnisseHtml(d.auswertung) + '</div>' +
      einstellungenHtml(d));
    var mel = document.getElementById('m-dash-meldung');
    document.getElementById('m-jetzt').addEventListener('click', function (ev) {
      knopfLaedt(ev.target, true, 'Startet …');
      api('projekte/' + p.id + '/lauf', { method: 'POST' }).then(function () { projektAnsicht(p.id); })
        .catch(function (e) { meldung(mel, e.message, 'fehler'); knopfLaedt(ev.target, false); });
    });
    document.getElementById('m-einst-auf').addEventListener('click', function () {
      var e = document.getElementById('m-einst'); e.hidden = !e.hidden; if (!e.hidden) e.scrollIntoView({ behavior: 'smooth' });
    });
    inhalt.querySelectorAll('.m-balken').forEach(function (b) {
      b.addEventListener('click', function () {
        inhalt.querySelectorAll('.m-balken').forEach(function (x) { x.classList.remove('ist-aktiv'); });
        b.classList.add('ist-aktiv');
        api('laeufe/' + b.dataset.lauf).then(function (r) {
          document.getElementById('m-ergebnis-bereich').innerHTML = ergebnisseHtml(r.auswertung, 'Ergebnisse vom ' + datum(r.lauf.start));
        }).catch(function (e) { meldung(mel, e.message, 'fehler'); });
      });
    });
    einstellungenBinden(d);
    if (d.laufend) weiter(p.id);
  }

  /* Laufenden Lauf vom Browser aus voranbringen (3 Antworten pro Aufruf) und Fortschritt zeigen */
  function weiter(id) {
    api('projekte/' + id + '/weiter', { method: 'POST' }).then(function (r) {
      if (r.fertig || r.abgeschlossen) { projektAnsicht(id); return; }
      return api('projekte/' + id).then(function (d) {
        if (!d.laufend) { projektAnsicht(id); return; }
        var t = document.getElementById('m-lauf-text'), b = document.getElementById('m-lauf-bar');
        if (!t) return;
        t.textContent = d.laufend.erledigt + ' von ' + d.laufend.alle + ' Antworten geprüft';
        b.style.width = Math.round(d.laufend.erledigt / Math.max(d.laufend.alle, 1) * 100) + '%';
        abfrage = setTimeout(function () { weiter(id); }, r.bearbeitet ? 300 : 8000);
      });
    }).catch(function () { abfrage = setTimeout(function () { weiter(id); }, 15000); });
  }

  function einstellungenHtml(d) {
    var p = d.projekt;
    return '<section class="m-karte" id="m-einst" hidden><h2>Einstellungen</h2>' +
      '<div class="m-felder"><label>Name des Projekts<input id="m-e-name" value="' + esc(p.name) + '"></label>' +
      '<label>Firmenname<input id="m-e-firma" value="' + esc(p.firma) + '"></label>' +
      '<label>Wie oft prüfen?<select id="m-e-intervall">' + [[30, 'Monatlich'], [14, 'Alle 2 Wochen'], [7, 'Wöchentlich']].map(function (o) { return '<option value="' + o[0] + '"' + (p.intervall_tage === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
      '<label class="m-check"><input type="checkbox" id="m-e-aktiv"' + (p.aktiv ? ' checked' : '') + '> Automatisch prüfen</label></div>' +
      '<h3>Kundenfragen <small>(eine pro Zeile, 3 bis 20)</small></h3><textarea id="m-e-fragen" rows="12">' + esc(d.fragen.map(function (f) { return f.text; }).join('\n')) + '</textarea>' +
      '<div class="m-aktionen"><button type="button" class="m-btn" id="m-e-speichern">Speichern</button><button type="button" class="m-link m-gefahr" id="m-e-loeschen">Projekt löschen</button></div>' +
      '<p class="m-meldung" id="m-e-meldung" hidden></p></section>';
  }
  function einstellungenBinden(d) {
    var p = d.projekt;
    var mel = document.getElementById('m-e-meldung');
    document.getElementById('m-e-speichern').addEventListener('click', function (ev) {
      knopfLaedt(ev.target, true, 'Speichert …');
      api('projekte/' + p.id, { method: 'PUT', body: {
        name: document.getElementById('m-e-name').value,
        firma: document.getElementById('m-e-firma').value,
        intervall_tage: Number(document.getElementById('m-e-intervall').value),
        aktiv: document.getElementById('m-e-aktiv').checked,
        fragen: document.getElementById('m-e-fragen').value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean),
      } }).then(function () { meldung(mel, 'Gespeichert. Die Änderungen gelten ab dem nächsten Lauf.', 'ok'); })
        .catch(function (e) { meldung(mel, e.message, 'fehler'); }).finally(function () { knopfLaedt(ev.target, false); });
    });
    document.getElementById('m-e-loeschen').addEventListener('click', function () {
      if (!confirm('Projekt „' + p.name + '“ mit allen Ergebnissen endgültig löschen?')) return;
      api('projekte/' + p.id, { method: 'DELETE' }).then(function () { location.hash = '#liste'; })
        .catch(function (e) { meldung(mel, e.message, 'fehler'); });
    });
  }

  /* ---------------------------------------------------------- Admin */
  function adminAnsicht() {
    zeige('<p class="m-laedt">Lädt …</p>');
    api('admin').then(function (a) {
      var STATUS = { warte: 'wartet', aktiv: 'aktiv', gesperrt: 'gesperrt' };
      var nutzer = a.nutzer.map(function (n) {
        var aktionen = n.admin ? '<span class="m-klein">Admin</span>' : ['aktiv', 'warte', 'gesperrt'].filter(function (s) { return s !== n.status; }).map(function (s) {
          return '<button type="button" class="m-btn m-btn-klein' + (s === 'aktiv' ? '' : ' m-btn-umriss') + '" data-nutzer="' + n.id + '" data-status="' + s + '">' + { aktiv: 'Freischalten', warte: 'Auf Warten', gesperrt: 'Sperren' }[s] + '</button>';
        }).join(' ');
        return '<tr><td>' + esc(n.email) + '</td><td><span class="m-badge ' + (n.status === 'aktiv' ? 'm-badge-ok' : n.status === 'warte' ? 'm-badge-warn' : 'm-badge-bad') + '">' + esc(STATUS[n.status] || n.status) + '</span></td><td>' + n.projekte + '</td><td>' + esc(datum(n.erstellt)) + '</td><td class="m-rechts">' + aktionen + '</td></tr>';
      }).join('');
      var laeufe = a.laeufe.map(function (l) {
        return '<tr><td>' + esc(datum(l.start, true)) + '</td><td><a href="#projekt/' + l.projekt_id + '">' + esc(l.name) + '</a> <span class="m-dom">' + esc(l.domain) + '</span></td><td>' + (l.status === 'fertig' ? (l.gesamt ? Math.round(l.genannt * 100 / l.gesamt) + ' % (' + l.genannt + '/' + l.gesamt + ')' : 'k. A.') : 'läuft') + '</td></tr>';
      }).join('');
      var warten = a.nutzer.filter(function (n) { return n.status === 'warte'; }).length;
      zeige('<div class="m-kopfzeile"><h1>Admin</h1></div>' +
        '<div class="m-kacheln"><div class="m-kachel"><b>' + a.nutzer.length + '</b>Konten</div><div class="m-kachel"><b>' + warten + '</b>warten auf Freigabe</div><div class="m-kachel"><b>' + a.warteschlange + '</b>offene Antworten</div>' +
        '<div class="m-kachel"><b>' + esc(a.anbieter.join(', ') || 'keiner') + '</b>KI-Anbieter</div><div class="m-kachel"><b>' + (a.mail ? 'an' : 'aus') + '</b>Mailversand</div></div>' +
        '<p class="m-meldung" id="m-admin-meldung" hidden></p>' +
        '<section class="m-karte"><h2>Konten</h2><div class="m-tabelle"><table><thead><tr><th>E-Mail</th><th>Status</th><th>Projekte</th><th>Seit</th><th></th></tr></thead><tbody>' + (nutzer || '<tr><td colspan="5">Noch keine Konten.</td></tr>') + '</tbody></table></div></section>' +
        '<section class="m-karte"><h2>Letzte Läufe</h2><div class="m-tabelle"><table><thead><tr><th>Start</th><th>Projekt</th><th>Ergebnis</th></tr></thead><tbody>' + (laeufe || '<tr><td colspan="3">Noch keine Läufe.</td></tr>') + '</tbody></table></div></section>');
      inhalt.querySelectorAll('[data-nutzer]').forEach(function (b) {
        b.addEventListener('click', function () {
          knopfLaedt(b, true, '…');
          api('admin/nutzer/' + b.dataset.nutzer, { method: 'POST', body: { status: b.dataset.status } }).then(adminAnsicht)
            .catch(function (e) { meldung(document.getElementById('m-admin-meldung'), e.message, 'fehler'); knopfLaedt(b, false); });
        });
      });
    }).catch(function (e) { zeige('<div class="m-karte"><p>' + esc(e.message) + '</p></div>'); });
  }

  start();
})();
