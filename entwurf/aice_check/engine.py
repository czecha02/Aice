"""Prüfmotor für den AICE Website-Check (lokaler Entwurf, keine Live-Verbindung).

Grundsätze
- Genau eine eingegebene öffentliche HTTP(S)-Adresse, normaler GET-Abruf, plus robots.txt
  desselben Hosts als öffentliches Signal. Kein Crawling, keine Formulare, keine Logins,
  keine Portscans, keine Schwachstellensuche, keine Umgehung von Sperren.
- Jede Adresse (auch jede Weiterleitung) wird aufgelöst; interne, lokale, reservierte oder
  nicht öffentliche Ziele werden abgelehnt. Verbunden wird nur mit der geprüften IP
  (kein zweites DNS-Lookup, Schutz gegen DNS-Rebinding).
- Nur Ports 80/443, keine Zugangsdaten in der URL, nur http/https.
- Harte Grenzen für Zeit, Antwortgröße, Anfragen und Weiterleitungen.
- Fremdes HTML wird nur geparst (html.parser), nie ausgeführt und nie roh weitergegeben.
- Jeder Befund trägt Beobachtung, Beleg (Zahl mit Nenner), Quelle und nächsten Schritt.
  Was nicht messbar ist, steht als "nicht_geprueft" im Report.
"""

from __future__ import annotations

import gzip
import http.client
import ipaddress
import json
import re
import socket
import ssl
import threading
import time
import uuid
import zlib
from dataclasses import dataclass, field
from datetime import datetime, timezone
from html.parser import HTMLParser
from urllib.parse import urljoin, urlsplit, urlunsplit
from urllib.robotparser import RobotFileParser

USER_AGENT = "AICE-Website-Check/0.1 (lokaler Entwurf; Einzelabruf)"

# Prüfschritte, an die die Statusanzeige gekoppelt ist
STAGES = {
    "adresse": "Adresse wird geprüft",
    "laden": "Seite wird geladen",
    "auswerten": "Inhalte werden ausgewertet",
    "fertig": "Report fertig",
}

FEHLER = {
    "ungueltige_url": "Die Eingabe ist keine gültige öffentliche http(s)-Adresse.",
    "privates_ziel": "Die Adresse zeigt auf ein internes, lokales oder nicht öffentliches Ziel. Solche Ziele prüfen wir nicht.",
    "nicht_erreichbar": "Die Seite war nicht erreichbar.",
    "gesperrt": "Die Seite verweigert den Abruf. Wir umgehen keine Sperren.",
    "zeitueberschreitung": "Die Seite hat nicht rechtzeitig geantwortet.",
    "kein_html": "Unter der Adresse liegt keine HTML-Seite.",
    "zu_viele_weiterleitungen": "Zu viele Weiterleitungen.",
    "tls_fehler": "Die sichere Verbindung (HTTPS-Zertifikat) konnte nicht aufgebaut werden.",
    "abgebrochen": "Die Prüfung wurde abgebrochen.",
    "http_fehler": "Die Seite hat mit einem Fehlerstatus geantwortet.",
}


@dataclass
class Limits:
    connect_timeout: float = 5.0
    read_timeout: float = 6.0
    total_timeout: float = 15.0
    max_bytes: int = 2_000_000
    robots_max_bytes: int = 300_000
    max_redirects: int = 4
    max_requests: int = 6
    max_url_len: int = 2048


class CheckError(Exception):
    def __init__(self, code: str, detail: str = "", final_url: str | None = None):
        super().__init__(code)
        self.code = code
        self.detail = detail
        self.final_url = final_url


class Cancelled(CheckError):
    def __init__(self):
        super().__init__("abgebrochen")


# --------------------------------------------------------------------------- Adressen

_HOST_RE = re.compile(r"^[a-z0-9.-]+$")
_BLOCKED_SUFFIXES = (".localhost", ".local", ".internal", ".lan", ".home", ".corp", ".intranet",
                     ".test", ".invalid", ".example", ".onion", ".arpa")


def ip_is_public(ip: str) -> bool:
    addr = ipaddress.ip_address(ip)
    if isinstance(addr, ipaddress.IPv6Address) and addr.ipv4_mapped:
        addr = addr.ipv4_mapped
    return bool(addr.is_global) and not addr.is_multicast


@dataclass
class Target:
    url: str          # normalisiert, ohne Fragment
    scheme: str
    host: str         # IDNA/ASCII
    port: int
    path: str         # inkl. Query


def validate_url(raw: str, limits: Limits, test_ports: frozenset[int] = frozenset()) -> Target:
    """Formale Prüfung ohne Netzwerk. Ergänzt fehlendes Schema mit https://."""
    if not isinstance(raw, str):
        raise CheckError("ungueltige_url", "Keine Zeichenkette.")
    s = raw.strip()
    if not s:
        raise CheckError("ungueltige_url", "Leere Eingabe.")
    if len(s) > limits.max_url_len:
        raise CheckError("ungueltige_url", "Adresse ist zu lang.")
    if any(c.isspace() for c in s) or any(ord(c) < 32 for c in s):
        raise CheckError("ungueltige_url", "Adresse enthält Leer- oder Steuerzeichen.")
    if "://" not in s:
        if re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:", s) and not re.match(r"^[^/:]+:\d", s):
            raise CheckError("ungueltige_url", "Nur http:// und https:// sind erlaubt.")
        s = "https://" + s
    try:
        parts = urlsplit(s)
    except ValueError as e:
        raise CheckError("ungueltige_url", f"Adresse nicht lesbar ({e}).")
    scheme = parts.scheme.lower()
    if scheme not in ("http", "https"):
        raise CheckError("ungueltige_url", "Nur http:// und https:// sind erlaubt.")
    if parts.username is not None or parts.password is not None or "@" in parts.netloc:
        raise CheckError("ungueltige_url", "Zugangsdaten in der Adresse sind nicht erlaubt.")
    try:
        port = parts.port
    except ValueError:
        raise CheckError("ungueltige_url", "Ungültiger Port.")
    host = (parts.hostname or "").rstrip(".")
    if not host:
        raise CheckError("ungueltige_url", "Kein Hostname.")

    is_ip = False
    try:
        ipaddress.ip_address(host)
        is_ip = True
    except ValueError:
        pass

    test_loopback = is_ip and host == "127.0.0.1" and port in test_ports
    if port is not None and port not in (80, 443) and not test_loopback:
        raise CheckError("ungueltige_url", "Nur die Standard-Ports 80 und 443 sind erlaubt.")
    if port is None:
        port = 443 if scheme == "https" else 80

    if is_ip:
        if not test_loopback and not ip_is_public(host):
            raise CheckError("privates_ziel", f"IP-Adresse {host} ist nicht öffentlich.")
    else:
        try:
            host = host.encode("idna").decode("ascii").lower()
        except UnicodeError:
            raise CheckError("ungueltige_url", "Hostname nicht kodierbar.")
        if host == "localhost" or host.endswith(_BLOCKED_SUFFIXES):
            raise CheckError("privates_ziel", f"{host} ist kein öffentlicher Name.")
        if not _HOST_RE.match(host) or ".." in host or "." not in host:
            raise CheckError("ungueltige_url", "Hostname ist keine öffentliche Domain.")

    path = parts.path or "/"
    if parts.query:
        path += "?" + parts.query
    netloc = host if is_ip is False or ":" not in host else f"[{host}]"
    default = (scheme == "https" and port == 443) or (scheme == "http" and port == 80)
    if not default:
        netloc += f":{port}"
    url = urlunsplit((scheme, netloc, parts.path or "/", parts.query, ""))
    return Target(url=url, scheme=scheme, host=host, port=port, path=path)


def resolve_public(t: Target, test_ports: frozenset[int] = frozenset(), resolver=None) -> str:
    """Löst den Host auf. Alle Adressen müssen öffentlich sein, sonst Abbruch."""
    if t.host == "127.0.0.1" and t.port in test_ports:
        return "127.0.0.1"  # nur in isolierten lokalen Tests freigeschaltet
    try:
        ipaddress.ip_address(t.host)
        if not ip_is_public(t.host):
            raise CheckError("privates_ziel", f"{t.host} ist nicht öffentlich.")
        return t.host
    except ValueError:
        pass
    resolver = resolver or socket.getaddrinfo
    try:
        infos = resolver(t.host, t.port, type=socket.SOCK_STREAM)
    except (socket.gaierror, UnicodeError, OSError) as e:
        raise CheckError("nicht_erreichbar", f"Name {t.host} konnte nicht aufgelöst werden ({e}).")
    ips = []
    for info in infos:
        ip = info[4][0]
        if ip not in ips:
            ips.append(ip)
    if not ips:
        raise CheckError("nicht_erreichbar", f"Keine Adresse für {t.host}.")
    bad = [ip for ip in ips if not ip_is_public(ip)]
    if bad:
        raise CheckError("privates_ziel", f"{t.host} löst auf nicht öffentliche Adresse auf ({bad[0]}).")
    v4 = [ip for ip in ips if ":" not in ip]
    return (v4 or ips)[0]


# --------------------------------------------------------------------------- Abruf

@dataclass
class Response:
    url: str
    status: int
    headers: dict
    body: bytes
    truncated: bool
    ip: str


class Fetcher:
    def __init__(self, limits: Limits, cancel: threading.Event, test_ports=frozenset(), resolver=None):
        self.limits = limits
        self.cancel = cancel
        self.test_ports = frozenset(test_ports)
        self.resolver = resolver
        self.requests = 0
        self.deadline = time.monotonic() + limits.total_timeout
        self.current_sock = None

    def abort(self):
        """Bricht einen blockierenden Abruf sofort ab (Socket schließen)."""
        s = self.current_sock
        if s is not None:
            try:
                s.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass

    def _check(self):
        if self.cancel.is_set():
            raise Cancelled()
        if time.monotonic() > self.deadline:
            raise CheckError("zeitueberschreitung", "Gesamtzeit für die Prüfung überschritten.")

    def get_once(self, t: Target, max_bytes: int, accept: str) -> Response:
        self._check()
        if self.requests >= self.limits.max_requests:
            raise CheckError("zu_viele_weiterleitungen", "Anfragelimit erreicht.")
        self.requests += 1
        ip = resolve_public(t, self.test_ports, self.resolver)
        remaining = max(0.5, self.deadline - time.monotonic())
        try:
            sock = socket.create_connection((ip, t.port), timeout=min(self.limits.connect_timeout, remaining))
        except socket.timeout:
            raise CheckError("zeitueberschreitung", f"Keine Verbindung zu {t.host} innerhalb des Zeitlimits.", t.url)
        except OSError as e:
            raise CheckError("nicht_erreichbar", f"Verbindung zu {t.host} fehlgeschlagen ({e.strerror or e}).", t.url)
        self.current_sock = sock
        if self.cancel.is_set():
            sock.close()
            raise Cancelled()
        try:
            sock.settimeout(min(self.limits.read_timeout, remaining))
            if t.scheme == "https":
                ctx = ssl.create_default_context()
                try:
                    sock = ctx.wrap_socket(sock, server_hostname=t.host)
                except ssl.SSLError as e:
                    raise CheckError("tls_fehler", f"TLS-Fehler bei {t.host}: {e.reason or e}.", t.url)
                except socket.timeout:
                    raise CheckError("zeitueberschreitung", "TLS-Aufbau dauerte zu lange.", t.url)
            conn = http.client.HTTPConnection(t.host, t.port, timeout=self.limits.read_timeout)
            conn.sock = sock  # bereits mit geprüfter IP verbunden
            conn.request("GET", t.path, headers={
                "User-Agent": USER_AGENT,
                "Accept": accept,
                "Accept-Encoding": "gzip, deflate",
                "Accept-Language": "de,en;q=0.5",
                "Connection": "close",
            })
            resp = conn.getresponse()
            headers = {k.lower(): v for k, v in resp.getheaders()}
            raw = bytearray()
            truncated = False
            limit = max_bytes
            while True:
                self._check()
                chunk = resp.read(16384)
                if not chunk:
                    break
                raw.extend(chunk)
                if len(raw) > limit:
                    truncated = True
                    del raw[limit:]
                    break
            body = self._decode(bytes(raw), headers.get("content-encoding", ""), max_bytes)
            if len(body) >= max_bytes:
                truncated = True
                body = body[:max_bytes]
            return Response(url=t.url, status=resp.status, headers=headers, body=body, truncated=truncated, ip=ip)
        except socket.timeout:
            if self.cancel.is_set():
                raise Cancelled()
            raise CheckError("zeitueberschreitung", f"{t.host} hat nicht rechtzeitig geantwortet.", t.url)
        except (http.client.HTTPException, ConnectionError, OSError) as e:
            if isinstance(e, CheckError):
                raise
            if self.cancel.is_set():
                raise Cancelled()
            raise CheckError("nicht_erreichbar", f"Abruf von {t.host} fehlgeschlagen ({e}).", t.url)
        finally:
            self.current_sock = None
            try:
                sock.close()
            except OSError:
                pass

    @staticmethod
    def _decode(data: bytes, enc: str, max_bytes: int) -> bytes:
        enc = enc.lower().strip()
        if not data or enc in ("", "identity"):
            return data
        try:
            if enc == "gzip":
                d = zlib.decompressobj(16 + zlib.MAX_WBITS)
            elif enc == "deflate":
                d = zlib.decompressobj()
            else:
                return data
            out = d.decompress(data, max_bytes + 1)
            return out
        except zlib.error:
            return data

    def get_following(self, t: Target, max_bytes: int, accept: str):
        """GET mit manuell geprüften Weiterleitungen. Gibt (Response, [Kette]) zurück."""
        chain = []
        current = t
        for _ in range(self.limits.max_redirects + 1):
            r = self.get_once(current, max_bytes, accept)
            if r.status in (301, 302, 303, 307, 308) and "location" in r.headers:
                nxt = urljoin(current.url, r.headers["location"])
                chain.append({"von": current.url, "nach": nxt, "status": r.status})
                try:
                    current = validate_url(nxt, self.limits, self.test_ports)
                except CheckError as e:
                    e.final_url = nxt
                    e.detail = f"Weiterleitung auf {nxt} abgelehnt: {e.detail}"
                    raise
                continue
            return r, chain
        raise CheckError("zu_viele_weiterleitungen", f"Mehr als {self.limits.max_redirects} Weiterleitungen.", current.url)


# --------------------------------------------------------------------------- HTML-Auswertung

def _clean(s: str, n: int = 300) -> str:
    s = re.sub(r"\s+", " ", s or "").strip()
    return s if len(s) <= n else s[: n - 1] + "…"


class PageParser(HTMLParser):
    SKIP = {"script", "style", "noscript", "template", "svg", "head"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lang = None
        self.title_parts = []
        self.in_title = False
        self.metas = []            # (name/property lower, content)
        self.links = []            # (rel lower, href)
        self.headings = []         # (level, text)
        self._hstack = None
        self.imgs = []             # alt-Zustand: None (fehlt), "" (leer), Text
        self.anchors = []          # dict(href, text, aria, img_alt, in_nav)
        self._a = None
        self.nav_depth = 0
        self.nav_count = 0
        self.nav_links = 0
        self.has_main = False
        self.jsonld = []           # Rohtexte
        self._jsonld = None
        self.itemtypes = []
        self.text_parts = []
        self._skip = 0
        self.meta_charset = None

    def handle_starttag(self, tag, attrs):
        a = {k.lower(): (v or "") for k, v in attrs}
        if tag == "html" and a.get("lang"):
            self.lang = a["lang"].strip()
        if tag == "title":
            self.in_title = True
        if tag == "meta":
            key = (a.get("name") or a.get("property") or a.get("http-equiv") or "").lower()
            if key:
                self.metas.append((key, a.get("content", "")))
            if "charset" in a:
                self.meta_charset = a["charset"]
        if tag == "link" and a.get("rel"):
            self.links.append((a["rel"].lower(), a.get("href", "")))
        if tag in ("h1", "h2", "h3", "h4", "h5", "h6"):
            self._hstack = [int(tag[1]), []]
        if tag == "img":
            self.imgs.append(a["alt"] if "alt" in a else None)
            if self._a is not None:
                self._a["img_alt"] += a.get("alt", "")
        if tag == "a":
            self._a = {"href": a.get("href", ""), "text": "", "aria": a.get("aria-label", "") or a.get("title", ""),
                       "img_alt": "", "in_nav": self.nav_depth > 0}
        if tag == "nav":
            self.nav_depth += 1
            self.nav_count += 1
        if tag == "main" or a.get("role") == "main":
            self.has_main = True
        if tag == "script" and a.get("type", "").lower().strip() == "application/ld+json":
            self._jsonld = []
        if "itemtype" in a:
            self.itemtypes.append(a["itemtype"])
        if tag in self.SKIP:
            self._skip += 1

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        if tag in ("h1", "h2", "h3", "h4", "h5", "h6") and self._hstack:
            self.headings.append((self._hstack[0], _clean("".join(self._hstack[1]), 160)))
            self._hstack = None
        if tag == "a" and self._a is not None:
            if self._a["in_nav"]:
                self.nav_links += 1
            self._a["text"] = _clean(self._a["text"], 120)
            self.anchors.append(self._a)
            self._a = None
        if tag == "nav" and self.nav_depth:
            self.nav_depth -= 1
        if tag == "script" and self._jsonld is not None:
            self.jsonld.append("".join(self._jsonld))
            self._jsonld = None
        if tag in self.SKIP and self._skip:
            self._skip -= 1

    def handle_data(self, data):
        if self.in_title:
            self.title_parts.append(data)
        if self._jsonld is not None:
            self._jsonld.append(data)
            return
        if self._hstack is not None:
            self._hstack[1].append(data)
        if self._a is not None:
            self._a["text"] += data
        if not self._skip:
            self.text_parts.append(data)

    def meta(self, key):
        return [c for k, c in self.metas if k == key]


def decode_html(body: bytes, headers: dict) -> str:
    ct = headers.get("content-type", "")
    m = re.search(r"charset=([\w-]+)", ct, re.I)
    enc = m.group(1) if m else None
    if not enc:
        m = re.search(rb"<meta[^>]+charset=[\"']?([\w-]+)", body[:4096], re.I)
        enc = m.group(1).decode("ascii", "ignore") if m else "utf-8"
    try:
        return body.decode(enc, errors="replace")
    except LookupError:
        return body.decode("utf-8", errors="replace")


def _jsonld_types(raw_blocks):
    types, names, invalid = [], [], 0

    def walk(node):
        if isinstance(node, list):
            for n in node:
                walk(n)
        elif isinstance(node, dict):
            t = node.get("@type")
            if isinstance(t, str):
                types.append(t)
            elif isinstance(t, list):
                types.extend(x for x in t if isinstance(x, str))
            if t and node.get("name") and isinstance(node.get("name"), str):
                tt = t if isinstance(t, str) else ",".join(x for x in t if isinstance(x, str))
                names.append((tt, _clean(node["name"], 80)))
            for k in ("@graph", "mainEntity", "publisher", "provider", "brand", "author", "itemListElement"):
                if k in node:
                    walk(node[k])

    for raw in raw_blocks:
        try:
            walk(json.loads(raw.strip()))
        except (ValueError, RecursionError):
            invalid += 1
    return types, names, invalid


ORG_TYPES = {"Organization", "LocalBusiness", "Store", "OnlineStore", "Corporation", "ProfessionalService",
             "ArtGallery", "ClothingStore", "Brand", "WebSite", "Person"}
AI_BOTS = ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "ClaudeBot", "Google-Extended"]


def _finding(fid, titel, status, beobachtung, beleg, quelle, schritt, grund="", prio=50):
    return {"id": fid, "titel": titel, "status": status, "beobachtung": beobachtung, "beleg": beleg,
            "quelle": quelle, "naechster_schritt": schritt, "grund": grund, "prio": prio}


def _norm_url(u: str) -> str:
    try:
        p = urlsplit(u)
        path = p.path or "/"
        return urlunsplit((p.scheme.lower(), (p.hostname or "").lower() + (f":{p.port}" if p.port else ""),
                           path.rstrip("/") or "/", p.query, ""))
    except ValueError:
        return u


def analyse(html: str, final_url: str, headers: dict, robots: dict, truncated: bool) -> dict:
    p = PageParser()
    try:
        p.feed(html)
        p.close()
        parse_error = None
    except Exception as e:  # html.parser ist tolerant; nur zur Sicherheit
        parse_error = str(e)

    title = _clean("".join(p.title_parts), 200)
    descs = [_clean(d, 400) for d in p.meta("description")]
    robots_meta = [c.lower() for c in p.meta("robots") + p.meta("googlebot")]
    x_robots = headers.get("x-robots-tag", "").lower()
    viewport = p.meta("viewport")
    canon = [urljoin(final_url, h) for r, h in p.links if "canonical" in r.split()]
    h1 = [t for lvl, t in p.headings if lvl == 1]
    words = len(re.findall(r"\w{2,}", " ".join(p.text_parts)))
    types, names, invalid = _jsonld_types(p.jsonld)
    og = {k: v for k, v in p.metas if k.startswith("og:")}

    kat = {"inhalte": [], "technik": [], "barrierearm": [], "vertrauen": []}
    final_https = final_url.startswith("https://")

    # ---- Technik & Struktur
    kat["technik"].append(_finding(
        "https", "HTTPS-Endziel", "ok" if final_https else "fehlt",
        "Die geprüfte Endadresse nutzt HTTPS." if final_https else "Die Endadresse wird ohne HTTPS ausgeliefert.",
        final_url, "Endadresse nach Weiterleitungen",
        "Keine Aktion nötig." if final_https else "HTTPS-Zertifikat aktivieren und http dauerhaft auf https weiterleiten.",
        "Browser warnen bei Seiten ohne HTTPS; Formulare und Vertrauen leiden.", 10))

    if not title:
        kat["technik"].append(_finding("titel", "Seitentitel", "fehlt", "Kein <title> gefunden.", "0 Zeichen",
                                       "<title> im HTML", "Eindeutigen Titel mit Angebot und Marke setzen (ca. 30–60 Zeichen).",
                                       "Der Titel ist die Überschrift in Suchergebnissen und Browser-Tabs.", 15))
    else:
        n = len(title)
        ok = 15 <= n <= 65
        kat["technik"].append(_finding("titel", "Seitentitel", "ok" if ok else "hinweis",
                                       f"Titel vorhanden ({n} Zeichen)." + ("" if ok else " Länge außerhalb von 15–65 Zeichen."),
                                       f"„{title}“", "<title> im HTML",
                                       "Keine Aktion nötig." if ok else "Titel auf etwa 30–60 Zeichen bringen, Angebot zuerst.",
                                       "Zu kurze oder sehr lange Titel werden in Suchergebnissen oft gekürzt oder ersetzt.", 40))

    if not descs or not descs[0]:
        kat["technik"].append(_finding("description", "Meta-Description", "fehlt", "Keine Meta-Description gefunden.",
                                       "0 von 1 erwarteten Angaben", '<meta name="description">',
                                       "Kurzbeschreibung (ca. 120–160 Zeichen) mit Angebot und Nutzen ergänzen.",
                                       "Ohne Beschreibung wählen Suchmaschinen selbst einen Textausschnitt.", 20))
    else:
        n = len(descs[0])
        ok = 50 <= n <= 170
        kat["technik"].append(_finding("description", "Meta-Description", "ok" if ok else "hinweis",
                                       f"Beschreibung vorhanden ({n} Zeichen)." + ("" if ok else " Länge außerhalb von 50–170 Zeichen.")
                                       + (f" {len(descs)} Angaben gefunden." if len(descs) > 1 else ""),
                                       f"„{descs[0]}“", '<meta name="description">',
                                       "Keine Aktion nötig." if ok else "Beschreibung auf etwa 120–160 Zeichen anpassen.",
                                       "Die Beschreibung erscheint häufig als Text unter dem Suchergebnis.", 45))

    if not canon:
        kat["technik"].append(_finding("canonical", "Canonical", "hinweis", "Kein Canonical-Link gefunden.", "0 Angaben",
                                       '<link rel="canonical">', "Canonical auf die bevorzugte Adresse dieser Seite setzen.",
                                       "Hilft, doppelte Adressen (mit/ohne Parameter, www) einer Seite zuzuordnen.", 55))
    else:
        same = _norm_url(canon[0]) == _norm_url(final_url)
        st = "ok" if same and len(canon) == 1 else "hinweis"
        obs = "Canonical zeigt auf diese Adresse." if same else "Canonical zeigt auf eine andere Adresse."
        if len(canon) > 1:
            obs += f" {len(canon)} Canonical-Angaben gefunden."
        kat["technik"].append(_finding("canonical", "Canonical", st, obs, canon[0], '<link rel="canonical">',
                                       "Keine Aktion nötig." if st == "ok" else "Prüfen, ob die andere Adresse wirklich die bevorzugte Version ist; nur eine Angabe verwenden.",
                                       "Ein abweichender Canonical bittet Suchmaschinen, eine andere Seite zu bevorzugen.", 35))

    noindex_src = []
    if any("noindex" in c for c in robots_meta):
        noindex_src.append('<meta name="robots"> enthält noindex')
    if "noindex" in x_robots:
        noindex_src.append("HTTP-Header X-Robots-Tag enthält noindex")
    kat["technik"].append(_finding(
        "noindex", "Indexierungs-Signal (noindex)", "fehlt" if noindex_src else "ok",
        "Die Seite bittet Suchmaschinen ausdrücklich, sie nicht aufzunehmen." if noindex_src else "Kein noindex in Meta-Tag oder Header gefunden.",
        "; ".join(noindex_src) if noindex_src else (f"robots-Meta: {', '.join(robots_meta) or 'keine'}; X-Robots-Tag: {x_robots or 'keiner'}"),
        '<meta name="robots"> und HTTP-Header',
        "noindex entfernen, falls die Seite gefunden werden soll." if noindex_src else "Keine Aktion nötig.",
        "noindex hält Seiten aus Suchergebnissen fern. Ob die Seite tatsächlich bei Google ist, misst dieser Check nicht.", 1))

    if robots.get("geprueft"):
        g = robots.get("bots", {}).get("Googlebot")
        st = "ok" if g is not False else "fehlt"
        kat["technik"].append(_finding(
            "robots_txt", "robots.txt für Suchmaschinen", st,
            robots.get("hinweis") or ("Googlebot darf diese Adresse laut robots.txt abrufen." if g else "robots.txt sperrt Googlebot für diese Adresse."),
            robots.get("beleg", ""), robots.get("url", "robots.txt"),
            "Keine Aktion nötig." if st == "ok" else "Disallow-Regel prüfen und für öffentliche Seiten aufheben.",
            "robots.txt steuert, welche Bereiche Suchmaschinen abrufen dürfen.", 5))
    else:
        kat["technik"].append(_finding("robots_txt", "robots.txt für Suchmaschinen", "nicht_geprueft",
                                       "robots.txt konnte nicht ausgewertet werden.", robots.get("grund", "unbekannt"),
                                       robots.get("url", "robots.txt"), "Check später erneut starten oder robots.txt im Browser öffnen.", "", 90))

    vp = viewport[0].lower().replace(" ", "") if viewport else ""
    kat["technik"].append(_finding(
        "viewport", "Viewport für Mobilgeräte", "ok" if "width=device-width" in vp else "fehlt",
        "Viewport-Meta mit width=device-width vorhanden." if "width=device-width" in vp else "Kein passendes Viewport-Meta gefunden.",
        viewport[0] if viewport else "keine Angabe", '<meta name="viewport">',
        "Keine Aktion nötig." if "width=device-width" in vp else '<meta name="viewport" content="width=device-width, initial-scale=1"> ergänzen.',
        "Ohne Viewport wird die Seite auf dem Handy verkleinert dargestellt. Ladezeit wurde nicht gemessen.", 25))

    if p.jsonld or p.itemtypes:
        uniq = sorted(set(types))
        st = "ok" if uniq and not invalid else "hinweis"
        obs = f"{len(p.jsonld)} JSON-LD-Block/Blöcke, {len(p.itemtypes)} Microdata-Angaben."
        if invalid:
            obs += f" {invalid} von {len(p.jsonld)} JSON-LD-Blöcken nicht lesbar."
        kat["technik"].append(_finding("strukturdaten", "Strukturierte Daten", st, obs,
                                       "Typen: " + (", ".join(uniq[:12]) if uniq else "keine erkannt"),
                                       'script type="application/ld+json", itemtype',
                                       "Keine Aktion nötig." if st == "ok" else "Nicht lesbare JSON-LD-Blöcke reparieren (z. B. mit dem Rich-Results-Test).",
                                       "Strukturierte Daten beschreiben Anbieter, Produkte und Artikel maschinenlesbar.", 50))
    else:
        kat["technik"].append(_finding("strukturdaten", "Strukturierte Daten", "hinweis", "Keine strukturierten Daten gefunden.",
                                       "0 JSON-LD-Blöcke, 0 Microdata-Angaben", 'script type="application/ld+json", itemtype',
                                       "Organization bzw. Store und passende Seitentypen als JSON-LD ergänzen.",
                                       "Strukturierte Daten beschreiben Anbieter, Produkte und Artikel maschinenlesbar.", 50))

    kat["technik"].append(_finding(
        "navigation", "Navigation", "ok" if p.nav_count and p.nav_links else "hinweis",
        f"{p.nav_count} <nav>-Bereich(e) mit zusammen {p.nav_links} Links." if p.nav_count else "Kein <nav>-Element gefunden.",
        f"{p.nav_links} Links in <nav>, {len(p.anchors)} Links insgesamt", "<nav> und <a> im HTML",
        "Keine Aktion nötig." if p.nav_count and p.nav_links else "Hauptmenü in ein <nav>-Element setzen.",
        "Eine erkennbare Navigation hilft Menschen, Screenreadern und Suchmaschinen, wichtige Seiten zu finden.", 60))

    # ---- Inhalte & Antworten
    if len(h1) == 1:
        kat["inhalte"].append(_finding("h1", "Hauptüberschrift (H1)", "ok", "Genau eine H1 vorhanden.", f"„{h1[0]}“",
                                       "<h1> im HTML", "Keine Aktion nötig.", "", 30))
    elif not h1:
        kat["inhalte"].append(_finding("h1", "Hauptüberschrift (H1)", "fehlt", "Keine H1 gefunden.", "0 H1-Überschriften",
                                       "<h1> im HTML", "Eine H1 setzen, die Angebot und Thema der Seite nennt.",
                                       "Die H1 sagt Menschen und Maschinen, worum es auf der Seite geht.", 22))
    else:
        kat["inhalte"].append(_finding("h1", "Hauptüberschrift (H1)", "hinweis", f"{len(h1)} H1-Überschriften gefunden.",
                                       " | ".join(f"„{x}“" for x in h1[:4]), "<h1> im HTML",
                                       "Auf eine H1 reduzieren, weitere als H2 setzen.",
                                       "Mehrere H1 machen das Hauptthema weniger eindeutig.", 42))

    levels = [lvl for lvl, _ in p.headings]
    skips = sum(1 for a, b in zip(levels, levels[1:]) if b > a + 1)
    h2 = levels.count(2)
    st = "ok" if h2 >= 1 and skips == 0 else "hinweis"
    kat["inhalte"].append(_finding(
        "ueberschriften", "Gliederung durch Überschriften", st,
        f"{len(levels)} Überschriften, davon {h2} H2; {skips} Sprung/Sprünge in der Hierarchie (z. B. H1 → H3).",
        " › ".join(f"H{l}" for l in levels[:14]) or "keine", "<h1>–<h6> in Dokumentreihenfolge",
        "Keine Aktion nötig." if st == "ok" else "Abschnitte mit H2/H3 in fortlaufender Ebene gliedern.",
        "Klare Abschnitte machen Inhalte für Menschen und KI-Assistenten leichter zitierbar.", 58))

    st = "ok" if words >= 150 else "hinweis"
    kat["inhalte"].append(_finding(
        "textumfang", "Lesbarer Text im HTML", st,
        f"Etwa {words} Wörter lesbarer Text im ausgelieferten HTML.",
        f"{words} Wörter (ohne Skripte, Stile, Head)", "Textknoten im HTML, ohne Ausführung von JavaScript",
        "Keine Aktion nötig." if st == "ok" else "Angebot, Zielgruppe und häufige Fragen als Text auf die Seite bringen.",
        "Inhalte, die erst per JavaScript erscheinen, sehen manche Suchsysteme und KI-Crawler nicht. JavaScript wurde nicht ausgeführt.", 48))

    org = [(t, n) for t, n in names if any(x in ORG_TYPES for x in t.split(","))]
    site_name = og.get("og:site_name", "")
    if org or site_name:
        ev = "; ".join(f"{t}: {n}" for t, n in org[:3]) or f"og:site_name: {site_name}"
        kat["inhalte"].append(_finding("anbieter", "Anbieter maschinenlesbar", "ok",
                                       "Ein Anbietername ist maschinenlesbar hinterlegt.", ev,
                                       "JSON-LD (Organization/Store/WebSite) bzw. og:site_name", "Keine Aktion nötig.", "", 62))
    else:
        kat["inhalte"].append(_finding("anbieter", "Anbieter maschinenlesbar", "hinweis",
                                       "Kein Anbietername in strukturierten Daten oder og:site_name gefunden.",
                                       "0 Organization/Store-Angaben, kein og:site_name",
                                       "JSON-LD (Organization/Store/WebSite) bzw. og:site_name",
                                       "Organization- oder Store-Angabe mit Name, Adresse und Logo ergänzen.",
                                       "So lässt sich eindeutig zuordnen, wer hinter dem Angebot steht.", 52))

    kat["inhalte"].append(_finding(
        "angebot", "Thema und Angebot erkennbar", "manuell",
        "Automatisch nicht bewertbar. Titel, H1 und Beschreibung zum Gegenlesen:",
        f"Titel: „{title or '–'}“ · H1: „{h1[0] if h1 else '–'}“ · Beschreibung: „{(descs[0] if descs else '–')[:160]}“",
        "<title>, <h1>, Meta-Description",
        "Prüfen: Nennen diese drei Stellen konkret, was angeboten wird, für wen und wo?",
        "Je klarer diese Stellen sind, desto eher können Menschen und KI-Assistenten das Angebot zuordnen. Ob KI-Dienste die Seite tatsächlich nennen, misst dieser Check nicht.", 70))

    if robots.get("geprueft"):
        bots = robots.get("bots", {})
        blocked = [b for b in AI_BOTS if bots.get(b) is False]
        kat["inhalte"].append(_finding(
            "ki_crawler", "robots.txt für KI-Crawler", "ok" if not blocked else "hinweis",
            (f"{len(AI_BOTS) - len(blocked)} von {len(AI_BOTS)} geprüften KI-Crawlern dürfen diese Adresse abrufen.")
            + (f" Gesperrt: {', '.join(blocked)}." if blocked else ""),
            ", ".join(f"{b}: {'erlaubt' if bots.get(b) else 'gesperrt'}" for b in AI_BOTS),
            robots.get("url", "robots.txt"),
            "Keine Aktion nötig." if not blocked else "Entscheiden, ob die Sperre gewollt ist. Für Sichtbarkeit in KI-Suchen die Such-Crawler zulassen.",
            "Nur die Regeln in robots.txt sind geprüft, nicht ob KI-Dienste die Seite tatsächlich verwenden.", 65))
    else:
        kat["inhalte"].append(_finding("ki_crawler", "robots.txt für KI-Crawler", "nicht_geprueft",
                                       "robots.txt konnte nicht ausgewertet werden.", robots.get("grund", "unbekannt"),
                                       robots.get("url", "robots.txt"), "Check später erneut starten.", "", 90))

    # ---- Barrierearme Grundlagen
    n_img = len(p.imgs)
    missing = sum(1 for a in p.imgs if a is None)
    empty = sum(1 for a in p.imgs if a is not None and not a.strip())
    if n_img == 0:
        kat["barrierearm"].append(_finding("alt", "Alternativtexte für Bilder", "na", "Keine <img>-Elemente im HTML.",
                                           "0 Bilder", "<img alt>", "Keine Aktion nötig.", "", 80))
    else:
        st = "ok" if missing == 0 else "fehlt"
        kat["barrierearm"].append(_finding(
            "alt", "Alternativtexte für Bilder", st,
            f"{missing} von {n_img} Bildern ohne alt-Attribut. {empty} von {n_img} mit leerem alt (bei rein dekorativen Bildern korrekt, keine Fehlwertung).",
            f"{n_img - missing - empty} mit Text, {empty} leer, {missing} fehlend", "<img alt> im HTML",
            "Keine Aktion nötig." if st == "ok" else "Für inhaltliche Bilder (z. B. Produkte) kurze Beschreibungen ergänzen; dekorative Bilder mit alt=\"\" markieren.",
            "Screenreader und Bildersuche brauchen Alternativtexte für inhaltliche Bilder.", 28))

    kat["barrierearm"].append(_finding(
        "sprache", "Sprache der Seite", "ok" if p.lang else "fehlt",
        f"Sprache ist mit lang=\"{p.lang}\" angegeben." if p.lang else "Kein lang-Attribut am <html>-Element.",
        f'lang="{p.lang}"' if p.lang else "keine Angabe", "<html lang>",
        "Keine Aktion nötig." if p.lang else '<html lang="de"> setzen.',
        "Screenreader wählen damit die richtige Aussprache.", 32))

    zoom_block = bool(re.search(r"user-scalable=(no|0)", vp))
    m_scale = re.search(r"maximum-scale=([\d.]+)", vp)
    if m_scale:
        try:
            zoom_block = zoom_block or float(m_scale.group(1)) < 2
        except ValueError:
            pass
    kat["barrierearm"].append(_finding(
        "zoom", "Zoomen erlaubt", "fehlt" if zoom_block else "ok",
        "Viewport verhindert oder begrenzt das Zoomen." if zoom_block else "Viewport erlaubt das Zoomen.",
        viewport[0] if viewport else "keine Angabe", '<meta name="viewport">',
        "user-scalable=no bzw. maximum-scale entfernen." if zoom_block else "Keine Aktion nötig.",
        "Menschen mit Sehschwäche müssen auf dem Handy vergrößern können.", 34))

    no_text = [a for a in p.anchors if not (a["text"].strip() or a["aria"].strip() or a["img_alt"].strip())]
    st = "ok" if not no_text else "hinweis"
    kat["barrierearm"].append(_finding(
        "linktexte", "Links mit erkennbarem Text", st if p.anchors else "na",
        f"{len(no_text)} von {len(p.anchors)} Links ohne erkennbaren Text (kein Text, kein aria-label, kein Bild-Alt).",
        ", ".join(_clean(a["href"], 60) for a in no_text[:4]) or "keine", "<a> im HTML",
        "Keine Aktion nötig." if st == "ok" else "Icon-Links mit aria-label oder sichtbarem Text versehen.",
        "Links ohne Text werden von Screenreadern nur als „Link“ vorgelesen.", 46))

    kat["barrierearm"].append(_finding(
        "landmarks", "Seitenbereiche (main/nav)", "ok" if p.has_main and p.nav_count else "hinweis",
        f"<main>: {'ja' if p.has_main else 'nein'}, <nav>: {p.nav_count}.",
        f"main {1 if p.has_main else 0} von 1, nav {min(p.nav_count, 1)} von 1", "<main>, <nav>, role=main",
        "Keine Aktion nötig." if p.has_main and p.nav_count else "Hauptinhalt in <main> und Menü in <nav> setzen.",
        "Seitenbereiche erlauben Screenreadern das Springen zum Inhalt.", 64))

    # ---- Sichtbarkeit & Vertrauen
    def find_link(words_, hrefs):
        for a in p.anchors:
            t = (a["text"] + " " + a["aria"]).lower()
            h = a["href"].lower()
            if any(w in t for w in words_) or any(x in h for x in hrefs):
                return a
        return None

    for fid, titel, w, hr, schritt in [
        ("impressum", "Impressum verlinkt", ["impressum", "imprint", "legal notice"], ["impressum", "imprint", "legal-notice"],
         "Impressum von jeder Seite aus verlinken (in DE/AT Pflicht für geschäftliche Seiten)."),
        ("datenschutz", "Datenschutz verlinkt", ["datenschutz", "privacy"], ["datenschutz", "privacy"],
         "Datenschutzerklärung von jeder Seite aus verlinken."),
        ("kontakt", "Kontaktweg erkennbar", ["kontakt", "contact"], ["kontakt", "contact", "mailto:", "tel:"],
         "Kontaktseite, E-Mail oder Telefon sichtbar verlinken."),
    ]:
        a = find_link(w, hr)
        kat["vertrauen"].append(_finding(
            fid, titel, "ok" if a else "hinweis",
            "Link gefunden." if a else "Kein passender Link im HTML gefunden.",
            f"„{a['text'] or a['aria'] or a['href']}“ → {_clean(a['href'], 80)}" if a else f"0 von {len(p.anchors)} Links passen",
            "Linktexte und Ziele im HTML", "Keine Aktion nötig." if a else schritt,
            "Erkennbare Anbieterangaben schaffen Vertrauen. Rechtliche Vollständigkeit ist nicht geprüft.", 44))

    has_og = bool(og.get("og:title")) and bool(og.get("og:image"))
    kat["vertrauen"].append(_finding(
        "vorschau", "Vorschau beim Teilen (Open Graph)", "ok" if has_og else "hinweis",
        "og:title und og:image vorhanden." if has_og else "og:title und/oder og:image fehlen.",
        f"og:title: {'ja' if og.get('og:title') else 'nein'}, og:image: {'ja' if og.get('og:image') else 'nein'}",
        '<meta property="og:*">', "Keine Aktion nötig." if has_og else "og:title, og:description und og:image ergänzen.",
        "Bestimmt, wie Links in Messengern und sozialen Netzwerken aussehen.", 66))

    if parse_error:
        for k in kat:
            for f in kat[k]:
                f["status"] = "nicht_geprueft"
                f["beobachtung"] = "HTML konnte nicht ausgewertet werden."
                f["beleg"] = parse_error

    vergleich = {
        "erreichbar": {"wert": "ja", "status": "ok"},
        "https": {"wert": "ja" if final_https else "nein", "status": "ok" if final_https else "fehlt"},
        "titel": {"wert": title or "–", "status": "ok" if title else "fehlt"},
        "description": {"wert": descs[0] if descs else "–", "status": "ok" if descs and descs[0] else "fehlt"},
        "canonical": {"wert": canon[0] if canon else "–", "status": "ok" if canon else "hinweis"},
        "noindex": {"wert": "ja" if noindex_src else "nein", "status": "fehlt" if noindex_src else "ok"},
        "h1": {"wert": f"{len(h1)}" + (f" („{h1[0]}“)" if h1 else ""), "status": "ok" if len(h1) == 1 else "hinweis"},
        "viewport": {"wert": "ja" if "width=device-width" in vp else "nein", "status": "ok" if "width=device-width" in vp else "fehlt"},
        "sprache": {"wert": p.lang or "–", "status": "ok" if p.lang else "fehlt"},
        "strukturdaten": {"wert": ", ".join(sorted(set(types))[:6]) or "keine", "status": "ok" if types else "hinweis"},
        "alt": {"wert": f"{missing} von {n_img} ohne alt" if n_img else "keine Bilder", "status": "ok" if not missing else "fehlt"},
    }
    return {"kategorien_roh": kat, "vergleich": vergleich, "gekuerzt": truncated}


# --------------------------------------------------------------------------- robots.txt

def check_robots(fetcher: Fetcher, final: Target) -> dict:
    origin = urlunsplit((final.scheme, final.host + ("" if final.port in (80, 443) else f":{final.port}"), "", "", ""))
    rurl = origin + "/robots.txt"
    out = {"url": rurl, "geprueft": False}
    try:
        t = validate_url(rurl, fetcher.limits, fetcher.test_ports)
        r = fetcher.get_once(t, fetcher.limits.robots_max_bytes, "text/plain,*/*;q=0.1")
    except Cancelled:
        raise
    except CheckError as e:
        out["grund"] = f"{FEHLER.get(e.code, e.code)} {e.detail}".strip()
        return out
    if r.status in (301, 302, 303, 307, 308):
        out["grund"] = f"robots.txt leitet weiter (HTTP {r.status}); Weiterleitungen werden hier nicht verfolgt."
        return out
    if 400 <= r.status < 500:
        out.update(geprueft=True, bots={b: True for b in ["Googlebot"] + AI_BOTS},
                   hinweis=f"Keine robots.txt (HTTP {r.status}); damit gelten keine Sperren.",
                   beleg=f"HTTP {r.status} für {rurl}")
        return out
    if r.status >= 500:
        out["grund"] = f"robots.txt antwortete mit HTTP {r.status}."
        return out
    text = r.body.decode("utf-8", errors="replace")
    rp = RobotFileParser()
    rp.parse(text.splitlines())
    bots = {b: rp.can_fetch(b, final.url) for b in ["Googlebot"] + AI_BOTS}
    lines = [l.strip() for l in text.splitlines() if l.strip() and not l.strip().startswith("#")]
    out.update(geprueft=True, bots=bots, beleg=f"{len(lines)} Regelzeilen in {rurl}" + (" (gekürzt gelesen)" if r.truncated else ""))
    return out


# --------------------------------------------------------------------------- Report

KATEGORIEN = [
    ("inhalte", "Inhalte & Antworten"),
    ("technik", "Technik & Struktur"),
    ("barrierearm", "Barrierearme Grundlagen"),
    ("vertrauen", "Sichtbarkeit & Vertrauen"),
]
GEZAEHLT = {"ok", "fehlt", "hinweis"}

NICHT_GEMESSEN = [
    ("Google-Indexierung und Ranking", "Aus einem HTML-Abruf nicht ableitbar; dafür braucht es die Google Search Console."),
    ("Antworten von KI-Diensten", "Nicht abgefragt. Geprüft sind nur Signale im HTML und in robots.txt."),
    ("Ladezeit und Core Web Vitals", "Nicht gemessen; dafür wäre ein getrennter Test mit definierten Bedingungen nötig."),
    ("Vollständige Barrierefreiheit", "Kontrast, Tastaturbedienung und Screenreader-Verhalten sind nicht geprüft."),
    ("Unterseiten", "Geprüft wurde nur die eingegebene Seite, kein Crawling."),
    ("Inhalte aus JavaScript", "Skripte der Seite werden nicht ausgeführt."),
]

METHODE = ("Ein GET-Abruf der eingegebenen Seite (max. 4 Weiterleitungen, 2 MB, 15 s) und ein Abruf von robots.txt "
           "desselben Hosts. Auswertung des ausgelieferten HTML ohne Ausführung von Skripten. "
           "Kennzahl je Kategorie: erfüllte von geprüften Punkten; „manuell prüfen“, „nicht geprüft“ und "
           "„nicht anwendbar“ zählen nicht mit. Keine SEO-Punktzahl.")


def build_report(eingabe: str, final_url: str, resp: Response | None, chain: list, analysis: dict | None,
                 robots: dict | None, report_id: str, started: datetime) -> dict:
    kategorien = []
    prios = []
    teil = False
    for key, titel in KATEGORIEN:
        befunde = analysis["kategorien_roh"][key] if analysis else []
        gez = [b for b in befunde if b["status"] in GEZAEHLT]
        ok = sum(1 for b in gez if b["status"] == "ok")
        if any(b["status"] == "nicht_geprueft" for b in befunde):
            teil = True
        kategorien.append({
            "key": key, "titel": titel,
            "erfuellt": ok if gez else None, "geprueft": len(gez) if gez else None,
            "befunde": sorted(befunde, key=lambda b: ({"fehlt": 0, "hinweis": 1, "nicht_geprueft": 2, "manuell": 3, "ok": 4, "na": 5}[b["status"]], b["prio"])),
        })
        for b in befunde:
            if b["status"] in ("fehlt", "hinweis"):
                prios.append({"id": b["id"], "titel": b["titel"], "status": b["status"], "kategorie": titel,
                              "grund": b["grund"], "naechster_schritt": b["naechster_schritt"], "prio": b["prio"]})
    prios.sort(key=lambda x: (0 if x["status"] == "fehlt" else 1, x["prio"]))
    for i, pr in enumerate(prios, 1):
        pr["rang"] = i

    total = sum(k["geprueft"] or 0 for k in kategorien)
    ok = sum(k["erfuellt"] or 0 for k in kategorien)
    offen = total - ok
    ng = sum(1 for k in kategorien for b in k["befunde"] if b["status"] == "nicht_geprueft")
    kurz = f"{ok} von {total} geprüften Punkten sind erfüllt."
    if offen:
        kurz += f" {offen} brauchen Aufmerksamkeit, zuerst: {prios[0]['titel']}."
    else:
        kurz += " Keine der geprüften Grundlagen fehlt."
    if ng:
        kurz += f" Teilreport: {ng} Punkt(e) nicht geprüft."
    if analysis and analysis.get("gekuerzt"):
        kurz += " Nur die ersten 2 MB der Seite wurden ausgewertet."
        teil = True

    host = urlsplit(final_url).hostname or ""
    return {
        "version": 1,
        "id": report_id,
        "art": "pruefung",
        "erstellt": started.astimezone().isoformat(timespec="seconds"),
        "eingabe": eingabe,
        "final_url": final_url,
        "domain": host,
        "http_status": resp.status if resp else None,
        "weiterleitungen": chain,
        "bytes": len(resp.body) if resp else 0,
        "status": "teilreport" if teil else "vollstaendig",
        "kurzbefund": kurz,
        "kategorien": kategorien,
        "prioritaeten": prios[:8],
        "vergleich": analysis["vergleich"] if analysis else {},
        "nicht_gemessen": [{"titel": t, "grund": g} for t, g in NICHT_GEMESSEN],
        "methode": METHODE,
        "robots": {k: v for k, v in (robots or {}).items() if k in ("url", "geprueft", "grund", "beleg")},
    }


def error_report(eingabe: str, err: CheckError, report_id: str, started: datetime) -> dict:
    return {
        "version": 1, "id": report_id, "art": "pruefung",
        "erstellt": started.astimezone().isoformat(timespec="seconds"),
        "eingabe": eingabe, "final_url": err.final_url, "status": "fehler",
        "code": err.code, "meldung": FEHLER.get(err.code, err.code), "detail": err.detail,
        "vergleich": {"erreichbar": {"wert": FEHLER.get(err.code, err.code), "status": "fehler"}},
    }


# --------------------------------------------------------------------------- Ablauf

class Check:
    """Ein einzelner Prüflauf mit Statusschritten, abbrechbar."""

    def __init__(self, eingabe: str, limits: Limits | None = None, test_ports=frozenset(), resolver=None, on_stage=None):
        self.eingabe = eingabe
        self.limits = limits or Limits()
        self.test_ports = frozenset(test_ports)
        self.resolver = resolver
        self.cancel = threading.Event()
        self.stage = None
        self.stages_seen = []
        self.report = None
        self.validated = None
        self.on_stage = on_stage
        self.id = uuid.uuid4().hex[:12]
        self.fetcher = None

    def abort(self):
        self.cancel.set()
        if self.fetcher is not None:
            self.fetcher.abort()

    def _set(self, stage):
        if self.cancel.is_set():
            raise Cancelled()
        self.stage = stage
        self.stages_seen.append(stage)
        if self.on_stage:
            self.on_stage(stage)

    def run(self) -> dict:
        started = datetime.now(timezone.utc)
        try:
            self._set("adresse")
            t = validate_url(self.eingabe, self.limits, self.test_ports)
            self.validated = t.url
            f = self.fetcher = Fetcher(self.limits, self.cancel, self.test_ports, self.resolver)
            resolve_public(t, self.test_ports, self.resolver)
            self._set("laden")
            resp, chain = f.get_following(t, self.limits.max_bytes, "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1")
            if resp.status in (401, 403, 407, 429, 451):
                raise CheckError("gesperrt", f"HTTP {resp.status} von {resp.url}.", resp.url)
            if resp.status >= 400:
                raise CheckError("http_fehler", f"HTTP {resp.status} von {resp.url}.", resp.url)
            ct = resp.headers.get("content-type", "").split(";")[0].strip().lower()
            if ct not in ("text/html", "application/xhtml+xml") and not (ct == "" and b"<html" in resp.body[:2048].lower()):
                raise CheckError("kein_html", f"Content-Type ist „{ct or 'leer'}“.", resp.url)
            final = validate_url(resp.url, self.limits, self.test_ports)
            robots = check_robots(f, final)
            self._set("auswerten")
            html = decode_html(resp.body, resp.headers)
            analysis = analyse(html, resp.url, resp.headers, robots, resp.truncated)
            report = build_report(self.eingabe, resp.url, resp, chain, analysis, robots, self.id, started)
            report["validierte_url"] = t.url
            self._set("fertig")
            self.report = report
        except Cancelled as e:
            self.stage = "abgebrochen"
            self.report = error_report(self.eingabe, e, self.id, started)
        except CheckError as e:
            self.stage = "fehler"
            self.report = error_report(self.eingabe, e, self.id, started)
            if self.validated:
                self.report["validierte_url"] = self.validated
        return self.report
