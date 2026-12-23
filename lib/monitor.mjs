/* AICE Monitor: KI-Sichtbarkeit im Abo.
   Datenbank: Cloudflare D1, Binding "DB" (Schema: monitor/schema.sql).
   Login:     Link per E-Mail (Resend), nur Hashes von Tokens in der Datenbank, Sitzung als HttpOnly-Cookie (30 Tage).
   Freigabe:  Neue Konten stehen auf "warte", bis ein Admin sie freischaltet. Admins: Secret MONITOR_ADMINS (Komma-Liste).
   Läufe:     Pro Lauf ein Ergebnis je Frage und KI-Anbieter. Abgearbeitet wird in kleinen Portionen
              (Dashboard-Aufrufe und Cron), damit keine Anfrage an das Zeitlimit von Cloudflare stößt. */
import { interneBlindkopie } from './aice-mail-kopie.mjs';
import { monitorAnbieter, monitorVorschlag, monitorFrage, registrierbar } from './ki-analyse.mjs';

export const COOKIE = 'aice_sitzung';
const TAG = 24 * 60 * 60 * 1000;
const SITZUNG_MS = 30 * TAG;
const LINK_MS = 20 * 60 * 1000;
const MAX_LINKS_PRO_STUNDE = 3;
const MAX_FRAGEN = 20;
const MAX_VERSUCHE = 3;
const HAENGT_MS = 6 * 60 * 1000; // "arbeit" länger als das gilt als abgebrochen und wird neu vergeben
const STANDARD_VON = 'AICE Monitor <report@myaice.de>';
const STANDARD_AN = 'hallo@myaice.de';

export class MonitorFehler extends Error {
  constructor(status, meldung) { super(meldung); this.status = status; }
}

export const jetzt = () => Date.now();

/* ------------------------------------------------------------ kleine Helfer */
function hex(bytes) { return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join(''); }
export async function sha256(text) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
}
function zufall(n = 32) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
const kurz = (v, n) => { const t = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n - 1) + '…'; };
const jsonAus = (t, alt) => { try { return t ? JSON.parse(t) : alt; } catch (e) { return alt; } };

export function admins(env) {
  return String(env.MONITOR_ADMINS || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
}
export function istAdmin(env, email) { return admins(env).includes(String(email || '').toLowerCase()); }

export function emailGueltig(e) {
  return typeof e === 'string' && e.length <= 200 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i.test(e);
}

/* URL normalisieren; nur öffentliche http(s)-Adressen */
export function normalisiereUrl(roh) {
  let u = String(roh || '').trim();
  if (!u) throw new MonitorFehler(400, 'Bitte gib eine Website an.');
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  let url;
  try { url = new URL(u); } catch (e) { throw new MonitorFehler(400, 'Diese Adresse ist keine gültige Website.'); }
  const host = url.hostname.toLowerCase();
  if (!/\./.test(host) || /^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(host) || /^\d+\.\d+\.\d+\.\d+$/.test(host)) {
    throw new MonitorFehler(400, 'Diese Adresse ist keine öffentliche Website.');
  }
  return { url: url.origin + (url.pathname === '/' ? '/' : url.pathname), domain: registrierbar(host) };
}

function db(env) {
  if (!env.DB) throw new MonitorFehler(503, 'Der Monitor ist noch nicht eingerichtet (Datenbank fehlt).');
  return env.DB;
}

/* ------------------------------------------------------------ Mail (Resend) */
export async function sendeMail(env, { an, betreff, html, text, intern = false }) {
  if (!env.RESEND_API_KEY) throw new MonitorFehler(503, 'Der Mailversand ist noch nicht eingerichtet.');
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { authorization: 'Bearer ' + env.RESEND_API_KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ from: env.MONITOR_MAIL_VON || env.REPORT_MAIL_VON || STANDARD_VON, to: [an], ...(intern ? interneBlindkopie(env, an) : {}), subject: betreff, html, text }),
  });
  if (!r.ok) throw new Error('Resend ' + r.status + ': ' + (await r.text()).slice(0, 300));
}

function mailRahmen(inhalt) {
  return `<div style="font:15px/1.55 Arial,Helvetica,sans-serif;color:#1d2a3e;max-width:560px;margin:0 auto;padding:24px">
<p style="font:600 13px/1 Arial,sans-serif;letter-spacing:.14em;color:#0f2a52;margin:0 0 24px">AICE MONITOR</p>${inhalt}
<p style="color:#5a6273;font-size:12.5px;margin-top:32px;border-top:1px solid #e1e5f0;padding-top:14px">AICE · Wien und Mainz · myaice.de</p></div>`;
}
const knopf = (href, text) => `<p style="margin:26px 0"><a href="${esc(href)}" style="background:#0f2a52;color:#fff;text-decoration:none;padding:13px 22px;border-radius:10px;font-weight:bold;display:inline-block">${esc(text)}</a></p>`;

/* ------------------------------------------------------------ Login */
const loginZaehler = new Map(); // IP -> Zeitpunkte (pro Isolate, zusätzlich zur Grenze pro E-Mail)

export async function loginAnfordern(env, { email, origin, ip, dev }) {
  const d = db(env);
  email = String(email || '').trim().toLowerCase();
  if (!emailGueltig(email)) throw new MonitorFehler(400, 'Bitte gib eine gültige E-Mail-Adresse an.');
  const t = jetzt();
  const l = (loginZaehler.get(ip) || []).filter(x => t - x < 60 * 60 * 1000);
  if (l.length >= 10) throw new MonitorFehler(429, 'Zu viele Anfragen. Bitte versuche es in einer Stunde noch einmal.');
  l.push(t); loginZaehler.set(ip, l);
  if (loginZaehler.size > 5000) loginZaehler.clear();

  let n = await d.prepare('SELECT id, status FROM nutzer WHERE email = ?').bind(email).first();
  let neu = false;
  if (!n) {
    await d.prepare('INSERT OR IGNORE INTO nutzer (email, status, sprache, erstellt) VALUES (?, ?, ?, ?)')
      .bind(email, istAdmin(env, email) ? 'aktiv' : 'warte', 'de', t).run();
    n = await d.prepare('SELECT id, status FROM nutzer WHERE email = ?').bind(email).first();
    neu = true;
  }
  if (n.status === 'gesperrt') return { ok: true }; // keine Auskunft nach außen
  const anzahl = await d.prepare('SELECT COUNT(*) AS c FROM login_links WHERE nutzer_id = ? AND erstellt > ?').bind(n.id, t - 60 * 60 * 1000).first();
  if (anzahl && anzahl.c >= MAX_LINKS_PRO_STUNDE) throw new MonitorFehler(429, 'Wir haben dir gerade schon Links geschickt. Bitte sieh in dein Postfach oder versuche es später.');

  const token = zufall();
  await d.batch([
    d.prepare('DELETE FROM login_links WHERE ablauf < ?').bind(t),
    d.prepare('INSERT INTO login_links (hash, nutzer_id, ablauf, erstellt) VALUES (?, ?, ?, ?)').bind(await sha256(token), n.id, t + LINK_MS, t),
  ]);
  const link = `${origin}/app/?login=${encodeURIComponent(token)}`;
  if (dev && !env.RESEND_API_KEY) return { ok: true, devLink: link }; // nur lokal ohne Mailversand
  await sendeMail(env, {
    an: email,
    betreff: 'Dein Login für den AICE Monitor',
    html: mailRahmen(`<p>Hallo,</p><p>mit diesem Link meldest du dich beim AICE Monitor an. Er gilt 20 Minuten und nur einmal.</p>${knopf(link, 'Jetzt anmelden')}<p style="color:#5a6273;font-size:13px">Du hast keinen Login angefordert? Dann ignoriere diese Mail einfach.</p>`),
    text: `Mit diesem Link meldest du dich beim AICE Monitor an (20 Minuten gültig):\n${link}\n\nDu hast keinen Login angefordert? Dann ignoriere diese Mail.`,
  });
  if (neu && !istAdmin(env, email)) {
    // Admin über neue Anmeldung informieren (Fehler hier sind nicht kritisch)
    try {
      await sendeMail(env, {
        an: env.MONITOR_MAIL_AN || env.REPORT_MAIL_AN || STANDARD_AN,
        intern: true,
        betreff: 'Neue Anmeldung im AICE Monitor: ' + email,
        html: mailRahmen(`<p>Neue Anmeldung: <b>${esc(email)}</b></p><p>Freischalten im Admin-Bereich:</p>${knopf(origin + '/app/#admin', 'Admin öffnen')}`),
        text: `Neue Anmeldung: ${email}\nFreischalten: ${origin}/app/#admin`,
      });
    } catch (e) { console.log('monitor: Admin-Mail fehlgeschlagen', String(e)); }
  }
  return { ok: true };
}

export async function loginBestaetigen(env, token) {
  const d = db(env);
  if (!token || typeof token !== 'string' || token.length > 200) throw new MonitorFehler(400, 'Dieser Link ist ungültig.');
  const h = await sha256(token);
  const link = await d.prepare('SELECT nutzer_id, ablauf FROM login_links WHERE hash = ?').bind(h).first();
  if (!link || link.ablauf < jetzt()) throw new MonitorFehler(400, 'Dieser Link ist abgelaufen oder wurde schon benutzt. Fordere einfach einen neuen an.');
  const sitzung = zufall();
  const t = jetzt();
  await d.batch([
    d.prepare('DELETE FROM login_links WHERE hash = ?').bind(h),
    d.prepare('DELETE FROM sitzungen WHERE ablauf < ?').bind(t),
    d.prepare('INSERT INTO sitzungen (hash, nutzer_id, ablauf) VALUES (?, ?, ?)').bind(await sha256(sitzung), link.nutzer_id, t + SITZUNG_MS),
  ]);
  return sitzung;
}

export function cookieSetzen(wert, sicher) {
  return `${COOKIE}=${wert}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SITZUNG_MS / 1000}${sicher ? '; Secure' : ''}`;
}
export function cookieLoeschen(sicher) {
  return `${COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${sicher ? '; Secure' : ''}`;
}
function cookieWert(request) {
  const c = request.headers.get('cookie') || '';
  const m = c.match(new RegExp('(?:^|;\\s*)' + COOKIE + '=([^;]+)'));
  return m ? m[1] : '';
}

/* Angemeldeter Nutzer aus dem Cookie oder null */
export async function nutzerAus(request, env) {
  const wert = cookieWert(request);
  if (!wert || !env.DB) return null;
  const n = await env.DB.prepare('SELECT n.id, n.email, n.status, n.sprache FROM sitzungen s JOIN nutzer n ON n.id = s.nutzer_id WHERE s.hash = ? AND s.ablauf > ?')
    .bind(await sha256(wert), jetzt()).first();
  if (!n) return null;
  n.admin = istAdmin(env, n.email);
  if (n.admin && n.status === 'warte') {
    await env.DB.prepare("UPDATE nutzer SET status = 'aktiv' WHERE id = ?").bind(n.id).run();
    n.status = 'aktiv';
  }
  return n;
}

export async function abmelden(request, env) {
  const wert = cookieWert(request);
  if (wert && env.DB) await env.DB.prepare('DELETE FROM sitzungen WHERE hash = ?').bind(await sha256(wert)).run();
}

/* ------------------------------------------------------------ Projekte */
export function darfArbeiten(n) {
  if (!n) throw new MonitorFehler(401, 'Bitte melde dich an.');
  if (n.status !== 'aktiv' && !n.admin) throw new MonitorFehler(403, 'Dein Zugang ist noch nicht freigeschaltet.');
}

export async function projektLaden(env, n, id) {
  const p = await db(env).prepare('SELECT * FROM projekte WHERE id = ?').bind(Number(id) || 0).first();
  if (!p || (p.nutzer_id !== n.id && !n.admin)) throw new MonitorFehler(404, 'Projekt nicht gefunden.');
  return p;
}

function fragenSauber(liste) {
  const seen = new Set();
  return (Array.isArray(liste) ? liste : []).map(f => kurz(f, 200)).filter(f => f && !seen.has(f.toLowerCase()) && seen.add(f.toLowerCase())).slice(0, MAX_FRAGEN);
}

/* KI schlägt Firma und Kundenfragen vor (begrenzt pro Nutzer und Tag) */
const vorschlagZaehler = new Map();
export async function vorschlag(env, n, { url, sprache }) {
  darfArbeiten(n);
  const { url: u, domain } = normalisiereUrl(url);
  const tag = new Date().toISOString().slice(0, 10) + '|' + n.id;
  const c = vorschlagZaehler.get(tag) || 0;
  if (!n.admin && c >= (Number(env.MONITOR_VORSCHLAEGE_PRO_TAG) || 5)) throw new MonitorFehler(429, 'Für heute sind genug Vorschläge erstellt. Du kannst die Fragen auch selbst eintragen.');
  vorschlagZaehler.set(tag, c + 1);
  if (vorschlagZaehler.size > 5000) vorschlagZaehler.clear();
  const v = await monitorVorschlag(env, { url: u, domain, sprache: sprache === 'en' ? 'en' : 'de', anzahl: 15 });
  return { url: u, domain, ...v };
}

export async function projektAnlegen(env, n, b) {
  darfArbeiten(n);
  const d = db(env);
  const { url, domain } = normalisiereUrl(b.url);
  const max = Number(env.MONITOR_MAX_PROJEKTE) || 1;
  const anzahl = await d.prepare('SELECT COUNT(*) AS c FROM projekte WHERE nutzer_id = ?').bind(n.id).first();
  if (!n.admin && anzahl.c >= max) throw new MonitorFehler(403, `In deinem Zugang sind ${max} Projekt${max === 1 ? '' : 'e'} enthalten.`);
  const fragen = fragenSauber(b.fragen);
  if (fragen.length < 3) throw new MonitorFehler(400, 'Bitte trag mindestens 3 Kundenfragen ein.');
  const t = jetzt();
  const intervall = [7, 14, 30].includes(Number(b.intervall_tage)) ? Number(b.intervall_tage) : 30;
  const r = await d.prepare('INSERT INTO projekte (nutzer_id, name, url, domain, firma, sprache, intervall_tage, aktiv, naechster_lauf, erstellt) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)')
    .bind(n.id, kurz(b.name || b.firma || domain, 120), url, domain, kurz(b.firma || '', 120), b.sprache === 'en' ? 'en' : 'de', intervall, t + intervall * TAG, t).run();
  const id = r.meta.last_row_id;
  await d.batch(fragen.map((f, i) => d.prepare('INSERT INTO fragen (projekt_id, text, aktiv, pos) VALUES (?, ?, 1, ?)').bind(id, f, i)));
  const p = await d.prepare('SELECT * FROM projekte WHERE id = ?').bind(id).first();
  const lauf = await starteLauf(env, p);
  return { id, lauf_id: lauf.id };
}

export async function projektAendern(env, n, id, b) {
  darfArbeiten(n);
  const d = db(env);
  const p = await projektLaden(env, n, id);
  const name = b.name !== undefined ? kurz(b.name, 120) || p.name : p.name;
  const firma = b.firma !== undefined ? kurz(b.firma, 120) : p.firma;
  const aktiv = b.aktiv !== undefined ? (b.aktiv ? 1 : 0) : p.aktiv;
  const intervall = [7, 14, 30].includes(Number(b.intervall_tage)) ? Number(b.intervall_tage) : p.intervall_tage;
  const stmts = [d.prepare('UPDATE projekte SET name = ?, firma = ?, aktiv = ?, intervall_tage = ? WHERE id = ?').bind(name, firma, aktiv, intervall, p.id)];
  if (b.fragen !== undefined) {
    const fragen = fragenSauber(b.fragen);
    if (fragen.length < 3) throw new MonitorFehler(400, 'Bitte trag mindestens 3 Kundenfragen ein.');
    stmts.push(d.prepare('DELETE FROM fragen WHERE projekt_id = ?').bind(p.id));
    fragen.forEach((f, i) => stmts.push(d.prepare('INSERT INTO fragen (projekt_id, text, aktiv, pos) VALUES (?, ?, 1, ?)').bind(p.id, f, i)));
  }
  await d.batch(stmts);
  return { ok: true };
}

export async function projektLoeschen(env, n, id) {
  const p = await projektLaden(env, n, id);
  const d = db(env);
  // D1 erzwingt Fremdschlüssel nicht in jedem Fall: abhängige Zeilen ausdrücklich löschen
  await d.batch([
    d.prepare('DELETE FROM ergebnisse WHERE lauf_id IN (SELECT id FROM laeufe WHERE projekt_id = ?)').bind(p.id),
    d.prepare('DELETE FROM laeufe WHERE projekt_id = ?').bind(p.id),
    d.prepare('DELETE FROM fragen WHERE projekt_id = ?').bind(p.id),
    d.prepare('DELETE FROM projekte WHERE id = ?').bind(p.id),
  ]);
  return { ok: true };
}

export async function projekteListe(env, n) {
  const { results } = await db(env).prepare(`SELECT p.id, p.name, p.domain, p.aktiv, p.naechster_lauf,
      (SELECT l.genannt * 100.0 / l.gesamt FROM laeufe l WHERE l.projekt_id = p.id AND l.status = 'fertig' AND l.gesamt > 0 ORDER BY l.start DESC LIMIT 1) AS wert,
      (SELECT COUNT(*) FROM laeufe l WHERE l.projekt_id = p.id AND l.status = 'laeuft') AS laeuft
    FROM projekte p WHERE p.nutzer_id = ? ORDER BY p.erstellt`).bind(n.id).all();
  return results;
}

/* Alles für das Dashboard eines Projekts */
export async function projektDetails(env, n, id) {
  const d = db(env);
  const p = await projektLaden(env, n, id);
  const [fragen, laeufe] = await Promise.all([
    d.prepare('SELECT id, text FROM fragen WHERE projekt_id = ? AND aktiv = 1 ORDER BY pos').bind(p.id).all(),
    d.prepare('SELECT id, start, ende, status, gesamt, genannt FROM laeufe WHERE projekt_id = ? ORDER BY start DESC LIMIT 24').bind(p.id).all(),
  ]);
  const ls = laeufe.results;
  const laufend = ls.find(l => l.status === 'laeuft') || null;
  const letzter = ls.find(l => l.status === 'fertig' && l.gesamt > 0) || null; // Läufe ohne auswertbare Antwort (alle Fragen fehlgeschlagen) zählen nicht
  let fortschritt = null;
  if (laufend) {
    const f = await d.prepare("SELECT COUNT(*) AS alle, SUM(CASE WHEN status IN ('fertig','fehler') THEN 1 ELSE 0 END) AS erledigt FROM ergebnisse WHERE lauf_id = ?").bind(laufend.id).first();
    fortschritt = { alle: f.alle || 0, erledigt: f.erledigt || 0 };
  }
  const auswertung = letzter ? await laufAuswertung(env, letzter.id) : null;
  return {
    projekt: { id: p.id, name: p.name, url: p.url, domain: p.domain, firma: p.firma, sprache: p.sprache, intervall_tage: p.intervall_tage, aktiv: p.aktiv, naechster_lauf: p.naechster_lauf, letzter_start: p.letzter_start },
    fragen: fragen.results,
    verlauf: ls.filter(l => l.status === 'fertig' && l.gesamt > 0).map(l => ({ id: l.id, start: l.start, wert: l.gesamt ? Math.round(l.genannt * 100 / l.gesamt) : null, genannt: l.genannt, gesamt: l.gesamt })).reverse(),
    laufend: laufend ? { id: laufend.id, start: laufend.start, ...fortschritt } : null,
    letzter: letzter ? { id: letzter.id, start: letzter.start, ende: letzter.ende, wert: letzter.gesamt ? Math.round(letzter.genannt * 100 / letzter.gesamt) : null, genannt: letzter.genannt, gesamt: letzter.gesamt } : null,
    auswertung,
    darf_starten: !laufend && (n.admin || !p.letzter_start || jetzt() - p.letzter_start > TAG),
  };
}

/* Ergebnisse eines Laufs: pro Frage (über Anbieter zusammengefasst), Konkurrenten, Quellen */
export async function laufAuswertung(env, laufId) {
  const { results } = await db(env).prepare('SELECT frage_id, frage_text, anbieter, status, genannt, platz, stattdessen, antwort, quellen FROM ergebnisse WHERE lauf_id = ? ORDER BY id').bind(laufId).all();
  const fragen = new Map();
  const konk = new Map();
  const quellen = new Map();
  for (const e of results) {
    const key = e.frage_text;
    if (!fragen.has(key)) fragen.set(key, { frage: e.frage_text, anbieter: [] });
    const statt = jsonAus(e.stattdessen, []);
    fragen.get(key).anbieter.push({ anbieter: e.anbieter, status: e.status, genannt: e.genannt === 1, platz: e.platz, stattdessen: statt, antwort: e.antwort || '' });
    if (e.status !== 'fertig') continue;
    for (const s of statt) {
      const k = (s.domain || s.name || '').toLowerCase();
      if (!k) continue;
      const alt = konk.get(k) || { name: s.name, domain: s.domain, anzahl: 0 };
      alt.anzahl++; konk.set(k, alt);
    }
    for (const q of jsonAus(e.quellen, [])) {
      let host = '';
      try { host = new URL(q.url).hostname.replace(/^www\./, ''); } catch (err) { continue; }
      const alt = quellen.get(host) || { domain: host, anzahl: 0, beispiel: q.url };
      alt.anzahl++; quellen.set(host, alt);
    }
  }
  return {
    fragen: [...fragen.values()],
    konkurrenten: [...konk.values()].sort((a, b) => b.anzahl - a.anzahl).slice(0, 10),
    quellen: [...quellen.values()].sort((a, b) => b.anzahl - a.anzahl).slice(0, 10),
  };
}

/* ------------------------------------------------------------ Läufe und Warteschlange */
export async function starteLauf(env, p) {
  const d = db(env);
  const offen = await d.prepare("SELECT id FROM laeufe WHERE projekt_id = ? AND status = 'laeuft'").bind(p.id).first();
  if (offen) return offen;
  const anbieter = monitorAnbieter(env);
  if (!anbieter.length) throw new MonitorFehler(503, 'Es ist kein KI-Schlüssel hinterlegt.');
  const { results: fragen } = await d.prepare('SELECT id, text FROM fragen WHERE projekt_id = ? AND aktiv = 1 ORDER BY pos').bind(p.id).all();
  if (!fragen.length) throw new MonitorFehler(400, 'Dieses Projekt hat keine Fragen.');
  const t = jetzt();
  const r = await d.prepare("INSERT INTO laeufe (projekt_id, start, status) VALUES (?, ?, 'laeuft')").bind(p.id, t).run();
  const laufId = r.meta.last_row_id;
  const stmts = [];
  for (const f of fragen) for (const a of anbieter) {
    stmts.push(d.prepare("INSERT INTO ergebnisse (lauf_id, frage_id, frage_text, anbieter, status, aktualisiert) VALUES (?, ?, ?, ?, 'offen', ?)").bind(laufId, f.id, f.text, a.name, t));
  }
  stmts.push(d.prepare('UPDATE projekte SET letzter_start = ? WHERE id = ?').bind(t, p.id));
  await d.batch(stmts);
  return { id: laufId };
}

export async function laufManuell(env, n, id) {
  darfArbeiten(n);
  const p = await projektLaden(env, n, id);
  if (!n.admin && p.letzter_start && jetzt() - p.letzter_start < TAG) throw new MonitorFehler(429, 'Ein neuer Lauf ist einmal pro Tag möglich.');
  return starteLauf(env, p);
}

/* Bis zu max offene Ergebnisse abarbeiten (optional nur für einen Lauf). Gibt die Zahl bearbeiteter zurück. */
export async function verarbeite(env, { laufId = null, max = 4 } = {}) {
  const d = db(env);
  const t = jetzt();
  const bedingung = "(e.status = 'offen' OR (e.status = 'arbeit' AND e.aktualisiert < ?))";
  const sql = `SELECT e.id, e.frage_text, e.anbieter, e.versuche, p.domain, p.firma, p.name, p.sprache
    FROM ergebnisse e JOIN laeufe l ON l.id = e.lauf_id JOIN projekte p ON p.id = l.projekt_id
    WHERE ${bedingung} AND l.status = 'laeuft' ${laufId ? 'AND e.lauf_id = ?' : ''} ORDER BY e.id LIMIT ?`;
  const q = d.prepare(sql);
  const { results } = await (laufId ? q.bind(t - HAENGT_MS, laufId, max) : q.bind(t - HAENGT_MS, max)).all();
  const anbieter = new Map(monitorAnbieter(env).map(a => [a.name, a]));
  // Einträge reservieren, damit parallele Aufrufe nichts doppelt bearbeiten
  const meine = [];
  for (const e of results) {
    const r = await d.prepare(`UPDATE ergebnisse SET status = 'arbeit', aktualisiert = ?, versuche = versuche + 1 WHERE id = ? AND (status = 'offen' OR (status = 'arbeit' AND aktualisiert < ?))`)
      .bind(t, e.id, t - HAENGT_MS).run();
    if (r.meta.changes === 1) meine.push(e);
  }
  await Promise.all(meine.map(async (e) => {
    const anb = anbieter.get(e.anbieter);
    try {
      if (!anb) throw new Error('Anbieter nicht mehr eingerichtet');
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 150000);
      let r;
      try { r = await monitorFrage(anb, { frage: e.frage_text, domain: e.domain, firma: e.firma || e.name, sprache: e.sprache }, ctrl.signal); }
      finally { clearTimeout(timer); }
      await d.prepare("UPDATE ergebnisse SET status = 'fertig', genannt = ?, platz = ?, stattdessen = ?, antwort = ?, quellen = ?, aktualisiert = ? WHERE id = ?")
        .bind(r.genannt ? 1 : 0, r.platz, JSON.stringify(r.stattdessen || []), kurz(r.antwort, 2400), JSON.stringify(r.quellen || []), jetzt(), e.id).run();
    } catch (err) {
      console.log('monitor: Frage fehlgeschlagen', e.id, String(err && err.message || err).slice(0, 200));
      const endgueltig = !anb || e.versuche + 1 >= MAX_VERSUCHE;
      await d.prepare('UPDATE ergebnisse SET status = ?, aktualisiert = ? WHERE id = ?').bind(endgueltig ? 'fehler' : 'offen', jetzt(), e.id).run();
    }
  }));
  return meine.length;
}

/* Läufe ohne offene Ergebnisse abschließen und die Ergebnis-Mail senden */
export async function schliesseFertige(env, origin) {
  const d = db(env);
  const { results } = await d.prepare(`SELECT l.id, l.projekt_id FROM laeufe l WHERE l.status = 'laeuft'
    AND NOT EXISTS (SELECT 1 FROM ergebnisse e WHERE e.lauf_id = l.id AND e.status IN ('offen','arbeit')) LIMIT 20`).all();
  let n = 0;
  for (const l of results) {
    const z = await d.prepare("SELECT SUM(CASE WHEN status = 'fertig' THEN 1 ELSE 0 END) AS gesamt, SUM(CASE WHEN status = 'fertig' AND genannt = 1 THEN 1 ELSE 0 END) AS genannt FROM ergebnisse WHERE lauf_id = ?").bind(l.id).first();
    const r = await d.prepare("UPDATE laeufe SET status = 'fertig', ende = ?, gesamt = ?, genannt = ?, gemailt = 1 WHERE id = ? AND status = 'laeuft'")
      .bind(jetzt(), z.gesamt || 0, z.genannt || 0, l.id).run();
    if (r.meta.changes !== 1) continue; // schon von einem anderen Aufruf abgeschlossen
    n++;
    try { await laufMail(env, l.id, origin); } catch (e) { console.log('monitor: Ergebnis-Mail fehlgeschlagen', l.id, String(e).slice(0, 200)); }
  }
  return n;
}

async function laufMail(env, laufId, origin) {
  if (!env.RESEND_API_KEY) return;
  const d = db(env);
  const l = await d.prepare('SELECT l.*, p.name, p.domain, p.id AS pid, n.email FROM laeufe l JOIN projekte p ON p.id = l.projekt_id JOIN nutzer n ON n.id = p.nutzer_id WHERE l.id = ?').bind(laufId).first();
  if (!l || !l.gesamt) return;
  const vorher = await d.prepare("SELECT gesamt, genannt FROM laeufe WHERE projekt_id = ? AND status = 'fertig' AND gesamt > 0 AND id <> ? ORDER BY start DESC LIMIT 1").bind(l.projekt_id, l.id).first();
  const wert = Math.round(l.genannt * 100 / l.gesamt);
  const alt = vorher && vorher.gesamt ? Math.round(vorher.genannt * 100 / vorher.gesamt) : null;
  const diff = alt == null ? '' : wert > alt ? ` (+${wert - alt} Punkte seit dem letzten Lauf)` : wert < alt ? ` (${wert - alt} Punkte seit dem letzten Lauf)` : ' (unverändert)';
  const a = await laufAuswertung(env, laufId);
  const top = a.konkurrenten.slice(0, 5);
  const link = `${origin}/app/#projekt/${l.pid}`;
  const zeilen = a.fragen.map(f => {
    const ja = f.anbieter.some(x => x.genannt);
    return `<tr><td style="padding:6px 8px;border-bottom:1px solid #e1e5f0">${esc(f.frage)}</td><td style="padding:6px 8px;border-bottom:1px solid #e1e5f0;font-weight:bold;color:${ja ? '#0f766e' : '#b42318'}">${ja ? 'genannt' : 'nicht genannt'}</td></tr>`;
  }).join('');
  await sendeMail(env, {
    an: l.email,
    betreff: `KI-Sichtbarkeit ${l.name}: ${wert} %`,
    html: mailRahmen(`<p>Hallo,</p><p>der neue Lauf für <b>${esc(l.name)}</b> ist fertig. In <b>${l.genannt} von ${l.gesamt}</b> KI-Antworten wurdest du genannt.</p>
<p style="font:600 44px/1 Georgia,serif;color:#0f2a52;margin:18px 0 4px">${wert} %</p><p style="color:#5a6273;margin:0 0 20px">KI-Sichtbarkeit${esc(diff)}</p>
${top.length ? `<p><b>Am häufigsten stattdessen empfohlen:</b> ${top.map(k => esc(k.name) + (k.domain ? ' (' + esc(k.domain) + ')' : '')).join(', ')}</p>` : ''}
<table style="border-collapse:collapse;font-size:14px;width:100%;margin-top:12px">${zeilen}</table>${knopf(link, 'Alle Ergebnisse ansehen')}`),
    text: `KI-Sichtbarkeit ${l.name}: ${wert} %${diff}\nGenannt in ${l.genannt} von ${l.gesamt} Antworten.\n\nAlle Ergebnisse: ${link}`,
  });
}

/* Fällige Projekte starten (Cron) */
export async function faelligeStarten(env) {
  const d = db(env);
  const t = jetzt();
  const { results } = await d.prepare(`SELECT p.*, n.email, n.status AS nstatus FROM projekte p JOIN nutzer n ON n.id = p.nutzer_id
    WHERE p.aktiv = 1 AND p.naechster_lauf <= ? ORDER BY p.naechster_lauf LIMIT 10`).bind(t).all();
  let n = 0;
  for (const p of results) {
    await d.prepare('UPDATE projekte SET naechster_lauf = ? WHERE id = ?').bind(t + p.intervall_tage * TAG, p.id).run();
    if (p.nstatus !== 'aktiv' && !istAdmin(env, p.email)) continue;
    try { await starteLauf(env, p); n++; } catch (e) { console.log('monitor: Lauf nicht gestartet', p.id, String(e).slice(0, 200)); }
  }
  return n;
}

export async function cron(env, origin) {
  const gestartet = await faelligeStarten(env);
  const bearbeitet = await verarbeite(env, { max: Number(env.MONITOR_CRON_MAX) || 6 });
  const abgeschlossen = await schliesseFertige(env, origin);
  return { gestartet, bearbeitet, abgeschlossen };
}

/* ------------------------------------------------------------ Admin */
export async function adminUebersicht(env, n) {
  if (!n || !n.admin) throw new MonitorFehler(403, 'Nur für Admins.');
  const d = db(env);
  const [nutzer, laeufe, offen] = await Promise.all([
    d.prepare('SELECT n.id, n.email, n.status, n.erstellt, (SELECT COUNT(*) FROM projekte p WHERE p.nutzer_id = n.id) AS projekte FROM nutzer n ORDER BY n.erstellt DESC LIMIT 500').all(),
    d.prepare('SELECT l.id, l.start, l.status, l.gesamt, l.genannt, p.name, p.domain, p.id AS projekt_id FROM laeufe l JOIN projekte p ON p.id = l.projekt_id ORDER BY l.start DESC LIMIT 50').all(),
    d.prepare("SELECT COUNT(*) AS c FROM ergebnisse WHERE status IN ('offen','arbeit')").first(),
  ]);
  return {
    nutzer: nutzer.results.map(x => ({ ...x, admin: istAdmin(env, x.email) })),
    laeufe: laeufe.results,
    warteschlange: offen.c,
    anbieter: monitorAnbieter(env).map(a => a.label),
    mail: !!env.RESEND_API_KEY,
  };
}

export async function adminNutzerStatus(env, n, id, status) {
  if (!n || !n.admin) throw new MonitorFehler(403, 'Nur für Admins.');
  if (!['warte', 'aktiv', 'gesperrt'].includes(status)) throw new MonitorFehler(400, 'Unbekannter Status.');
  const d = db(env);
  const ziel = await d.prepare('SELECT id, email, status FROM nutzer WHERE id = ?').bind(Number(id) || 0).first();
  if (!ziel) throw new MonitorFehler(404, 'Nutzer nicht gefunden.');
  await d.prepare('UPDATE nutzer SET status = ? WHERE id = ?').bind(status, ziel.id).run();
  if (status === 'gesperrt') await d.prepare('DELETE FROM sitzungen WHERE nutzer_id = ?').bind(ziel.id).run();
  return { ok: true, vorher: ziel.status, email: ziel.email };
}

/* Freischalt-Mail an den Nutzer (nicht kritisch) */
export async function freischaltMail(env, email, origin) {
  if (!env.RESEND_API_KEY) return;
  try {
    await sendeMail(env, {
      an: email,
      betreff: 'Dein AICE Monitor ist freigeschaltet',
      html: mailRahmen(`<p>Hallo,</p><p>dein Zugang zum AICE Monitor ist freigeschaltet. Leg jetzt dein erstes Projekt an: Website eintragen, Kundenfragen prüfen, fertig.</p>${knopf(origin + '/app/', 'Monitor öffnen')}`),
      text: `Dein Zugang zum AICE Monitor ist freigeschaltet: ${origin}/app/`,
    });
  } catch (e) { console.log('monitor: Freischalt-Mail fehlgeschlagen', String(e).slice(0, 200)); }
}
