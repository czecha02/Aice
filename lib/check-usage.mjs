const TTL = 14 * 24 * 60 * 60;
const MAX_TIME = 9999999999999;
const count = (v) => Number.isSafeInteger(v) && v >= 0 ? v : null;
const text = (s) => typeof s === 'string' && /^[a-z0-9_.:-]{1,64}$/i.test(s) ? s : 'unbekannt';

export function messungAktiv(env) {
  return env?.CHECK_USAGE_ENABLED === '1' && !!env.CHECK_USAGE_KV &&
    typeof env.CHECK_USAGE_ADMIN_SECRET === 'string' && env.CHECK_USAGE_ADMIN_SECRET.length >= 32;
}

// The user requested which site was checked, not their full URL. Only a successful public check may supply a hostname.
export function eingabeHost(url) {
  try {
    const s = String(url).trim();
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(s) ? s : 'https://' + s);
    if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password) return '';
    const h = u.hostname.toLowerCase().replace(/\.$/, '');
    if (h.length > 253 || !/^(?:[a-z0-9-]{1,63}\.)+[a-z][a-z0-9-]{1,62}$/.test(h)) return '';
    return h;
  } catch { return ''; }
}

export function providerMessung(provider, requestedModel, data) {
  const u = data?.usage || {};
  const input = count(u.input_tokens), output = count(u.output_tokens);
  const cached = provider === 'openai' ? count(u.input_tokens_details?.cached_tokens) : count(u.cache_read_input_tokens);
  const cacheWrite = provider === 'claude' ? count(u.cache_creation_input_tokens) : 0;
  const searches = provider === 'openai'
    ? (Array.isArray(data?.output) ? data.output.filter(x => x?.type === 'web_search_call').length : null)
    : count(u.server_tool_use?.web_search_requests);
  return {provider, model:text(data?.model || requestedModel), input, output, cached, cacheWrite, searches};
}

// Only compact numeric metering data, never upstream request bodies, responses or usage IDs.
export function usageSammler() {
  const groups = new Map();
  let fehlend = 0;
  return {
    add(m) {
      const key = `${m.provider}:${m.model}`;
      if (m.input === null || m.output === null || (!groups.has(key) && groups.size >= 3)) { fehlend++; return; }
      const v = groups.get(key) || {provider:m.provider,model:m.model,input:0,output:0,cached:0,cacheWrite:0,searches:0,unklar:false,calls:0};
      for (const k of ['input','output','cached','cacheWrite','searches']) v[k] += m[k] || 0;
      v.unklar ||= m.searches === null;
      v.calls++;
      groups.set(key,v);
    },
    result() { return {modelle:[...groups.values()],fehlend}; },
  };
}

export async function checkEreignis(env, report, e) {
  if (!messungAktiv(env) || !/^[0-9a-f]{12}$/.test(report?.id || '')) return;
  const ms = Date.parse(report.erstellt);
  if (!Number.isSafeInteger(ms) || ms < 0 || ms > MAX_TIME) return;
  const base = `check:${String(MAX_TIME-ms).padStart(13,'0')}:${report.id}:`;
  try {
    await env.CHECK_USAGE_KV.put(base + (e.art === 'check' ? '0' : crypto.randomUUID()), '1', {
      expirationTtl:TTL,metadata:{...e, id:report.id, zeit:report.erstellt, beobachtet:new Date().toISOString()},
    });
  } catch { console.warn('website-check: Messwert konnte nicht gespeichert werden'); }
}

/* Standardtarife der Anbieter, Stand 28.12.2026, in USD je 1 Mio. Tokens; webSearch in USD je 1.000 Suchaufrufe.
   Quellen: Anthropic (docs.claude.com/en/docs/about-claude/pricing) fuer Opus 5.5 und Haiku 5.5, OpenAI
   (platform.openai.com/docs/pricing) fuer gpt-6.2-sol und gpt-6-luna. Bei Anthropic gilt der 5-Minuten-Satz fuer
   Cache-Schreibvorgaenge, bei OpenAI der kurze Kontext (Short). Eigene Vertragstarife ueberschreiben das per
   CHECK_USAGE_RATES_JSON. */
export const TARIFE_STANDARD = {
  'claude:claude-opus-5-5': {input:4, output:20, cached:0.2, cacheWrite:5, webSearch:10},
  'claude:claude-haiku-5-5': {input:0.1, output:0.5, cached:0.01, cacheWrite:0.125, webSearch:10},
  'openai:gpt-6.2-sol': {input:2, output:10, cached:0.1, webSearch:10},
  'openai:gpt-6-luna': {input:0.1, output:0.5, cached:0.01, webSearch:10},
};

export const TARIFE_QUELLEN = [
  {anbieter:'Anthropic', url:'https://docs.claude.com/en/docs/about-claude/pricing', stand:'28.12.2026'},
  {anbieter:'OpenAI', url:'https://platform.openai.com/docs/pricing', stand:'28.12.2026'},
];

/* Referenzkurs der EZB: 1 EUR in USD. Ueberschreibbar mit CHECK_USAGE_USD_PER_EUR. */
export const EZB_KURS = {usdJeEur:1.0695, stand:'24.12.2026', quelle:'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml'};

export function kursUsdJeEur(env) {
  const v = Number(env?.CHECK_USAGE_USD_PER_EUR);
  return Number.isFinite(v) && v > 0 ? v : EZB_KURS.usdJeEur;
}

export function tarifeLesen(env) {
  let eigen = {};
  try { const t = JSON.parse(env.CHECK_USAGE_RATES_JSON || '{}'); if (t && typeof t === 'object' && !Array.isArray(t)) eigen = t; }
  catch { eigen = {}; }
  return {...TARIFE_STANDARD, ...eigen};
}

export function kostenUsd(usage, rates) {
  const t = rates[`${usage.provider}:${usage.model}`];
  const rate = k => typeof t?.[k] === 'number' && Number.isFinite(t[k]) && t[k] >= 0 ? t[k] : null;
  if (usage.unklar || rate('input') === null || rate('output') === null ||
    (usage.cached > 0 && rate('cached') === null) || (usage.cacheWrite > 0 && rate('cacheWrite') === null) ||
    (usage.searches > 0 && rate('webSearch') === null)) return null;
  const fresh = usage.provider === 'openai' ? Math.max(0,usage.input-usage.cached) : usage.input;
  return (fresh*rate('input') + usage.output*rate('output') + usage.cached*(rate('cached')||0) + usage.cacheWrite*(rate('cacheWrite')||0))/1e6
    + usage.searches*(rate('webSearch')||0)/1000;
}

export function kostenEur(usage, rates, usdJeEur) {
  const usd = kostenUsd(usage, rates);
  if (usd === null) return null;
  const kurs = Number.isFinite(usdJeEur) && usdJeEur > 0 ? usdJeEur : EZB_KURS.usdJeEur;
  return usd / kurs;
}
