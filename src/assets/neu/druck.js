/* Druckansicht: Beispielreport (?beispiel=1) oder der gerade geprüfte Report (?bericht=1, aus diesem Browser-Tab).
   Sprache: <html lang="en"> nutzt den englischen Beispielreport und englische Texte. */
(function () {
  'use strict';
  var EN = /^en\b/i.test(document.documentElement.lang || '');
  var q = new URLSearchParams(location.search);
  var box = document.getElementById('report');
  var data = null;
  if (q.get('bericht') === '1') {
    try { data = JSON.parse(sessionStorage.getItem('aice-report') || 'null'); } catch (e) { data = null; }
  } else {
    data = (EN && window.AICE_BEISPIEL_EN) || window.AICE_BEISPIEL;
  }
  document.getElementById('drucken').addEventListener('click', function () { window.print(); });
  if (!data) { box.textContent = EN ? 'No report available. Please run the check on www.myaice.de again.' : 'Kein Report vorhanden. Bitte den Check auf www.myaice.de erneut starten.'; return; }
  window.AICEReport.render(box, data, { allesOffen: true });
  var r = data.checks[0].report || {};
  if (r.art !== 'beispiel') {
    if (EN) {
      document.querySelector('.js-druck-hinweis').textContent = 'Website check from ' + new Date(r.erstellt).toLocaleDateString('en-GB') + '. Choose “Save as PDF” in the print dialog.';
      document.querySelector('.js-druck-kopf').textContent = 'Website check · ' + (r.domain || r.eingabe || '');
      document.title = 'Website check ' + (r.domain || '') + ' | AICE';
    } else {
      document.querySelector('.js-druck-hinweis').textContent = 'Website-Check vom ' + new Date(r.erstellt).toLocaleDateString('de-AT') + '. Im Druckdialog „Als PDF sichern“ wählen.';
      document.querySelector('.js-druck-kopf').textContent = 'Website-Check · ' + (r.domain || r.eingabe || '');
      document.title = 'Website-Check ' + (r.domain || '') + ' | AICE';
    }
  }
  if (!q.has('ohnedialog')) setTimeout(function () { window.print(); }, 400);
})();
