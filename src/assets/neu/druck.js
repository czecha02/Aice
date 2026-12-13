/* Druckansicht: Beispielreport (?beispiel=1) oder der gerade geprüfte Report (?bericht=1, aus diesem Browser-Tab). */
(function () {
  'use strict';
  var q = new URLSearchParams(location.search);
  var box = document.getElementById('report');
  var data = null;
  if (q.get('bericht') === '1') {
    try { data = JSON.parse(sessionStorage.getItem('aice-report') || 'null'); } catch (e) { data = null; }
  } else {
    data = window.AICE_BEISPIEL;
  }
  document.getElementById('drucken').addEventListener('click', function () { window.print(); });
  if (!data) { box.textContent = 'Kein Report vorhanden. Bitte den Check auf www.myaice.de erneut starten.'; return; }
  window.AICEReport.render(box, data, { allesOffen: true });
  var r = data.checks[0].report || {};
  if (r.art !== 'beispiel') {
    document.querySelector('.js-druck-hinweis').textContent = 'Website-Check vom ' + new Date(r.erstellt).toLocaleDateString('de-AT') + '. Im Druckdialog „Als PDF sichern“ wählen.';
    document.querySelector('.js-druck-kopf').textContent = 'Website-Check · ' + (r.domain || r.eingabe || '');
    document.title = 'Website-Check ' + (r.domain || '') + ' | AICE';
  }
  if (!q.has('ohnedialog')) setTimeout(function () { window.print(); }, 400);
})();
