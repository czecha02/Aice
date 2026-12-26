/* Anmeldung für die internen Seiten: Basic Auth mit Benutzer „aik“ und dem Secret CHECK_USAGE_ADMIN_SECRET. */
export async function admin(request, secret) {
  const auth = request.headers.get('Authorization');
  if (!auth?.startsWith('Basic ') || auth.length > 1536) return false;
  let parsed;
  try { parsed = atob(auth.slice(6)); } catch { return false; }
  const hash = v => crypto.subtle.digest('SHA-256',new TextEncoder().encode(v));
  const [a,b] = (await Promise.all([hash(parsed),hash(`aik:${secret}`)])).map(v=>new Uint8Array(v));
  if (typeof crypto.subtle.timingSafeEqual === 'function') return crypto.subtle.timingSafeEqual(a,b);
  let diff=0; for (let i=0;i<a.length;i++) diff |= a[i]^b[i];
  return diff === 0;
}
