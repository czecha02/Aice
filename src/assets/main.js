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
document.querySelectorAll("form[data-netlify]").forEach(form => {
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
