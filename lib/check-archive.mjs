import { messungAktiv, eingabeHost } from './check-usage.mjs';

const MAX_TIME = 9999999999999;
const MAX_BYTES = 10 * 1024 * 1024;
export const ARCHIV_KEY = /^archive:\d{13}:[a-f0-9]{12}:(technik|kurz|deep_dive):(pdf|html)$/;
export function archivAktiv(env) {
  return messungAktiv(env) && env.CHECK_ARCHIVE_ENABLED === '1' && !!env.CHECK_ARCHIVE_KV;
}

// Downloaded HTML remains inert when opened locally; no scripts, forms, trackers or external fonts.
function lokalesHtml(html) {
  const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">`;
  if (!/<head(?:\s[^>]*)?>/i.test(html)) throw new Error('Kein vollständiges HTML-Dokument');
  return html.replace(/<head(?:\s[^>]*)?>/i, (head) => head + policy);
}

export async function archivieren(env, daten, format, dokument) {
  if (!archivAktiv(env)) return {status:'aus'};
  const report = daten?.checks?.[0]?.report;
  const ms = Date.parse(report?.erstellt);
  if (!/^[a-f0-9]{12}$/.test(report?.id||'') || !Number.isSafeInteger(ms) || ms < 0 || ms > MAX_TIME || !['pdf','html'].includes(format)) return {status:'ungueltig'};
  const typ = !daten.ki ? 'technik' : daten.ki.stufe === 'kurz' ? 'kurz' : 'deep_dive';
  const key = `archive:${String(MAX_TIME-ms).padStart(13,'0')}:${report.id}:${typ}:${format}`;
  try {
    const bytes = format === 'html' && typeof dokument === 'string' ? new TextEncoder().encode(lokalesHtml(dokument)) : dokument;
    if (!(bytes instanceof Uint8Array) || !bytes.byteLength || bytes.byteLength > MAX_BYTES) return {status:'zu_gross_oder_leer'};
    // Store each format once per report and type; concurrent retries converge to the same key.
    const existing=await env.CHECK_ARCHIVE_KV.getWithMetadata(key,{type:'stream'});
    if (existing.value) await existing.value.cancel();
    if (existing.metadata) return {status:'gespeichert',key};
    const metadata = {id:report.id,zeit:report.erstellt,host:eingabeHost(report.eingabe || report.domain),format,typ,bytes:bytes.byteLength};
    await env.CHECK_ARCHIVE_KV.put(key,bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),{metadata});
    return {status:'gespeichert',key};
  } catch {
    console.warn('website-check: Reportdatei konnte nicht archiviert werden');
    return {status:'speicherfehler'};
  }
}
