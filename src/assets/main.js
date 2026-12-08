// AICE – gemeinsames Script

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
document.querySelectorAll("form[data-netlify]:not([data-quiz])").forEach(form => {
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
    if (!IS_LOCAL) {
      btn.disabled = true;
      try {
        const res = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(new FormData(form)).toString()
        });
        if (!res.ok) throw new Error(res.status);
      } catch {
        btn.disabled = false;
        alert("Senden fehlgeschlagen. Bitte versuche es erneut.");
        return;
      }
    }
    form.classList.add("sent");
  });
});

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
  const TOTAL = 4;
  let current = 1;

  const ziel = () => (quiz.querySelector('input[name="ziel"]:checked') || {}).value;
  const stepEl = n => n === 2
    ? steps.find(s => s.dataset.step === "2" && s.dataset.branch === ziel())
    : steps.find(s => s.dataset.step === String(n));

  function show(n) {
    current = n;
    steps.forEach(s => {
      const on = s === stepEl(n);
      s.classList.toggle("is-active", on);
      // Nur die Antworten des gewählten Zweigs mitsenden
      if (s.dataset.step === "2") s.querySelectorAll("input").forEach(i => (i.disabled = s.dataset.branch !== ziel()));
    });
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
    if (e.target.type === "radio" && current < 3) setTimeout(() => show(current + 1), 220);
  });
  quiz.querySelectorAll("[data-quiz-next]").forEach(b => b.addEventListener("click", () => { if (valid(current)) show(current + 1); }));
  back.addEventListener("click", () => show(Math.max(1, current - 1)));
  quiz.addEventListener("keydown", e => {
    if (e.key === "Enter" && e.target.tagName === "INPUT" && current === 3) { e.preventDefault(); if (valid(3)) show(4); }
  });

  quiz.addEventListener("submit", async e => {
    e.preventDefault();
    if (!valid(4)) return;
    const btn = quiz.querySelector("button[type=submit]");
    if (!IS_LOCAL) {
      btn.disabled = true;
      try {
        const res = await fetch("/", {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(new FormData(quiz)).toString()
        });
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

  // Buttons auf der Seite, die eine Antwort vorauswählen (z. B. "Umsatz-Sprint anfragen")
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
