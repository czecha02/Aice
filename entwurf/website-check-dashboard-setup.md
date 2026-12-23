# Website-Check: privates Nutzungsdashboard

Inaktiv, bis alle drei Einstellungen gemeinsam vorhanden sind:

- `CHECK_USAGE_KV`: Namespace `aice-website-check-usage` für Messwerte und historische Importzeilen (nicht Monitor).
- `CHECK_ARCHIVE_KV`: eigenes Namespace `aice-website-check-archive` nur für Reportdateien. Kein Rückfall auf das Messwerte-Namespace.
- `CHECK_USAGE_ADMIN_SECRET`: separates, zufällig erzeugtes ASCII-Passwort mit mindestens 32 Zeichen, als Secret. Anmeldung als `aik` an `/intern/check-usage` per HTTPS. Kein Link enthält das Passwort. Keine Kopplung an Monitor oder Resend.
- `CHECK_USAGE_ENABLED=1`: erst nach Prüfung von Zweck, Datenschutztext und Aufbewahrung aktivieren. Keine Rückerfassung.

Der Patch bindet und erstellt nichts. KV kann kostenlos bleiben, wenn der Account im Free-Plan bleibt und dessen gemeinsame Limits eingehalten werden. Wenn KV fehlt, deaktiviert ist oder ein Schreibvorgang scheitert, läuft der Check weiter. Dadurch können Messwerte fehlen. Im Dashboard werden die jüngsten 250 sichtbaren Messereignisse gruppiert. KV ist nicht sofort weltweit konsistent; nur gültige Keys werden nach 14 Tagen automatisch entfernt. Das getrennt aktivierte Dateiarchiv hat ausdrücklich kein automatisches Ablaufdatum.

Ein Eintrag zeigt die Uhrzeit in Wien, Report-ID und Typ, bei technisch erreichbarer Seite die eingegebene Domain ohne Pfad/Query/Fragment, Cache-Treffer, Provider-/Model-Messwertsummen der KI-Phasen, und wenn über Resend angenommen: Dateiname, PDF oder HTML und gemessene Render-Anfragezeit. Technisch gescheiterte Anfragen zeigen keinen ungeprüften Rohinput. Synthetische Beispiele im Browser, Eingabe direkt abgelehnt, serverseitig gedrosselte Eingabe oder Abbruch vor Erzeugung einer Report-ID erzeugen keinen Eintrag. Keine Besucheradresse, IP, Prompts, KI-Antworten, PDF-Bytes oder Ergebnisberichte im KV.

`CHECK_USAGE_RATES_JSON` ist optional: exakte `anbieter:modell`-Schlüssel, `input`, `cached`, `cacheWrite`, `output` in USD je 1 Mio. Tokens, `webSearch` in USD je 1.000 Suchaufrufe. Nur bestätigte Vertragstarife hinterlegen. Das Ergebnis ist eine Schätzung und keine Invoice (Abbrüche, nicht gemeldete Nutzung/Tools, Rabatt, andere Modelle oder Tarifwechsel können abweichen). Beim Lesen gelten die aktuell hinterlegten Tarife, nicht historische Tarife. Ohne passende Tarife stehen nur Tokens da. Cloudflare-Renderdauer ist eine Messung, kein abrechenbarer Betrag. Eine PDF-Druckansicht bestätigt keinen Browser-Download. „An Resend übergeben“ ist keine Zustellbestätigung.

Der Mailversand nutzt in diesem Patch `WEBSITE_CHECK_RESEND_API_KEY`, nicht den Monitor-Key. Die zwei alten FormSubmit-Meldungen werden hier nicht umgestellt. Auf der bisherigen Produktion sind darin personenbezogene Felder möglich; das gehört vor Aktivierung in die Datenschutzprüfung.

Für die von AICE erbetene direkte Gmail-Kopie `AICE_SYSTEM_MAIL_COPY_TO` als private Umgebungsvariable auf den bestätigten Empfänger setzen. Der Website-Check-Report und die bestehende interne Monitor-Adminmeldung behalten ihr bisheriges Ziel und erhalten die Kopie als BCC. Bei aktivem Postfach-Forwarding kann der Bericht zweimal ankommen. Ohne Variable keine direkte Kopie. FormSubmit-Hinweise (Nutzung/Freischaltung und Report-Fallback) sowie Kontaktformular bleiben bei ihrem bestehenden Ziel und dessen Weiterleitung. Persönliche Monitor-Mails an Kunden bleiben unverändert. Der Monitor wird nicht eingerichtet oder aktiviert.

Lokal testen: `node --test tests/check-usage.test.mjs`. Die Tests nutzen nur Beispieldaten und simulierte Dienste.


## Privates Archiv und Historie

- `CHECK_ARCHIVE_ENABLED=1` erst setzen, wenn Zweck, Aufbewahrung, Löschablauf und Datenschutzhinweis freigegeben sind. Separat von der Mail und zusätzlich zur geschützten Messung. Kein öffentlicher Bucket oder Link. KV-Free-Kontingent mit der Site teilen; bei ausgeschöpftem Kontingent keine automatische Aufzahlung oder Löschung. Website-Check/Mailversand laufen dann ohne neue Archivkopie weiter. Je Format und Reportversion maximal 10 MiB. Historie/Archiv ohne automatische Ablaufzeit.
- Schlüssel: `archive:<invertierte Millisekunden>:<Report-ID>:<technik|deep_dive>:<pdf|html>`. Der Browser-Druckdialog erzeugt das PDF auf dem Besuchergerät. AICE archiviert in diesem Fall nur die druckfertige HTML-Quelle. Bei Mailversand wird das vom Server erzeugte PDF bzw. die HTML-Alternative archiviert, auch wenn Resend die Mail danach ablehnt. Kein zweiter KI-/Render-Aufruf. Test-/Beispielreports aus der öffentlichen Demo werden nicht archiviert.
- Downloads sind nur nach Anmeldung möglich, als Datei und nicht als Website; HTML blockiert zusätzlich Skripte und externe Inhalte. Löschung durch einen autorisierten Betreiber im privaten KV: alle Dateitypen zur Report-ID prüfen und löschen. Mailkopien bleiben separat. Historische Zeilen nach Domain und Maileingang prüfen.
- Freigabe Datenschutz vor Aktivierung: vollständige Auswertungen enthalten Website-Bezüge und können personenbeziehbar sein, auch wenn die Formular-E-Mail nicht im Dokument steht. Zweck, Frist und Löschregeln fürs Archiv separat festlegen. Die 14 Tage der Messdaten gelten nicht für Archivdateien.
- Historie: private JSON-Importdatei getrennt halten, nicht ins öffentliche Repo. Nur `history:`-Schlüssel mit Domain, Maileingang, Ereignistyp und technischer Dubletten-ID. Keine alten Dateien, Texte, Besucher-E-Mails oder Kostenwerte. Import durch einen autorisierten Betreiber in `CHECK_USAGE_KV`: per KV Bulk-Put mit Metadaten oder im Cloudflare-Dashboard als Schlüssel `import:formsubmit:v1`, Wert = JSON-Liste mit `key` und `metadata` je Ereignis. Bei Bedienung über die Konsole den privaten JSON-Wert bearbeiten, um einzelne Ereignisse zu löschen. Keine öffentliche Web-Importfunktion. Historische Mailereignisse sind keine eindeutige Zahl von Checks.

### Einzeldateien kontrolliert löschen

1. Im privaten Dashboard Report-ID und betroffene Formate bestimmen. Ein Download-Link enthält den exakten `datei`-Schlüssel in URL-kodierter Form (Format siehe oben). Alle betroffenen Varianten, nicht nur das erste PDF, prüfen.
2. Im richtigen Cloudflare-Account das nur an `CHECK_ARCHIVE_KV` gebundene Namespace öffnen. Den exakten Schlüssel anhand von Report-ID, Typ und Endung verifizieren und einzeln löschen. Kein Löschen nach einem zu breiten Prefix. Wird ein Löschersuchen unmittelbar nach einem Check bearbeitet, nach Ablauf des einstündigen Snapshots erneut prüfen; davor kann die Druckfunktion die Datei noch einmal erzeugen.
3. Nach KV-Replikation den privaten Download erneut prüfen. Gelöschte Archivdateien dürfen nicht abrufbar sein. Ein älterer Verweis kann in den 14-Tage-Messdaten stehen und „nicht gefunden“ liefern, ist aber keine Datei. E-Mail-Kopien im tatsächlichen Postfach und gegebenenfalls importierte historische Mailereignisse sind separate Speicherorte und bei Bedarf gesondert zu prüfen.

Entwurf für den aktualisierten Datenschutzhinweis: `entwurf/datenschutz-website-check-archiv.md`. Er ersetzt nicht die notwendige Freigabe für die vollständige Datenschutzerklärung.
