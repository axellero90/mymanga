// MyManga — utilità condivise: risposte HTTP, errori, crypto, validazione.

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message);
    this.status = status;
    this.extra = extra;
  }
}

export const bad = (msg) => new HttpError(400, msg);
export const notFound = (msg = 'Non trovato') => new HttpError(404, msg);
export const forbidden = (msg = 'Non autorizzato') => new HttpError(403, msg);
export const conflict = (msg, extra = {}) => new HttpError(409, msg, extra);

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

export async function readJson(req) {
  const ct = req.headers.get('content-type') || '';
  if (!ct.includes('application/json')) throw bad('Formato richiesta non valido');
  try {
    return await req.json();
  } catch {
    throw bad('JSON non valido');
  }
}

// ---------- crypto ----------
const enc = new TextEncoder();

export function b64url(bytes) {
  let s = '';
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function fromB64url(str) {
  const s = atob(str.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(s, (c) => c.charCodeAt(0));
}

export function randomToken(bytes = 32) {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function sha256(text) {
  const d = await crypto.subtle.digest('SHA-256', enc.encode(text));
  return b64url(new Uint8Array(d));
}

// PBKDF2-SHA256. Il numero di iterazioni si imposta con la variabile PBKDF2_ITERATIONS (wrangler.toml):
// 20.000 sta nei 10 ms di CPU del piano gratuito di Workers; col piano a pagamento si può salire fino a 100.000
// (massimo consentito) e le password si aggiornano da sole al login successivo.
const DEFAULT_ITER = 20000;
export function pbkdf2Iterations(env) {
  const n = Number(env?.PBKDF2_ITERATIONS);
  return Number.isInteger(n) && n >= 10000 && n <= 100000 ? n : DEFAULT_ITER;
}
export function hashIterations(stored) {
  return Number(String(stored).split('$')[1]) || 0;
}
async function pbkdf2(password, salt, iter) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: iter }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password, iterations = DEFAULT_ITER) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await pbkdf2(password, salt, iterations);
  return `pbkdf2$${iterations}$${b64url(salt)}$${b64url(hash)}`;
}

export async function verifyPassword(password, stored) {
  const [alg, iter, salt, hash] = String(stored).split('$');
  if (alg !== 'pbkdf2') return false;
  const calc = await pbkdf2(password, fromB64url(salt), Number(iter));
  const expected = fromB64url(hash);
  if (calc.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < calc.length; i++) diff |= calc[i] ^ expected[i];
  return diff === 0;
}

// Password temporanea leggibile (niente caratteri ambigui)
export function tempPassword() {
  const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const r = crypto.getRandomValues(new Uint8Array(12));
  let out = '';
  for (let i = 0; i < 12; i++) out += chars[r[i] % chars.length];
  return out.slice(0, 4) + '-' + out.slice(4, 8) + '-' + out.slice(8);
}

export function checkPasswordStrength(pw) {
  if (typeof pw !== 'string' || pw.length < 10) throw bad('La password deve avere almeno 10 caratteri');
  if (pw.length > 200) throw bad('Password troppo lunga');
  if (!/[A-Za-z]/.test(pw) || !/[0-9]/.test(pw)) throw bad('La password deve contenere lettere e numeri');
}

// ---------- validazione ----------
export function str(v, field, { required = true, max = 500 } = {}) {
  if (v === undefined || v === null || String(v).trim() === '') {
    if (required) throw bad(`Campo obbligatorio: ${field}`);
    return null;
  }
  const s = String(v).trim();
  if (s.length > max) throw bad(`${field}: massimo ${max} caratteri`);
  return s;
}

export function oneOf(v, field, values) {
  if (!values.includes(v)) throw bad(`${field} non valido`);
  return v;
}

export function isoDate(v, field = 'Data') {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) throw bad(`${field} non valida`);
  const d = new Date(v + 'T00:00:00Z');
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v) throw bad(`${field} non valida`);
  return v;
}

// Importo: accetta numero di centesimi (intero) dal client.
export function cents(v, field = 'Importo', { allowZero = false, allowNegative = false } = {}) {
  const n = Number(v);
  if (!Number.isInteger(n)) throw bad(`${field} non valido`);
  if (!allowNegative && n < 0) throw bad(`${field} non può essere negativo`);
  if (!allowZero && n === 0) throw bad(`${field} deve essere maggiore di zero`);
  if (Math.abs(n) > 100_000_000_00) throw bad(`${field} troppo grande`);
  return n;
}

export function intId(v, field = 'id', { required = true } = {}) {
  if (v === undefined || v === null || v === '') {
    if (required) throw bad(`Campo obbligatorio: ${field}`);
    return null;
  }
  const n = Number(v);
  if (!Number.isInteger(n) || n <= 0) throw bad(`${field} non valido`);
  return n;
}

export function emailAddr(v) {
  const s = str(v, 'Email', { max: 200 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw bad('Email non valida');
  return s;
}

// "oggi" secondo l'ora italiana (il server lavora in UTC: tra le 22 e mezzanotte sarebbe ancora ieri)
const ROME_DATE = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome', year: 'numeric', month: '2-digit', day: '2-digit' });
export const todayISO = () => ROME_DATE.format(new Date());
export const currentYear = () => Number(todayISO().slice(0, 4));

// campi liberi di un elemento (scheda, auto, fornitura, documento…): [{ label, value }] → JSON o null
export function readFields(v) {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch { throw bad('Campi non validi'); } } // come restituito dalla lettura
  if (!Array.isArray(v)) throw bad('Campi non validi');
  if (v.length > 30) throw bad('Al massimo 30 campi');
  const list = v.map((f) => ({ label: str(f?.label, 'Etichetta del campo', { required: false, max: 40 }) || '', value: str(f?.value, 'Valore del campo', { required: false, max: 300 }) || '' }))
    .filter((f) => f.label || f.value);
  return list.length ? JSON.stringify(list) : null;
}
