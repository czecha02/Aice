// Farbvariante zum Vergleichen: ?look=1..4
{ const l = new URLSearchParams(location.search).get("look"); if (l) document.body.dataset.look = l; }
// AICE – gemeinsames Script

// Terminal-Zeile der Startseite: Text tippen
document.querySelectorAll("[data-type]").forEach(el => {
  const text = el.dataset.type;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) { el.textContent = text; return; }
  let i = 0;
  const tick = () => { el.textContent = text.slice(0, ++i); if (i < text.length) setTimeout(tick, 55 + Math.random() * 60); };
  setTimeout(tick, 450);
});

// Mobile-Menü
const nav = document.querySelector(".nav");
const toggle = document.querySelector(".nav-toggle");
if (toggle) {
  toggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    toggle.setAttribute("aria-expanded", open);
  });
}

// Scroll-Animationen
const io = new IntersectionObserver(es => es.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
}), { threshold: 0.12 });
document.querySelectorAll(".reveal").forEach(el => io.observe(el));

// Kontaktformular (Netlify Forms). Lokal wird nichts gesendet.
const IS_LOCAL = location.protocol === "file:" || ["localhost", "127.0.0.1", ""].includes(location.hostname);
document.querySelectorAll("form[data-netlify]:not([data-quiz]), form[data-endpoint]:not([data-quiz]), form[data-mailto]:not([data-quiz])").forEach(form => {
  form.addEventListener("submit", async e => {
    e.preventDefault();
    let ok = true;
    form.querySelectorAll("[required]").forEach(f => {
      const valid = f.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value) : f.value.trim() !== "";
      f.classList.toggle("invalid", !valid);
      if (!valid) ok = false;
    });
    if (!ok) return;
    const btn = form.querySelector("button[type=submit]");
    if (form.dataset.mailto) openMail(form);
    else if (!IS_LOCAL) {
      btn.disabled = true;
      try {
        const res = await sendForm(form);
        if (!res.ok) throw new Error(res.status);
        if (form.getAttribute("name") === "kontakt" && window.aiceConversion) window.aiceConversion("AW-18658341005/rgkFCN_dstUdEI3h_sBF"); // Google Ads: Kontakt
      } catch {
        btn.disabled = false;
        alert("Senden fehlgeschlagen. Bitte versuche es erneut.");
        return;
      }
    }
    form.classList.add("sent");
  });
});

// Senden: an eigenen Endpunkt (z. B. Formspree, für Cloudflare Pages) oder an Netlify Forms
function sendForm(form) {
  const url = form.dataset.endpoint;
  if (url) return fetch(url, { method: "POST", headers: { Accept: "application/json" }, body: new FormData(form) });
  return fetch("/", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(new FormData(form)).toString()
  });
}

// Ohne Formular-Dienst: Antworten als fertige E-Mail im E-Mail-Programm öffnen
const FELDER = { website: "Website-Check für", ziel: "Ziel", stand: "Stand", produkt: "Was ich verkaufe / vorhabe", leistung: "Was passieren soll",
  plattform: "Plattform", start: "Start", name: "Name", email: "E-Mail", link: "Shop / Website / Instagram",
  thema: "Thema", nachricht: "Nachricht" };
function openMail(form) {
  const data = new FormData(form), werte = {};
  for (const [k, v] of data) {
    if (!FELDER[k] || !String(v).trim()) continue;
    (werte[k] = werte[k] || []).push(String(v).trim());
  }
  const zeilen = Object.keys(FELDER).filter(k => werte[k]).map(k => FELDER[k] + ": " + werte[k].join(", "));
  const betreff = (data.get("_subject") || "Anfrage über myaice.de") + (werte.ziel ? " – " + werte.ziel[0] : "");
  const text = "Hallo AICE,\n\nhier meine Anfrage:\n\n" + zeilen.join("\n") + "\n\nViele Grüße\n" + (werte.name ? werte.name[0] : "");
  location.href = "mailto:" + form.dataset.mailto + "?subject=" + encodeURIComponent(betreff) + "&body=" + encodeURIComponent(text);
  track("mail_geoeffnet");
}

// Thema aus URL vorauswählen (z. B. kontakt.html?thema=Werbung schalten)
const thema = new URLSearchParams(location.search).get("thema");
if (thema) document.querySelectorAll("select[name=thema]").forEach(s => {
  [...s.options].forEach(o => { if (o.value === thema) s.value = thema; });
});

// ---------------------------------------------------------------------------
// Funnel-Quiz (Startseite): Schritt für Schritt, verzweigt nach Ziel
const quiz = document.querySelector("form[data-quiz]");
if (quiz) {
  const steps = [...quiz.querySelectorAll(".quiz-step")];
  const back = quiz.querySelector("[data-quiz-back]");
  const bar = quiz.querySelector("[data-quiz-bar]");
  const num = quiz.querySelector("[data-quiz-num]");
  const TOTAL = steps.length;
  let current = 1;
  const stepEl = n => steps[n - 1];

  function show(n) {
    current = n;
    steps.forEach((s, i) => s.classList.toggle("is-active", i === n - 1));
    bar.style.width = (n / TOTAL) * 100 + "%";
    num.textContent = n;
    back.hidden = n === 1;
    const first = stepEl(n).querySelector("input:not([type=radio])");
    if (first && n > 1) first.focus({ preventScroll: true });
    track("quiz_schritt_" + n);
  }

  function valid(n) {
    let ok = true;
    stepEl(n).querySelectorAll("[required]").forEach(f => {
      const v = f.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value) : f.value.trim() !== "";
      f.classList.toggle("invalid", !v);
      if (!v) ok = false;
    });
    return ok;
  }

  // Ein Klick auf eine Antwort = weiter
  quiz.addEventListener("change", e => {
    if (e.target.type === "radio" && current < TOTAL) setTimeout(() => show(current + 1), 220);
  });
  back.addEventListener("click", () => show(Math.max(1, current - 1)));
  quiz.querySelectorAll("[data-quiz-next]").forEach(b => b.addEventListener("click", () => { if (valid(current)) show(current + 1); }));
  quiz.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && current < TOTAL) { e.preventDefault(); if (valid(current)) show(current + 1); }
  });

  quiz.addEventListener("submit", async e => {
    e.preventDefault();
    if (!valid(TOTAL)) return;
    const btn = quiz.querySelector("button[type=submit]");
    if (quiz.dataset.mailto) openMail(quiz);
    else if (!IS_LOCAL) {
      btn.disabled = true;
      try {
        const res = await sendForm(quiz);
        if (!res.ok) throw new Error(res.status);
      } catch {
        btn.disabled = false;
        alert("Senden fehlgeschlagen. Bitte versuche es erneut.");
        return;
      }
    }
    const name = quiz.querySelector('[name="name"]').value.trim();
    quiz.querySelector("[data-quiz-name]").textContent = name ? ", " + name : "";
    quiz.classList.add("sent");
    track("quiz_gesendet");
  });

  // Buttons auf der Seite, die eine Antwort vorauswählen (z. B. "Projekt anfragen")
  document.querySelectorAll("[data-quiz-pick]").forEach(a => a.addEventListener("click", () => {
    const r = quiz.querySelector(`input[name="ziel"][value="${a.dataset.quizPick}"]`);
    if (r && !quiz.classList.contains("sent")) { r.checked = true; show(2); }
  }));

  // Beim Sprung zum Quiz kurz hervorheben
  const wrap = quiz.closest(".fx-quiz-wrap");
  document.querySelectorAll('a[href="#termin"]').forEach(a => a.addEventListener("click", () => {
    if (!wrap) return;
    wrap.classList.remove("quiz-pulse"); void wrap.offsetWidth; wrap.classList.add("quiz-pulse");
  }));

  // Fester Button am Handy: ausblenden, solange das Quiz sichtbar ist
  const sticky = document.querySelector(".fx-sticky");
  if (sticky && wrap) {
    new IntersectionObserver(([en]) => sticky.classList.toggle("hide", en.isIntersecting), { threshold: 0.2 }).observe(wrap);
  }

  show(1);
}

// Optionales Tracking: wird an ein später eingebautes Analyse-Tool übergeben (z. B. dataLayer)
function track(ev) {
  if (window.dataLayer) window.dataLayer.push({ event: ev });
}
