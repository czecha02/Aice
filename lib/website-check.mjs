/* AICE Website-Check – Prüfmotor für Cloudflare Pages Functions (und Node für Tests).
   JavaScript-Fassung von entwurf/aice_check/engine.py, gleiche Befunde und gleiches Report-Format.

   Grundsätze
   - Genau eine eingegebene öffentliche http(s)-Adresse, normaler GET-Abruf, dazu robots.txt desselben Hosts.
     Kein Crawling, keine Formulare, keine Logins, keine Umgehung von Sperren.
   - Jede Adresse (auch jede Weiterleitung) wird per DNS-over-HTTPS aufgelöst; interne, lokale oder
     reservierte Ziele werden abgelehnt. Nur Ports 80/443, keine Zugangsdaten in der URL.
   - Harte Grenzen für Zeit, Antwortgröße, Anfragen und Weiterleitungen.
   - Fremdes HTML wird nur gelesen (eigener Tokenizer), nie ausgeführt und nie roh zurückgegeben.
   - Kein KI-Dienst, kein API-Key, keine Speicherung. */

export const USER_AGENT = 'AICE-Website-Check/1.0 (+https://www.myaice.de/#check; Einzelabruf)';

export const FEHLER = {
  ungueltige_url: 'Die Eingabe ist keine gültige öffentliche http(s)-Adresse.',
  privates_ziel: 'Die Adresse zeigt auf ein internes, lokales oder nicht öffentliches Ziel. Solche Ziele prüfen wir nicht.',
  nicht_erreichbar: 'Die Seite war nicht erreichbar.',
  gesperrt: 'Die Seite verweigert den Abruf. Wir umgehen keine Sperren.',
  zeitueberschreitung: 'Die Seite hat nicht rechtzeitig geantwortet.',
  kein_html: 'Unter der Adresse liegt keine HTML-Seite.',
  zu_viele_weiterleitungen: 'Zu viele Weiterleitungen.',
  tls_fehler: 'Die sichere Verbindung (HTTPS-Zertifikat) konnte nicht aufgebaut werden.',
  abgebrochen: 'Die Prüfung wurde abgebrochen.',
  http_fehler: 'Die Seite hat mit einem Fehlerstatus geantwortet.',
};

/* ------------------------------------------------------------------ Sprache
   Der Check läuft auf Deutsch (Standard) oder Englisch ('en'). Die Sprache kommt vom Client
   (document.documentElement.lang), wird in den Report (report.sprache) und in den versiegelten
   Snapshot (daten.sprache) übernommen und gilt dann auch für KI-Phasen und PDF. Unbekannt -> 'de'. */
export function spracheAus(v) { return v === 'en' ? 'en' : 'de'; }
const tx = (o) => (de, en) => (o && o.sprache === 'en' ? en : de);

export const FEHLER_EN = {
  ungueltige_url: 'The input is not a valid public http(s) address.',
  privates_ziel: 'The address points to an internal, local or non-public destination. We don\'t check destinations like that.',
  nicht_erreichbar: 'The page could not be reached.',
  gesperrt: 'The page refuses to be fetched. We don\'t get around blocks.',
  zeitueberschreitung: 'The page did not respond in time.',
  kein_html: 'There is no HTML page at this address.',
  zu_viele_weiterleitungen: 'Too many redirects.',
  tls_fehler: 'The secure connection (HTTPS certificate) could not be established.',
  abgebrochen: 'The check was cancelled.',
  http_fehler: 'The page responded with an error status.',
};
export function fehlerText(code, sprache) { return (sprache === 'en' ? FEHLER_EN : FEHLER)[code]; }

/* Feste Server-Meldungen aus gemeinsamen Modulen (E-Mail-Prüfung, Siegel), die dort nur auf Deutsch stehen.
   Die Endpunkte übersetzen sie hiermit; unbekannte Texte bleiben unverändert. */
const SERVER_EN = {
  'Bitte gib eine E-Mail-Adresse ein.': 'Please enter an email address.',
  'Bitte gib eine gültige E-Mail-Adresse ein, zum Beispiel name@firma.de.': 'Please enter a valid email address, for example name@company.com.',
  'In dieser Vorschau sind nur Test-Adressen erlaubt, zum Beispiel name@example.com.': 'Only test addresses are allowed in this preview, for example name@example.com.',
  'Nur von der AICE-Seite aus nutzbar.': 'Can only be used from the AICE website.',
  'JSON erwartet.': 'JSON expected.',
  'Anfrage zu groß.': 'Request too large.',
  'Ungültige Anfrage.': 'Invalid request.',
  'Nur POST.': 'POST only.',
  // Meldungen der Endpunkte unter functions/api/website-check/
  'Dieser Report ist abgelaufen. Bitte die Prüfung neu starten.': 'This report has expired. Please start the check again.',
  'Kein gültiger Report. Bitte die Prüfung neu starten.': 'Not a valid report. Please start the check again.',
  'Zu viele Prüfungen in kurzer Zeit. Bitte in ein paar Minuten erneut versuchen.': 'Too many checks in a short time. Please try again in a few minutes.',
  'Bitte eine Adresse angeben.': 'Please enter an address.',
  'Die Prüfung ist fehlgeschlagen.': 'The check failed.',
  'Die Prüfung neu starten.': 'Start the check again.',
  'Die Prüfung ist unerwartet fehlgeschlagen.': 'The check failed unexpectedly.',
  'Der Advanced-Zugang ist abgelaufen. Bitte unter /intern/advanced neu starten.': 'The Advanced access has expired. Please start again at /intern/advanced.',
  'Der ausführliche Report gehört zum Advanced Business Screening.': 'The detailed report is part of the Advanced Business Screening.',
  'Für diesen Report gibt es bereits einen Deep Dive.': 'There is already a deep dive for this report.',
  'Der Zwischenstand der Analyse ist ungültig. Bitte die Prüfung neu starten.': 'The interim state of the analysis is invalid. Please start the check again.',
  'Der KI-Deep-Dive ist gerade nicht verfügbar.': 'The AI deep dive is not available right now.',
  'Für diesen Report läuft bereits ein Deep Dive.': 'A deep dive is already running for this report.',
  'Zu viele Deep Dives in kurzer Zeit. Bitte später erneut versuchen.': 'Too many deep dives in a short time. Please try again later.',
  'Der technische Check oben bleibt gültig. Den Deep Dive später mit einer neuen Prüfung erneut versuchen.': 'The technical check above remains valid. Try the deep dive again later with a new check.',
};
export function serverText(text, sprache) { return (sprache === 'en' && SERVER_EN[text]) || text; }

export const LIMITS = {
  totalMs: 15000, requestMs: 8000, maxBytes: 1500000, robotsMaxBytes: 300000,
  maxRedirects: 4, maxRequests: 6, maxUrlLen: 2048,
};

export class CheckError extends Error {
  constructor(code, detail = '', finalUrl = null) { super(code); this.code = code; this.detail = detail; this.finalUrl = finalUrl; }
}

/* ------------------------------------------------------------------ Adressen */

const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal', '.lan', '.home', '.corp', '.intranet',
  '.test', '.invalid', '.example', '.onion', '.arpa'];

function ipv4Teile(ip) {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (!m) return null;
  const p = m.slice(1).map(Number);
  return p.every(n => n <= 255) ? p : null;
}

function ipv4Oeffentlich(p) {
  const [a, b, c] = p;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 168) return false;
  if (a === 192 && b === 0 && (c === 0 || c === 2)) return false;
  if (a === 192 && b === 88 && c === 99) return false;
  if (a === 198 && (b === 18 || b === 19)) return false;
  if (a === 198 && b === 51 && c === 100) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

function ipv6Gruppen(ip) {
  let s = ip.toLowerCase().replace(/^\[|\]$/g, '');
  if (s.includes('%')) return null;
  let v4 = null;
  const m = /(\d+\.\d+\.\d+\.\d+)$/.exec(s);
  if (m) { v4 = ipv4Teile(m[1]); if (!v4) return null; s = s.slice(0, -m[1].length) + ((v4[0] << 8) | v4[1]).toString(16) + ':' + ((v4[2] << 8) | v4[3]).toString(16); }
  const halves = s.split('::');
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(':') : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const fill = halves.length === 2 ? 8 - left.length - right.length : 0;
  if (fill < 0) return null;
  const g = [...left, ...Array(fill).fill('0'), ...right];
  if (g.length !== 8 || !g.every(x => /^[0-9a-f]{1,4}$/.test(x))) return null;
  return g.map(x => parseInt(x, 16));
}

export function ipIstOeffentlich(ip) {
  const v4 = ipv4Teile(ip);
  if (v4) return ipv4Oeffentlich(v4);
  const g = ipv6Gruppen(ip);
  if (!g) return false;
  // ::ffff:a.b.c.d (IPv4-mapped)
  if (g.slice(0, 5).every(x => x === 0) && g[5] === 0xffff) return ipv4Oeffentlich([g[6] >> 8, g[6] & 255, g[7] >> 8, g[7] & 255]);
  if ((g[0] & 0xe000) !== 0x2000) return false;          // nur 2000::/3 ist global unicast
  if (g[0] === 0x2001 && g[1] === 0x0db8) return false;  // Dokumentation
  if (g[0] === 0x2001 && g[1] < 0x0200) return false;    // 2001::/23 (Sonderzwecke)
  if (g[0] === 0x2002) return false;                     // 6to4
  return true;
}

function istIp(host) { return !!ipv4Teile(host) || !!ipv6Gruppen(host); }

export function validiereUrl(raw, opt = {}) {
  const T = tx(opt);
  if (typeof raw !== 'string') throw new CheckError('ungueltige_url', T('Keine Zeichenkette.', 'Not a text value.'));
  let s = raw.trim();
  if (!s) throw new CheckError('ungueltige_url', T('Leere Eingabe.', 'Empty input.'));
  if (s.length > LIMITS.maxUrlLen) throw new CheckError('ungueltige_url', T('Adresse ist zu lang.', 'The address is too long.'));
  if (/[\s\x00-\x1f]/.test(s)) throw new CheckError('ungueltige_url', T('Adresse enthält Leer- oder Steuerzeichen.', 'The address contains spaces or control characters.'));
  if (!s.includes('://')) {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s) && !/^[^/:]+:\d/.test(s)) throw new CheckError('ungueltige_url', T('Nur http:// und https:// sind erlaubt.', 'Only http:// and https:// are allowed.'));
    s = 'https://' + s;
  }
  let u;
  try { u = new URL(s); } catch (e) { throw new CheckError('ungueltige_url', T('Adresse nicht lesbar.', 'The address could not be read.')); }
  const scheme = u.protocol.replace(':', '');
  if (scheme !== 'http' && scheme !== 'https') throw new CheckError('ungueltige_url', T('Nur http:// und https:// sind erlaubt.', 'Only http:// and https:// are allowed.'));
  if (u.username || u.password || /^[a-z]+:\/\/[^/]*@/i.test(s)) throw new CheckError('ungueltige_url', T('Zugangsdaten in der Adresse sind nicht erlaubt.', 'Login details in the address are not allowed.'));
  let host = u.hostname.replace(/\.$/, '').toLowerCase();   // URL liefert bereits Punycode (IDNA)
  if (!host) throw new CheckError('ungueltige_url', T('Kein Hostname.', 'No host name.'));
  const hostRoh = host.replace(/^\[|\]$/g, '');
  const ip = istIp(hostRoh);
  const testLokal = opt.testLokal && hostRoh === '127.0.0.1';
  const port = u.port ? Number(u.port) : (scheme === 'https' ? 443 : 80);
  if (opt.fixtures && opt.fixtures.kennt(host) && !u.port) { u.hash = ''; return { url: u.href, scheme, host: hostRoh, port, ip: false, fixture: true }; }
  if (u.port && !testLokal && ![80, 443].includes(port)) throw new CheckError('ungueltige_url', T('Nur die Standard-Ports 80 und 443 sind erlaubt.', 'Only the standard ports 80 and 443 are allowed.'));
  if (ip) {
    if (!testLokal && !ipIstOeffentlich(hostRoh)) throw new CheckError('privates_ziel', T(`IP-Adresse ${hostRoh} ist nicht öffentlich.`, `IP address ${hostRoh} is not public.`));
  } else {
    if (host === 'localhost' || BLOCKED_SUFFIXES.some(x => host.endsWith(x))) throw new CheckError('privates_ziel', T(`${host} ist kein öffentlicher Name.`, `${host} is not a public name.`));
    if (!/^[a-z0-9.-]+$/.test(host) || host.includes('..') || !host.includes('.')) throw new CheckError('ungueltige_url', T('Hostname ist keine öffentliche Domain.', 'The host name is not a public domain.'));
  }
  u.hash = '';
  return { url: u.href, scheme, host: hostRoh, port, ip };
}

async function dohAbfrage(name, typ, signal, dohFetch) {
  const r = await dohFetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${typ}`,
    { headers: { accept: 'application/dns-json' }, signal });
  if (!r.ok) throw new Error('DoH ' + r.status);
  const d = await r.json();
  return { status: d.Status, ips: (d.Answer || []).filter(a => a.type === (typ === 'A' ? 1 : 28)).map(a => a.data) };
}

export async function pruefeOeffentlich(t, ctx) {
  const T = tx(ctx);
  if (ctx.testLokal && t.host === '127.0.0.1') return '127.0.0.1';
  if (t.fixture && ctx.fixtures) return '192.0.2.10'; // Dokumentations-Adresse, nur synthetische Testdaten
  if (t.ip) { if (!ipIstOeffentlich(t.host)) throw new CheckError('privates_ziel', T(`${t.host} ist nicht öffentlich.`, `${t.host} is not public.`)); return t.host; }
  let a, aaaa;
  try {
    [a, aaaa] = await Promise.all([dohAbfrage(t.host, 'A', ctx.signal, ctx.dohFetch), dohAbfrage(t.host, 'AAAA', ctx.signal, ctx.dohFetch)]);
  } catch (e) {
    if (ctx.signal.aborted) throw new CheckError('zeitueberschreitung', T('Gesamtzeit für die Prüfung überschritten.', 'The total time for the check was exceeded.'));
    throw new CheckError('nicht_erreichbar', T(`Name ${t.host} konnte nicht aufgelöst werden.`, `The name ${t.host} could not be resolved.`));
  }
  const ips = [...new Set([...a.ips, ...aaaa.ips])];
  if (!ips.length) throw new CheckError('nicht_erreichbar', T(`Name ${t.host} konnte nicht aufgelöst werden.`, `The name ${t.host} could not be resolved.`));
  const bad = ips.filter(ip => !ipIstOeffentlich(ip));
  if (bad.length) throw new CheckError('privates_ziel', T(`${t.host} löst auf nicht öffentliche Adresse auf (${bad[0]}).`, `${t.host} resolves to a non-public address (${bad[0]}).`));
  return ips[0];
}

/* ------------------------------------------------------------------ Abruf */

async function leseBegrenzt(res, max) {
  if (!res.body) return { bytes: new Uint8Array(0), truncated: false };
  const reader = res.body.getReader();
  const teile = []; let total = 0; let truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (total + value.length > max) { teile.push(value.subarray(0, max - total)); total = max; truncated = true; try { await reader.cancel(); } catch (e) { /* egal */ } break; }
    teile.push(value); total += value.length;
  }
  const out = new Uint8Array(total); let o = 0;
  for (const t of teile) { out.set(t, o); o += t.length; }
  return { bytes: out, truncated };
}

async function holeEinmal(t, max, accept, ctx) {
  const T = tx(ctx);
  if (ctx.signal.aborted) throw new CheckError('zeitueberschreitung', T('Gesamtzeit für die Prüfung überschritten.', 'The total time for the check was exceeded.'), t.url);
  if (ctx.requests >= LIMITS.maxRequests) throw new CheckError('zu_viele_weiterleitungen', T('Anfragelimit erreicht.', 'Request limit reached.'));
  ctx.requests += 1;
  const ip = await pruefeOeffentlich(t, ctx);
  if (ctx.melde) ctx.melde('adresse'); // erste Adresse aufgelöst und als öffentlich bestätigt
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), LIMITS.requestMs);
  const abbruch = () => ac.abort();
  ctx.signal.addEventListener('abort', abbruch);
  try {
    let res;
    try {
      res = await ctx.fetch(t.url, { method: 'GET', redirect: 'manual', signal: ac.signal,
        headers: { 'User-Agent': USER_AGENT, Accept: accept, 'Accept-Language': T('de,en;q=0.5', 'en,de;q=0.5') } });
    } catch (e) {
      if (ac.signal.aborted) throw new CheckError('zeitueberschreitung', T(`${t.host} hat nicht rechtzeitig geantwortet.`, `${t.host} did not respond in time.`), t.url);
      const msg = String(e && (e.cause && e.cause.code || e.message) || e);
      if (/cert|ssl|tls/i.test(msg)) throw new CheckError('tls_fehler', T(`TLS-Fehler bei ${t.host}.`, `TLS error at ${t.host}.`), t.url);
      throw new CheckError('nicht_erreichbar', T(`Abruf von ${t.host} fehlgeschlagen.`, `Fetching ${t.host} failed.`), t.url);
    }
    const headers = {};
    res.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; });
    let body = { bytes: new Uint8Array(0), truncated: false };
    if (res.status >= 300 && res.status < 400) { try { await res.body?.cancel(); } catch (e) { /* egal */ } }
    else {
      try { body = await leseBegrenzt(res, max); }
      catch (e) { if (ac.signal.aborted) throw new CheckError('zeitueberschreitung', T(`${t.host} hat nicht rechtzeitig geantwortet.`, `${t.host} did not respond in time.`), t.url); throw new CheckError('nicht_erreichbar', T(`Abruf von ${t.host} abgebrochen.`, `Fetching ${t.host} was interrupted.`), t.url); }
    }
    // Cloudflare meldet Zertifikatsfehler des Ziels als 525/526
    if (res.status === 525 || res.status === 526) throw new CheckError('tls_fehler', T(`TLS-Fehler bei ${t.host} (HTTP ${res.status}).`, `TLS error at ${t.host} (HTTP ${res.status}).`), t.url);
    return { url: t.url, status: res.status, headers, body: body.bytes, truncated: body.truncated, ip };
  } finally {
    clearTimeout(timer);
    ctx.signal.removeEventListener('abort', abbruch);
  }
}

async function holeMitWeiterleitungen(t, max, accept, ctx) {
  const chain = [];
  let current = t;
  for (let i = 0; i <= LIMITS.maxRedirects; i++) {
    const r = await holeEinmal(current, max, accept, ctx);
    if ([301, 302, 303, 307, 308].includes(r.status) && r.headers.location) {
      let nxt;
      try { nxt = new URL(r.headers.location, current.url).href; } catch (e) { nxt = r.headers.location; }
      chain.push({ von: current.url, nach: nxt, status: r.status });
      try { current = validiereUrl(nxt, ctx); }
      catch (e) { e.finalUrl = nxt; e.detail = tx(ctx)(`Weiterleitung auf ${nxt} abgelehnt: ${e.detail}`, `Redirect to ${nxt} rejected: ${e.detail}`); throw e; }
      continue;
    }
    return { resp: r, chain };
  }
  throw new CheckError('zu_viele_weiterleitungen', tx(ctx)(`Mehr als ${LIMITS.maxRedirects} Weiterleitungen.`, `More than ${LIMITS.maxRedirects} redirects.`), current.url);
}

/* ------------------------------------------------------------------ HTML lesen */

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä',
  Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', ndash: '–', mdash: '—', hellip: '…', laquo: '«', raquo: '»', bdquo: '„', ldquo: '“',
  rdquo: '”', lsquo: '‘', rsquo: '’', sbquo: '‚', euro: '€', copy: '©', reg: '®', trade: '™', middot: '·', bull: '•',
  eacute: 'é', egrave: 'è', agrave: 'à', aacute: 'á', ccedil: 'ç', oacute: 'ó', iacute: 'í', uacute: 'ú', ntilde: 'ñ',
  deg: '°', times: '×', shy: '­', zwj: '‍', zwnj: '‌', thinsp: ' ', ensp: ' ', emsp: ' ' };

function entities(s) {
  if (s.indexOf('&') < 0) return s;
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z][a-z0-9]*);?/gi, (m, e) => {
    if (e[0] === '#') {
      const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      try { return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m; } catch (x) { return m; }
    }
    return Object.prototype.hasOwnProperty.call(ENT, e) ? ENT[e] : m;
  });
}

function parseAttrs(s) {
  const a = {};
  const re = /([^\s=\/"'>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  while ((m = re.exec(s))) {
    const v = m[2] ?? m[3] ?? m[4];
    a[m[1].toLowerCase()] = v == null ? '' : entities(v);
  }
  return a;
}

const clean = (s, n = 300) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length <= n ? s : s.slice(0, n - 1) + '…'; };

class PageParser {
  constructor() {
    this.lang = null; this.titleParts = []; this.inTitle = false; this.metas = []; this.links = []; this.headings = [];
    this._h = null; this.imgs = []; this.anchors = []; this._a = null; this.navDepth = 0; this.navCount = 0; this.navLinks = 0;
    this.hasMain = false; this.jsonld = []; this._jsonld = null; this.itemtypes = []; this.textParts = []; this._skip = 0;
  }
  start(tag, a) {
    if (tag === 'html' && a.lang) this.lang = a.lang.trim();
    if (tag === 'title') this.inTitle = true;
    if (tag === 'meta') { const key = (a.name || a.property || a['http-equiv'] || '').toLowerCase(); if (key) this.metas.push([key, a.content || '']); }
    if (tag === 'link' && a.rel) this.links.push([a.rel.toLowerCase(), a.href || '']);
    if (/^h[1-6]$/.test(tag)) this._h = [Number(tag[1]), []];
    if (tag === 'img') { this.imgs.push('alt' in a ? a.alt : null); if (this._a) this._a.img_alt += a.alt || ''; }
    if (tag === 'a') this._a = { href: a.href || '', text: '', aria: a['aria-label'] || a.title || '', img_alt: '', in_nav: this.navDepth > 0 };
    if (tag === 'nav') { this.navDepth += 1; this.navCount += 1; }
    if (tag === 'main' || a.role === 'main') this.hasMain = true;
    if (tag === 'script' && (a.type || '').toLowerCase().trim() === 'application/ld+json') this._jsonld = [];
    if ('itemtype' in a) this.itemtypes.push(a.itemtype);
    if (PageParser.SKIP.has(tag)) this._skip += 1;
  }
  end(tag) {
    if (tag === 'title') this.inTitle = false;
    if (/^h[1-6]$/.test(tag) && this._h) { this.headings.push([this._h[0], clean(this._h[1].join(''), 160)]); this._h = null; }
    if (tag === 'a' && this._a) { if (this._a.in_nav) this.navLinks += 1; this._a.text = clean(this._a.text, 120); this.anchors.push(this._a); this._a = null; }
    if (tag === 'nav' && this.navDepth) this.navDepth -= 1;
    if (tag === 'script' && this._jsonld) { this.jsonld.push(this._jsonld.join('')); this._jsonld = null; }
    if (PageParser.SKIP.has(tag) && this._skip) this._skip -= 1;
  }
  data(d) {
    if (this.inTitle) this.titleParts.push(d);
    if (this._jsonld) { this._jsonld.push(d); return; }
    if (this._h) this._h[1].push(d);
    if (this._a) this._a.text += d;
    if (!this._skip) this.textParts.push(d);
  }
  meta(key) { return this.metas.filter(([k]) => k === key).map(([, c]) => c); }
  feed(html) {
    let i = 0; const n = html.length;
    const tagRe = /<(\/?)([a-zA-Z][^\s\/>]*)/y;
    while (i < n) {
      const lt = html.indexOf('<', i);
      if (lt < 0) { this.data(entities(html.slice(i))); break; }
      if (lt > i) this.data(entities(html.slice(i, lt)));
      if (html.startsWith('<!--', lt)) { const e = html.indexOf('-->', lt + 4); i = e < 0 ? n : e + 3; continue; }
      const c1 = html[lt + 1];
      if (c1 === '!' || c1 === '?') { const e = html.indexOf('>', lt); i = e < 0 ? n : e + 1; continue; }
      tagRe.lastIndex = lt;
      const m = tagRe.exec(html);
      if (!m) { this.data('<'); i = lt + 1; continue; }
      let j = lt + m[0].length, q = null;
      for (; j < n; j++) { const c = html[j]; if (q) { if (c === q) q = null; } else if (c === '"' || c === "'") q = c; else if (c === '>') break; }
      const rest = html.slice(lt + m[0].length, j);
      i = j + 1;
      const name = m[2].toLowerCase();
      if (m[1]) { this.end(name); continue; }
      this.start(name, parseAttrs(rest));
      if (/\/\s*$/.test(rest)) { this.end(name); continue; }
      if (name === 'script' || name === 'style') {
        const re = new RegExp('</' + name + '\\s*>', 'gi');
        re.lastIndex = i;
        const mm = re.exec(html);
        const e = mm ? mm.index : n;
        if (e > i) this.data(html.slice(i, e));
        i = mm ? e + mm[0].length : n;
        this.end(name);
      }
    }
  }
}
PageParser.SKIP = new Set(['script', 'style', 'noscript', 'template', 'svg', 'head']);

export function decodeHtml(bytes, headers) {
  const ct = headers['content-type'] || '';
  let enc = (/charset=([\w-]+)/i.exec(ct) || [])[1];
  if (!enc) {
    const kopf = new TextDecoder('latin1').decode(bytes.subarray(0, 4096));
    enc = (/<meta[^>]+charset=["']?([\w-]+)/i.exec(kopf) || [])[1] || 'utf-8';
  }
  try { return new TextDecoder(enc.toLowerCase()).decode(bytes); }
  catch (e) { return new TextDecoder('utf-8').decode(bytes); }
}

function jsonldTypes(blocks) {
  const types = [], names = []; let invalid = 0;
  const walk = (node, tiefe) => {
    if (tiefe > 40) return;
    if (Array.isArray(node)) { node.forEach(x => walk(x, tiefe + 1)); return; }
    if (node && typeof node === 'object') {
      const t = node['@type'];
      if (typeof t === 'string') types.push(t);
      else if (Array.isArray(t)) t.forEach(x => { if (typeof x === 'string') types.push(x); });
      if (t && typeof node.name === 'string' && node.name) {
        const tt = typeof t === 'string' ? t : (Array.isArray(t) ? t.filter(x => typeof x === 'string').join(',') : '');
        names.push([tt, clean(node.name, 80)]);
      }
      for (const k of ['@graph', 'mainEntity', 'publisher', 'provider', 'brand', 'author', 'itemListElement']) if (k in node) walk(node[k], tiefe + 1);
    }
  };
  for (const raw of blocks) { try { walk(JSON.parse(raw.trim()), 0); } catch (e) { invalid += 1; } }
  return { types, names, invalid };
}

const ORG_TYPES = new Set(['Organization', 'LocalBusiness', 'Store', 'OnlineStore', 'Corporation', 'ProfessionalService',
  'ArtGallery', 'ClothingStore', 'Brand', 'WebSite', 'Person']);
export const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'PerplexityBot', 'ClaudeBot', 'Google-Extended'];

const finding = (id, titel, status, beobachtung, beleg, quelle, naechster_schritt, grund = '', prio = 50) =>
  ({ id, titel, status, beobachtung, beleg, quelle, naechster_schritt, grund, prio });

function joinUrl(base, h) { try { return new URL(h, base).href; } catch (e) { return h; } }

function normUrl(u) {
  try {
    const p = new URL(u);
    return p.protocol + '//' + p.hostname.toLowerCase() + (p.port ? ':' + p.port : '') + (p.pathname.replace(/\/+$/, '') || '/') + (p.search && p.search !== '?' ? p.search : '');
  } catch (e) { return u; }
}

export function analyse(html, finalUrl, headers, robots, truncated, sprache = 'de') {
  const p = new PageParser();
  let parseError = null;
  try { p.feed(html); } catch (e) { parseError = String(e && e.message || e); }

  const title = clean(p.titleParts.join(''), 200);
  const descs = p.meta('description').map(d => clean(d, 400));
  const robotsMeta = [...p.meta('robots'), ...p.meta('googlebot')].map(c => c.toLowerCase());
  const xRobots = (headers['x-robots-tag'] || '').toLowerCase();
  const viewport = p.meta('viewport');
  const canon = p.links.filter(([r]) => r.split(/\s+/).includes('canonical')).map(([, h]) => joinUrl(finalUrl, h));
  const h1 = p.headings.filter(([l]) => l === 1).map(([, t]) => t);
  const words = (p.textParts.join(' ').match(/[\p{L}\p{N}_]{2,}/gu) || []).length;
  const { types, names, invalid } = jsonldTypes(p.jsonld);
  const og = {};
  for (const [k, v] of p.metas) if (k.startsWith('og:')) og[k] = v;

  const T = tx({ sprache });
  const kat = { inhalte: [], technik: [], barrierearm: [], vertrauen: [] };
  const finalHttps = finalUrl.startsWith('https://');
  const KEINE_AKTION = T('Keine Aktion nötig.', 'No action needed.');
  const Q = (s) => T(`„${s}“`, `“${s}”`); // Zitat aus der Seite in landesüblichen Anführungszeichen

  // ---- Technik & Struktur
  kat.technik.push(finding('https', T('HTTPS-Endziel', 'HTTPS on the final address'), finalHttps ? 'ok' : 'fehlt',
    finalHttps ? T('Die geprüfte Endadresse nutzt HTTPS.', 'The final address checked uses HTTPS.') : T('Die Endadresse wird ohne HTTPS ausgeliefert.', 'The final address is served without HTTPS.'),
    finalUrl, T('Endadresse nach Weiterleitungen', 'Final address after redirects'),
    finalHttps ? KEINE_AKTION : T('HTTPS-Zertifikat aktivieren und http dauerhaft auf https weiterleiten.', 'Activate an HTTPS certificate and permanently redirect http to https.'),
    T('Browser warnen bei Seiten ohne HTTPS; Formulare und Vertrauen leiden.', 'Browsers warn about pages without HTTPS; forms and trust suffer.'), 10));

  if (!title) {
    kat.technik.push(finding('titel', T('Seitentitel', 'Page title'), 'fehlt', T('Kein <title> gefunden.', 'No <title> found.'), T('0 Zeichen', '0 characters'), T('<title> im HTML', '<title> in the HTML'),
      T('Eindeutigen Titel mit Angebot und Marke setzen (ca. 30 bis 60 Zeichen).', 'Set a unique title with your offer and brand (about 30 to 60 characters).'), T('Der Titel ist die Überschrift in Suchergebnissen und Browser-Tabs.', 'The title is the headline in search results and browser tabs.'), 15));
  } else {
    const n = title.length, ok = n >= 15 && n <= 65;
    kat.technik.push(finding('titel', T('Seitentitel', 'Page title'), ok ? 'ok' : 'hinweis',
      T(`Titel vorhanden (${n} Zeichen).`, `Title present (${n} characters).`) + (ok ? '' : T(' Länge außerhalb von 15 bis 65 Zeichen.', ' Length outside 15 to 65 characters.')), Q(title), T('<title> im HTML', '<title> in the HTML'),
      ok ? KEINE_AKTION : T('Titel auf etwa 30 bis 60 Zeichen bringen, Angebot zuerst.', 'Bring the title to about 30 to 60 characters, offer first.'),
      T('Zu kurze oder sehr lange Titel werden in Suchergebnissen oft gekürzt oder ersetzt.', 'Titles that are too short or very long are often cut off or replaced in search results.'), 40));
  }

  if (!descs.length || !descs[0]) {
    kat.technik.push(finding('description', T('Meta-Description', 'Meta description'), 'fehlt', T('Keine Meta-Description gefunden.', 'No meta description found.'), T('0 von 1 erwarteten Angaben', '0 of 1 expected entries'),
      '<meta name="description">', T('Kurzbeschreibung (ca. 120 bis 160 Zeichen) mit Angebot und Nutzen ergänzen.', 'Add a short description (about 120 to 160 characters) with your offer and its benefit.'),
      T('Ohne Beschreibung wählen Suchmaschinen selbst einen Textausschnitt.', 'Without a description, search engines pick a text snippet themselves.'), 20));
  } else {
    const n = descs[0].length, ok = n >= 50 && n <= 170;
    kat.technik.push(finding('description', T('Meta-Description', 'Meta description'), ok ? 'ok' : 'hinweis',
      T(`Beschreibung vorhanden (${n} Zeichen).`, `Description present (${n} characters).`) + (ok ? '' : T(' Länge außerhalb von 50 bis 170 Zeichen.', ' Length outside 50 to 170 characters.')) + (descs.length > 1 ? T(` ${descs.length} Angaben gefunden.`, ` ${descs.length} entries found.`) : ''),
      Q(descs[0]), '<meta name="description">', ok ? KEINE_AKTION : T('Beschreibung auf etwa 120 bis 160 Zeichen anpassen.', 'Adjust the description to about 120 to 160 characters.'),
      T('Die Beschreibung erscheint häufig als Text unter dem Suchergebnis.', 'The description often appears as the text below the search result.'), 45));
  }

  if (!canon.length) {
    kat.technik.push(finding('canonical', 'Canonical', 'hinweis', T('Kein Canonical-Link gefunden.', 'No canonical link found.'), T('0 Angaben', '0 entries'), '<link rel="canonical">',
      T('Canonical auf die bevorzugte Adresse dieser Seite setzen.', 'Set the canonical to the preferred address of this page.'), T('Hilft, doppelte Adressen (mit/ohne Parameter, www) einer Seite zuzuordnen.', 'Helps assign duplicate addresses (with/without parameters, www) to one page.'), 55));
  } else {
    const same = normUrl(canon[0]) === normUrl(finalUrl);
    const st = same && canon.length === 1 ? 'ok' : 'hinweis';
    let obs = same ? T('Canonical zeigt auf diese Adresse.', 'The canonical points to this address.') : T('Canonical zeigt auf eine andere Adresse.', 'The canonical points to a different address.');
    if (canon.length > 1) obs += T(` ${canon.length} Canonical-Angaben gefunden.`, ` ${canon.length} canonical entries found.`);
    kat.technik.push(finding('canonical', 'Canonical', st, obs, canon[0], '<link rel="canonical">',
      st === 'ok' ? KEINE_AKTION : T('Prüfen, ob die andere Adresse wirklich die bevorzugte Version ist; nur eine Angabe verwenden.', 'Check whether the other address really is the preferred version; use only one entry.'),
      T('Ein abweichender Canonical bittet Suchmaschinen, eine andere Seite zu bevorzugen.', 'A different canonical asks search engines to prefer another page.'), 35));
  }

  const noindexSrc = [];
  if (robotsMeta.some(c => c.includes('noindex'))) noindexSrc.push(T('<meta name="robots"> enthält noindex', '<meta name="robots"> contains noindex'));
  if (xRobots.includes('noindex')) noindexSrc.push(T('HTTP-Header X-Robots-Tag enthält noindex', 'HTTP header X-Robots-Tag contains noindex'));
  kat.technik.push(finding('noindex', T('Indexierungs-Signal (noindex)', 'Indexing signal (noindex)'), noindexSrc.length ? 'fehlt' : 'ok',
    noindexSrc.length ? T('Die Seite bittet Suchmaschinen ausdrücklich, sie nicht aufzunehmen.', 'The page explicitly asks search engines not to include it.') : T('Kein noindex in Meta-Tag oder Header gefunden.', 'No noindex found in meta tag or header.'),
    noindexSrc.length ? noindexSrc.join('; ') : T(`robots-Meta: ${robotsMeta.join(', ') || 'keine'}; X-Robots-Tag: ${xRobots || 'keiner'}`, `robots meta: ${robotsMeta.join(', ') || 'none'}; X-Robots-Tag: ${xRobots || 'none'}`),
    T('<meta name="robots"> und HTTP-Header', '<meta name="robots"> and HTTP headers'),
    noindexSrc.length ? T('noindex entfernen, falls die Seite gefunden werden soll.', 'Remove noindex if the page should be found.') : KEINE_AKTION,
    T('noindex hält Seiten aus Suchergebnissen fern. Ob die Seite tatsächlich bei Google ist, misst dieser Check nicht.', 'noindex keeps pages out of search results. This check does not measure whether the page is actually on Google.'), 1));

  if (robots.geprueft) {
    const g = (robots.bots || {}).Googlebot;
    const st = g !== false ? 'ok' : 'fehlt';
    kat.technik.push(finding('robots_txt', T('robots.txt für Suchmaschinen', 'robots.txt for search engines'), st,
      robots.hinweis || (g ? T('Googlebot darf diese Adresse laut robots.txt abrufen.', 'According to robots.txt, Googlebot may fetch this address.') : T('robots.txt sperrt Googlebot für diese Adresse.', 'robots.txt blocks Googlebot for this address.')),
      robots.beleg || '', robots.url || 'robots.txt',
      st === 'ok' ? KEINE_AKTION : T('Disallow-Regel prüfen und für öffentliche Seiten aufheben.', 'Check the Disallow rule and lift it for public pages.'),
      T('robots.txt steuert, welche Bereiche Suchmaschinen abrufen dürfen.', 'robots.txt controls which areas search engines may fetch.'), 5));
  } else {
    kat.technik.push(finding('robots_txt', T('robots.txt für Suchmaschinen', 'robots.txt for search engines'), 'nicht_geprueft', T('robots.txt konnte nicht ausgewertet werden.', 'robots.txt could not be evaluated.'),
      robots.grund || T('unbekannt', 'unknown'), robots.url || 'robots.txt', T('Check später erneut starten oder robots.txt im Browser öffnen.', 'Run the check again later or open robots.txt in your browser.'), '', 90));
  }

  const vp = viewport.length ? viewport[0].toLowerCase().replace(/ /g, '') : '';
  const vpOk = vp.includes('width=device-width');
  kat.technik.push(finding('viewport', T('Viewport für Mobilgeräte', 'Viewport for mobile devices'), vpOk ? 'ok' : 'fehlt',
    vpOk ? T('Viewport-Meta mit width=device-width vorhanden.', 'Viewport meta with width=device-width present.') : T('Kein passendes Viewport-Meta gefunden.', 'No suitable viewport meta found.'),
    viewport.length ? viewport[0] : T('keine Angabe', 'not specified'), '<meta name="viewport">',
    vpOk ? KEINE_AKTION : T('<meta name="viewport" content="width=device-width, initial-scale=1"> ergänzen.', 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.'),
    T('Ohne Viewport wird die Seite auf dem Handy verkleinert dargestellt. Ladezeit wurde nicht gemessen.', 'Without a viewport, the page is shown shrunk on phones. Load time was not measured.'), 25));

  const uniq = [...new Set(types)].sort();
  if (p.jsonld.length || p.itemtypes.length) {
    const st = uniq.length && !invalid ? 'ok' : 'hinweis';
    let obs = T(`${p.jsonld.length} JSON-LD-Block/Blöcke, ${p.itemtypes.length} Microdata-Angaben.`, `${p.jsonld.length} JSON-LD block(s), ${p.itemtypes.length} microdata entries.`);
    if (invalid) obs += T(` ${invalid} von ${p.jsonld.length} JSON-LD-Blöcken nicht lesbar.`, ` ${invalid} of ${p.jsonld.length} JSON-LD blocks not readable.`);
    kat.technik.push(finding('strukturdaten', T('Strukturierte Daten', 'Structured data'), st, obs, T('Typen: ', 'Types: ') + (uniq.length ? uniq.slice(0, 12).join(', ') : T('keine erkannt', 'none recognised')),
      'script type="application/ld+json", itemtype',
      st === 'ok' ? KEINE_AKTION : T('Nicht lesbare JSON-LD-Blöcke reparieren (z. B. mit dem Rich-Results-Test).', 'Fix unreadable JSON-LD blocks (e.g. with the Rich Results Test).'),
      T('Strukturierte Daten beschreiben Anbieter, Produkte und Artikel maschinenlesbar.', 'Structured data describes the business, products and articles in a machine-readable way.'), 50));
  } else {
    kat.technik.push(finding('strukturdaten', T('Strukturierte Daten', 'Structured data'), 'hinweis', T('Keine strukturierten Daten gefunden.', 'No structured data found.'),
      T('0 JSON-LD-Blöcke, 0 Microdata-Angaben', '0 JSON-LD blocks, 0 microdata entries'), 'script type="application/ld+json", itemtype',
      T('Organization bzw. Store und passende Seitentypen als JSON-LD ergänzen.', 'Add Organization or Store and matching page types as JSON-LD.'),
      T('Strukturierte Daten beschreiben Anbieter, Produkte und Artikel maschinenlesbar.', 'Structured data describes the business, products and articles in a machine-readable way.'), 50));
  }

  const navOk = p.navCount && p.navLinks;
  kat.technik.push(finding('navigation', 'Navigation', navOk ? 'ok' : 'hinweis',
    p.navCount ? T(`${p.navCount} <nav>-Bereich(e) mit zusammen ${p.navLinks} Links.`, `${p.navCount} <nav> area(s) with ${p.navLinks} links in total.`) : T('Kein <nav>-Element gefunden.', 'No <nav> element found.'),
    T(`${p.navLinks} Links in <nav>, ${p.anchors.length} Links insgesamt`, `${p.navLinks} links in <nav>, ${p.anchors.length} links in total`), T('<nav> und <a> im HTML', '<nav> and <a> in the HTML'),
    navOk ? KEINE_AKTION : T('Hauptmenü in ein <nav>-Element setzen.', 'Put the main menu in a <nav> element.'),
    T('Eine erkennbare Navigation hilft Menschen, Screenreadern und Suchmaschinen, wichtige Seiten zu finden.', 'A recognisable navigation helps people, screen readers and search engines find important pages.'), 60));

  // ---- Inhalte & Antworten
  const H1_TITEL = T('Hauptüberschrift (H1)', 'Main heading (H1)');
  if (h1.length === 1) {
    kat.inhalte.push(finding('h1', H1_TITEL, 'ok', T('Genau eine H1 vorhanden.', 'Exactly one H1 present.'), Q(h1[0]), T('<h1> im HTML', '<h1> in the HTML'), KEINE_AKTION, '', 30));
  } else if (!h1.length) {
    kat.inhalte.push(finding('h1', H1_TITEL, 'fehlt', T('Keine H1 gefunden.', 'No H1 found.'), T('0 H1-Überschriften', '0 H1 headings'), T('<h1> im HTML', '<h1> in the HTML'),
      T('Eine H1 setzen, die Angebot und Thema der Seite nennt.', 'Set an H1 that names the offer and topic of the page.'), T('Die H1 sagt Menschen und Maschinen, worum es auf der Seite geht.', 'The H1 tells people and machines what the page is about.'), 22));
  } else {
    kat.inhalte.push(finding('h1', H1_TITEL, 'hinweis', T(`${h1.length} H1-Überschriften gefunden.`, `${h1.length} H1 headings found.`),
      h1.slice(0, 4).map(Q).join(' | '), T('<h1> im HTML', '<h1> in the HTML'), T('Auf eine H1 reduzieren, weitere als H2 setzen.', 'Reduce to one H1 and set the others as H2.'),
      T('Mehrere H1 machen das Hauptthema weniger eindeutig.', 'Several H1s make the main topic less clear.'), 42));
  }

  const levels = p.headings.map(([l]) => l);
  let skips = 0;
  for (let k = 1; k < levels.length; k++) if (levels[k] > levels[k - 1] + 1) skips += 1;
  const h2 = levels.filter(l => l === 2).length;
  const stU = h2 >= 1 && skips === 0 ? 'ok' : 'hinweis';
  kat.inhalte.push(finding('ueberschriften', T('Gliederung durch Überschriften', 'Structure through headings'), stU,
    T(`${levels.length} Überschriften, davon ${h2} H2; ${skips} Sprung/Sprünge in der Hierarchie (z. B. H1 → H3).`, `${levels.length} headings, ${h2} of them H2; ${skips} skip(s) in the hierarchy (e.g. H1 → H3).`),
    levels.slice(0, 14).map(l => 'H' + l).join(' › ') || T('keine', 'none'), T('<h1> bis <h6> in Dokumentreihenfolge', '<h1> to <h6> in document order'),
    stU === 'ok' ? KEINE_AKTION : T('Abschnitte mit H2/H3 in fortlaufender Ebene gliedern.', 'Structure sections with H2/H3 in consecutive levels.'),
    T('Klare Abschnitte machen Inhalte für Menschen und KI-Assistenten leichter zitierbar.', 'Clear sections make content easier to quote for people and AI assistants.'), 58));

  const stT = words >= 150 ? 'ok' : 'hinweis';
  kat.inhalte.push(finding('textumfang', T('Lesbarer Text im HTML', 'Readable text in the HTML'), stT, T(`Etwa ${words} Wörter lesbarer Text im ausgelieferten HTML.`, `About ${words} words of readable text in the delivered HTML.`),
    T(`${words} Wörter (ohne Skripte, Stile, Head)`, `${words} words (excluding scripts, styles, head)`), T('Textknoten im HTML, ohne Ausführung von JavaScript', 'Text nodes in the HTML, without running JavaScript'),
    stT === 'ok' ? KEINE_AKTION : T('Angebot, Zielgruppe und häufige Fragen als Text auf die Seite bringen.', 'Put your offer, target group and frequently asked questions on the page as text.'),
    T('Inhalte, die erst per JavaScript erscheinen, sehen manche Suchsysteme und KI-Crawler nicht. JavaScript wurde nicht ausgeführt.', 'Some search systems and AI crawlers do not see content that only appears via JavaScript. JavaScript was not run.'), 48));

  const org = names.filter(([t]) => t.split(',').some(x => ORG_TYPES.has(x)));
  const siteName = og['og:site_name'] || '';
  const ANB_TITEL = T('Anbieter maschinenlesbar', 'Business name machine-readable');
  const ANB_QUELLE = T('JSON-LD (Organization/Store/WebSite) bzw. og:site_name', 'JSON-LD (Organization/Store/WebSite) or og:site_name');
  if (org.length || siteName) {
    const ev = org.slice(0, 3).map(([t, n]) => `${t}: ${n}`).join('; ') || `og:site_name: ${siteName}`;
    kat.inhalte.push(finding('anbieter', ANB_TITEL, 'ok', T('Ein Anbietername ist maschinenlesbar hinterlegt.', 'A business name is stored in a machine-readable way.'), ev,
      ANB_QUELLE, KEINE_AKTION, '', 62));
  } else {
    kat.inhalte.push(finding('anbieter', ANB_TITEL, 'hinweis', T('Kein Anbietername in strukturierten Daten oder og:site_name gefunden.', 'No business name found in structured data or og:site_name.'),
      T('0 Organization/Store-Angaben, kein og:site_name', '0 Organization/Store entries, no og:site_name'), ANB_QUELLE,
      T('Organization- oder Store-Angabe mit Name, Adresse und Logo ergänzen.', 'Add an Organization or Store entry with name, address and logo.'), T('So lässt sich eindeutig zuordnen, wer hinter dem Angebot steht.', 'This makes it clear who is behind the offer.'), 52));
  }

  kat.inhalte.push(finding('angebot', T('Thema und Angebot erkennbar', 'Topic and offer recognisable'), 'manuell',
    T('Automatisch nicht bewertbar. Titel, H1 und Beschreibung zum Gegenlesen:', 'Cannot be rated automatically. Title, H1 and description for you to read:'),
    T(`Titel: „${title || 'fehlt'}“ · H1: „${h1.length ? h1[0] : 'fehlt'}“ · Beschreibung: „${(descs.length ? descs[0] : 'fehlt').slice(0, 160)}“`, `Title: “${title || 'missing'}” · H1: “${h1.length ? h1[0] : 'missing'}” · Description: “${(descs.length ? descs[0] : 'missing').slice(0, 160)}”`),
    T('<title>, <h1>, Meta-Description', '<title>, <h1>, meta description'), T('Prüfen: Nennen diese drei Stellen konkret, was angeboten wird, für wen und wo?', 'Check: do these three places clearly say what is offered, for whom and where?'),
    T('Je klarer diese Stellen sind, desto eher können Menschen und KI-Assistenten das Angebot zuordnen. Ob KI-Dienste die Seite tatsächlich nennen, misst dieser Check nicht.', 'The clearer these places are, the easier it is for people and AI assistants to understand the offer. This check does not measure whether AI services actually mention the page.'), 70));

  const KI_TITEL = T('robots.txt für KI-Crawler', 'robots.txt for AI crawlers');
  if (robots.geprueft) {
    const bots = robots.bots || {};
    const blocked = AI_BOTS.filter(b => bots[b] === false);
    kat.inhalte.push(finding('ki_crawler', KI_TITEL, blocked.length ? 'hinweis' : 'ok',
      T(`${AI_BOTS.length - blocked.length} von ${AI_BOTS.length} geprüften KI-Crawlern dürfen diese Adresse abrufen.`, `${AI_BOTS.length - blocked.length} of ${AI_BOTS.length} AI crawlers checked may fetch this address.`) + (blocked.length ? T(` Gesperrt: ${blocked.join(', ')}.`, ` Blocked: ${blocked.join(', ')}.`) : ''),
      AI_BOTS.map(b => `${b}: ${bots[b] ? T('erlaubt', 'allowed') : T('gesperrt', 'blocked')}`).join(', '), robots.url || 'robots.txt',
      blocked.length ? T('Entscheiden, ob die Sperre gewollt ist. Für Sichtbarkeit in KI-Suchen die Such-Crawler zulassen.', 'Decide whether the block is intended. For visibility in AI search, allow the search crawlers.') : KEINE_AKTION,
      T('Nur die Regeln in robots.txt sind geprüft, nicht ob KI-Dienste die Seite tatsächlich verwenden.', 'Only the rules in robots.txt are checked, not whether AI services actually use the page.'), 65));
  } else {
    kat.inhalte.push(finding('ki_crawler', KI_TITEL, 'nicht_geprueft', T('robots.txt konnte nicht ausgewertet werden.', 'robots.txt could not be evaluated.'),
      robots.grund || T('unbekannt', 'unknown'), robots.url || 'robots.txt', T('Check später erneut starten.', 'Run the check again later.'), '', 90));
  }

  // ---- Barrierearme Grundlagen
  const nImg = p.imgs.length;
  const missing = p.imgs.filter(a => a === null).length;
  const empty = p.imgs.filter(a => a !== null && !a.trim()).length;
  const ALT_TITEL = T('Alternativtexte für Bilder', 'Alternative text for images');
  if (!nImg) {
    kat.barrierearm.push(finding('alt', ALT_TITEL, 'na', T('Keine <img>-Elemente im HTML.', 'No <img> elements in the HTML.'), T('0 Bilder', '0 images'), '<img alt>', KEINE_AKTION, '', 80));
  } else {
    const st = missing === 0 ? 'ok' : 'fehlt';
    kat.barrierearm.push(finding('alt', ALT_TITEL, st,
      T(`${missing} von ${nImg} Bildern ohne alt-Attribut. ${empty} von ${nImg} mit leerem alt (bei rein dekorativen Bildern korrekt, keine Fehlwertung).`, `${missing} of ${nImg} images without an alt attribute. ${empty} of ${nImg} with an empty alt (correct for purely decorative images, not counted as an error).`),
      T(`${nImg - missing - empty} mit Text, ${empty} leer, ${missing} fehlend`, `${nImg - missing - empty} with text, ${empty} empty, ${missing} missing`), T('<img alt> im HTML', '<img alt> in the HTML'),
      st === 'ok' ? KEINE_AKTION : T('Für inhaltliche Bilder (z. B. Produkte) kurze Beschreibungen ergänzen; dekorative Bilder mit alt="" markieren.', 'Add short descriptions for content images (e.g. products); mark decorative images with alt="".'),
      T('Screenreader und Bildersuche brauchen Alternativtexte für inhaltliche Bilder.', 'Screen readers and image search need alternative text for content images.'), 28));
  }

  kat.barrierearm.push(finding('sprache', T('Sprache der Seite', 'Page language'), p.lang ? 'ok' : 'fehlt',
    p.lang ? T(`Sprache ist mit lang="${p.lang}" angegeben.`, `The language is set with lang="${p.lang}".`) : T('Kein lang-Attribut am <html>-Element.', 'No lang attribute on the <html> element.'),
    p.lang ? `lang="${p.lang}"` : T('keine Angabe', 'not specified'), '<html lang>', p.lang ? KEINE_AKTION : T('<html lang="de"> setzen.', 'Set <html lang="en"> (or the language of your page).'),
    T('Screenreader wählen damit die richtige Aussprache.', 'Screen readers use it to choose the right pronunciation.'), 32));

  let zoomBlock = /user-scalable=(no|0)/.test(vp);
  const ms = /maximum-scale=([\d.]+)/.exec(vp);
  if (ms && !isNaN(parseFloat(ms[1]))) zoomBlock = zoomBlock || parseFloat(ms[1]) < 2;
  kat.barrierearm.push(finding('zoom', T('Zoomen erlaubt', 'Zooming allowed'), zoomBlock ? 'fehlt' : 'ok',
    zoomBlock ? T('Viewport verhindert oder begrenzt das Zoomen.', 'The viewport prevents or limits zooming.') : T('Viewport erlaubt das Zoomen.', 'The viewport allows zooming.'),
    viewport.length ? viewport[0] : T('keine Angabe', 'not specified'), '<meta name="viewport">',
    zoomBlock ? T('user-scalable=no bzw. maximum-scale entfernen.', 'Remove user-scalable=no or maximum-scale.') : KEINE_AKTION,
    T('Menschen mit Sehschwäche müssen auf dem Handy vergrößern können.', 'People with poor eyesight need to be able to zoom in on their phones.'), 34));

  const noText = p.anchors.filter(a => !(a.text.trim() || a.aria.trim() || a.img_alt.trim()));
  const stL = noText.length ? 'hinweis' : 'ok';
  kat.barrierearm.push(finding('linktexte', T('Links mit erkennbarem Text', 'Links with recognisable text'), p.anchors.length ? stL : 'na',
    T(`${noText.length} von ${p.anchors.length} Links ohne erkennbaren Text (kein Text, kein aria-label, kein Bild-Alt).`, `${noText.length} of ${p.anchors.length} links without recognisable text (no text, no aria-label, no image alt).`),
    noText.slice(0, 4).map(a => clean(a.href, 60)).join(', ') || T('keine', 'none'), T('<a> im HTML', '<a> in the HTML'),
    stL === 'ok' ? KEINE_AKTION : T('Icon-Links mit aria-label oder sichtbarem Text versehen.', 'Give icon links an aria-label or visible text.'),
    T('Links ohne Text werden von Screenreadern nur als „Link“ vorgelesen.', 'Screen readers read out links without text simply as “link”.'), 46));

  const lmOk = p.hasMain && p.navCount;
  kat.barrierearm.push(finding('landmarks', T('Seitenbereiche (main/nav)', 'Page regions (main/nav)'), lmOk ? 'ok' : 'hinweis',
    T(`<main>: ${p.hasMain ? 'ja' : 'nein'}, <nav>: ${p.navCount}.`, `<main>: ${p.hasMain ? 'yes' : 'no'}, <nav>: ${p.navCount}.`), T(`main ${p.hasMain ? 1 : 0} von 1, nav ${Math.min(p.navCount, 1)} von 1`, `main ${p.hasMain ? 1 : 0} of 1, nav ${Math.min(p.navCount, 1)} of 1`),
    '<main>, <nav>, role=main', lmOk ? KEINE_AKTION : T('Hauptinhalt in <main> und Menü in <nav> setzen.', 'Put the main content in <main> and the menu in <nav>.'),
    T('Seitenbereiche erlauben Screenreadern das Springen zum Inhalt.', 'Page regions let screen readers jump to the content.'), 64));

  // ---- Sichtbarkeit & Vertrauen
  const findLink = (ws, hrefs) => p.anchors.find(a => {
    const t = (a.text + ' ' + a.aria).toLowerCase(), h = a.href.toLowerCase();
    return ws.some(w => t.includes(w)) || hrefs.some(x => h.includes(x));
  });
  for (const [fid, titel, ws, hr, schritt] of [
    ['impressum', T('Impressum verlinkt', 'Legal notice (Impressum) linked'), ['impressum', 'imprint', 'legal notice'], ['impressum', 'imprint', 'legal-notice'],
      T('Impressum von jeder Seite aus verlinken (in DE/AT Pflicht für geschäftliche Seiten).', 'Link the legal notice (Impressum) from every page (required for business websites in Germany and Austria).')],
    ['datenschutz', T('Datenschutz verlinkt', 'Privacy policy linked'), ['datenschutz', 'privacy'], ['datenschutz', 'privacy'], T('Datenschutzerklärung von jeder Seite aus verlinken.', 'Link the privacy policy from every page.')],
    ['kontakt', T('Kontaktweg erkennbar', 'Contact option visible'), ['kontakt', 'contact'], ['kontakt', 'contact', 'mailto:', 'tel:'], T('Kontaktseite, E-Mail oder Telefon sichtbar verlinken.', 'Clearly link a contact page, email or phone number.')],
  ]) {
    const a = findLink(ws, hr);
    kat.vertrauen.push(finding(fid, titel, a ? 'ok' : 'hinweis', a ? T('Link gefunden.', 'Link found.') : T('Kein passender Link im HTML gefunden.', 'No matching link found in the HTML.'),
      a ? `${Q(a.text || a.aria || a.href)} → ${clean(a.href, 80)}` : T(`0 von ${p.anchors.length} Links passen`, `0 of ${p.anchors.length} links match`),
      T('Linktexte und Ziele im HTML', 'Link texts and targets in the HTML'), a ? KEINE_AKTION : schritt,
      T('Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.', 'Clear details about who runs the site build trust. Legal completeness is not checked.'), 44));
  }

  const hasOg = !!og['og:title'] && !!og['og:image'];
  const JN = (v) => (v ? T('ja', 'yes') : T('nein', 'no'));
  kat.vertrauen.push(finding('vorschau', T('Vorschau beim Teilen (Open Graph)', 'Preview when shared (Open Graph)'), hasOg ? 'ok' : 'hinweis',
    hasOg ? T('og:title und og:image vorhanden.', 'og:title and og:image present.') : T('og:title und/oder og:image fehlen.', 'og:title and/or og:image missing.'),
    `og:title: ${JN(og['og:title'])}, og:image: ${JN(og['og:image'])}`, '<meta property="og:*">',
    hasOg ? KEINE_AKTION : T('og:title, og:description und og:image ergänzen.', 'Add og:title, og:description and og:image.'),
    T('Bestimmt, wie Links in Messengern und sozialen Netzwerken aussehen.', 'Determines how links look in messengers and social networks.'), 66));

  if (parseError) {
    for (const k of Object.keys(kat)) for (const f of kat[k]) { f.status = 'nicht_geprueft'; f.beobachtung = T('HTML konnte nicht ausgewertet werden.', 'The HTML could not be evaluated.'); f.beleg = parseError; }
  }

  const vergleich = {
    erreichbar: { wert: T('ja', 'yes'), status: 'ok' },
    https: { wert: JN(finalHttps), status: finalHttps ? 'ok' : 'fehlt' },
    titel: { wert: title || T('fehlt', 'missing'), status: title ? 'ok' : 'fehlt' },
    description: { wert: descs.length ? descs[0] : T('fehlt', 'missing'), status: descs.length && descs[0] ? 'ok' : 'fehlt' },
    canonical: { wert: canon.length ? canon[0] : T('fehlt', 'missing'), status: canon.length ? 'ok' : 'hinweis' },
    noindex: { wert: JN(noindexSrc.length), status: noindexSrc.length ? 'fehlt' : 'ok' },
    h1: { wert: `${h1.length}` + (h1.length ? ` (${Q(h1[0])})` : ''), status: h1.length === 1 ? 'ok' : 'hinweis' },
    viewport: { wert: JN(vpOk), status: vpOk ? 'ok' : 'fehlt' },
    sprache: { wert: p.lang || T('fehlt', 'missing'), status: p.lang ? 'ok' : 'fehlt' },
    strukturdaten: { wert: uniq.slice(0, 6).join(', ') || T('keine', 'none'), status: types.length ? 'ok' : 'hinweis' },
    alt: { wert: nImg ? T(`${missing} von ${nImg} ohne alt`, `${missing} of ${nImg} without alt`) : T('keine Bilder', 'no images'), status: !missing ? 'ok' : 'fehlt' },
  };
  return { kategorien_roh: kat, vergleich, gekuerzt: truncated };
}

/* ------------------------------------------------------------------ robots.txt (Semantik wie Pythons urllib.robotparser) */

function quotePfad(s) {
  try { return encodeURI(decodeURI(s)); } catch (e) { return s; }
}

export function parseRobots(text) {
  const entries = []; let def = null;
  let entry = { agents: [], rules: [] }; let state = 0;
  const add = e => { if (e.agents.includes('*')) { if (!def) def = e; } else entries.push(e); };
  for (let line of text.split(/\r\n|\r|\n/)) {
    if (!line) { if (state === 1) { entry = { agents: [], rules: [] }; state = 0; } else if (state === 2) { add(entry); entry = { agents: [], rules: [] }; state = 0; } }
    const h = line.indexOf('#');
    if (h >= 0) line = line.slice(0, h);
    line = line.trim();
    if (!line) continue;
    const c = line.indexOf(':');
    if (c < 0) continue;
    const key = line.slice(0, c).trim().toLowerCase();
    let val = line.slice(c + 1).trim();
    try { val = decodeURIComponent(val); } catch (e) { /* roh lassen */ }
    if (key === 'user-agent') { if (state === 2) { add(entry); entry = { agents: [], rules: [] }; } entry.agents.push(val); state = 1; }
    else if (key === 'disallow' || key === 'allow') {
      if (state !== 0) {
        let allow = key === 'allow';
        if (val === '' && !allow) allow = true;
        entry.rules.push({ path: quotePfad(val), allow });
        state = 2;
      }
    }
  }
  if (state === 2) add(entry);
  return { entries, def };
}

export function robotsErlaubt(r, bot, url) {
  let pfad;
  try { const u = new URL(url); pfad = (u.pathname || '/') + u.search; } catch (e) { pfad = '/'; }
  pfad = quotePfad(pfad) || '/';
  const name = bot.split('/')[0].toLowerCase();
  const passt = e => e.agents.some(a => a === '*' || name.includes(a.toLowerCase()));
  const erlaubt = e => { for (const l of e.rules) if (l.path === '*' || pfad.startsWith(l.path)) return l.allow; return true; };
  for (const e of r.entries) if (passt(e)) return erlaubt(e);
  if (r.def) return erlaubt(r.def);
  return true;
}

async function pruefeRobots(final, ctx) {
  const origin = `${final.scheme}://${final.ip && final.host.includes(':') ? '[' + final.host + ']' : final.host}${[80, 443].includes(final.port) ? '' : ':' + final.port}`;
  const rurl = origin + '/robots.txt';
  const out = { url: rurl, geprueft: false };
  const T = tx(ctx);
  let r;
  try {
    const t = validiereUrl(rurl, ctx);
    r = await holeEinmal(t, LIMITS.robotsMaxBytes, 'text/plain,*/*;q=0.1', ctx);
  } catch (e) {
    if (!(e instanceof CheckError)) throw e;
    out.grund = `${fehlerText(e.code, ctx.sprache) || e.code} ${e.detail}`.trim();
    return out;
  }
  if ([301, 302, 303, 307, 308].includes(r.status)) { out.grund = T(`robots.txt leitet weiter (HTTP ${r.status}); Weiterleitungen werden hier nicht verfolgt.`, `robots.txt redirects (HTTP ${r.status}); redirects are not followed here.`); return out; }
  if (r.status >= 400 && r.status < 500) {
    const bots = {}; ['Googlebot', ...AI_BOTS].forEach(b => { bots[b] = true; });
    return Object.assign(out, { geprueft: true, bots, hinweis: T(`Keine robots.txt (HTTP ${r.status}); damit gelten keine Sperren.`, `No robots.txt (HTTP ${r.status}); so no blocks apply.`), beleg: T(`HTTP ${r.status} für ${rurl}`, `HTTP ${r.status} for ${rurl}`) });
  }
  if (r.status >= 500) { out.grund = T(`robots.txt antwortete mit HTTP ${r.status}.`, `robots.txt responded with HTTP ${r.status}.`); return out; }
  const text = new TextDecoder('utf-8').decode(r.body);
  const rp = parseRobots(text);
  const bots = {};
  ['Googlebot', ...AI_BOTS].forEach(b => { bots[b] = robotsErlaubt(rp, b, final.url); });
  const zeilen = text.split(/\r\n|\r|\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  return Object.assign(out, { geprueft: true, bots, beleg: T(`${zeilen.length} Regelzeilen in ${rurl}`, `${zeilen.length} rule lines in ${rurl}`) + (r.truncated ? T(' (gekürzt gelesen)', ' (read partially)') : '') });
}

/* ------------------------------------------------------------------ Report */

const KATEGORIEN = [['inhalte', 'Inhalte & Antworten'], ['technik', 'Technik & Struktur'],
  ['barrierearm', 'Barrierearme Grundlagen'], ['vertrauen', 'Sichtbarkeit & Vertrauen']];
const GEZAEHLT = new Set(['ok', 'fehlt', 'hinweis']);
const ORDNUNG = { fehlt: 0, hinweis: 1, nicht_geprueft: 2, manuell: 3, ok: 4, na: 5 };
const NICHT_GEMESSEN = [
  ['Google-Indexierung und Ranking', 'Aus einem HTML-Abruf nicht ableitbar; dafür braucht es die Google Search Console.'],
  ['Antworten von KI-Diensten', 'Nicht abgefragt. Geprüft sind nur Signale im HTML und in robots.txt.'],
  ['Ladezeit und Core Web Vitals', 'Nicht gemessen; dafür wäre ein getrennter Test mit definierten Bedingungen nötig.'],
  ['Vollständige Barrierefreiheit', 'Kontrast, Tastaturbedienung und Screenreader-Verhalten sind nicht geprüft.'],
  ['Unterseiten', 'Geprüft wurde nur die eingegebene Seite, kein Crawling.'],
  ['Inhalte aus JavaScript', 'Skripte der Seite werden nicht ausgeführt.'],
];
const KATEGORIEN_EN = { inhalte: 'Content & answers', technik: 'Technology & structure', barrierearm: 'Accessibility basics', vertrauen: 'Visibility & trust' };
const NICHT_GEMESSEN_EN = [
  ['Google indexing and ranking', 'Cannot be derived from fetching the HTML; that needs Google Search Console.'],
  ['Answers from AI services', 'Not queried. Only signals in the HTML and in robots.txt are checked.'],
  ['Load time and Core Web Vitals', 'Not measured; that would need a separate test under defined conditions.'],
  ['Full accessibility', 'Contrast, keyboard use and screen reader behaviour are not checked.'],
  ['Subpages', 'Only the page you entered was checked, no crawling.'],
  ['Content from JavaScript', 'The page\'s scripts are not run.'],
];
const METHODE_EN = 'One GET request for the page you entered (max. 4 redirects, 1.5 MB, 15 s) and one request for robots.txt ' +
  'on the same host. The delivered HTML is evaluated without running scripts. ' +
  'Figure per category: points met out of points checked; “check manually”, “not checked” and ' +
  '“not applicable” are not counted. No SEO score.';
const METHODE = 'Ein GET-Abruf der eingegebenen Seite (max. 4 Weiterleitungen, 1,5 MB, 15 s) und ein Abruf von robots.txt ' +
  'desselben Hosts. Auswertung des ausgelieferten HTML ohne Ausführung von Skripten. ' +
  'Kennzahl je Kategorie: erfüllte von geprüften Punkten; „manuell prüfen“, „nicht geprüft“ und ' +
  '„nicht anwendbar“ zählen nicht mit. Keine SEO-Punktzahl.';

function baueReport(eingabe, finalUrl, resp, chain, analysis, robots, id, started, sprache = 'de') {
  const en = sprache === 'en';
  const kategorien = []; const prios = []; let teil = false;
  for (const [key, titelDe] of KATEGORIEN) {
    const titel = en ? KATEGORIEN_EN[key] : titelDe;
    const befunde = analysis ? analysis.kategorien_roh[key] : [];
    const gez = befunde.filter(b => GEZAEHLT.has(b.status));
    const ok = gez.filter(b => b.status === 'ok').length;
    if (befunde.some(b => b.status === 'nicht_geprueft')) teil = true;
    kategorien.push({ key, titel, erfuellt: gez.length ? ok : null, geprueft: gez.length ? gez.length : null,
      befunde: [...befunde].sort((a, b) => (ORDNUNG[a.status] - ORDNUNG[b.status]) || (a.prio - b.prio)) });
    for (const b of befunde) if (b.status === 'fehlt' || b.status === 'hinweis')
      prios.push({ id: b.id, titel: b.titel, status: b.status, kategorie: titel, grund: b.grund, naechster_schritt: b.naechster_schritt, prio: b.prio });
  }
  prios.sort((a, b) => ((a.status === 'fehlt' ? 0 : 1) - (b.status === 'fehlt' ? 0 : 1)) || (a.prio - b.prio));
  prios.forEach((pr, i) => { pr.rang = i + 1; });
  const total = kategorien.reduce((s, k) => s + (k.geprueft || 0), 0);
  const ok = kategorien.reduce((s, k) => s + (k.erfuellt || 0), 0);
  const offen = total - ok;
  const ng = kategorien.reduce((s, k) => s + k.befunde.filter(b => b.status === 'nicht_geprueft').length, 0);
  let kurz;
  if (en) {
    kurz = `${ok} of ${total} points checked are met.`;
    kurz += offen ? ` ${offen} ${offen === 1 ? 'needs' : 'need'} attention, first: ${prios[0].titel}.` : ' None of the basics checked are missing.';
    if (ng) kurz += ` Partial report: ${ng} point(s) not checked.`;
    if (analysis && analysis.gekuerzt) { kurz += ' Only the first 1.5 MB of the page were evaluated.'; teil = true; }
  } else {
    kurz = `${ok} von ${total} geprüften Punkten sind erfüllt.`;
    kurz += offen ? ` ${offen} brauchen Aufmerksamkeit, zuerst: ${prios[0].titel}.` : ' Keine der geprüften Grundlagen fehlt.';
    if (ng) kurz += ` Teilreport: ${ng} Punkt(e) nicht geprüft.`;
    if (analysis && analysis.gekuerzt) { kurz += ' Nur die ersten 1,5 MB der Seite wurden ausgewertet.'; teil = true; }
  }
  let host = '';
  try { host = new URL(finalUrl).hostname; } catch (e) { /* leer */ }
  const rob = {};
  for (const k of ['url', 'geprueft', 'grund', 'beleg']) if (robots && k in robots) rob[k] = robots[k];
  return {
    version: 1, id, art: 'pruefung', erstellt: started.toISOString(), eingabe, final_url: finalUrl, domain: host,
    http_status: resp ? resp.status : null, weiterleitungen: chain, bytes: resp ? resp.body.length : 0,
    status: teil ? 'teilreport' : 'vollstaendig', kurzbefund: kurz, kategorien, prioritaeten: prios.slice(0, 8),
    vergleich: analysis ? analysis.vergleich : {}, nicht_gemessen: (en ? NICHT_GEMESSEN_EN : NICHT_GEMESSEN).map(([titel, grund]) => ({ titel, grund })),
    methode: en ? METHODE_EN : METHODE, robots: rob, sprache: en ? 'en' : 'de',
  };
}

function fehlerReport(eingabe, err, id, started, sprache = 'de') {
  const meldung = fehlerText(err.code, sprache) || err.code;
  return {
    version: 1, id, art: 'pruefung', erstellt: started.toISOString(), eingabe, final_url: err.finalUrl, status: 'fehler',
    code: err.code, meldung, detail: err.detail,
    vergleich: { erreichbar: { wert: meldung, status: 'fehler' } }, sprache: spracheAus(sprache),
  };
}

/* ------------------------------------------------------------------ Ablauf */

export async function pruefe(eingabe, opt = {}) {
  const started = new Date();
  const id = Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2, '0')).join('');
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), LIMITS.totalMs);
  const holen = (u, i) => fetch(u, i); // ohne this-Bindung (Cloudflare verlangt das)
  const fx = opt.fixtures || null;
  const gemeldet = new Set();
  const melde = (id) => { if (gemeldet.has(id)) return; gemeldet.add(id); if (opt.onSchritt) { try { opt.onSchritt(id); } catch (e) { /* Anzeige darf die Prüfung nicht stören */ } } };
  const ctx = { signal: ac.signal, requests: 0, fetch: fx ? fx.fetch : (opt.fetch || holen), dohFetch: opt.dohFetch || opt.fetch || holen,
    testLokal: !!opt.testLokal, fixtures: fx, melde, sprache: spracheAus(opt.sprache) };
  if (opt.signal) { if (opt.signal.aborted) ac.abort(); else opt.signal.addEventListener('abort', () => ac.abort()); }
  let validiert = null;
  try {
    const t = validiereUrl(eingabe, ctx);
    validiert = t.url;
    const { resp, chain } = await holeMitWeiterleitungen(t, LIMITS.maxBytes, 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1', ctx);
    const T = tx(ctx);
    if ([401, 403, 407, 429, 451].includes(resp.status)) throw new CheckError('gesperrt', T(`HTTP ${resp.status} von ${resp.url}.`, `HTTP ${resp.status} from ${resp.url}.`), resp.url);
    if (resp.status >= 400) throw new CheckError('http_fehler', T(`HTTP ${resp.status} von ${resp.url}.`, `HTTP ${resp.status} from ${resp.url}.`), resp.url);
    const ct = (resp.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const anfang = new TextDecoder('latin1').decode(resp.body.subarray(0, 2048)).toLowerCase();
    if (ct !== 'text/html' && ct !== 'application/xhtml+xml' && !(ct === '' && anfang.includes('<html')))
      throw new CheckError('kein_html', T(`Content-Type ist „${ct || 'leer'}“.`, `Content-Type is “${ct || 'empty'}”.`), resp.url);
    const final = validiereUrl(resp.url, ctx);
    melde('abruf'); // HTML-Seite vollständig (bzw. bis zur Grenze) abgerufen und als HTML bestätigt
    const robots = await pruefeRobots(final, ctx);
    const html = decodeHtml(resp.body, resp.headers);
    const analysis = analyse(html, resp.url, resp.headers, robots, resp.truncated, ctx.sprache);
    melde('auswertung'); // robots.txt gelesen und HTML ausgewertet
    const report = baueReport(eingabe, resp.url, resp, chain, analysis, robots, id, started, ctx.sprache);
    report.validierte_url = t.url;
    return { lauf: id, fertig: true, checks: [{ rolle: 'haupt', eingabe, stage: 'fertig', report }] };
  } catch (e) {
    const err = e instanceof CheckError ? e : new CheckError('nicht_erreichbar', tx(ctx)('Unerwarteter Fehler beim Abruf.', 'Unexpected error while fetching.'));
    const report = fehlerReport(eingabe, err, id, started, ctx.sprache);
    if (validiert) report.validierte_url = validiert;
    return { lauf: id, fertig: true, checks: [{ rolle: 'haupt', eingabe, stage: 'fehler', report }] };
  } finally {
    clearTimeout(timer);
  }
}

/* Eine öffentliche Seite als HTML-Text, mit denselben Schutzregeln wie der Check (nur öffentliche Ziele, Zeit- und Größenlimit).
   Ergebnis: { status, html } oder null, wenn die Seite nicht abrufbar oder kein HTML ist. */
export async function seitenText(eingabe, opt = {}) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), LIMITS.requestMs);
  const abbruch = () => ac.abort();
  if (opt.signal) { if (opt.signal.aborted) ac.abort(); else opt.signal.addEventListener('abort', abbruch, { once: true }); }
  const holen = opt.fetch || ((u, i) => fetch(u, i));
  const ctx = { signal: ac.signal, requests: 0, fetch: holen, dohFetch: opt.dohFetch || holen, sprache: 'de' };
  try {
    const { resp } = await holeMitWeiterleitungen(validiereUrl(eingabe, ctx), LIMITS.maxBytes, 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1', ctx);
    if (resp.status >= 400) return { status: resp.status, html: '' };
    if (!/html/i.test(resp.headers['content-type'] || '')) return null;
    return { status: resp.status, html: decodeHtml(resp.body, resp.headers) };
  } catch (e) { return null; }
  finally { clearTimeout(timer); if (opt.signal) opt.signal.removeEventListener('abort', abbruch); }
}
