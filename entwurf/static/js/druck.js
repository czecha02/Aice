/* Druck-/PDF-Ansicht: lädt den bereits fertigen Report (kein neuer Scan) und rendert ihn
   mit derselben Funktion wie die Webansicht. */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search);
  var box = document.getElementById('report');
  function fertig(data) {
    window.AICEReport.render(box, data, { allesOffen: true });
    document.title = 'Website-Check ' + (data.checks[0].report.domain || '') + ' · Report';
    document.documentElement.setAttribute('data-report-geladen', '1');
    if (!q.has('ohnedialog')) setTimeout(function () { window.print(); }, 300);
  }
  document.getElementById('drucken').addEventListener('click', function () { window.print(); });
  if (q.get('beispiel') === '1') { fertig(window.AICE_BEISPIEL); return; }
  var lauf = (q.get('lauf') || '').replace(/[^a-f0-9]/g, '');
  if (!lauf) { box.textContent = 'Kein Report angegeben.'; return; }
  fetch('/api/report/' + lauf, { headers: { 'Accept': 'application/json' } })
    .then(function (r) { if (!r.ok) throw new Error('nicht vorhanden'); return r.json(); })
    .then(fertig)
    .catch(function () { box.textContent = 'Der Report ist nicht (mehr) vorhanden. Reports liegen nur im Arbeitsspeicher des lokalen Servers.'; });
})();
