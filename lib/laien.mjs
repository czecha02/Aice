/* Einfache Erklärungen der technischen Prüfpunkte für Menschen ohne Technikwissen.
   Wird von der Webansicht (build.py erzeugt daraus src/assets/neu/laien.js) und vom PDF genutzt.
   Format: id: [verständlicher Name, was das ist und warum es zählt, was zu tun ist]
   Nach "export const LAIEN = " muss reines JSON stehen (build.py liest es so). */
export const LAIEN = {
  "https": ["Sichere Verbindung (Schloss-Symbol)", "Deine Seite wird verschlüsselt geladen, im Browser erscheint das Schloss-Symbol. Ohne das warnen Browser deine Besucher, und Google stuft die Seite schlechter ein.", "Dein Hosting-Anbieter kann ein kostenloses Zertifikat aktivieren. Bei Shopify und den meisten Baukästen ist das ein Klick."],
  "titel": ["Titel im Google-Ergebnis", "Die blaue Überschrift, die Google für deine Seite anzeigt, und der Name im Browser-Tab. Er entscheidet mit, ob jemand klickt.", "Kurz und konkret: was du anbietest und wo, etwa „Handgemachte Keramik online kaufen | Name“. Etwa 50 bis 60 Zeichen."],
  "description": ["Kurzbeschreibung unter dem Google-Ergebnis", "Der graue Text unter deinem Link bei Google. Ist er zu lang, schneidet Google ihn ab; fehlt er, nimmt Google irgendeinen Text von der Seite.", "Zwei kurze Sätze mit Angebot und Vorteil, etwa 120 bis 160 Zeichen. Lässt sich in jedem Shop- oder Website-System im SEO-Feld eintragen."],
  "h1": ["Hauptüberschrift der Seite", "Die größte Überschrift oben auf der Seite. Sie sagt Besuchern und Google in einem Satz, worum es geht.", "Genau eine Hauptüberschrift, die dein Angebot klar benennt."],
  "ueberschriften": ["Gliederung durch Zwischenüberschriften", "Zwischenüberschriften machen eine Seite überfliegbar. Menschen, Google und KI-Assistenten finden so schneller, was sie suchen.", "Längere Abschnitte mit kurzen, aussagekräftigen Zwischenüberschriften gliedern."],
  "strukturdaten": ["Steckbrief für Google und KI", "Ein unsichtbarer, maschinenlesbarer Steckbrief: wer du bist, was du verkaufst, Preise, Adresse. Google zeigt damit z. B. Sterne oder Preise im Suchergebnis, KI-Assistenten verstehen dein Angebot besser.", "Shop-Systeme wie Shopify bringen das oft mit, sonst per App oder von einer Agentur ergänzen lassen. Mindestens: Firmenname, Logo, Kontakt und Produkte."],
  "noindex": ["Für Google freigegeben", "Prüft, ob deine Seite Google ausdrücklich verbietet, sie in die Suche aufzunehmen. Steht das Verbot drin, bist du bei Google unsichtbar.", "Falls hier etwas fehlt: im Shop- oder Website-System die Einstellung „Suchmaschinen ausschließen“ oder „Passwortschutz“ deaktivieren."],
  "robots_txt": ["Zugang für Suchmaschinen", "Eine kleine Datei, die Suchmaschinen sagt, welche Bereiche sie ansehen dürfen. Ist sie falsch eingestellt, sperrt sie Google aus.", "Meist reicht die Standardeinstellung deines Systems. Wichtig ist nur, dass Google nicht ausgesperrt wird."],
  "viewport": ["Darstellung auf dem Handy", "Sorgt dafür, dass die Seite auf dem Smartphone richtig skaliert und nicht winzig angezeigt wird. Die meisten Besucher kommen heute mobil.", "Moderne Themes und Vorlagen haben das eingebaut. Fehlt es, ist meist das Theme veraltet."],
  "canonical": ["Hauptadresse der Seite", "Sagt Google, welche Adresse die „richtige“ ist, wenn dieselbe Seite unter mehreren Adressen erreichbar ist. So verteilt sich deine Sichtbarkeit nicht auf Kopien.", "Shop-Systeme setzen das meist automatisch. Fehlt es, kann eine Agentur es mit wenig Aufwand ergänzen."],
  "navigation": ["Menü und Navigation", "Ein erkennbares Menü, über das Besucher zu Produkten, Infos und Kontakt kommen.", "Ein klares Hauptmenü mit wenigen, verständlich benannten Punkten."],
  "textumfang": ["Genug lesbarer Text", "Wie viel echter Text auf der Seite steht. Google und KI-Assistenten lesen Text, keine Bilder. Mit sehr wenig Text wissen sie nicht, worum es geht.", "Angebot, Zielgruppe und häufige Fragen in ein paar Absätzen als Text beschreiben."],
  "anbieter": ["Firmenname für Maschinen erkennbar", "Ob dein Firmen- oder Markenname so hinterlegt ist, dass Google und KI ihn eindeutig zuordnen können.", "Firmenname, Logo und Kontakt im Steckbrief für Google (siehe oben) hinterlegen."],
  "ki_crawler": ["Zugang für KI-Assistenten", "Ob KI-Dienste wie ChatGPT oder Perplexity deine Seite lesen dürfen. Sind sie ausgesperrt, können sie dich nicht empfehlen.", "Bewusst entscheiden, ob du KI-Assistenten zulassen willst. Für Sichtbarkeit in KI-Antworten: zulassen."],
  "angebot": ["Angebot sofort erkennbar", "Ob Titel, Hauptüberschrift und Text zusammen klar sagen, was du anbietest.", "Oben auf der Seite in einem Satz sagen, was du verkaufst und für wen."],
  "alt": ["Bildbeschreibungen", "Kurze Texte zu Bildern, die blinde Menschen vorgelesen bekommen und die Google zum Verstehen der Bilder nutzt.", "Zu jedem wichtigen Bild eine kurze Beschreibung im Bild-Feld „Alt-Text“ eintragen."],
  "linktexte": ["Verständliche Links und Buttons", "Ob jeder Link und Button erkennbar sagt, wohin er führt. Wichtig für Menschen mit Screenreader und für Google.", "Statt „hier klicken“ lieber „Zum Sortiment“ oder „Termin buchen“."],
  "sprache": ["Sprache der Seite hinterlegt", "Sagt Browsern und Vorleseprogrammen, in welcher Sprache die Seite ist, damit sie richtig ausgesprochen und übersetzt wird.", "In den Einstellungen deines Systems die Sprache der Seite festlegen."],
  "zoom": ["Vergrößern erlaubt", "Ob Besucher auf dem Handy mit zwei Fingern vergrößern dürfen. Wichtig für alle, die schlechter sehen.", "Falls gesperrt: im Theme die Zoom-Sperre entfernen lassen."],
  "landmarks": ["Klare Seitenbereiche", "Ob Kopf, Menü und Hauptinhalt technisch als solche markiert sind. Hilft Vorleseprogrammen, sich zurechtzufinden.", "Bei modernen Themes meist vorhanden; sonst von der Agentur ergänzen lassen."],
  "datenschutz": ["Datenschutzerklärung verlinkt", "Ein Link zur Datenschutzerklärung, meist im Fußbereich. In der EU Pflicht und ein Vertrauenssignal.", "Im Fußbereich jeder Seite verlinken."],
  "vorschau": ["Vorschau beim Teilen", "Bild und Text, die erscheinen, wenn jemand deinen Link bei WhatsApp, Instagram oder LinkedIn teilt. Ohne sieht der Link leer aus.", "Ein Vorschaubild und einen kurzen Text in den Teilen- bzw. Social-Einstellungen deines Systems hinterlegen."],
  "impressum": ["Impressum verlinkt", "Pflichtangaben, wer hinter der Seite steht. In Deutschland und Österreich vorgeschrieben und wichtig für Vertrauen.", "Im Fußbereich jeder Seite verlinken."],
  "kontakt": ["Kontakt leicht zu finden", "Ob Besucher schnell sehen, wie sie dich erreichen: E-Mail, Telefon oder Formular.", "Kontaktweg im Menü oder Fußbereich gut sichtbar machen."]
};

/* Status in einfachen Worten */
export const STATUS_EINFACH = {
  "ok": ["✓", "Passt"], "fehlt": ["✕", "Fehlt"], "hinweis": ["!", "Verbesserbar"],
  "nicht_geprueft": ["–", "Nicht geprüft"], "manuell": ["?", "Selbst ansehen"], "na": ["·", "Trifft nicht zu"]
};
