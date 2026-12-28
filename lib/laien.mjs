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
  "nicht_geprueft": ["k. A.", "Nicht geprüft"], "manuell": ["?", "Selbst ansehen"], "na": ["·", "Trifft nicht zu"]
};

/* Englische Fassung (für Seiten mit <html lang="en">), gleiche ids und gleiches Format.
   Nach "export const LAIEN_EN = " muss ebenfalls reines JSON stehen (build.py liest es so). */
export const LAIEN_EN = {
  "https": ["Secure connection (padlock symbol)", "Your page loads encrypted and the browser shows the padlock symbol. Without it, browsers warn your visitors and Google ranks the page lower.", "Your hosting provider can activate a free certificate. With Shopify and most website builders it takes one click."],
  "titel": ["Title in the Google result", "The blue headline Google shows for your page, and the name in the browser tab. It helps decide whether someone clicks.", "Short and specific: what you offer and where, for example “Buy handmade ceramics online | Name”. About 50 to 60 characters."],
  "description": ["Short description below the Google result", "The grey text below your link on Google. If it is too long, Google cuts it off; if it is missing, Google takes some text from the page.", "Two short sentences with your offer and its benefit, about 120 to 160 characters. You can enter it in the SEO field of any shop or website system."],
  "h1": ["Main heading of the page", "The largest heading at the top of the page. It tells visitors and Google in one sentence what the page is about.", "Exactly one main heading that clearly names your offer."],
  "ueberschriften": ["Structure with subheadings", "Subheadings make a page easy to skim. People, Google and AI assistants find what they are looking for faster.", "Break longer sections up with short, meaningful subheadings."],
  "strukturdaten": ["Profile for Google and AI", "An invisible, machine-readable profile: who you are, what you sell, prices, address. Google uses it to show stars or prices in search results, for example, and AI assistants understand your offer better.", "Shop systems like Shopify often include this; otherwise add it with an app or have an agency add it. At a minimum: company name, logo, contact details and products."],
  "noindex": ["Open to Google", "Checks whether your page explicitly forbids Google to include it in search. If that ban is there, you are invisible on Google.", "If something is wrong here: turn off the “discourage search engines” or “password protection” setting in your shop or website system."],
  "robots_txt": ["Access for search engines", "A small file that tells search engines which areas they may look at. If it is set up wrongly, it locks Google out.", "The standard setting of your system is usually enough. The only important thing is that Google is not locked out."],
  "viewport": ["Display on phones", "Makes sure the page scales properly on a smartphone and is not shown tiny. Most visitors come on mobile today.", "Modern themes and templates have this built in. If it is missing, the theme is usually outdated."],
  "canonical": ["Main address of the page", "Tells Google which address is the “right” one when the same page can be reached under several addresses. That way your visibility is not spread across copies.", "Shop systems usually set this automatically. If it is missing, an agency can add it with little effort."],
  "navigation": ["Menu and navigation", "A recognisable menu that takes visitors to products, information and contact details.", "A clear main menu with a few, plainly named items."],
  "textumfang": ["Enough readable text", "How much real text is on the page. Google and AI assistants read text, not images. With very little text they don't know what the page is about.", "Describe your offer, target group and frequently asked questions in a few paragraphs of text."],
  "anbieter": ["Company name recognisable to machines", "Whether your company or brand name is stored so that Google and AI can clearly identify it.", "Add your company name, logo and contact details to the profile for Google (see above)."],
  "ki_crawler": ["Access for AI assistants", "Whether AI services such as ChatGPT or Perplexity may read your page. If they are locked out, they can't recommend you.", "Decide deliberately whether you want to allow AI assistants. For visibility in AI answers: allow them."],
  "angebot": ["Offer clear at a glance", "Whether the title, main heading and text together clearly say what you offer.", "Say in one sentence at the top of the page what you sell and for whom."],
  "alt": ["Image descriptions", "Short texts for images that are read aloud to blind people and that Google uses to understand the images.", "Enter a short description in the “alt text” field for every important image."],
  "linktexte": ["Clear links and buttons", "Whether every link and button clearly says where it leads. Important for people using screen readers and for Google.", "Instead of “click here”, use something like “View the range” or “Book an appointment”."],
  "sprache": ["Page language set", "Tells browsers and screen readers which language the page is in, so it is pronounced and translated correctly.", "Set the language of the page in your system's settings."],
  "zoom": ["Zooming allowed", "Whether visitors can zoom in with two fingers on their phones. Important for anyone with poorer eyesight.", "If it is blocked: have the zoom lock removed from your theme."],
  "landmarks": ["Clear page regions", "Whether the header, menu and main content are technically marked as such. Helps screen readers find their way around.", "Usually present in modern themes; otherwise have your agency add them."],
  "datenschutz": ["Privacy policy linked", "A link to the privacy policy, usually in the footer. Required in the EU and a sign of trust.", "Link it in the footer of every page."],
  "vorschau": ["Preview when shared", "The image and text that appear when someone shares your link on WhatsApp, Instagram or LinkedIn. Without them, the link looks empty.", "Add a preview image and a short text in the sharing or social settings of your system."],
  "impressum": ["Legal notice linked", "Required details about who is behind the page (the “Impressum”). Mandatory in Germany and Austria and important for trust.", "Link it in the footer of every page."],
  "kontakt": ["Contact easy to find", "Whether visitors can quickly see how to reach you: email, phone or form.", "Make the contact option clearly visible in the menu or footer."]
};

/* Status in einfachen Worten, Englisch */
export const STATUS_EINFACH_EN = {
  "ok": ["✓", "Fine"], "fehlt": ["✕", "Missing"], "hinweis": ["!", "Can be improved"],
  "nicht_geprueft": ["n/a", "Not checked"], "manuell": ["?", "Check yourself"], "na": ["·", "Not applicable"]
};

/* Keine langen Gedankenstriche in den Reports, auch nicht in KI-Texten oder älteren Reports:
   Spannen mit „bis“, Einschübe mit Komma. Ändert nur sichtbaren Text, keine Attribute und Adressen. */
export const ohneStriche = (html, en) => {
  const bis = en ? ' to ' : ' bis ';
  const satz = x => (/^\s*[–—]\s*$/.test(x) ? (en ? 'n/a' : 'k. A.') : x
    .replace(/(\d(?:[\d.,]*\d)?\s?(?:%|€|£|[$]|[A-Za-zäöüß]{1,4}\.?)?)\s*[–—]\s*(?=(?:≈|€|£|[$])?\s?\d)/g, (m, a) => a + bis)
    .replace(/(^|[\s(])[–—](?=\d)/g, (m, a) => a + '-')
    .replace(/^\s*[–—]\s+/, '')
    .replace(/\s+[–—]\s+/g, ', ')
    .replace(/[–—]/g, '-'));
  return String(html).replace(/>([^<>]*[–—][^<>]*)(?=<)/g, (m, x) => '>' + satz(x));
};
