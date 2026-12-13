// Minimaler Chrome-DevTools-Treiber (nur Node 22+ Bordmittel: WebSocket, fetch). Für lokale Abnahmetests.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function launch() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aice-cdp-'));
  const proc = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run',
    '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', '--mute-audio', '--disable-extensions',
    '--force-color-profile=srgb', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore'] });
  const portFile = path.join(dir, 'DevToolsActivePort');
  let port;
  for (let i = 0; i < 150 && !port; i++) {
    if (fs.existsSync(portFile)) port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
    if (!port) await sleep(100);
  }
  if (!port) throw new Error('Chrome startet nicht');
  const ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json();
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0;
  const pending = new Map();
  const listeners = new Set();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      const { res, rej, method } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? rej(new Error(method + ': ' + m.error.message)) : res(m.result);
    } else listeners.forEach((l) => l(m));
  };
  const send = (method, params = {}, sessionId) => new Promise((res, rej) => {
    const i = ++id;
    pending.set(i, { res, rej, method });
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
  });

  async function newPage() {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    const s = (m, p) => send(m, p, sessionId);
    const requests = [];
    const waiters = [];
    const consoleErrors = [];
    listeners.add((m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === 'Network.requestWillBeSent') requests.push({ url: m.params.request.url, method: m.params.request.method, postData: m.params.request.postData || null });
      if (m.method === 'Runtime.exceptionThrown') consoleErrors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
      if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') consoleErrors.push(m.params.args.map((a) => a.value).join(' '));
      if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') consoleErrors.push(m.params.entry.text + ' ' + (m.params.entry.url || ''));
      waiters.slice().forEach((w) => { if (w.method === m.method) { waiters.splice(waiters.indexOf(w), 1); w.res(m.params); } });
    });
    await s('Page.enable'); await s('Runtime.enable'); await s('Network.enable'); await s('Log.enable');
    const waitFor = (method, timeout = 15000) => new Promise((res, rej) => {
      const w = { method, res };
      waiters.push(w);
      setTimeout(() => { const i = waiters.indexOf(w); if (i >= 0) { waiters.splice(i, 1); rej(new Error('Timeout ' + method)); } }, timeout);
    });
    const page = {
      s, requests, consoleErrors, targetId,
      async viewport(width, height, mobile = false) {
        await s('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: mobile ? 2 : 1, mobile });
        await s('Emulation.setTouchEmulationEnabled', { enabled: mobile });
      },
      async reducedMotion(on) {
        await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: on ? 'reduce' : 'no-preference' }] });
      },
      async goto(url) {
        const p = waitFor('Page.loadEventFired');
        await s('Page.navigate', { url });
        await p;
        await sleep(150);
      },
      async eval(expr) {
        const r = await s('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true, userGesture: true });
        if (r.exceptionDetails) throw new Error('eval: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) + '\n' + expr);
        return r.result.value;
      },
      async rect(sel) {
        return page.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return null; e.scrollIntoView({block:'center',behavior:'instant'}); const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2,w:r.width,h:r.height};})()`);
      },
      async click(sel) {
        const r = await page.rect(sel);
        if (!r) throw new Error('nicht gefunden: ' + sel);
        await sleep(40);
        const r2 = await page.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); const r=e.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2};})()`);
        for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
          await s('Input.dispatchMouseEvent', { type, x: r2.x, y: r2.y, button: 'left', clickCount: 1 });
        }
        await sleep(80);
      },
      async key(key, opts = {}) {
        const map = {
          Tab: { code: 'Tab', keyCode: 9 }, Escape: { code: 'Escape', keyCode: 27 }, Enter: { code: 'Enter', keyCode: 13, text: '\r' },
          ' ': { code: 'Space', keyCode: 32, text: ' ' }, ArrowDown: { code: 'ArrowDown', keyCode: 40 }, ArrowUp: { code: 'ArrowUp', keyCode: 38 },
          ArrowRight: { code: 'ArrowRight', keyCode: 39 },
        };
        const k = map[key] || { code: key, keyCode: key.charCodeAt(0), text: key };
        const mods = opts.shift ? 8 : 0;
        await s('Input.dispatchKeyEvent', { type: k.text ? 'keyDown' : 'rawKeyDown', key, code: k.code, windowsVirtualKeyCode: k.keyCode, text: k.text, modifiers: mods });
        await s('Input.dispatchKeyEvent', { type: 'keyUp', key, code: k.code, windowsVirtualKeyCode: k.keyCode, modifiers: mods });
        await sleep(60);
      },
      async type(text) {
        await s('Input.insertText', { text });
        await sleep(30);
      },
      async screenshot(file, { full = false } = {}) {
        let params = { format: 'png' };
        if (full) {
          // Einblend-Effekte für Ganzseiten-Aufnahmen sofort sichtbar machen
          await s('Runtime.evaluate', { expression: "document.documentElement.classList.add('alles-zeigen')" });
          await sleep(60);
          const m = await s('Page.getLayoutMetrics');
          params = { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: m.cssContentSize.width, height: Math.min(m.cssContentSize.height, 16000), scale: 1 } };
        }
        const { data } = await s('Page.captureScreenshot', params);
        fs.writeFileSync(file, Buffer.from(data, 'base64'));
      },
      async pdf(file) {
        const { data } = await s('Page.printToPDF', { printBackground: true, preferCSSPageSize: true });
        fs.writeFileSync(file, Buffer.from(data, 'base64'));
      },
      async close() { await send('Target.closeTarget', { targetId }); },
    };
    return page;
  }

  async function close() {
    try { ws.close(); } catch {}
    proc.kill();
    await sleep(200);
    fs.rmSync(dir, { recursive: true, force: true });
  }
  return { newPage, close, send };
}
