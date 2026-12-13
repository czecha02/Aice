"""Minimaler SMTP-Empfänger (Test-Postfach) nur für lokale Tests.

- lauscht ausschließlich auf 127.0.0.1
- speichert Nachrichten nur im Arbeitsspeicher (keine Dateien, keine Logs)
- lehnt Empfänger ab, deren lokaler Teil mit "fehler" beginnt oder deren Domain
  "fehler.test" ist, um Versandfehler reproduzierbar zu simulieren
"""

from __future__ import annotations

import socketserver
import threading
import uuid
from datetime import datetime
from email import message_from_bytes
from email.policy import default as default_policy

MAX_SIZE = 1_000_000


class Mailbox:
    def __init__(self):
        self._lock = threading.Lock()
        self._msgs = []

    def add(self, mail_from, rcpts, data: bytes):
        msg = message_from_bytes(data, policy=default_policy)
        body = msg.get_body(preferencelist=("plain",))
        rec = {
            "sink_id": uuid.uuid4().hex[:10],
            "empfangen": datetime.now().isoformat(timespec="seconds"),
            "von": mail_from,
            "an": list(rcpts),
            "betreff": str(msg.get("Subject", "")),
            "message_id": str(msg.get("Message-ID", "")).strip(),
            "report_id": str(msg.get("X-AICE-Report-ID", "")).strip(),
            "text": body.get_content() if body is not None else "",
        }
        with self._lock:
            self._msgs.append(rec)
        return rec

    def find(self, message_id):
        with self._lock:
            return [dict(m) for m in self._msgs if m["message_id"] == message_id]

    def list(self):
        with self._lock:
            return [dict(m) for m in self._msgs]

    def clear(self):
        with self._lock:
            self._msgs.clear()


def _rejects(addr: str) -> bool:
    a = addr.strip("<> ").lower()
    local, _, domain = a.partition("@")
    return local.startswith("fehler") or domain == "fehler.test"


class _Handler(socketserver.StreamRequestHandler):
    timeout = 10

    def _send(self, line: str):
        self.wfile.write((line + "\r\n").encode())

    def handle(self):
        box: Mailbox = self.server.mailbox  # type: ignore[attr-defined]
        self._send("220 aice-test-sink ESMTP")
        mail_from, rcpts = None, []
        while True:
            raw = self.rfile.readline(4096)
            if not raw:
                return
            line = raw.decode("utf-8", "replace").rstrip("\r\n")
            cmd = line[:4].upper()
            if cmd in ("HELO", "EHLO"):
                if cmd == "EHLO":
                    self._send("250-aice-test-sink")
                    self._send(f"250 SIZE {MAX_SIZE}")
                else:
                    self._send("250 aice-test-sink")
            elif line.upper().startswith("MAIL FROM:"):
                mail_from, rcpts = line[10:].strip(), []
                self._send("250 OK")
            elif line.upper().startswith("RCPT TO:"):
                addr = line[8:].strip().split(" ")[0]
                if _rejects(addr):
                    self._send("550 5.1.1 Testempfänger abgelehnt (simulierter Fehler)")
                else:
                    rcpts.append(addr.strip("<>"))
                    self._send("250 OK")
            elif cmd == "DATA":
                if not rcpts:
                    self._send("554 Keine gültigen Empfänger")
                    continue
                self._send("354 Ende mit <CRLF>.<CRLF>")
                buf = bytearray()
                while True:
                    l = self.rfile.readline(65536)
                    if not l or l in (b".\r\n", b".\n"):
                        break
                    if l.startswith(b".."):
                        l = l[1:]
                    buf.extend(l)
                    if len(buf) > MAX_SIZE:
                        self._send("552 Zu groß")
                        return
                rec = box.add(mail_from, rcpts, bytes(buf))
                self._send(f"250 OK angenommen {rec['sink_id']}")
                mail_from, rcpts = None, []
            elif cmd == "RSET":
                mail_from, rcpts = None, []
                self._send("250 OK")
            elif cmd == "NOOP":
                self._send("250 OK")
            elif cmd == "QUIT":
                self._send("221 Tschüss")
                return
            else:
                self._send("502 Nicht unterstützt")


class _Server(socketserver.ThreadingTCPServer):
    daemon_threads = True
    allow_reuse_address = True


class Sink:
    def __init__(self, port: int = 0):
        self.mailbox = Mailbox()
        self.server = _Server(("127.0.0.1", port), _Handler)
        self.server.mailbox = self.mailbox  # type: ignore[attr-defined]
        self.port = self.server.server_address[1]
        self._t = threading.Thread(target=self.server.serve_forever, daemon=True)

    def start(self):
        self._t.start()
        return self

    def stop(self):
        self.server.shutdown()
        self.server.server_close()
