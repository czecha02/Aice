/* Druckansicht des Beispielreports (kein Scan, keine Daten). */
(function () {
  'use strict';
  var box = document.getElementById('report');
  window.AICEReport.render(box, window.AICE_BEISPIEL, { allesOffen: true });
  document.getElementById('drucken').addEventListener('click', function () { window.print(); });
  if (!new URLSearchParams(location.search).has('ohnedialog')) setTimeout(function () { window.print(); }, 400);
})();
