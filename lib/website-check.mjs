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
  if (typeof raw !== 'string') throw new CheckError('ungueltige_url', 'Keine Zeichenkette.');
  let s = raw.trim();
  if (!s) throw new CheckError('ungueltige_url', 'Leere Eingabe.');
  if (s.length > LIMITS.maxUrlLen) throw new CheckError('ungueltige_url', 'Adresse ist zu lang.');
  if (/[\s\x00-\x1f]/.test(s)) throw new CheckError('ungueltige_url', 'Adresse enthält Leer- oder Steuerzeichen.');
  if (!s.includes('://')) {
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(s) && !/^[^/:]+:\d/.test(s)) throw new CheckError('ungueltige_url', 'Nur http:// und https:// sind erlaubt.');
    s = 'https://' + s;
  }
  let u;
  try { u = new URL(s); } catch (e) { throw new CheckError('ungueltige_url', 'Adresse nicht lesbar.'); }
  const scheme = u.protocol.replace(':', '');
  if (scheme !== 'http' && scheme !== 'https') throw new CheckError('ungueltige_url', 'Nur http:// und https:// sind erlaubt.');
  if (u.username || u.password || /^[a-z]+:\/\/[^/]*@/i.test(s)) throw new CheckError('ungueltige_url', 'Zugangsdaten in der Adresse sind nicht erlaubt.');
  let host = u.hostname.replace(/\.$/, '').toLowerCase();   // URL liefert bereits Punycode (IDNA)
  if (!host) throw new CheckError('ungueltige_url', 'Kein Hostname.');
  const hostRoh = host.replace(/^\[|\]$/g, '');
  const ip = istIp(hostRoh);
  const testLokal = opt.testLokal && hostRoh === '127.0.0.1';
  const port = u.port ? Number(u.port) : (scheme === 'https' ? 443 : 80);
  if (opt.fixtures && opt.fixtures.kennt(host) && !u.port) { u.hash = ''; return { url: u.href, scheme, host: hostRoh, port, ip: false, fixture: true }; }
  if (u.port && !testLokal && ![80, 443].includes(port)) throw new CheckError('ungueltige_url', 'Nur die Standard-Ports 80 und 443 sind erlaubt.');
  if (ip) {
    if (!testLokal && !ipIstOeffentlich(hostRoh)) throw new CheckError('privates_ziel', `IP-Adresse ${hostRoh} ist nicht öffentlich.`);
  } else {
    if (host === 'localhost' || BLOCKED_SUFFIXES.some(x => host.endsWith(x))) throw new CheckError('privates_ziel', `${host} ist kein öffentlicher Name.`);
    if (!/^[a-z0-9.-]+$/.test(host) || host.includes('..') || !host.includes('.')) throw new CheckError('ungueltige_url', 'Hostname ist keine öffentliche Domain.');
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
  if (ctx.testLokal && t.host === '127.0.0.1') return '127.0.0.1';
  if (t.fixture && ctx.fixtures) return '192.0.2.10'; // Dokumentations-Adresse, nur synthetische Testdaten
  if (t.ip) { if (!ipIstOeffentlich(t.host)) throw new CheckError('privates_ziel', `${t.host} ist nicht öffentlich.`); return t.host; }
  let a, aaaa;
  try {
    [a, aaaa] = await Promise.all([dohAbfrage(t.host, 'A', ctx.signal, ctx.dohFetch), dohAbfrage(t.host, 'AAAA', ctx.signal, ctx.dohFetch)]);
  } catch (e) {
    if (ctx.signal.aborted) throw new CheckError('zeitueberschreitung', 'Gesamtzeit für die Prüfung überschritten.');
    throw new CheckError('nicht_erreichbar', `Name ${t.host} konnte nicht aufgelöst werden.`);
  }
  const ips = [...new Set([...a.ips, ...aaaa.ips])];
  if (!ips.length) throw new CheckError('nicht_erreichbar', `Name ${t.host} konnte nicht aufgelöst werden.`);
  const bad = ips.filter(ip => !ipIstOeffentlich(ip));
  if (bad.length) throw new CheckError('privates_ziel', `${t.host} löst auf nicht öffentliche Adresse auf (${bad[0]}).`);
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
  if (ctx.signal.aborted) throw new CheckError('zeitueberschreitung', 'Gesamtzeit für die Prüfung überschritten.', t.url);
  if (ctx.requests >= LIMITS.maxRequests) throw new CheckError('zu_viele_weiterleitungen', 'Anfragelimit erreicht.');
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
        headers: { 'User-Agent': USER_AGENT, Accept: accept, 'Accept-Language': 'de,en;q=0.5' } });
    } catch (e) {
      if (ac.signal.aborted) throw new CheckError('zeitueberschreitung', `${t.host} hat nicht rechtzeitig geantwortet.`, t.url);
      const msg = String(e && (e.cause && e.cause.code || e.message) || e);
      if (/cert|ssl|tls/i.test(msg)) throw new CheckError('tls_fehler', `TLS-Fehler bei ${t.host}.`, t.url);
      throw new CheckError('nicht_erreichbar', `Abruf von ${t.host} fehlgeschlagen.`, t.url);
    }
    const headers = {};
    res.headers.forEach((v, k) => { headers[k.toLowerCase()] = v; });
    let body = { bytes: new Uint8Array(0), truncated: false };
    if (res.status >= 300 && res.status < 400) { try { await res.body?.cancel(); } catch (e) { /* egal */ } }
    else {
      try { body = await leseBegrenzt(res, max); }
      catch (e) { if (ac.signal.aborted) throw new CheckError('zeitueberschreitung', `${t.host} hat nicht rechtzeitig geantwortet.`, t.url); throw new CheckError('nicht_erreichbar', `Abruf von ${t.host} abgebrochen.`, t.url); }
    }
    // Cloudflare meldet Zertifikatsfehler des Ziels als 525/526
    if (res.status === 525 || res.status === 526) throw new CheckError('tls_fehler', `TLS-Fehler bei ${t.host} (HTTP ${res.status}).`, t.url);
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
      catch (e) { e.finalUrl = nxt; e.detail = `Weiterleitung auf ${nxt} abgelehnt: ${e.detail}`; throw e; }
      continue;
    }
    return { resp: r, chain };
  }
  throw new CheckError('zu_viele_weiterleitungen', `Mehr als ${LIMITS.maxRedirects} Weiterleitungen.`, current.url);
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

export function analyse(html, finalUrl, headers, robots, truncated) {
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

  const kat = { inhalte: [], technik: [], barrierearm: [], vertrauen: [] };
  const finalHttps = finalUrl.startsWith('https://');

  // ---- Technik & Struktur
  kat.technik.push(finding('https', 'HTTPS-Endziel', finalHttps ? 'ok' : 'fehlt',
    finalHttps ? 'Die geprüfte Endadresse nutzt HTTPS.' : 'Die Endadresse wird ohne HTTPS ausgeliefert.',
    finalUrl, 'Endadresse nach Weiterleitungen',
    finalHttps ? 'Keine Aktion nötig.' : 'HTTPS-Zertifikat aktivieren und http dauerhaft auf https weiterleiten.',
    'Browser warnen bei Seiten ohne HTTPS; Formulare und Vertrauen leiden.', 10));

  if (!title) {
    kat.technik.push(finding('titel', 'Seitentitel', 'fehlt', 'Kein <title> gefunden.', '0 Zeichen', '<title> im HTML',
      'Eindeutigen Titel mit Angebot und Marke setzen (ca. 30–60 Zeichen).', 'Der Titel ist die Überschrift in Suchergebnissen und Browser-Tabs.', 15));
  } else {
    const n = title.length, ok = n >= 15 && n <= 65;
    kat.technik.push(finding('titel', 'Seitentitel', ok ? 'ok' : 'hinweis',
      `Titel vorhanden (${n} Zeichen).` + (ok ? '' : ' Länge außerhalb von 15–65 Zeichen.'), `„${title}“`, '<title> im HTML',
      ok ? 'Keine Aktion nötig.' : 'Titel auf etwa 30–60 Zeichen bringen, Angebot zuerst.',
      'Zu kurze oder sehr lange Titel werden in Suchergebnissen oft gekürzt oder ersetzt.', 40));
  }

  if (!descs.length || !descs[0]) {
    kat.technik.push(finding('description', 'Meta-Description', 'fehlt', 'Keine Meta-Description gefunden.', '0 von 1 erwarteten Angaben',
      '<meta name="description">', 'Kurzbeschreibung (ca. 120–160 Zeichen) mit Angebot und Nutzen ergänzen.',
      'Ohne Beschreibung wählen Suchmaschinen selbst einen Textausschnitt.', 20));
  } else {
    const n = descs[0].length, ok = n >= 50 && n <= 170;
    kat.technik.push(finding('description', 'Meta-Description', ok ? 'ok' : 'hinweis',
      `Beschreibung vorhanden (${n} Zeichen).` + (ok ? '' : ' Länge außerhalb von 50–170 Zeichen.') + (descs.length > 1 ? ` ${descs.length} Angaben gefunden.` : ''),
      `„${descs[0]}“`, '<meta name="description">', ok ? 'Keine Aktion nötig.' : 'Beschreibung auf etwa 120–160 Zeichen anpassen.',
      'Die Beschreibung erscheint häufig als Text unter dem Suchergebnis.', 45));
  }

  if (!canon.length) {
    kat.technik.push(finding('canonical', 'Canonical', 'hinweis', 'Kein Canonical-Link gefunden.', '0 Angaben', '<link rel="canonical">',
      'Canonical auf die bevorzugte Adresse dieser Seite setzen.', 'Hilft, doppelte Adressen (mit/ohne Parameter, www) einer Seite zuzuordnen.', 55));
  } else {
    const same = normUrl(canon[0]) === normUrl(finalUrl);
    const st = same && canon.length === 1 ? 'ok' : 'hinweis';
    let obs = same ? 'Canonical zeigt auf diese Adresse.' : 'Canonical zeigt auf eine andere Adresse.';
    if (canon.length > 1) obs += ` ${canon.length} Canonical-Angaben gefunden.`;
    kat.technik.push(finding('canonical', 'Canonical', st, obs, canon[0], '<link rel="canonical">',
      st === 'ok' ? 'Keine Aktion nötig.' : 'Prüfen, ob die andere Adresse wirklich die bevorzugte Version ist; nur eine Angabe verwenden.',
      'Ein abweichender Canonical bittet Suchmaschinen, eine andere Seite zu bevorzugen.', 35));
  }

  const noindexSrc = [];
  if (robotsMeta.some(c => c.includes('noindex'))) noindexSrc.push('<meta name="robots"> enthält noindex');
  if (xRobots.includes('noindex')) noindexSrc.push('HTTP-Header X-Robots-Tag enthält noindex');
  kat.technik.push(finding('noindex', 'Indexierungs-Signal (noindex)', noindexSrc.length ? 'fehlt' : 'ok',
    noindexSrc.length ? 'Die Seite bittet Suchmaschinen ausdrücklich, sie nicht aufzunehmen.' : 'Kein noindex in Meta-Tag oder Header gefunden.',
    noindexSrc.length ? noindexSrc.join('; ') : `robots-Meta: ${robotsMeta.join(', ') || 'keine'}; X-Robots-Tag: ${xRobots || 'keiner'}`,
    '<meta name="robots"> und HTTP-Header',
    noindexSrc.length ? 'noindex entfernen, falls die Seite gefunden werden soll.' : 'Keine Aktion nötig.',
    'noindex hält Seiten aus Suchergebnissen fern. Ob die Seite tatsächlich bei Google ist, misst dieser Check nicht.', 1));

  if (robots.geprueft) {
    const g = (robots.bots || {}).Googlebot;
    const st = g !== false ? 'ok' : 'fehlt';
    kat.technik.push(finding('robots_txt', 'robots.txt für Suchmaschinen', st,
      robots.hinweis || (g ? 'Googlebot darf diese Adresse laut robots.txt abrufen.' : 'robots.txt sperrt Googlebot für diese Adresse.'),
      robots.beleg || '', robots.url || 'robots.txt',
      st === 'ok' ? 'Keine Aktion nötig.' : 'Disallow-Regel prüfen und für öffentliche Seiten aufheben.',
      'robots.txt steuert, welche Bereiche Suchmaschinen abrufen dürfen.', 5));
  } else {
    kat.technik.push(finding('robots_txt', 'robots.txt für Suchmaschinen', 'nicht_geprueft', 'robots.txt konnte nicht ausgewertet werden.',
      robots.grund || 'unbekannt', robots.url || 'robots.txt', 'Check später erneut starten oder robots.txt im Browser öffnen.', '', 90));
  }

  const vp = viewport.length ? viewport[0].toLowerCase().replace(/ /g, '') : '';
  const vpOk = vp.includes('width=device-width');
  kat.technik.push(finding('viewport', 'Viewport für Mobilgeräte', vpOk ? 'ok' : 'fehlt',
    vpOk ? 'Viewport-Meta mit width=device-width vorhanden.' : 'Kein passendes Viewport-Meta gefunden.',
    viewport.length ? viewport[0] : 'keine Angabe', '<meta name="viewport">',
    vpOk ? 'Keine Aktion nötig.' : '<meta name="viewport" content="width=device-width, initial-scale=1"> ergänzen.',
    'Ohne Viewport wird die Seite auf dem Handy verkleinert dargestellt. Ladezeit wurde nicht gemessen.', 25));

  const uniq = [...new Set(types)].sort();
  if (p.jsonld.length || p.itemtypes.length) {
    const st = uniq.length && !invalid ? 'ok' : 'hinweis';
    let obs = `${p.jsonld.length} JSON-LD-Block/Blöcke, ${p.itemtypes.length} Microdata-Angaben.`;
    if (invalid) obs += ` ${invalid} von ${p.jsonld.length} JSON-LD-Blöcken nicht lesbar.`;
    kat.technik.push(finding('strukturdaten', 'Strukturierte Daten', st, obs, 'Typen: ' + (uniq.length ? uniq.slice(0, 12).join(', ') : 'keine erkannt'),
      'script type="application/ld+json", itemtype',
      st === 'ok' ? 'Keine Aktion nötig.' : 'Nicht lesbare JSON-LD-Blöcke reparieren (z. B. mit dem Rich-Results-Test).',
      'Strukturierte Daten beschreiben Anbieter, Produkte und Artikel maschinenlesbar.', 50));
  } else {
    kat.technik.push(finding('strukturdaten', 'Strukturierte Daten', 'hinweis', 'Keine strukturierten Daten gefunden.',
      '0 JSON-LD-Blöcke, 0 Microdata-Angaben', 'script type="application/ld+json", itemtype',
      'Organization bzw. Store und passende Seitentypen als JSON-LD ergänzen.',
      'Strukturierte Daten beschreiben Anbieter, Produkte und Artikel maschinenlesbar.', 50));
  }

  const navOk = p.navCount && p.navLinks;
  kat.technik.push(finding('navigation', 'Navigation', navOk ? 'ok' : 'hinweis',
    p.navCount ? `${p.navCount} <nav>-Bereich(e) mit zusammen ${p.navLinks} Links.` : 'Kein <nav>-Element gefunden.',
    `${p.navLinks} Links in <nav>, ${p.anchors.length} Links insgesamt`, '<nav> und <a> im HTML',
    navOk ? 'Keine Aktion nötig.' : 'Hauptmenü in ein <nav>-Element setzen.',
    'Eine erkennbare Navigation hilft Menschen, Screenreadern und Suchmaschinen, wichtige Seiten zu finden.', 60));

  // ---- Inhalte & Antworten
  if (h1.length === 1) {
    kat.inhalte.push(finding('h1', 'Hauptüberschrift (H1)', 'ok', 'Genau eine H1 vorhanden.', `„${h1[0]}“`, '<h1> im HTML', 'Keine Aktion nötig.', '', 30));
  } else if (!h1.length) {
    kat.inhalte.push(finding('h1', 'Hauptüberschrift (H1)', 'fehlt', 'Keine H1 gefunden.', '0 H1-Überschriften', '<h1> im HTML',
      'Eine H1 setzen, die Angebot und Thema der Seite nennt.', 'Die H1 sagt Menschen und Maschinen, worum es auf der Seite geht.', 22));
  } else {
    kat.inhalte.push(finding('h1', 'Hauptüberschrift (H1)', 'hinweis', `${h1.length} H1-Überschriften gefunden.`,
      h1.slice(0, 4).map(x => `„${x}“`).join(' | '), '<h1> im HTML', 'Auf eine H1 reduzieren, weitere als H2 setzen.',
      'Mehrere H1 machen das Hauptthema weniger eindeutig.', 42));
  }

  const levels = p.headings.map(([l]) => l);
  let skips = 0;
  for (let k = 1; k < levels.length; k++) if (levels[k] > levels[k - 1] + 1) skips += 1;
  const h2 = levels.filter(l => l === 2).length;
  const stU = h2 >= 1 && skips === 0 ? 'ok' : 'hinweis';
  kat.inhalte.push(finding('ueberschriften', 'Gliederung durch Überschriften', stU,
    `${levels.length} Überschriften, davon ${h2} H2; ${skips} Sprung/Sprünge in der Hierarchie (z. B. H1 → H3).`,
    levels.slice(0, 14).map(l => 'H' + l).join(' › ') || 'keine', '<h1>–<h6> in Dokumentreihenfolge',
    stU === 'ok' ? 'Keine Aktion nötig.' : 'Abschnitte mit H2/H3 in fortlaufender Ebene gliedern.',
    'Klare Abschnitte machen Inhalte für Menschen und KI-Assistenten leichter zitierbar.', 58));

  const stT = words >= 150 ? 'ok' : 'hinweis';
  kat.inhalte.push(finding('textumfang', 'Lesbarer Text im HTML', stT, `Etwa ${words} Wörter lesbarer Text im ausgelieferten HTML.`,
    `${words} Wörter (ohne Skripte, Stile, Head)`, 'Textknoten im HTML, ohne Ausführung von JavaScript',
    stT === 'ok' ? 'Keine Aktion nötig.' : 'Angebot, Zielgruppe und häufige Fragen als Text auf die Seite bringen.',
    'Inhalte, die erst per JavaScript erscheinen, sehen manche Suchsysteme und KI-Crawler nicht. JavaScript wurde nicht ausgeführt.', 48));

  const org = names.filter(([t]) => t.split(',').some(x => ORG_TYPES.has(x)));
  const siteName = og['og:site_name'] || '';
  if (org.length || siteName) {
    const ev = org.slice(0, 3).map(([t, n]) => `${t}: ${n}`).join('; ') || `og:site_name: ${siteName}`;
    kat.inhalte.push(finding('anbieter', 'Anbieter maschinenlesbar', 'ok', 'Ein Anbietername ist maschinenlesbar hinterlegt.', ev,
      'JSON-LD (Organization/Store/WebSite) bzw. og:site_name', 'Keine Aktion nötig.', '', 62));
  } else {
    kat.inhalte.push(finding('anbieter', 'Anbieter maschinenlesbar', 'hinweis', 'Kein Anbietername in strukturierten Daten oder og:site_name gefunden.',
      '0 Organization/Store-Angaben, kein og:site_name', 'JSON-LD (Organization/Store/WebSite) bzw. og:site_name',
      'Organization- oder Store-Angabe mit Name, Adresse und Logo ergänzen.', 'So lässt sich eindeutig zuordnen, wer hinter dem Angebot steht.', 52));
  }

  kat.inhalte.push(finding('angebot', 'Thema und Angebot erkennbar', 'manuell',
    'Automatisch nicht bewertbar. Titel, H1 und Beschreibung zum Gegenlesen:',
    `Titel: „${title || '–'}“ · H1: „${h1.length ? h1[0] : '–'}“ · Beschreibung: „${(descs.length ? descs[0] : '–').slice(0, 160)}“`,
    '<title>, <h1>, Meta-Description', 'Prüfen: Nennen diese drei Stellen konkret, was angeboten wird, für wen und wo?',
    'Je klarer diese Stellen sind, desto eher können Menschen und KI-Assistenten das Angebot zuordnen. Ob KI-Dienste die Seite tatsächlich nennen, misst dieser Check nicht.', 70));

  if (robots.geprueft) {
    const bots = robots.bots || {};
    const blocked = AI_BOTS.filter(b => bots[b] === false);
    kat.inhalte.push(finding('ki_crawler', 'robots.txt für KI-Crawler', blocked.length ? 'hinweis' : 'ok',
      `${AI_BOTS.length - blocked.length} von ${AI_BOTS.length} geprüften KI-Crawlern dürfen diese Adresse abrufen.` + (blocked.length ? ` Gesperrt: ${blocked.join(', ')}.` : ''),
      AI_BOTS.map(b => `${b}: ${bots[b] ? 'erlaubt' : 'gesperrt'}`).join(', '), robots.url || 'robots.txt',
      blocked.length ? 'Entscheiden, ob die Sperre gewollt ist. Für Sichtbarkeit in KI-Suchen die Such-Crawler zulassen.' : 'Keine Aktion nötig.',
      'Nur die Regeln in robots.txt sind geprüft, nicht ob KI-Dienste die Seite tatsächlich verwenden.', 65));
  } else {
    kat.inhalte.push(finding('ki_crawler', 'robots.txt für KI-Crawler', 'nicht_geprueft', 'robots.txt konnte nicht ausgewertet werden.',
      robots.grund || 'unbekannt', robots.url || 'robots.txt', 'Check später erneut starten.', '', 90));
  }

  // ---- Barrierearme Grundlagen
  const nImg = p.imgs.length;
  const missing = p.imgs.filter(a => a === null).length;
  const empty = p.imgs.filter(a => a !== null && !a.trim()).length;
  if (!nImg) {
    kat.barrierearm.push(finding('alt', 'Alternativtexte für Bilder', 'na', 'Keine <img>-Elemente im HTML.', '0 Bilder', '<img alt>', 'Keine Aktion nötig.', '', 80));
  } else {
    const st = missing === 0 ? 'ok' : 'fehlt';
    kat.barrierearm.push(finding('alt', 'Alternativtexte für Bilder', st,
      `${missing} von ${nImg} Bildern ohne alt-Attribut. ${empty} von ${nImg} mit leerem alt (bei rein dekorativen Bildern korrekt, keine Fehlwertung).`,
      `${nImg - missing - empty} mit Text, ${empty} leer, ${missing} fehlend`, '<img alt> im HTML',
      st === 'ok' ? 'Keine Aktion nötig.' : 'Für inhaltliche Bilder (z. B. Produkte) kurze Beschreibungen ergänzen; dekorative Bilder mit alt="" markieren.',
      'Screenreader und Bildersuche brauchen Alternativtexte für inhaltliche Bilder.', 28));
  }

  kat.barrierearm.push(finding('sprache', 'Sprache der Seite', p.lang ? 'ok' : 'fehlt',
    p.lang ? `Sprache ist mit lang="${p.lang}" angegeben.` : 'Kein lang-Attribut am <html>-Element.',
    p.lang ? `lang="${p.lang}"` : 'keine Angabe', '<html lang>', p.lang ? 'Keine Aktion nötig.' : '<html lang="de"> setzen.',
    'Screenreader wählen damit die richtige Aussprache.', 32));

  let zoomBlock = /user-scalable=(no|0)/.test(vp);
  const ms = /maximum-scale=([\d.]+)/.exec(vp);
  if (ms && !isNaN(parseFloat(ms[1]))) zoomBlock = zoomBlock || parseFloat(ms[1]) < 2;
  kat.barrierearm.push(finding('zoom', 'Zoomen erlaubt', zoomBlock ? 'fehlt' : 'ok',
    zoomBlock ? 'Viewport verhindert oder begrenzt das Zoomen.' : 'Viewport erlaubt das Zoomen.',
    viewport.length ? viewport[0] : 'keine Angabe', '<meta name="viewport">',
    zoomBlock ? 'user-scalable=no bzw. maximum-scale entfernen.' : 'Keine Aktion nötig.',
    'Menschen mit Sehschwäche müssen auf dem Handy vergrößern können.', 34));

  const noText = p.anchors.filter(a => !(a.text.trim() || a.aria.trim() || a.img_alt.trim()));
  const stL = noText.length ? 'hinweis' : 'ok';
  kat.barrierearm.push(finding('linktexte', 'Links mit erkennbarem Text', p.anchors.length ? stL : 'na',
    `${noText.length} von ${p.anchors.length} Links ohne erkennbaren Text (kein Text, kein aria-label, kein Bild-Alt).`,
    noText.slice(0, 4).map(a => clean(a.href, 60)).join(', ') || 'keine', '<a> im HTML',
    stL === 'ok' ? 'Keine Aktion nötig.' : 'Icon-Links mit aria-label oder sichtbarem Text versehen.',
    'Links ohne Text werden von Screenreadern nur als „Link“ vorgelesen.', 46));

  const lmOk = p.hasMain && p.navCount;
  kat.barrierearm.push(finding('landmarks', 'Seitenbereiche (main/nav)', lmOk ? 'ok' : 'hinweis',
    `<main>: ${p.hasMain ? 'ja' : 'nein'}, <nav>: ${p.navCount}.`, `main ${p.hasMain ? 1 : 0} von 1, nav ${Math.min(p.navCount, 1)} von 1`,
    '<main>, <nav>, role=main', lmOk ? 'Keine Aktion nötig.' : 'Hauptinhalt in <main> und Menü in <nav> setzen.',
    'Seitenbereiche erlauben Screenreadern das Springen zum Inhalt.', 64));

  // ---- Sichtbarkeit & Vertrauen
  const findLink = (ws, hrefs) => p.anchors.find(a => {
    const t = (a.text + ' ' + a.aria).toLowerCase(), h = a.href.toLowerCase();
    return ws.some(w => t.includes(w)) || hrefs.some(x => h.includes(x));
  });
  for (const [fid, titel, ws, hr, schritt] of [
    ['impressum', 'Impressum verlinkt', ['impressum', 'imprint', 'legal notice'], ['impressum', 'imprint', 'legal-notice'],
      'Impressum von jeder Seite aus verlinken (in DE/AT Pflicht für geschäftliche Seiten).'],
    ['datenschutz', 'Datenschutz verlinkt', ['datenschutz', 'privacy'], ['datenschutz', 'privacy'], 'Datenschutzerklärung von jeder Seite aus verlinken.'],
    ['kontakt', 'Kontaktweg erkennbar', ['kontakt', 'contact'], ['kontakt', 'contact', 'mailto:', 'tel:'], 'Kontaktseite, E-Mail oder Telefon sichtbar verlinken.'],
  ]) {
    const a = findLink(ws, hr);
    kat.vertrauen.push(finding(fid, titel, a ? 'ok' : 'hinweis', a ? 'Link gefunden.' : 'Kein passender Link im HTML gefunden.',
      a ? `„${a.text || a.aria || a.href}“ → ${clean(a.href, 80)}` : `0 von ${p.anchors.length} Links passen`,
      'Linktexte und Ziele im HTML', a ? 'Keine Aktion nötig.' : schritt,
      'Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.', 44));
  }

  const hasOg = !!og['og:title'] && !!og['og:image'];
  kat.vertrauen.push(finding('vorschau', 'Vorschau beim Teilen (Open Graph)', hasOg ? 'ok' : 'hinweis',
    hasOg ? 'og:title und og:image vorhanden.' : 'og:title und/oder og:image fehlen.',
    `og:title: ${og['og:title'] ? 'ja' : 'nein'}, og:image: ${og['og:image'] ? 'ja' : 'nein'}`, '<meta property="og:*">',
    hasOg ? 'Keine Aktion nötig.' : 'og:title, og:description und og:image ergänzen.',
    'Bestimmt, wie Links in Messengern und sozialen Netzwerken aussehen.', 66));

  if (parseError) {
    for (const k of Object.keys(kat)) for (const f of kat[k]) { f.status = 'nicht_geprueft'; f.beobachtung = 'HTML konnte nicht ausgewertet werden.'; f.beleg = parseError; }
  }

  const vergleich = {
    erreichbar: { wert: 'ja', status: 'ok' },
    https: { wert: finalHttps ? 'ja' : 'nein', status: finalHttps ? 'ok' : 'fehlt' },
    titel: { wert: title || '–', status: title ? 'ok' : 'fehlt' },
    description: { wert: descs.length ? descs[0] : '–', status: descs.length && descs[0] ? 'ok' : 'fehlt' },
    canonical: { wert: canon.length ? canon[0] : '–', status: canon.length ? 'ok' : 'hinweis' },
    noindex: { wert: noindexSrc.length ? 'ja' : 'nein', status: noindexSrc.length ? 'fehlt' : 'ok' },
    h1: { wert: `${h1.length}` + (h1.length ? ` („${h1[0]}“)` : ''), status: h1.length === 1 ? 'ok' : 'hinweis' },
    viewport: { wert: vpOk ? 'ja' : 'nein', status: vpOk ? 'ok' : 'fehlt' },
    sprache: { wert: p.lang || '–', status: p.lang ? 'ok' : 'fehlt' },
    strukturdaten: { wert: uniq.slice(0, 6).join(', ') || 'keine', status: types.length ? 'ok' : 'hinweis' },
    alt: { wert: nImg ? `${missing} von ${nImg} ohne alt` : 'keine Bilder', status: !missing ? 'ok' : 'fehlt' },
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
  let r;
  try {
    const t = validiereUrl(rurl, ctx);
    r = await holeEinmal(t, LIMITS.robotsMaxBytes, 'text/plain,*/*;q=0.1', ctx);
  } catch (e) {
    if (!(e instanceof CheckError)) throw e;
    out.grund = `${FEHLER[e.code] || e.code} ${e.detail}`.trim();
    return out;
  }
  if ([301, 302, 303, 307, 308].includes(r.status)) { out.grund = `robots.txt leitet weiter (HTTP ${r.status}); Weiterleitungen werden hier nicht verfolgt.`; return out; }
  if (r.status >= 400 && r.status < 500) {
    const bots = {}; ['Googlebot', ...AI_BOTS].forEach(b => { bots[b] = true; });
    return Object.assign(out, { geprueft: true, bots, hinweis: `Keine robots.txt (HTTP ${r.status}); damit gelten keine Sperren.`, beleg: `HTTP ${r.status} für ${rurl}` });
  }
  if (r.status >= 500) { out.grund = `robots.txt antwortete mit HTTP ${r.status}.`; return out; }
  const text = new TextDecoder('utf-8').decode(r.body);
  const rp = parseRobots(text);
  const bots = {};
  ['Googlebot', ...AI_BOTS].forEach(b => { bots[b] = robotsErlaubt(rp, b, final.url); });
  const zeilen = text.split(/\r\n|\r|\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'));
  return Object.assign(out, { geprueft: true, bots, beleg: `${zeilen.length} Regelzeilen in ${rurl}` + (r.truncated ? ' (gekürzt gelesen)' : '') });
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
const METHODE = 'Ein GET-Abruf der eingegebenen Seite (max. 4 Weiterleitungen, 1,5 MB, 15 s) und ein Abruf von robots.txt ' +
  'desselben Hosts. Auswertung des ausgelieferten HTML ohne Ausführung von Skripten. ' +
  'Kennzahl je Kategorie: erfüllte von geprüften Punkten; „manuell prüfen“, „nicht geprüft“ und ' +
  '„nicht anwendbar“ zählen nicht mit. Keine SEO-Punktzahl.';

function baueReport(eingabe, finalUrl, resp, chain, analysis, robots, id, started) {
  const kategorien = []; const prios = []; let teil = false;
  for (const [key, titel] of KATEGORIEN) {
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
  let kurz = `${ok} von ${total} geprüften Punkten sind erfüllt.`;
  kurz += offen ? ` ${offen} brauchen Aufmerksamkeit, zuerst: ${prios[0].titel}.` : ' Keine der geprüften Grundlagen fehlt.';
  if (ng) kurz += ` Teilreport: ${ng} Punkt(e) nicht geprüft.`;
  if (analysis && analysis.gekuerzt) { kurz += ' Nur die ersten 1,5 MB der Seite wurden ausgewertet.'; teil = true; }
  let host = '';
  try { host = new URL(finalUrl).hostname; } catch (e) { /* leer */ }
  const rob = {};
  for (const k of ['url', 'geprueft', 'grund', 'beleg']) if (robots && k in robots) rob[k] = robots[k];
  return {
    version: 1, id, art: 'pruefung', erstellt: started.toISOString(), eingabe, final_url: finalUrl, domain: host,
    http_status: resp ? resp.status : null, weiterleitungen: chain, bytes: resp ? resp.body.length : 0,
    status: teil ? 'teilreport' : 'vollstaendig', kurzbefund: kurz, kategorien, prioritaeten: prios.slice(0, 8),
    vergleich: analysis ? analysis.vergleich : {}, nicht_gemessen: NICHT_GEMESSEN.map(([titel, grund]) => ({ titel, grund })),
    methode: METHODE, robots: rob,
  };
}

function fehlerReport(eingabe, err, id, started) {
  return {
    version: 1, id, art: 'pruefung', erstellt: started.toISOString(), eingabe, final_url: err.finalUrl, status: 'fehler',
    code: err.code, meldung: FEHLER[err.code] || err.code, detail: err.detail,
    vergleich: { erreichbar: { wert: FEHLER[err.code] || err.code, status: 'fehler' } },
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
    testLokal: !!opt.testLokal, fixtures: fx, melde };
  if (opt.signal) { if (opt.signal.aborted) ac.abort(); else opt.signal.addEventListener('abort', () => ac.abort()); }
  let validiert = null;
  try {
    const t = validiereUrl(eingabe, ctx);
    validiert = t.url;
    const { resp, chain } = await holeMitWeiterleitungen(t, LIMITS.maxBytes, 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.1', ctx);
    if ([401, 403, 407, 429, 451].includes(resp.status)) throw new CheckError('gesperrt', `HTTP ${resp.status} von ${resp.url}.`, resp.url);
    if (resp.status >= 400) throw new CheckError('http_fehler', `HTTP ${resp.status} von ${resp.url}.`, resp.url);
    const ct = (resp.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
    const anfang = new TextDecoder('latin1').decode(resp.body.subarray(0, 2048)).toLowerCase();
    if (ct !== 'text/html' && ct !== 'application/xhtml+xml' && !(ct === '' && anfang.includes('<html')))
      throw new CheckError('kein_html', `Content-Type ist „${ct || 'leer'}“.`, resp.url);
    const final = validiereUrl(resp.url, ctx);
    melde('abruf'); // HTML-Seite vollständig (bzw. bis zur Grenze) abgerufen und als HTML bestätigt
    const robots = await pruefeRobots(final, ctx);
    const html = decodeHtml(resp.body, resp.headers);
    const analysis = analyse(html, resp.url, resp.headers, robots, resp.truncated);
    melde('auswertung'); // robots.txt gelesen und HTML ausgewertet
    const report = baueReport(eingabe, resp.url, resp, chain, analysis, robots, id, started);
    report.validierte_url = t.url;
    return { lauf: id, fertig: true, checks: [{ rolle: 'haupt', eingabe, stage: 'fertig', report }] };
  } catch (e) {
    const err = e instanceof CheckError ? e : new CheckError('nicht_erreichbar', 'Unerwarteter Fehler beim Abruf.');
    const report = fehlerReport(eingabe, err, id, started);
    if (validiert) report.validierte_url = validiert;
    return { lauf: id, fertig: true, checks: [{ rolle: 'haupt', eingabe, stage: 'fehler', report }] };
  } finally {
    clearTimeout(timer);
  }
}
