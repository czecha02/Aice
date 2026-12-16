/* AICE Monitor API: /api/monitor/…
   POST login/anfordern {email}        Login-Link per Mail
   POST login/bestaetigen {token}      setzt das Sitzungs-Cookie
   POST logout
   GET  ich                            angemeldeter Nutzer + Projekte
   POST vorschlag {url, sprache}       KI schlägt Firma und Kundenfragen vor
   POST projekte {url,name,firma,sprache,intervall_tage,fragen[]}
   GET  projekte/:id                   Dashboard-Daten
   PUT  projekte/:id {...}             ändern (auch Fragen)
   DELETE projekte/:id
   POST projekte/:id/lauf              neuen Lauf starten (1x pro Tag)
   POST projekte/:id/weiter            ein paar offene Fragen des laufenden Laufs abarbeiten
   GET  laeufe/:id                     Ergebnisse eines älteren Laufs
   GET  admin                          Übersicht (nur Admins)
   POST admin/nutzer/:id {status}      warte | aktiv | gesperrt
   POST cron                           Header x-cron-key = MONITOR_CRON_KEY (GitHub Actions)
   POST-Anfragen brauchen content-type application/json (Schutz gegen fremde Formulare, Cookie ist SameSite=Lax). */
import * as M from '../../../lib/monitor.mjs';
import { KiFehler } from '../../../lib/ki-analyse.mjs';

const antwort = (daten, status = 200, extra = {}) => new Response(JSON.stringify(daten), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...extra },
});

async function body(request) {
  const ct = request.headers.get('content-type') || '';
  if (!ct.includes('application/json')) throw new M.MonitorFehler(415, 'Bitte als JSON senden.');
  const t = await request.text();
  if (t.length > 20000) throw new M.MonitorFehler(413, 'Anfrage zu groß.');
  try { return t ? JSON.parse(t) : {}; } catch (e) { throw new M.MonitorFehler(400, 'Ungültiges JSON.'); }
}

function lokal(url) { return url.hostname === 'localhost' || url.hostname === '127.0.0.1'; }

async function gleich(a, b) {
  // Vergleich über Hashes, damit die Laufzeit nichts über den Schlüssel verrät
  return (await M.sha256('k|' + a)) === (await M.sha256('k|' + b));
}

export async function onRequest(context) {
  const { request, env, params } = context;
  const url = new URL(request.url);
  const origin = env.MONITOR_ORIGIN || url.origin;
  const sicher = url.protocol === 'https:';
  const teile = [].concat(params.pfad || []).filter(Boolean);
  const weg = teile.join('/');
  const m = request.method;
  try {
    if (weg === 'cron' && m === 'POST') {
      const key = request.headers.get('x-cron-key') || '';
      if (!env.MONITOR_CRON_KEY || !key || !(await gleich(key, env.MONITOR_CRON_KEY))) return antwort({ fehler: 'Nicht erlaubt.' }, 403);
      return antwort(await M.cron(env, origin));
    }

    if (weg === 'login/anfordern' && m === 'POST') {
      const b = await body(request);
      const ip = request.headers.get('cf-connecting-ip') || 'lokal';
      const r = await M.loginAnfordern(env, { email: b.email, origin, ip, dev: lokal(url) && env.MONITOR_DEV === '1' });
      return antwort(r);
    }
    if (weg === 'login/bestaetigen' && m === 'POST') {
      const b = await body(request);
      const sitzung = await M.loginBestaetigen(env, b.token);
      return antwort({ ok: true }, 200, { 'set-cookie': M.cookieSetzen(sitzung, sicher) });
    }
    if (weg === 'logout' && m === 'POST') {
      await body(request);
      await M.abmelden(request, env);
      return antwort({ ok: true }, 200, { 'set-cookie': M.cookieLoeschen(sicher) });
    }

    const n = await M.nutzerAus(request, env);
    if (weg === 'ich' && m === 'GET') {
      if (!n) return antwort({ angemeldet: false });
      const projekte = n.status === 'aktiv' || n.admin ? await M.projekteListe(env, n) : [];
      return antwort({ angemeldet: true, email: n.email, status: n.status, admin: n.admin, projekte, einrichtung: { db: !!env.DB, mail: !!env.RESEND_API_KEY } });
    }
    if (!n) return antwort({ fehler: 'Bitte melde dich an.' }, 401);

    if (weg === 'vorschlag' && m === 'POST') return antwort(await M.vorschlag(env, n, await body(request)));
    if (weg === 'projekte' && m === 'POST') return antwort(await M.projektAnlegen(env, n, await body(request)));

    if (teile[0] === 'projekte' && teile[1]) {
      const id = teile[1];
      if (teile.length === 2 && m === 'GET') return antwort(await M.projektDetails(env, n, id));
      if (teile.length === 2 && m === 'PUT') return antwort(await M.projektAendern(env, n, id, await body(request)));
      if (teile.length === 2 && m === 'DELETE') return antwort(await M.projektLoeschen(env, n, id));
      if (teile[2] === 'lauf' && m === 'POST') { await body(request); return antwort(await M.laufManuell(env, n, id)); }
      if (teile[2] === 'weiter' && m === 'POST') {
        await body(request);
        M.darfArbeiten(n);
        const d = await M.projektDetails(env, n, id);
        if (!d.laufend) return antwort({ bearbeitet: 0, fertig: true });
        const bearbeitet = await M.verarbeite(env, { laufId: d.laufend.id, max: 3 });
        const abgeschlossen = await M.schliesseFertige(env, origin);
        return antwort({ bearbeitet, abgeschlossen });
      }
    }

    if (teile[0] === 'laeufe' && teile[1] && m === 'GET') {
      const l = await env.DB.prepare('SELECT id, projekt_id, start, status, gesamt, genannt FROM laeufe WHERE id = ?').bind(Number(teile[1]) || 0).first();
      if (!l) return antwort({ fehler: 'Lauf nicht gefunden.' }, 404);
      await M.projektLaden(env, n, l.projekt_id); // prüft den Zugriff
      return antwort({ lauf: l, auswertung: await M.laufAuswertung(env, l.id) });
    }

    if (weg === 'admin' && m === 'GET') return antwort(await M.adminUebersicht(env, n));
    if (teile[0] === 'admin' && teile[1] === 'nutzer' && teile[2] && m === 'POST') {
      const b = await body(request);
      const r = await M.adminNutzerStatus(env, n, teile[2], b.status);
      if (b.status === 'aktiv' && r.vorher !== 'aktiv') context.waitUntil(M.freischaltMail(env, r.email, origin));
      return antwort({ ok: true });
    }

    return antwort({ fehler: 'Nicht gefunden.' }, 404);
  } catch (e) {
    if (e instanceof M.MonitorFehler) return antwort({ fehler: e.message }, e.status);
    if (e instanceof KiFehler) return antwort({ fehler: e.message }, 502);
    console.log('monitor: Fehler', weg, String(e && e.stack || e).slice(0, 500));
    return antwort({ fehler: 'Da ist etwas schiefgelaufen. Bitte versuche es gleich noch einmal.' }, 500);
  }
}
