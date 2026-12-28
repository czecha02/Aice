/* AICE Website-Check – Report-Darstellung (Webansicht, Druck/PDF und Vorschau nutzen dieselbe Funktion).
   Alle Werte aus fremden Seiten werden ausschließlich als Text gesetzt (textContent), nie als HTML.
   Sprache: <html lang="en"> zeigt alle Beschriftungen auf Englisch, sonst Deutsch. */
(function () {
  'use strict';
  var EN = /^en\b/i.test(document.documentElement.lang || '');
  function T(de, en) { return EN ? en : de; }

  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!Object.prototype.hasOwnProperty.call(attrs, k) || attrs[k] == null || attrs[k] === false) continue;
        if (k === 'text') el.textContent = attrs[k];
        else if (k === 'class') el.className = attrs[k];
        else el.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
      }
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null || c === false) continue;
      if (Array.isArray(c)) c.forEach(function (x) { if (x) el.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
      else el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    }
    return el;
  }

  var STATUS = EN ? {
    ok: 'Met', fehlt: 'Missing', hinweis: 'Note', nicht_geprueft: 'Not checked',
    manuell: 'Check manually', na: 'Not applicable', fehler: 'Error'
  } : {
    ok: 'Erfüllt', fehlt: 'Fehlt', hinweis: 'Hinweis', nicht_geprueft: 'Nicht geprüft',
    manuell: 'Manuell prüfen', na: 'Nicht anwendbar', fehler: 'Fehler'
  };

  var ROWS = EN ? [
    ['erreichbar', 'Reachability'], ['https', 'HTTPS on the final address'], ['titel', 'Page title'],
    ['description', 'Meta description'], ['canonical', 'Canonical'], ['noindex', 'noindex set'],
    ['h1', 'H1 headings'], ['viewport', 'Viewport (phone)'], ['sprache', 'Language (lang)'],
    ['strukturdaten', 'Structured data'], ['alt', 'Images without alt']
  ] : [
    ['erreichbar', 'Erreichbarkeit'], ['https', 'HTTPS-Endziel'], ['titel', 'Seitentitel'],
    ['description', 'Meta-Description'], ['canonical', 'Canonical'], ['noindex', 'noindex gesetzt'],
    ['h1', 'H1-Überschriften'], ['viewport', 'Viewport (Handy)'], ['sprache', 'Sprache (lang)'],
    ['strukturdaten', 'Strukturierte Daten'], ['alt', 'Bilder ohne alt']
  ];

  function datum(iso) {
    try {
      var d = new Date(iso);
      if (EN) {
        return d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ', ' +
          d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      }
      return d.toLocaleDateString('de-AT', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ', ' +
        d.toLocaleTimeString('de-AT', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
    } catch (e) { return iso; }
  }

  function hostVon(u) {
    try { return new URL(/^https?:\/\//.test(u) ? u : 'https://' + u).hostname; } catch (e) { return String(u || ''); }
  }

  function pill(status) {
    return h('span', { class: 'pill pill-' + status, text: STATUS[status] || status });
  }

  function befundKarte(b) {
    return h('article', { class: 'befund befund-' + b.status },
      h('header', { class: 'befund-kopf' }, h('h5', { text: b.titel }), pill(b.status)),
      h('p', { class: 'befund-beob', text: b.beobachtung }),
      h('dl', { class: 'befund-daten' },
        h('div', null, h('dt', { text: T('Beleg', 'Evidence') }), h('dd', { class: 'beleg', text: b.beleg || T('keine Angabe', 'not specified') })),
        h('div', null, h('dt', { text: T('Quelle', 'Source') }), h('dd', { text: b.quelle })),
        b.status !== 'ok' && b.status !== 'na' ? h('div', null, h('dt', { text: T('Nächster Schritt', 'Next step') }), h('dd', { text: b.naechster_schritt })) : null,
        b.grund && b.status !== 'ok' ? h('div', null, h('dt', { text: T('Warum', 'Why') }), h('dd', { text: b.grund })) : null
      ));
  }

  function fehlerAnsicht(r, opts) {
    var box = h('div', { class: 'report-fehler', role: 'alert' },
      h('p', { class: 'report-fehler-code', text: r.code === 'abgebrochen' ? T('Abgebrochen', 'Cancelled') : T('Kein Report', 'No report') }),
      h('h3', { text: r.meldung }),
      r.detail ? h('p', { class: 'report-fehler-detail', text: r.detail }) : null,
      r.validierte_url ? h('p', { class: 'mini', text: T('Geprüfte Adresse: ', 'Address checked: ') + r.validierte_url }) : null);
    if (opts && opts.aktionen) box.appendChild(opts.aktionen(r));
    return box;
  }

  function vergleichTabelle(checks) {
    var table = h('table', { class: 'vergleich' });
    var cap = h('caption', { text: T('Deine Seite im Vergleich: gleiche Prüfpunkte, gleiche Grenzen, jede Adresse einzeln geprüft.', 'Your page compared: same checkpoints, same limits, each address checked separately.') });
    table.appendChild(cap);
    var thead = h('thead'), tr = h('tr', null, h('th', { scope: 'col', text: T('Prüfpunkt', 'Checkpoint') }));
    checks.forEach(function (c) {
      var r = c.report || {};
      var haupt = c.rolle === 'haupt';
      tr.appendChild(h('th', { scope: 'col', class: haupt ? 'ist-haupt' : null },
        h('span', { class: 'v-rolle', text: haupt ? T('Deine Seite', 'Your page') : T('Vergleich', 'Comparison') }),
        h('span', { class: 'v-domain', text: r.domain || hostVon(r.final_url || r.validierte_url || c.eingabe) }),
        h('span', { class: 'v-meta', text: (r.final_url || r.validierte_url || c.eingabe) }),
        h('span', { class: 'v-meta', text: r.erstellt ? datum(r.erstellt) : '' })));
    });
    thead.appendChild(tr);
    table.appendChild(thead);
    var tbody = h('tbody');
    ROWS.forEach(function (row) {
      var tr = h('tr', null, h('th', { scope: 'row', text: row[1] }));
      checks.forEach(function (c) {
        var r = c.report || {};
        var label = (c.rolle === 'haupt' ? T('Deine Seite · ', 'Your page · ') : T('Vergleich ', 'Comparison ') + c.rolle.replace('vergleich', '') + ' · ') + (r.domain || hostVon(r.final_url || r.validierte_url || c.eingabe));
        var cell;
        if (r.status === 'fehler') {
          cell = row[0] === 'erreichbar'
            ? h('td', { 'data-label': label, class: 'v-fehler' }, h('span', { text: r.meldung }), r.detail ? h('span', { class: 'v-meta', text: r.detail }) : null)
            : h('td', { 'data-label': label, class: 'v-ng', text: T('Nicht geprüft (Seite nicht ausgewertet)', 'Not checked (page not evaluated)') });
        } else if (!r.vergleich || !r.vergleich[row[0]]) {
          cell = h('td', { 'data-label': label, class: 'v-ng', text: T('Nicht gemessen', 'Not measured') });
        } else {
          var v = r.vergleich[row[0]];
          cell = h('td', { 'data-label': label, class: 'v-' + v.status }, pill(v.status), h('span', { class: 'v-wert', text: v.wert }));
        }
        if (c.rolle === 'haupt') cell.classList.add('ist-haupt');
        tr.appendChild(cell);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    return h('section', { class: 'report-vergleich', 'aria-label': T('Vergleich', 'Comparison') },
      h('h4', { text: T('Deine Seite im Vergleich', 'Your page compared') }),
      h('p', { class: 'mini', text: T('Vergleichsadressen hast du selbst gewählt. Nicht erreichte Seiten werden nicht abgewertet, sondern als „nicht geprüft“ gezeigt.', 'You chose the comparison addresses yourself. Pages that could not be reached are not marked down but shown as “not checked”.') }),
      h('div', { class: 'vergleich-scroll' }, table));
  }

  function render(container, data, opts) {
    opts = opts || {};
    container.textContent = '';
    var checks = data.checks || [];
    var main = checks[0] && checks[0].report;
    if (!main) return;
    if (main.status === 'fehler') {
      container.appendChild(fehlerAnsicht(main, opts));
      return;
    }
    var beispiel = main.art === 'beispiel';
    var root = h('div', { class: 'report' + (beispiel ? ' ist-beispiel' : ''), 'data-report-id': main.id });

    root.appendChild(h('header', { class: 'report-kopf' },
      beispiel ? h('p', { class: 'beispiel-marke', text: T('Beispielreport · kein Live-Scan · erfundene Beispiel-Domain', 'Sample report · not a live scan · invented sample domain') }) : null,
      h('p', { class: 'report-eyebrow', text: T('Website-Check', 'Website check') }),
      h('h3', { class: 'report-domain', text: main.domain }),
      h('dl', { class: 'report-meta' },
        h('div', null, h('dt', { text: T('Geprüfte Endadresse', 'Final address checked') }), h('dd', { class: 'beleg', text: main.final_url })),
        main.weiterleitungen && main.weiterleitungen.length ? h('div', null, h('dt', { text: T('Weiterleitungen', 'Redirects') }), h('dd', { text: main.weiterleitungen.length + ' (' + main.weiterleitungen.map(function (w) { return w.status; }).join(', ') + ')' })) : null,
        h('div', null, h('dt', { text: T('Prüfzeitpunkt', 'Time of check') }), h('dd', { text: datum(main.erstellt) })),
        h('div', null, h('dt', { text: 'Status' }), h('dd', { text: main.status === 'teilreport' ? T('Teilreport (einzelne Punkte nicht geprüft)', 'Partial report (some points not checked)') : T('Vollständig für den Prüfumfang', 'Complete for the scope of the check') })),
        h('div', null, h('dt', { text: T('Report-ID', 'Report ID') }), h('dd', { class: 'beleg', text: main.id }))),
      h('p', { class: 'report-kurz' }, h('strong', { text: T('Kurzbefund: ', 'Summary: ') }), main.kurzbefund)));

    var tiles = h('ul', { class: 'report-kacheln' });
    main.kategorien.forEach(function (k) {
      tiles.appendChild(h('li', { class: 'kachel' },
        h('span', { class: 'kachel-titel', text: k.titel }),
        k.geprueft ? h('span', { class: 'kachel-zahl' }, h('b', { text: String(k.erfuellt) }), T(' von ', ' of ') + k.geprueft) : h('span', { class: 'kachel-zahl', text: T('Nicht geprüft', 'Not checked') }),
        h('span', { class: 'kachel-sub', text: k.geprueft ? T('geprüften Punkten erfüllt', 'points checked met') : '' })));
    });
    root.appendChild(tiles);

    if (main.prioritaeten && main.prioritaeten.length) {
      var ol = h('ol', { class: 'report-prio' });
      main.prioritaeten.forEach(function (p) {
        ol.appendChild(h('li', null,
          h('div', { class: 'prio-kopf' }, h('strong', { text: p.titel }), pill(p.status), h('span', { class: 'mini', text: p.kategorie })),
          p.grund ? h('p', { text: p.grund }) : null,
          h('p', null, h('span', { class: 'prio-label', text: T('Nächster Schritt: ', 'Next step: ') }), p.naechster_schritt)));
      });
      root.appendChild(h('section', { class: 'report-block', 'aria-label': T('Wichtigste Korrekturen', 'Most important fixes') },
        h('h4', { text: T('Wichtigste Korrekturen, in dieser Reihenfolge', 'Most important fixes, in this order') }), ol));
    }

    main.kategorien.forEach(function (k) {
      var zahl = k.geprueft ? k.erfuellt + T(' von ', ' of ') + k.geprueft + T(' erfüllt', ' met') : T('Nicht geprüft', 'Not checked');
      var grid = h('div', { class: 'befunde' });
      k.befunde.forEach(function (b) { grid.appendChild(befundKarte(b)); });
      if (opts.allesOffen) {
        // Druck/PDF: alles sichtbar, Überschrift bleibt beim ersten Befund
        root.appendChild(h('section', { class: 'report-kat report-kat-druck' },
          h('h4', { class: 'report-kat-titel' }, h('span', { text: k.titel }), h('span', { class: 'mini', text: zahl })), grid));
      } else {
        root.appendChild(h('details', { class: 'report-kat' },
          h('summary', null, h('span', { text: k.titel }), h('span', { class: 'mini', text: zahl })), grid));
      }
    });

    if (checks.length > 1) root.appendChild(vergleichTabelle(checks));

    var ng = h('ul', { class: 'report-ng' });
    (main.nicht_gemessen || []).forEach(function (n) { ng.appendChild(h('li', null, h('strong', { text: n.titel + ': ' }), n.grund)); });
    root.appendChild(h('section', { class: 'report-block report-grenzen', 'aria-label': T('Grenzen', 'Limits') },
      h('h4', { text: T('Nicht gemessen und Grenzen', 'Not measured and limits') }), ng,
      h('p', { class: 'mini' }, h('strong', { text: T('Methode: ', 'Method: ') }), main.methode)));

    container.appendChild(root);
  }

  window.AICEReport = { render: render, h: h, STATUS: STATUS, datum: datum };
})();
