/* Umsatz-Potenzial-Rechner (Seiten /tools.html und /en/tools.html). Rechnet nur im Browser, sendet nichts. */
(function () {
  var r = document.querySelector('[data-rechner]');
  if (!r) return;
  var en = document.documentElement.lang === 'en';
  var eur = new Intl.NumberFormat(en ? 'en-GB' : 'de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  var zahl = new Intl.NumberFormat(en ? 'en-GB' : 'de-DE', { maximumFractionDigits: 0 });
  function wert(n) {
    var el = r.querySelector('[name="' + n + '"]');
    var v = parseFloat(String(el.value).replace(',', '.'));
    return isFinite(v) && v >= 0 ? v : 0;
  }
  function setze(n, text) { var el = r.querySelector('[data-aus="' + n + '"]'); if (el) el.textContent = text; }
  function rechne() {
    var besucher = wert('besucher'), quote = wert('quote') / 100, wk = wert('warenkorb');
    var pB = wert('plus_besucher') / 100, pQ = wert('plus_quote') / 100, pW = wert('plus_warenkorb') / 100;
    r.querySelectorAll('input[type="range"]').forEach(function (s) {
      var a = r.querySelector('[data-zeigt="' + s.name + '"]'); if (a) a.textContent = '+' + s.value + ' %';
    });
    var heute = besucher * quote * wk;
    var nurB = besucher * (1 + pB) * quote * wk - heute;
    var nurQ = besucher * quote * (1 + pQ) * wk - heute;
    var nurW = besucher * quote * wk * (1 + pW) - heute;
    var neu = besucher * (1 + pB) * quote * (1 + pQ) * wk * (1 + pW);
    var plus = neu - heute;
    setze('kaeufe', zahl.format(besucher * quote));
    setze('heute', eur.format(heute));
    setze('neu', eur.format(neu));
    setze('plus_monat', '+' + eur.format(plus));
    setze('plus_jahr', '+' + eur.format(plus * 12));
    setze('hebel_besucher', '+' + eur.format(nurB));
    setze('hebel_quote', '+' + eur.format(nurQ));
    setze('hebel_warenkorb', '+' + eur.format(nurW));
    var max = Math.max(nurB, nurQ, nurW, 1);
    [['besucher', nurB], ['quote', nurQ], ['warenkorb', nurW]].forEach(function (h) {
      var b = r.querySelector('[data-balken="' + h[0] + '"]'); if (b) b.style.width = Math.round(h[1] / max * 100) + '%';
    });
  }
  r.addEventListener('input', rechne);
  rechne();
})();
