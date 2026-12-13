"""Getrennte Versand-Schnittstelle für "Report per E-Mail erhalten".

Im Entwurf ausschließlich an den lokalen Test-Sink (127.0.0.1). Kein Produktionsanbieter.
Zustände werden getrennt geführt:
  versucht   – Versand gestartet
  angenommen – SMTP-Server hat die Nachricht mit 250 angenommen (noch kein Zustellbeleg)
  zugestellt – Nachricht liegt nachweislich im Test-Postfach (gefunden per Message-ID,
               mit passender Report-ID)
  fehlgeschlagen – Ablehnung oder Fehler; erneuter Versuch ohne neuen Scan möglich
Schutz gegen Doppelklick/Retry über einen Idempotenz-Schlüssel und je Report+Empfänger.
"""

from __future__ import annotations

import re
import smtplib
import threading
import uuid
from datetime import datetime
from email.message import EmailMessage
from email.utils import make_msgid

# Nur synthetische Adressen im lokalen Entwurf
TESTADRESSE = re.compile(r"^[a-z0-9._+-]{1,40}@(example\.(com|org|net)|[a-z0-9-]{1,30}\.test)$")


class VersandFehler(Exception):
    pass


def report_text(report: dict, name: str | None, rueckmeldung: bool) -> str:
    z = []
    gruss = f"Hallo {name}," if name else "Hallo,"
    z += [gruss, "", f"hier ist dein Website-Check für {report.get('domain')}.", ""]
    z += [f"Geprüfte Adresse: {report.get('final_url')}", f"Prüfzeitpunkt: {report.get('erstellt')}",
          f"Report-ID: {report.get('id')}", f"Status: {report.get('status')}", "", f"Kurzbefund: {report.get('kurzbefund')}", ""]
    for k in report.get("kategorien", []):
        wert = f"{k['erfuellt']} von {k['geprueft']} erfüllt" if k.get("geprueft") else "Nicht geprüft"
        z.append(f"- {k['titel']}: {wert}")
    z += ["", "Wichtigste Korrekturen:"]
    for p in report.get("prioritaeten", []):
        z.append(f"{p['rang']}. {p['titel']} – {p['naechster_schritt']}")
    z += ["", "Nicht gemessen:"]
    for n in report.get("nicht_gemessen", []):
        z.append(f"- {n['titel']}: {n['grund']}")
    z += ["", "Methode: " + report.get("methode", ""), ""]
    if rueckmeldung:
        z += ["Du hast angegeben, dass wir uns zu diesem Ergebnis bei dir melden dürfen.", ""]
    z += ["(Lokaler Testversand aus dem AICE-Entwurf. Keine echte Zustellung.)"]
    return "\n".join(z)


class Versand:
    def __init__(self, vid, report_id, empfaenger, idem):
        self.id = vid
        self.report_id = report_id
        self.empfaenger = empfaenger
        self.idem = idem
        self.status = "versucht"
        self.verlauf = []
        self.message_id = None
        self.detail = ""
        self._log("versucht", "Versand gestartet")

    def _log(self, status, detail):
        self.status = status
        self.detail = detail
        self.verlauf.append({"zeit": datetime.now().isoformat(timespec="seconds"), "status": status, "detail": detail})

    def public(self):
        return {"id": self.id, "report_id": self.report_id, "status": self.status, "detail": self.detail,
                "verlauf": list(self.verlauf)}


class Mailer:
    def __init__(self, smtp_host: str, smtp_port: int, mailbox=None, absender="check@aice-entwurf.test"):
        if smtp_host not in ("127.0.0.1", "localhost"):
            raise ValueError("Im Entwurf ist nur ein lokaler Test-Sink erlaubt.")
        self.host = smtp_host
        self.port = smtp_port
        self.mailbox = mailbox
        self.absender = absender
        self._lock = threading.Lock()
        self._by_idem = {}
        self._by_key = {}
        self.versuche = 0  # Anzahl tatsächlicher SMTP-Sendungen (für Tests)

    def senden(self, report: dict, empfaenger: str, name: str | None, rueckmeldung: bool, idem: str) -> Versand:
        empfaenger = (empfaenger or "").strip().lower()
        if not TESTADRESSE.match(empfaenger):
            raise VersandFehler("Im lokalen Entwurf sind nur Testadressen erlaubt (z. B. name@example.com oder name@postfach.test).")
        if not idem or len(idem) > 80:
            raise VersandFehler("Idempotenz-Schlüssel fehlt.")
        if report.get("status") not in ("vollstaendig", "teilreport"):
            raise VersandFehler("Nur fertige Reports können versendet werden.")
        name = (name or "").strip()[:80] or None
        key = (report["id"], empfaenger)
        with self._lock:
            if idem in self._by_idem:
                return self._by_idem[idem]
            prev = self._by_key.get(key)
            if prev and prev.status != "fehlgeschlagen":
                self._by_idem[idem] = prev
                return prev
            v = Versand(uuid.uuid4().hex[:10], report["id"], empfaenger, idem)
            self._by_idem[idem] = v
            self._by_key[key] = v
        self._deliver(v, report, name, rueckmeldung)
        return v

    def _deliver(self, v: Versand, report: dict, name, rueckmeldung):
        msg = EmailMessage()
        msg["From"] = self.absender
        msg["To"] = v.empfaenger
        msg["Subject"] = f"Dein Website-Check: {report.get('domain')} (Report {report['id']})"
        msg["Message-ID"] = make_msgid(domain="aice-entwurf.test")
        msg["X-AICE-Report-ID"] = report["id"]
        msg.set_content(report_text(report, name, rueckmeldung))
        v.message_id = msg["Message-ID"]
        try:
            self.versuche += 1
            with smtplib.SMTP(self.host, self.port, timeout=5) as s:
                s.ehlo()
                refused = s.send_message(msg)
            if refused:
                v._log("fehlgeschlagen", f"Empfänger abgelehnt: {refused}")
                return
            v._log("angenommen", "Test-Server hat die Nachricht angenommen (noch kein Zustellbeleg).")
        except smtplib.SMTPRecipientsRefused as e:
            code, text = list(e.recipients.values())[0]
            v._log("fehlgeschlagen", f"Empfänger abgelehnt ({code} {text.decode(errors='replace') if isinstance(text, bytes) else text}).")
            return
        except (smtplib.SMTPException, OSError) as e:
            v._log("fehlgeschlagen", f"Versand fehlgeschlagen ({e}).")
            return
        if self.mailbox is not None:
            found = [m for m in self.mailbox.find(v.message_id) if m["report_id"] == report["id"]]
            if found:
                v._log("zugestellt", f"Im Test-Postfach gefunden ({found[0]['sink_id']}), Report-ID stimmt.")
            else:
                v._log("angenommen", "Angenommen, aber im Test-Postfach (noch) nicht gefunden.")

    def get(self, vid):
        with self._lock:
            for v in self._by_idem.values():
                if v.id == vid:
                    return v
        return None
