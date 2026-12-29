/* Bezahltes Advanced Business Screening: von der Stripe-Zahlung bis zur Mail an die Kundschaft.

   Ablauf   Webhook legt die Bestellung an (neu) → GitHub Actions ruft /api/stripe/verarbeiten auf, jeder Aufruf macht
            einen Schritt: check → recherche → test → detail → bericht → pdf → Status „freigabe“ und Mail an AICE.
            Erst wenn AICE den Report unter /intern/bestellung geprüft und freigegeben hat, geht er an die Kundschaft
            (AGB Ziffer 4 und 8: persönliche Prüfung vor dem Versand).
   Speicher KV ORDER_KV, sonst CHECK_ARCHIVE_KV:
            order:<session>        Bestellung; Metadaten = Übersicht ohne Klartext-Adresse
            order:<session>:state  Snapshot und Zwischenstand der KI (30 Tage)
            order:<session>:pdf    Entwurf zum Prüfen (30 Tage)
            order:<session>:lock   Sperre, 120 Sekunden
            antworten:<nummer>     eigene Texte aus dem Fragebogen bis zur Zahlung (7 Tage)
            order:<session>:sent   Merker „Mail an Kundschaft ist raus“
   KV kann an anderen Orten bis zu etwa 60 Sekunden alte Werte liefern. Deshalb trägt die Kundenmail zusätzlich einen
   Idempotency-Key: Resend verschickt sie auch bei einem doppelten Aufruf nur einmal.
   Adressen von Kundinnen und Kunden werden nie geloggt. */
import { pruefe } from './website-check.mjs';
import { pruefeEmail } from './check-siegel.mjs';
import { kiRecherche, kiTest, kiDetail, kiBericht, KiFehler } from './ki-analyse.mjs';
import { kiBeispiel } from './ki-beispiel.mjs';
import { leseAntworten, antwortListe } from './fragen.mjs';
import { druckHtml } from './report-druck.mjs';
import { htmlZuPdf, sendeReportAnKunde, sendeIntern } from './report-mail.mjs';
import { archivieren } from './check-archive.mjs';
import { checkEreignis, messungAktiv, usageSammler } from './check-usage.mjs';

export const PREIS_CENT = 4900;
export const SCHRITTE = ['check', 'recherche', 'test', 'detail', 'bericht', 'pdf'];
export const SESSION = /^cs_(?:test|live)_[A-Za-z0-9]{8,200}$/;
const NUMMER = /^[0-9a-f]{24}$/;
const MAX_VERSUCHE = 3;
const TTL = 30 * 24 * 60 * 60;
const SPERRE_S = 120;

export const orderKv = env => (env && (env.ORDER_KV || env.CHECK_ARCHIVE_KV)) || null;
const K = (id, teil) => 'order:' + id + (teil ? ':' + teil : '');

/* ------------------------------------------------------------ Eingaben */
export function bereinigeDomain(roh) {
  const d = String(roh || '').trim().toLowerCase().replace(/^https?:\/\//, '').split(/[/?#]/)[0].replace(/\.$/, '');
  return /^[a-z0-9.-]{3,253}$/.test(d) && /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) ? d : '';
}

/* Stripe erlaubt in client_reference_id nur Buchstaben, Ziffern, - und _ (höchstens 200 Zeichen) und verwirft alles andere
   stillschweigend. Das Formular schickt deshalb: Domain mit _ statt Punkt, dann __<Zeitpunkt der Zustimmung, Sekunden, Basis 36>__<de|en>
   und, wenn vorher Fragen beantwortet wurden, __<Antwort-Code> (lib/fragen.mjs).
   Selbst geschriebene Texte liegen unter einer Zufallsnummer in KV, dann heißt der letzte Teil <Antwort-Code>-<Nummer>.
   Gegenstück im Browser: src/assets/neu/bestellung.js */
export function leseReferenz(ref) {
  const [dom, zeit, sprache, rest] = String(ref || '').split('__');
  const [code, nummer] = String(rest || '').split('-');
  const antworten = leseAntworten(code);
  const ms = /^[0-9a-z]{5,8}$/.test(zeit || '') ? parseInt(zeit, 36) * 1000 : 0;
  const plausibel = ms > Date.UTC(2026, 0, 1) && ms < Date.now() + 10 * 60 * 1000;
  return { domain: bereinigeDomain(String(dom || '').replace(/_/g, '.')), zustimmung: plausibel ? new Date(ms).toISOString() : '', sprache: sprache === 'en' ? 'en' : 'de', ...(antworten ? { antworten } : {}), ...(NUMMER.test(nummer || '') ? { texte: nummer } : {}) };
}

/* Eigene Texte der Kundschaft bis zur Zahlung (functions/api/stripe/antworten.js) */
export async function merkeAntworten(env, antworten) {
  const id = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('');
  await orderKv(env).put('antworten:' + id, antworten, { expirationTtl: 7 * 24 * 60 * 60 });
  return id;
}

export function maskiereMail(mail) {
  const [name, dom] = String(mail || '').split('@');
  return dom ? name.slice(0, 2) + '…@' + dom : '';
}

/* ------------------------------------------------------------ Signatur nach Stripe-Schema */
export async function pruefeSignatur(body, kopf, secret, jetzt = Date.now()) {
  if (!secret || !kopf) return false;
  const teile = String(kopf).split(',').map(t => t.trim().split('='));
  const t = (teile.find(x => x[0] === 't') || [])[1];
  if (!/^\d{1,12}$/.test(t || '') || Math.abs(jetzt / 1000 - Number(t)) > 300) return false;
  const kod = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', kod.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  for (const [name, hex] of teile) {
    if (name !== 'v1' || !/^[0-9a-f]{64}$/.test(hex || '')) continue;
    // subtle.verify vergleicht zeitkonstant
    if (await crypto.subtle.verify('HMAC', key, Uint8Array.from(hex.match(/../g), h => parseInt(h, 16)), kod.encode(t + '.' + body))) return true;
  }
  return false;
}

export async function schluesselGleich(a, b) {
  if (!a || !b) return false;
  const h = async v => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

/* ------------------------------------------------------------ Speichern und lesen */
async function speichere(kv, o) {
  await kv.put(K(o.id), JSON.stringify(o), { metadata: {
    status: o.status, schritt: o.schritt, erstellt: o.erstellt, domain: o.domain.slice(0, 120), mail: maskiereMail(o.email).slice(0, 120),
    betrag: o.betrag, waehrung: o.waehrung, fehler: String(o.fehler || '').slice(0, 160), nicht_vor: o.nicht_vor || 0, archiv: o.archiv || '',
  } });
}
export async function ladeBestellung(env, id) {
  const kv = orderKv(env);
  return kv && SESSION.test(id || '') ? kv.get(K(id), 'json') : null;
}
export async function ladeEntwurf(env, id) {
  const r = await orderKv(env).getWithMetadata(K(id, 'pdf'), { type: 'arrayBuffer' });
  return r && r.value ? { bytes: new Uint8Array(r.value), format: r.metadata && r.metadata.format === 'pdf' ? 'pdf' : 'html' } : null;
}
export async function listeBestellungen(env) {
  const kv = orderKv(env), liste = [];
  let cursor;
  for (let i = 0; kv && i < 10; i++) {
    const r = await kv.list({ prefix: 'order:', limit: 1000, ...(cursor ? { cursor } : {}) });
    for (const k of r.keys) { const id = k.name.slice(6); if (SESSION.test(id) && k.metadata) liste.push({ id, ...k.metadata }); }
    if (r.list_complete !== false || !r.cursor) break;
    cursor = r.cursor;
  }
  return liste.sort((a, b) => String(a.erstellt).localeCompare(String(b.erstellt)));
}
/* Öffentlicher Status für die Danke-Seite: ohne Personenbezug, unbekannte Sitzungen sehen aus wie neue */
export async function oeffentlicherStatus(env, id) {
  const o = await ladeBestellung(env, id);
  return !o ? 'neu' : o.status === 'freigabe' ? 'in_arbeit' : o.status;
}

/* ------------------------------------------------------------ Fehler */
async function melde(env, o, betreff) {
  try {
    await sendeIntern(env, { betreff, schluessel: 'manuell-' + o.id, zeilen: [['Domain', o.domain || 'fehlt'], ['Stripe-Session', o.id], ['Schritt', o.schritt], ['Fehler', o.fehler], ['Übersicht', 'https://www.myaice.de/intern/check-usage#bestellungen']],
      einleitung: 'Diese bezahlte Bestellung braucht einen Handgriff. Die Adresse der Kundin oder des Kunden steht in Stripe.' });
  } catch (e) { console.error('bestellung: Hinweis-Mail fehlgeschlagen', String(e && e.message).slice(0, 80)); }
}
// Fehlertexte stehen in Übersicht und Mail: Adressen vorsorglich entfernen
const sauber = t => String(t || 'Unbekannter Fehler').replace(/[^\s@<>"]+@[^\s@<>"]+/g, '[Adresse]').slice(0, 300);

/* ------------------------------------------------------------ Bestellung anlegen (Webhook) */
export async function legeAn(env, session) {
  const kv = orderKv(env);
  if (await kv.get(K(session.id))) return { doppelt: true };
  const ref = leseReferenz(session.client_reference_id);
  const texte = ref.texte ? leseAntworten(await kv.get('antworten:' + ref.texte)) : '';
  const antworten = texte || ref.antworten;
  const email = String((session.customer_details && session.customer_details.email) || '').trim();
  const o = { id: session.id, domain: ref.domain, email, sprache: ref.sprache, status: 'neu', schritt: 'check', versuche: 0,
    erstellt: new Date().toISOString(), betrag: session.amount_total, waehrung: String(session.currency || ''), zustimmung: ref.zustimmung, fehler: '', ...(antworten ? { antworten } : {}), ...(ref.texte && !texte ? { texte_fehlen: true } : {}) };
  const gruende = [];
  if (session.payment_status !== 'paid') gruende.push('Zahlung noch nicht bestätigt (' + String(session.payment_status).slice(0, 30) + ')');
  if (session.amount_total !== PREIS_CENT || session.currency !== 'eur') gruende.push('Betrag weicht ab: ' + session.amount_total + ' ' + o.waehrung);
  if (!ref.domain) gruende.push('Domain fehlt oder ist ungültig');
  if (!pruefeEmail(email, { CHECK_EMAIL_MODUS: 'offen' }).ok) gruende.push('E-Mail-Adresse fehlt oder ist ungültig');
  if (gruende.length) { o.status = 'manuell'; o.fehler = gruende.join('; '); }
  await speichere(kv, o);
  return { bestellung: o, melden: gruende.length ? () => melde(env, o, 'Bestellung prüfen: ' + (o.domain || 'ohne Domain')) : null };
}

/* ------------------------------------------------------------ Ein Schritt */
const warte = ms => new Promise(ok => setTimeout(ok, ms));

async function fuehreAus(env, o, kv, fixtures) {
  if (o.schritt === 'check') {
    const daten = { ...await pruefe(o.domain, { sprache: o.sprache, fixtures }), sprache: o.sprache };
    const r = daten.checks[0].report;
    await checkEreignis(env, r, { art: 'check', status: r.status, host: r.status === 'fehler' ? '' : o.domain });
    if (r.status === 'fehler') throw new Error('Website-Check: ' + (r.meldung || r.code || 'fehlgeschlagen'));
    return { daten, stand: null };
  }
  const s = await kv.get(K(o.id, 'state'), 'json');
  if (!s) throw new Error('Zwischenstand fehlt');
  const report = s.daten.checks[0].report;
  if (o.schritt === 'pdf') {
    const html = druckHtml(s.daten, { sprache: o.sprache });
    const pdf = await htmlZuPdf(html, env);
    await kv.put(K(o.id, 'pdf'), pdf || new TextEncoder().encode(html), { metadata: { format: pdf ? 'pdf' : 'html' }, expirationTtl: TTL });
    return null;
  }
  // Lokale Testseiten bekommen Beispieldaten statt eines KI-Aufrufs
  if (fixtures && /\.aice\.test$/.test(o.domain)) {
    await warte(100);
    if (o.schritt !== 'bericht') return { ...s, stand: { test: true } };
    return { daten: { ...s.daten, ki: { ...kiBeispiel(report, o.sprache), beispiel: false, testdaten: true, antworten: antwortListe(o.antworten, o.sprache) } }, stand: null };
  }
  const messung = messungAktiv(env) ? usageSammler() : null;
  const opt = { sprache: o.sprache, antworten: o.antworten, onUsage: messung ? messung.add : undefined };
  let status = 'abgebrochen';
  try {
    let neu;
    if (o.schritt === 'recherche') neu = { ...s, stand: await kiRecherche(report, env, opt) };
    else if (o.schritt === 'test') neu = { ...s, stand: await kiTest(report, s.stand, env, opt) };
    else if (o.schritt === 'detail') neu = { ...s, stand: await kiDetail(report, s.stand, env, opt) };
    else neu = { daten: { ...s.daten, ki: await kiBericht(report, s.stand, env, opt) }, stand: null };
    status = o.schritt === 'bericht' ? 'fertig' : 'phase_fertig';
    return neu;
  } finally {
    if (messung) await checkEreignis(env, report, { art: 'ki', phase: o.schritt, status, ...messung.result() });
  }
}

/* Bearbeitet genau eine Bestellung um genau einen Schritt. Antwort ohne Domain und Session, weil sie in öffentlichen Actions-Logs landen könnte. */
export async function verarbeiteEine(env, { fixtures = null } = {}) {
  const kv = orderKv(env);
  const offene = (await listeBestellungen(env)).filter(b => b.status === 'neu' || b.status === 'in_arbeit');
  for (const b of offene) {
    if (b.nicht_vor > Date.now() || await kv.get(K(b.id, 'lock'))) continue;
    const sperre = () => kv.put(K(b.id, 'lock'), '1', { expirationTtl: SPERRE_S });
    await sperre();
    const puls = setInterval(() => { sperre().catch(() => {}); }, 50000); // KI-Schritte können länger als die Sperre dauern
    try {
      const o = await kv.get(K(b.id), 'json');
      if (!o || (o.status !== 'neu' && o.status !== 'in_arbeit')) continue; // Liste war veraltet
      let fehler = null;
      if (o.versuche >= MAX_VERSUCHE) fehler = o.fehler || 'Schritt dreimal abgebrochen, vermutlich Zeitlimit';
      else {
        o.status = 'in_arbeit'; o.versuche++;
        await speichere(kv, o); // vor dem Schritt zählen, damit auch harte Abbrüche als Versuch gelten
        try {
          const neu = await fuehreAus(env, o, kv, fixtures);
          if (neu) await kv.put(K(o.id, 'state'), JSON.stringify(neu), { expirationTtl: TTL });
        } catch (e) { fehler = sauber(e instanceof KiFehler ? e.text('de') : e && e.message); }
      }
      if (fehler) {
        o.fehler = fehler;
        if (o.versuche >= MAX_VERSUCHE) o.status = 'manuell'; else o.nicht_vor = Date.now() + o.versuche * 60000;
        await speichere(kv, o);
        if (o.status === 'manuell') await melde(env, o, 'Bestellung hängt: ' + o.domain);
        return { bearbeitet: true, ok: false, offen: o.status !== 'manuell' || offene.length > 1 };
      }
      o.fehler = ''; o.versuche = 0; o.nicht_vor = 0;
      const weiter = SCHRITTE[SCHRITTE.indexOf(o.schritt) + 1];
      if (weiter) o.schritt = weiter; else { o.schritt = 'freigabe'; o.status = 'freigabe'; }
      await speichere(kv, o);
      if (!weiter) {
        try {
          await sendeIntern(env, { betreff: 'Bitte freigeben: Screening für ' + o.domain, schluessel: 'freigabe-' + o.id,
            einleitung: 'Ein bezahltes Advanced Business Screening ist fertig. Bitte prüfen und freigeben, dann geht es an die Kundin oder den Kunden.',
            zeilen: [['Domain', o.domain], ['Bestellt', o.erstellt], ...antwortListe(o.antworten, 'de').map(x => [x.thema, x.antwort]), ...(o.texte_fehlen ? [['Hinweis', 'Selbst geschriebene Antworten wurden nicht gefunden']] : []), ['Stripe-Session', o.id], ['Prüfen und freigeben', 'https://www.myaice.de/intern/bestellung?id=' + o.id]] });
        } catch (e) { o.fehler = 'Hinweis-Mail zur Freigabe kam nicht raus: ' + sauber(e && e.message); await speichere(kv, o); }
      }
      return { bearbeitet: true, ok: true, offen: !!weiter || offene.length > 1 };
    } finally {
      clearInterval(puls);
      await kv.delete(K(b.id, 'lock'));
    }
  }
  return { bearbeitet: false, offen: offene.length > 0 };
}

/* ------------------------------------------------------------ Freigabe: der einzige Weg, auf dem ein Report rausgeht */
export async function gibFrei(env, id, { einschaetzung = '', vermerk = false } = {}) {
  const kv = orderKv(env);
  const o = await ladeBestellung(env, id);
  if (!o) return { fehler: 'Bestellung nicht gefunden.' };
  if (o.status === 'versendet' || await kv.get(K(id, 'sent'))) return { fehler: 'Der Report ist schon verschickt.' };
  if (o.status !== 'freigabe') return { fehler: 'Diese Bestellung ist noch nicht bereit.' };
  const s = await kv.get(K(id, 'state'), 'json');
  if (!s || !s.daten.ki) return { fehler: 'Der Report ist nicht mehr gespeichert (30 Tage). Bitte unter /intern/advanced neu erstellen.' };
  try {
    const html = druckHtml(s.daten, { sprache: o.sprache, einschaetzung: String(einschaetzung).trim().slice(0, 1500) });
    const m = await sendeReportAnKunde({ daten: s.daten, html, sprache: o.sprache, env, an: o.email, bestellnummer: o.id, vermerk });
    await kv.put(K(id, 'sent'), new Date().toISOString());
    o.status = 'versendet'; o.schritt = 'fertig'; o.fehler = ''; o.versendet = new Date().toISOString();
    await speichere(kv, o); // zuerst der Status, das Archiv darf ihn nicht aufhalten
    const archiv = await archivieren(env, s.daten, m.pdf ? 'pdf' : 'html', m.pdf || html);
    if (archiv.key) o.archiv = archiv.key; else o.fehler = 'Archiv: ' + archiv.status;
    await speichere(kv, o);
    await checkEreignis(env, s.daten.checks[0].report, { art: 'mail', status: 'angenommen', format: m.pdf ? 'pdf' : 'html', filename: m.filename, renderMs: null, archiv });
    return { ok: true, format: m.pdf ? 'pdf' : 'html' };
  } catch (e) {
    o.fehler = 'Versand: ' + sauber(e && e.message);
    await speichere(kv, o);
    return { fehler: o.fehler };
  }
}
