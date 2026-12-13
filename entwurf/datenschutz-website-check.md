# Entwurf: Abschnitt „Kostenloser Website-Check“ für die Datenschutzerklärung

> Entwurf, nicht geprüft. Vor der Verwendung rechtlich prüfen lassen (Generator-Anbieter oder Kanzlei)
> und an die vollständige Datenschutzerklärung anpassen (Verantwortlicher, Rechte, Aufsichtsbehörde usw.).
> Mit KI erstellt: Prüf- und Kennzeichnungspflicht beachten.

---

## Kostenloser Website-Check

Auf unserer Startseite kannst du eine öffentliche Webadresse prüfen lassen. Dabei verarbeiten wir folgende Daten:

**Eingegebene Webadresse.** Wir rufen genau diese eine Seite und die Datei robots.txt desselben Servers einmalig ab und werten das ausgelieferte HTML automatisch aus. Um die Adresse zu prüfen, fragen wir den Domainnamen beim DNS-Dienst von Cloudflare (cloudflare-dns.com) ab. Inhalte der geprüften Seite werden nicht gespeichert.

**E-Mail-Adresse.** Den vollständigen Report und das PDF schaltest du mit deiner E-Mail-Adresse frei. Wir prüfen die Adresse nur auf ihre formale Gültigkeit. Wir speichern sie nicht, verwenden sie nicht für Werbung oder einen Newsletter, schicken keine E-Mail an sie und geben sie nicht weiter. Sie erscheint auch nicht im Report oder im PDF.

**Report.** Der Report wird nicht bei uns gespeichert. Bis zur Freischaltung liegt er verschlüsselt in deinem Browser und kann nur von unserem Server geöffnet werden; nach einer Stunde lässt er sich nicht mehr freischalten. Das PDF erzeugst du selbst über die Druckfunktion deines Browsers.

**IP-Adresse.** Um Missbrauch zu begrenzen, zählen wir die Prüfungen pro IP-Adresse höchstens zehn Minuten lang im Arbeitsspeicher des Servers. Danach wird der Eintrag verworfen; er wird nicht dauerhaft gespeichert. Daneben fallen die üblichen Server-Logs unseres Hosting-Anbieters an (siehe Abschnitt „Hosting“).

**Rechtsgrundlage.** Art. 6 Abs. 1 lit. b DSGVO (Durchführung der von dir angeforderten Prüfung) bzw. Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem sicheren, missbrauchsfreien Betrieb). *[Rechtsgrundlage für die E-Mail-Abfrage prüfen lassen, siehe Hinweis unten.]*

**Empfänger.** Die Prüfung läuft auf Servern von Cloudflare, Inc. (Hosting und Ausführung der Prüfung, DNS-Abfrage). Dabei kann eine Übermittlung in die USA stattfinden. *[Grundlage der Übermittlung ergänzen, z. B. EU-US Data Privacy Framework, nach Prüfung des aktuellen Status.]* Die Druckansicht des Reports lädt Schriften von Google Fonts. *[An den Abschnitt „Google Fonts“ angleichen oder Schriften lokal einbinden.]*

---

## Offene Punkte für die Prüfung

1. **Zweck der E-Mail-Abfrage.** Die Adresse wird derzeit erhoben, aber nicht gespeichert oder genutzt. Nach dem Grundsatz der Datenminimierung (Art. 5 Abs. 1 lit. c DSGVO) braucht jede erhobene Angabe einen Zweck. Klären, ob die Abfrage so bleiben soll, einen Zweck bekommt (dann mit Einwilligung, Speicherdauer und Löschkonzept) oder entfällt.
2. **Datenschutzerklärung insgesamt.** Die Seite /datenschutz ist live noch ein Platzhalter. Ohne vollständige Erklärung sind sowohl das Anfrageformular (FormSubmit) als auch der Website-Check angreifbar.
3. **Hinweis am Formular.** Unter dem E-Mail-Feld einen kurzen Verweis auf die Datenschutzerklärung ergänzen, sobald der Abschnitt steht.

---

## Ergänzung: KI-Deep-Dive (seit 13.12.2026 eingebaut)

**KI-Analyse.** Nach der Freischaltung erstellt eine KI (derzeit OpenAI, L.L.C., USA; alternativ Claude von Anthropic, PBC, USA) eine vertiefte Analyse. Dafür übermitteln wir an den KI-Anbieter: die geprüfte Webadresse und die Ergebnisse des technischen Checks. Die KI ruft die Seite selbst ab und sucht im Web nach öffentlichen Informationen zum Angebot und zu Wettbewerbern. Deine E-Mail-Adresse und deine IP-Adresse geben wir nicht an den KI-Anbieter weiter. Gefundene Wettbewerber-Seiten rufen wir für einen technischen Vergleich je einmal ab. *[Grundlage der Übermittlung in die USA und Speicherdauer beim KI-Anbieter laut aktuellem Vertrag ergänzen.]*

Offener Punkt für die Prüfung: OpenAI (bzw. Anthropic) als Empfänger und Drittlandübermittlung aufnehmen; Hinweis am Formular, dass die Analyse KI-gestützt ist.


## Nachtrag 13.12.2026: Benachrichtigung an AICE
Seit diesem Stand schickt die Website nach dem Freischalten eine E-Mail an hallo@myaice.de mit der eingegebenen E-Mail-Adresse, der geprüften Webadresse, dem Kurzbefund, der Sprache und dem Zeitpunkt. Versand über FormSubmit (formsubmit.co), denselben Dienst wie beim Kontaktformular. Zweck: Rückfragen und Kontaktaufnahme. In der Datenschutzerklärung zu ergänzen: Zweck, Rechtsgrundlage (z. B. Art. 6 Abs. 1 lit. b oder f DSGVO, oder Einwilligung), Empfänger FormSubmit inkl. Drittlandübermittlung, Speicherdauer im Postfach. Die Hinweise unter dem E-Mail-Feld sagen das bereits kurz.
