// Browser-Abnahme des Entwurfs mit headless Chrome (lokal). Start: node entwurf/tests/abnahme.mjs
// Startet eigene lokale Server (Demo ohne API, Prüfmotor mit synthetischen Fixtures),
// prüft 320/390/1280 px, Dialoge, Tastatur, Bewegung, Netzwerk, Prüfmotor, PDF und Testversand.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './cdp.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const OUT = path.join(ROOT, 'nachweise');
fs.mkdirSync(OUT, { recursive: true });
const results = [];
const ok = (name, cond, detail = '') => { results.push({ name, ok: !!cond, detail: String(detail).slice(0, 400) }); console.log((cond ? 'OK   ' : 'FEHL ') + name + (detail && !cond ? '  → ' + detail : '')); };

function startServer(args) {
  return new Promise((res, rej) => {
    const p = spawn('python3', ['-u', path.join(ROOT, 'server.py'), ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let buf = '';
    const info = { proc: p, fixtures: {} };
    p.stdout.on('data', (d) => {
      buf += d.toString();
      for (const m of buf.matchAll(/Test-Seiten \((\w+)\): http:\/\/127\.0\.0\.1:(\d+)/g)) info.fixtures[m[1]] = Number(m[2]);
      if (buf.includes('Nur lokal erreichbar')) res(info);
    });
    p.on('exit', (c) => rej(new Error('Server beendet ' + c + buf)));
    setTimeout(() => rej(new Error('Server-Start Timeout')), 10000);
  });
}

const DEMO = 5191, PM = 5192;
const demo = await startServer(['--port', String(DEMO)]);
const pm = await startServer(['--port', String(PM), '--pruefmotor', '--fixtures']);
const FX = pm.fixtures.haupt;
const browser = await launch();

const onlyLocal = (reqs) => reqs.filter((r) => !/^(https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?\/|data:|about:)/.test(r.url));
const openDialogs = (page) => page.eval(`[...document.querySelectorAll('dialog')].filter(d=>d.open).map(d=>d.id)`);
const active = (page) => page.eval(`(()=>{const a=document.activeElement; return a ? (a.id || a.getAttribute('data-oeffnet') || a.textContent.trim().slice(0,40)) : null})()`);
const overflow = (page) => page.eval(`Math.max(document.documentElement.scrollWidth, window.innerWidth) - document.documentElement.clientWidth + (window.innerWidth !== document.documentElement.clientWidth ? 1000 : 0)`);

try {
  /* ====================================================== Startseite in drei Breiten */
  for (const [w, h, mobile] of [[320, 680, true], [390, 844, true], [1280, 860, false]]) {
    const tag = `${w}px`;
    const page = await browser.newPage();
    await page.viewport(w, h, mobile);
    await page.reducedMotion(false);
    await page.goto(`http://127.0.0.1:${DEMO}/`);
    await sleep(1800); // Intro-Animation und Tipp-Effekt abwarten
    ok(`${tag}: kein horizontaler Überlauf (Startseite)`, (await overflow(page)) <= 0, await overflow(page));
    await page.screenshot(path.join(OUT, `startseite-${w}.png`), { full: true });
    await page.screenshot(path.join(OUT, `startseite-${w}-oben.png`));

    // Erster Tab-Stopp: Sprunglink
    await page.key('Tab');
    ok(`${tag}: erster Tab-Stopp ist „Zum Inhalt springen“`, (await active(page)) === 'Zum Inhalt springen', await active(page));
    const outline = await page.eval(`getComputedStyle(document.activeElement).outlineStyle`);
    ok(`${tag}: sichtbare Fokusmarke`, outline && outline !== 'none', outline);

    // Menü: Scrollstand bleibt, Fokus zurück, Escape
    await page.eval(`window.scrollTo(0, 1400)`);
    await sleep(100);
    const y0 = await page.eval('window.scrollY');
    await page.eval(`document.querySelector('[data-oeffnet="menue"]').focus()`);
    await page.key('Enter');
    await sleep(150);
    ok(`${tag}: Menü öffnet per Tastatur`, (await openDialogs(page)).join() === 'menue', await openDialogs(page));
    ok(`${tag}: aria-expanded=true am Menü-Knopf`, await page.eval(`document.querySelector('[data-oeffnet="menue"]').getAttribute('aria-expanded')`) === 'true');
    ok(`${tag}: Fokus liegt im Menü`, await page.eval(`document.getElementById('menue').contains(document.activeElement)`));
    ok(`${tag}: kein Überlauf im Menü`, await page.eval(`(()=>{const p=document.querySelector('#menue .panel-in'); return p.scrollWidth<=p.clientWidth})()`));
    // Fokus bleibt bei Tab im Dialog
    let inside = true;
    for (let i = 0; i < 25; i++) { await page.key('Tab'); if (!(await page.eval(`document.getElementById('menue').contains(document.activeElement)`))) { inside = false; break; } }
    ok(`${tag}: Tab-Fokus bleibt im Menü`, inside);
    if (w === 390 || w === 1280) await page.screenshot(path.join(OUT, `menue-${w}.png`));
    const small = await page.eval(`[...document.querySelectorAll('#menue a, #menue button')].filter(e=>e.offsetParent).map(e=>{const r=e.getBoundingClientRect();return [e.textContent.trim().slice(0,20), Math.round(r.height)]}).filter(x=>x[1]<44)`);
    ok(`${tag}: Touch-Flächen im Menü ≥ 44 px`, small.length === 0, JSON.stringify(small));
    await page.key('Escape');
    await sleep(120);
    ok(`${tag}: Escape schließt Menü`, (await openDialogs(page)).length === 0);
    const y1 = await page.eval('window.scrollY');
    ok(`${tag}: Scrollstand nach Schließen erhalten`, Math.abs(y1 - y0) <= 2, `${y0} → ${y1}`);
    ok(`${tag}: Fokus zurück auf Menü-Knopf`, await page.eval(`document.activeElement === document.querySelector('[data-oeffnet="menue"]')`));

    // Menü-Sprungziel
    await page.click('[data-oeffnet="menue"]');
    await page.click('#menue a[href="#team"]');
    await sleep(150);
    const teamTop = await page.eval(`Math.round(document.getElementById('team').getBoundingClientRect().top)`);
    ok(`${tag}: Menü-Link „Team“ springt zum Abschnitt`, (await openDialogs(page)).length === 0 && teamTop >= -2 && teamTop < 200, teamTop);
    const blogHref = await page.eval(`document.querySelector('#menue a[href="/blog/"]') ? 'ok' : 'fehlt'`);
    ok(`${tag}: Menü enthält Blog-Link`, blogHref === 'ok');

    // Projekt anfragen: Weg 1 vollständig
    await page.eval(`window.scrollTo(0, 0)`);
    await page.click('.kopf [data-oeffnet="projekt"]');
    await sleep(120);
    ok(`${tag}: „Projekt anfragen“ öffnet eigenes Panel`, (await openDialogs(page)).join() === 'projekt');
    const wege = await page.eval(`document.querySelectorAll('#projekt .weg').length`);
    ok(`${tag}: drei Kontaktwege`, wege === 3, wege);
    if (w !== 320) await page.screenshot(path.join(OUT, `projekt-wege-${w}.png`));
    await page.click('[data-weg="projekt"]');
    await page.click('#projekt .js-weiter');
    ok(`${tag}: Schritt 1 verlangt eine Auswahl`, await page.eval(`!document.getElementById('fehler-leistung').hidden`));
    await page.click('#projekt [data-feld="leistung"] input[value="Shopify-Shop"] + span');
    await page.click('#projekt [data-feld="leistung"] input[value="SEO"] + span');
    let sel = await page.eval(`[...document.querySelectorAll('#projekt [data-feld="leistung"] input:checked')].map(i=>i.value).join('|')`);
    ok(`${tag}: Mehrfachauswahl`, sel === 'Shopify-Shop|SEO', sel);
    await page.click('#projekt [data-feld="leistung"] input[value="Noch unklar"] + span');
    sel = await page.eval(`[...document.querySelectorAll('#projekt [data-feld="leistung"] input:checked')].map(i=>i.value).join('|')`);
    ok(`${tag}: „Noch unklar“ ersetzt andere Auswahl`, sel === 'Noch unklar', sel);
    await page.click('#projekt [data-feld="leistung"] input[value="Shopify-Shop"] + span');
    await page.click('#projekt [data-feld="leistung"] input[value="KI-Automatisierung"] + span');
    sel = await page.eval(`[...document.querySelectorAll('#projekt [data-feld="leistung"] input:checked')].map(i=>i.value).join('|')`);
    ok(`${tag}: Auswahlwechsel zurück zu konkreten Leistungen`, sel === 'Shopify-Shop|KI-Automatisierung', sel);
    await page.click('#projekt .js-weiter');
    await page.click('#projekt input[name="budget"][value="3.000–8.000 €"] + span');
    if (w === 390) await page.screenshot(path.join(OUT, `projekt-schritt2-${w}.png`));
    await page.click('#projekt .js-weiter');
    await page.click('#projekt .js-zurueck');
    const budgetKept = await page.eval(`document.querySelector('#projekt input[name="budget"]:checked')?.value`);
    ok(`${tag}: Zurück erhält Auswahl`, budgetKept === '3.000–8.000 €', budgetKept);
    await page.click('#projekt .js-weiter');
    await page.click('#projekt input[name="zeitraum"][value="In 1–3 Monaten"] + span');
    await page.click('#projekt .js-weiter');
    ok(`${tag}: Schritt 4 ohne echte Eingabefelder`, await page.eval(`document.querySelectorAll('#projekt input[type=text],#projekt input[type=email],#projekt input[type=tel],#projekt textarea').length === 0`));
    await page.click('#projekt input[data-feld="rueckruf"] + span');
    ok(`${tag}: Telefon nur bei Rückrufwunsch`, await page.eval(`!document.querySelector('#projekt .js-telefon-demo').hidden`));
    await page.click('#projekt .js-weiter');
    let zf = await page.eval(`document.querySelector('#projekt .zusammenfassung').innerText`);
    ok(`${tag}: Zusammenfassung zeigt Auswahl`, zf.includes('Shopify-Shop, KI-Automatisierung') && zf.includes('3.000–8.000 €') && zf.includes('In 1–3 Monaten') && zf.includes('Rückruf'), zf.replace(/\n/g, ' '));
    if (w === 390) await page.screenshot(path.join(OUT, `projekt-zusammenfassung-${w}.png`));
    await page.click('#projekt [data-zu-schritt="2"]');
    await page.click('#projekt input[name="budget"][value="Weiß ich noch nicht"] + span');
    await page.click('#projekt .js-weiter'); await page.click('#projekt .js-weiter'); await page.click('#projekt .js-weiter');
    zf = await page.eval(`document.querySelector('#projekt .js-zf-budget').textContent`);
    ok(`${tag}: Änderung aus Zusammenfassung übernommen`, zf === 'Weiß ich noch nicht', zf);
    await page.click('#projekt .js-weiter');
    ok(`${tag}: „Demo abschließen“ zeigt Bestätigung`, await page.eval(`!document.querySelector('#projekt [data-schritt="6"]').hidden`));
    await page.click('#projekt .js-weiter'); // Schließen
    await sleep(100);
    ok(`${tag}: Fokus nach Abschluss zurück auf Auslöser`, await page.eval(`document.activeElement === document.querySelector('.kopf [data-oeffnet="projekt"]')`));

    // Abbruch setzt zurück; Escape schließt
    await page.click('.kopf [data-oeffnet="projekt"]');
    await page.click('[data-weg="projekt"]');
    await page.click('#projekt [data-feld="leistung"] input[value="Website"] + span');
    await page.click('#projekt .js-abbrechen');
    ok(`${tag}: Abbrechen schließt Panel`, (await openDialogs(page)).length === 0);
    await page.click('.kopf [data-oeffnet="projekt"]');
    ok(`${tag}: nach Abbruch keine alte Auswahl`, await page.eval(`document.querySelectorAll('#projekt [data-feld="leistung"] input:checked').length === 0 && !document.querySelector('#projekt [data-ansicht="wege"]').hidden`));
    await page.key('Escape');
    ok(`${tag}: Escape schließt Anfrage-Panel`, (await openDialogs(page)).length === 0);

    // Weg 2: Orientierung → Rückfrage (Demo) und → Website-Check
    await page.click('.kopf [data-oeffnet="projekt"]');
    await page.click('[data-weg="orientierung"]');
    await page.click('#projekt input[name="thema"][value="Werbung"] + span');
    await page.click('#projekt .js-o-frage');
    await page.click('#projekt .js-o-demo');
    ok(`${tag}: Weg 2 Rückfrage endet mit Demo-Bestätigung`, await page.eval(`!document.querySelector('#projekt [data-o="4"]').hidden`));
    await page.click('#projekt [data-ansicht="orientierung"] [data-zu="wege"]');
    await page.click('[data-weg="orientierung"]');
    await page.click('#projekt input[name="thema"][value="Shop"] + span');
    await page.click('#projekt .js-o-check');
    await sleep(150);
    const checkTop = await page.eval(`Math.round(document.getElementById('check-titel').getBoundingClientRect().top)`);
    ok(`${tag}: Weg 2 führt zum Website-Check`, (await openDialogs(page)).length === 0 && checkTop < 260 && (await page.eval(`document.activeElement.id`)) === 'check-titel', checkTop);

    // Weg 3: Kontakt nur anzeigen
    await page.click('.kopf [data-oeffnet="projekt"]');
    await page.click('#projekt [data-ansicht="orientierung"] [data-zu="wege"]');
    await page.click('[data-weg="direkt"]');
    const kd = await page.eval(`document.querySelector('#projekt [data-ansicht="direkt"] .kontakt-daten').innerText`);
    const links = await page.eval(`document.querySelectorAll('#projekt a[href^="mailto"],#projekt a[href^="tel"]').length`);
    ok(`${tag}: Weg 3 zeigt Kontakt aus site.json, ohne Links in der Vorschau`, kd.includes('hallo@myaice.de') && kd.includes('+49 177 7616553') && links === 0, kd.replace(/\n/g, ' '));
    await page.key('Escape');

    // Gesprächs-Pop-up per Testschalter
    await page.click('#test-popup');
    ok(`${tag}: Gesprächs-Pop-up öffnet per Testschalter`, (await openDialogs(page)).join() === 'gespraech');
    const bg = await page.eval(`getComputedStyle(document.getElementById('gespraech')).backgroundColor`);
    ok(`${tag}: Pop-up hell (anders als Panels)`, bg === 'rgb(251, 251, 247)', bg);
    if (w !== 320) await page.screenshot(path.join(OUT, `popup-${w}.png`));
    await page.key('Escape');
    ok(`${tag}: Pop-up schließt mit Escape, Fokus zurück`, (await openDialogs(page)).length === 0 && (await page.eval(`document.activeElement.id`)) === 'test-popup');
    await page.click('#test-popup');
    await page.click('#gespraech [data-wechselt="projekt"]');
    ok(`${tag}: Pop-up-CTA wechselt ohne Überlappung ins Anfrage-Panel`, (await openDialogs(page)).join() === 'projekt');
    await page.key('Escape');
    await page.click('#test-popup');
    await page.click('#gespraech [data-schliesst]');
    ok(`${tag}: Pop-up schließt per X`, (await openDialogs(page)).length === 0);
    ok(`${tag}: Pop-up-Automatik bis zur Freigabe aus`, await page.eval(`window.AICE_POPUP.automatik === false`));

    // Leistungen: Tabs mit Pfeiltasten
    await page.eval(`document.getElementById('tab-shop').focus()`);
    await page.key('ArrowDown');
    ok(`${tag}: Leistungsliste per Pfeiltaste`, await page.eval(`document.getElementById('tab-web').getAttribute('aria-selected')==='true' && !document.getElementById('panel-web').hidden && document.getElementById('panel-shop').hidden`));
    if (w !== 320) { await page.rect('#leistungen'); await page.eval(`window.scrollTo(0, document.getElementById('leistungen').offsetTop)`); await sleep(900); await page.screenshot(path.join(OUT, `leistungen-${w}.png`)); }

    // Bewegung läuft und lässt sich pausieren
    const t1 = await page.eval(`getComputedStyle(document.querySelector('.lauf-spur')).transform`);
    await sleep(500);
    const t2 = await page.eval(`getComputedStyle(document.querySelector('.lauf-spur')).transform`);
    ok(`${tag}: Laufband bewegt sich (ohne reduced motion)`, t1 !== t2, `${t1} / ${t2}`);
    await page.click('.band-lauf .js-bewegung');
    const ps = await page.eval(`getComputedStyle(document.querySelector('.lauf-spur')).animationPlayState + '|' + getComputedStyle(document.querySelector('.caret')).animationName`);
    const t3 = await page.eval(`getComputedStyle(document.querySelector('.lauf-spur')).transform`);
    await sleep(400);
    const t4 = await page.eval(`getComputedStyle(document.querySelector('.lauf-spur')).transform`);
    ok(`${tag}: Pause stoppt Laufband und Terminal-Cursor`, ps === 'paused|none' && t3 === t4, ps);

    // Beispielreport ohne Abruf
    await page.click('.band-lauf .js-bewegung'); // Bewegung wieder an, damit der Ablauf zu sehen ist
    await page.click('#check-beispiel');
    const laderSichtbar = await page.eval(`!document.getElementById('check-lader').hidden && document.getElementById('check-lader').textContent.includes('keine echte Prüfung')`);
    ok(`${tag}: Ladebalken als Vorschau gekennzeichnet`, laderSichtbar);
    for (let i = 0; i < 40 && !(await page.eval(`!!document.querySelector('#check-report .report-domain')`)); i++) await sleep(100);
    await sleep(700);
    const rep = await page.eval(`document.getElementById('check-report').innerText`);
    ok(`${tag}: Beispielreport sichtbar und gekennzeichnet`, rep.includes('Beispielreport · kein Live-Scan') && rep.includes('beispiel-shop.example'));
    ok(`${tag}: Vergleich im Beispiel`, await page.eval(`!!document.querySelector('#check-report table.vergleich')`));
    ok(`${tag}: kein Überlauf mit Report`, (await overflow(page)) <= 0, await overflow(page));
    if (w !== 1280) { await page.eval(`document.querySelector('.report-vergleich').scrollIntoView({block:'start',behavior:'instant'})`); await sleep(80); await page.screenshot(path.join(OUT, `vergleich-karten-${w}.png`)); }
    else { await page.eval(`window.scrollTo(0, document.getElementById('check').offsetTop)`); await sleep(80); await page.screenshot(path.join(OUT, `check-beispiel-${w}.png`)); await page.eval(`document.querySelector('.report-vergleich').scrollIntoView({block:'start',behavior:'instant'})`); await sleep(80); await page.screenshot(path.join(OUT, `vergleich-tabelle-${w}.png`)); }

    // Netzwerk: Design-Demo überträgt nichts
    const posts = page.requests.filter((r) => r.method !== 'GET');
    ok(`${tag}: Demo sendet keine Formulardaten (keine POST/PUT)`, posts.length === 0, JSON.stringify(posts));
    ok(`${tag}: Demo ruft keine fremde oder eingegebene Seite ab`, onlyLocal(page.requests).length === 0, JSON.stringify(onlyLocal(page.requests).map((r) => r.url)));
    ok(`${tag}: keine JS-Fehler`, page.consoleErrors.length === 0, page.consoleErrors.join(' | '));
    const storage = await page.eval(`localStorage.length + sessionStorage.length + document.cookie.length`);
    ok(`${tag}: nichts im Browser-Speicher`, storage === 0, storage);
    await page.close();
  }

  /* ====================================================== reduced motion */
  {
    const page = await browser.newPage();
    await page.viewport(1280, 800);
    await page.reducedMotion(true);
    await page.goto(`http://127.0.0.1:${DEMO}/`);
    const st = await page.eval(`getComputedStyle(document.querySelector('.lauf-spur')).animationPlayState`);
    const label = await page.eval(`document.querySelector('.band-lauf .js-bewegung').textContent`);
    const a = await page.eval(`document.querySelector('.js-tippen').textContent + '|' + getComputedStyle(document.querySelector('.caret')).animationName + '|' + getComputedStyle(document.querySelector('.ticker i')).animationName`);
    ok('reduced motion: Bewegung standardmäßig aus (Laufband, Terminal, Ticker)', st === 'paused' && label === 'Bewegung abspielen' && a === 'Willkommen bei AICE|none|none', `${st} ${label} ${a}`);
    await page.click('.band-lauf .js-bewegung');
    ok('reduced motion: Bewegung lässt sich bewusst einschalten', (await page.eval(`getComputedStyle(document.querySelector('.lauf-spur')).animationPlayState`)) === 'running');
    ok('reduced motion: Inhalte statisch zugänglich (Liste im Laufband)', (await page.eval(`document.querySelectorAll('.band-lauf .sr-only li').length`)) === 6);
    await page.close();
  }

  /* ====================================================== Bewegungsvideo (Einzelbilder) */
  {
    const page = await browser.newPage();
    await page.viewport(1280, 760);
    await page.reducedMotion(false);
    await page.goto(`http://127.0.0.1:${DEMO}/`);
    await page.eval(`window.scrollTo(0, document.querySelector('.band-lauf').offsetTop - 560)`);
    const frames = path.join(OUT, '_frames');
    fs.rmSync(frames, { recursive: true, force: true });
    fs.mkdirSync(frames);
    for (let i = 0; i < 60; i++) {
      if (i === 48) await page.click('.band-lauf .js-bewegung'); // Pause zeigen
      const { data } = await page.s('Page.captureScreenshot', { format: 'jpeg', quality: 70 });
      fs.writeFileSync(path.join(frames, String(i).padStart(3, '0') + '.jpg'), Buffer.from(data, 'base64'));
      await sleep(140);
    }
    await page.close();
  }

  /* ====================================================== Kunden dezent: nur Namen, keine Bilder/Links */
  {
    const page = await browser.newPage();
    await page.viewport(1280, 800);
    await page.goto(`http://127.0.0.1:${DEMO}/`);
    const k = await page.eval(`(()=>{const s=document.getElementById('referenzen'); const imgs=[...s.querySelectorAll('img')]; return JSON.stringify({namen:[...s.querySelectorAll('.kunde-name')].map(l=>l.textContent).join('|'), links:s.querySelectorAll('a').length, bilder:imgs.length, maxH:Math.max(...imgs.map(i=>i.getBoundingClientRect().height)), h:Math.round(s.getBoundingClientRect().height), sonst:document.querySelectorAll('main img[src*="ref-"]').length - imgs.length})})()`);
    const kd = JSON.parse(k);
    ok('Kunden: WIENtage, Monitillo Gallery, Aesthetic Finds als kleine Visuals', kd.namen === 'WIENtage|Monitillo Gallery|Aesthetic Finds' && kd.bilder === 3, k);
    ok('Kunden: ohne Links, Bilder klein (≤ 90 px hoch), Zeile flach (< 200 px)', kd.links === 0 && kd.maxH <= 90 && kd.h < 200, k);
    ok('Keine weiteren Kunden-Screenshots auf der Seite', kd.sonst === 0, k);
    ok('Terminal und Mint-Ticker wie live', (await page.eval(`getComputedStyle(document.querySelector('.ticker')).backgroundColor + '|' + getComputedStyle(document.querySelector('.term')).backgroundColor`)) === 'rgb(94, 234, 212)|rgb(0, 0, 0)');
    ok('Website-Check nennt: ohne KI, ohne API-Key', (await page.eval(`document.querySelector('.check-ohne-ki').textContent`)).includes('kein API-Key'));
    await page.close();
  }

  /* ====================================================== Prüfmotor im Browser */
  {
    const page = await browser.newPage();
    await page.viewport(1280, 900);
    await page.goto(`http://127.0.0.1:${PM}/pruefung.html`);
    const fx = (p) => `http://127.0.0.1:${FX}${p}`;
    const run = async (u, v = []) => {
      await page.eval(`document.getElementById('pm-url').value=${JSON.stringify(u)}; document.getElementById('pm-v1').value=${JSON.stringify(v[0] || '')}; document.getElementById('pm-v2').value=${JSON.stringify(v[1] || '')};`);
      await page.click('#pm-start');
    };
    const waitDone = async (t = 12000) => {
      const t0 = Date.now();
      while (Date.now() - t0 < t) { if (await page.eval(`document.getElementById('pm-start').textContent==='Prüfung starten' && document.getElementById('pm-report').children.length>0`)) return true; await sleep(100); }
      return false;
    };
    // Stufen werden real durchlaufen
    const seen = new Set();
    await run(fx('/voll'));
    const t0 = Date.now();
    while (Date.now() - t0 < 8000) {
      const a = await page.eval(`[...document.querySelectorAll('.pm-schritte li')].map(l=>l.getAttribute('data-stage')+':'+l.className).join(',')`);
      a.split(',').forEach((x) => seen.add(x));
      if (await page.eval(`document.getElementById('pm-report').children.length>0`)) break;
      await sleep(20);
    }
    await waitDone();
    const allDone = await page.eval(`[...document.querySelectorAll('.pm-schritte li')].every(l=>l.className==='ist-erledigt')`);
    ok('Prüfmotor: alle vier Prüfschritte erledigt', allDone, [...seen].join(' '));
    const rtext = await page.eval(`document.getElementById('pm-report').textContent`);
    ok('Prüfmotor: Report mit echter Endadresse und Belegen', rtext.includes(fx('/voll')) && rtext.includes('Handgemachte Keramik aus Testdorf') && !rtext.includes('Beispielreport'));
    await page.screenshot(path.join(OUT, 'pruefmotor-report-1280.png'));
    const lauf = await page.eval(`document.getElementById('pm-pdf').getAttribute('href').split('lauf=')[1]`);

    // Versand: Doppelklick → genau eine Nachricht, drei getrennte Zustände
    await page.click('#pm-mail-auf');
    await page.eval(`document.getElementById('pm-email').value='test@example.com'`);
    await page.eval(`document.getElementById('pm-senden').click(); document.getElementById('pm-senden').click();`);
    await sleep(800);
    const vs = await page.eval(`[...document.querySelectorAll('#pm-versand li')].map(l=>l.className).join(',')`);
    ok('Versand: versucht/angenommen/zugestellt getrennt bestätigt', vs === 'ist-ok,ist-ok,ist-ok', vs);
    let box = await (await fetch(`http://127.0.0.1:${PM}/api/testpostfach`)).json();
    ok('Versand: Doppelklick erzeugt genau eine Nachricht', box.nachrichten.length === 1, box.nachrichten.length);
    const repId = await page.eval(`document.querySelector('#pm-report .report').getAttribute('data-report-id')`);
    ok('Versand: Empfänger und Report-ID im Test-Postfach korrekt', box.nachrichten[0]?.an[0] === 'test@example.com' && box.nachrichten[0]?.report_id === repId, JSON.stringify(box.nachrichten[0]?.an));
    await page.screenshot(path.join(OUT, 'versand-zugestellt-1280.png'));
    // Fehlerfall
    await page.goto(`http://127.0.0.1:${PM}/pruefung.html`);
    await run(fx('/voll'));
    await waitDone();
    await page.click('#pm-mail-auf');
    await page.eval(`document.getElementById('pm-email').value='fehler@example.com'`);
    await page.click('#pm-senden');
    await sleep(600);
    const vf = await page.eval(`[...document.querySelectorAll('#pm-versand li')].map(l=>l.className).join(',')`);
    ok('Versand: simulierter Fehler wird nicht als Erfolg gezeigt', vf === 'ist-ok,ist-fehler,' && (await page.eval(`!document.getElementById('pm-erneut').hidden`)), vf);
    ok('Versand: Report bleibt bei Fehler sichtbar', await page.eval(`!!document.querySelector('#pm-report .report')`));
    await page.screenshot(path.join(OUT, 'versand-fehler-1280.png'));
    box = await (await fetch(`http://127.0.0.1:${PM}/api/testpostfach`)).json();
    ok('Versand: ohne Versandwunsch keine weitere Nachricht', box.nachrichten.length === 1, box.nachrichten.length);

    // Neuer Start während laufender Prüfung
    await page.goto(`http://127.0.0.1:${PM}/pruefung.html`);
    await run(fx('/langsam'));
    await sleep(300);
    await run(fx('/alt'));
    await waitDone();
    await sleep(1500);
    const neu = await page.eval(`document.getElementById('pm-report').innerText`);
    ok('Neustart: nur der neue Report erscheint', neu.includes(fx('/alt')) && !neu.includes('/langsam') && !neu.includes('Abgebrochen'), neu.slice(0, 120));
    // Abbruch
    await run(fx('/langsam'));
    await sleep(300);
    await page.click('#pm-abbrechen');
    await waitDone();
    ok('Abbruch: Zustand „abgebrochen“', (await page.eval(`document.getElementById('pm-report').innerText`)).includes('abgebrochen'));
    // Fehlerzustände
    for (const [u, txt] of [['kein url', 'keine gültige'], ['http://192.168.1.1/', 'nicht öffentliches'], [fx('/gesperrt'), 'verweigert'], [fx('/pdf'), 'keine HTML-Seite'], [fx('/langsam'), 'nicht rechtzeitig']]) {
      await run(u);
      await waitDone(20000);
      const t = await page.eval(`document.getElementById('pm-report').innerText`);
      ok(`Fehlerzustand: ${u}`, t.includes(txt) && t.includes('Adresse korrigieren'), t.slice(0, 160));
    }
    // Vergleich mit nicht abrufbarem Ziel, Desktop und Mobil
    await run(fx('/voll'), [fx('/vergleich-a'), fx('/gesperrt')]);
    await waitDone();
    const vt = await page.eval(`document.querySelector('#pm-report table.vergleich').innerText`);
    ok('Vergleich: drei Spalten, Fehler nicht abgewertet', vt.includes('Deine Seite') && vt.includes('verweigert') && vt.includes('Nicht geprüft (Seite nicht ausgewertet)'), vt.slice(0, 200));
    await page.eval(`document.querySelector('.report-vergleich').scrollIntoView({block:'start',behavior:'instant'})`);
    await page.screenshot(path.join(OUT, 'pruefmotor-vergleich-1280.png'));
    const lauf2 = await page.eval(`document.getElementById('pm-pdf').getAttribute('href').split('lauf=')[1]`);
    await page.viewport(390, 844, true);
    await sleep(150);
    ok('Prüfmotor 390px: kein Überlauf', (await overflow(page)) <= 0, await overflow(page));
    await page.eval(`document.querySelector('.report-vergleich').scrollIntoView({block:'start',behavior:'instant'})`);
    await page.screenshot(path.join(OUT, 'pruefmotor-vergleich-390.png'));
    await page.viewport(320, 700, true);
    await sleep(150);
    ok('Prüfmotor 320px: kein Überlauf', (await overflow(page)) <= 0, await overflow(page));

    // PDF: gleicher Report, kein erneuter Scan
    const hitsBefore = (await (await fetch(`http://127.0.0.1:${PM}/api/status`)).json());
    for (const [l, name] of [[lauf, 'report'], [lauf2, 'report-vergleich']]) {
      const p2 = await browser.newPage();
      await p2.goto(`http://127.0.0.1:${PM}/druck.html?lauf=${l}&ohnedialog=1`);
      await sleep(300);
      const web = await p2.eval(`document.getElementById('report').innerText`);
      await p2.pdf(path.join(OUT, `${name}.pdf`));
      const apiReq = p2.requests.filter((r) => r.url.includes('/api/')).map((r) => r.url.replace(/^.*\/api/, '/api'));
      ok(`PDF ${name}: lädt fertigen Report ohne neuen Scan`, apiReq.length === 1 && apiReq[0].startsWith('/api/report/'), apiReq.join(','));
      fs.writeFileSync(path.join(OUT, `${name}-druckansicht.txt`), web);
      await p2.close();
    }
    ok('Prüfmotor: keine JS-Fehler', page.consoleErrors.length === 0, page.consoleErrors.join(' | '));
    await page.close();
  }
} catch (e) {
  ok('Abnahme ohne Abbruch', false, e.stack);
} finally {
  await browser.close();
  demo.proc.kill(); pm.proc.kill();
  fs.writeFileSync(path.join(OUT, 'abnahme-ergebnis.json'), JSON.stringify({ zeit: new Date().toISOString(), ergebnisse: results }, null, 1));
  const f = results.filter((r) => !r.ok);
  console.log(`\n${results.length - f.length} von ${results.length} Prüfungen bestanden.`);
  process.exit(f.length ? 1 : 0);
}
