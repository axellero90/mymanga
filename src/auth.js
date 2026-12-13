// MyManga — accesso: un solo utente (il proprietario), creato al primo avvio. Sessioni con cookie.
import { HttpError, bad, forbidden, json, readJson, randomToken, sha256, hashPassword, verifyPassword, checkPasswordStrength, str, emailAddr, pbkdf2Iterations, hashIterations } from './lib.js';
import { seedCatalog } from './seed.js';

const COOKIE = 'mm_sess';
const SESSION_DAYS = 90;
const dummyHash = (iter) => `pbkdf2$${iter}$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA`;

export async function audit(ctx, action, details = null, email = null) {
  await ctx.db.prepare('INSERT INTO audit_log (user_email, action, details, ip) VALUES (?,?,?,?)')
    .bind(email ?? ctx.user?.email ?? null, action, details == null ? null : JSON.stringify(details), ctx.ip).run();
}

function readCookie(req, name) {
  for (const part of (req.headers.get('cookie') || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

export function sessionCookie(ctx, token, maxAge) {
  const secure = ctx.url.protocol === 'https:' ? '; Secure' : '';
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${secure}`;
}

export async function loadUser(ctx) {
  const token = readCookie(ctx.req, COOKIE);
  if (!token || token.length > 100) return null;
  return ctx.db.prepare(`SELECT u.id, u.first_name, u.email, s.id AS sid FROM sessions s JOIN users u ON u.id = s.user_id
    WHERE s.id = ? AND s.expires_at > datetime('now')`).bind(await sha256(token)).first();
}

const publicUser = (u) => ({ first_name: u.first_name, email: u.email });

async function createSession(ctx, userId) {
  const token = randomToken();
  await ctx.db.prepare(`INSERT INTO sessions (id, user_id, expires_at, user_agent) VALUES (?, ?, datetime('now', '+${SESSION_DAYS} days'), ?)`)
    .bind(await sha256(token), userId, (ctx.req.headers.get('user-agent') || '').slice(0, 200)).run();
  return token;
}

export async function setupStatus(ctx) {
  return json({ needsSetup: (await ctx.db.prepare('SELECT COUNT(*) AS n FROM users').first('n')) === 0 });
}

// Primo avvio: crea l'unico accesso e, se la libreria è vuota, carica il catalogo di partenza.
export async function setup(ctx) {
  if ((await ctx.db.prepare('SELECT COUNT(*) AS n FROM users').first('n')) > 0) throw forbidden('Configurazione già eseguita');
  const b = await readJson(ctx.req);
  const first = str(b.first_name, 'Nome', { max: 40 });
  const email = emailAddr(b.email);
  checkPasswordStrength(b.password);
  const r = await ctx.db.prepare('INSERT INTO users (first_name, email, password_hash) VALUES (?,?,?)')
    .bind(first, email, await hashPassword(b.password, pbkdf2Iterations(ctx.env))).run();
  ctx.user = { id: r.meta.last_row_id, first_name: first, email };
  if (ctx.env?.SEED_CATALOG !== '0') await seedCatalog(ctx.db);
  await audit(ctx, 'configurazione_iniziale');
  const token = await createSession(ctx, ctx.user.id);
  return json({ user: publicUser(ctx.user) }, 200, { 'set-cookie': sessionCookie(ctx, token, SESSION_DAYS * 86400) });
}

export async function login(ctx) {
  const b = await readJson(ctx.req);
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const password = String(b.password || '');
  if (!email || !password) throw bad('Inserisci email e password');
  const recent = await ctx.db.prepare(`SELECT SUM(CASE WHEN user_email = ? THEN 1 ELSE 0 END) AS by_email, SUM(CASE WHEN ip = ? THEN 1 ELSE 0 END) AS by_ip
    FROM audit_log WHERE action = 'login_fallito' AND at > datetime('now', '-15 minutes')`).bind(email, ctx.ip).first();
  if ((recent?.by_email || 0) >= 5 || (recent?.by_ip || 0) >= 20) throw new HttpError(429, 'Troppi tentativi falliti. Riprova tra 15 minuti.');
  const user = await ctx.db.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
  const iter = pbkdf2Iterations(ctx.env);
  const ok = await verifyPassword(password, user ? user.password_hash : dummyHash(iter));
  if (!user || !ok) {
    await audit(ctx, 'login_fallito', null, email);
    throw new HttpError(401, 'Email o password non corretti');
  }
  if (hashIterations(user.password_hash) !== iter) {
    ctx.waitUntil(hashPassword(password, iter).then((h) => ctx.db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(h, user.id).run()));
  }
  await ctx.db.prepare("DELETE FROM sessions WHERE expires_at < datetime('now')").run();
  ctx.user = user;
  const token = await createSession(ctx, user.id);
  await audit(ctx, 'login_riuscito');
  return json({ user: publicUser(user) }, 200, { 'set-cookie': sessionCookie(ctx, token, SESSION_DAYS * 86400) });
}

export async function logout(ctx) {
  if (ctx.user) await ctx.db.prepare('DELETE FROM sessions WHERE id = ?').bind(ctx.user.sid).run();
  return json({ ok: true }, 200, { 'set-cookie': sessionCookie(ctx, '', 0) });
}

export async function me(ctx) {
  return json({ user: ctx.user ? publicUser(ctx.user) : null });
}

export async function changePassword(ctx) {
  const b = await readJson(ctx.req);
  const row = await ctx.db.prepare('SELECT password_hash FROM users WHERE id = ?').bind(ctx.user.id).first();
  if (!(await verifyPassword(String(b.current || ''), row.password_hash))) throw bad('La password attuale non è corretta');
  checkPasswordStrength(b.new);
  if (b.new === b.current) throw bad('La nuova password deve essere diversa da quella attuale');
  await ctx.db.batch([
    ctx.db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").bind(await hashPassword(b.new, pbkdf2Iterations(ctx.env)), ctx.user.id),
    ctx.db.prepare('DELETE FROM sessions WHERE user_id = ? AND id <> ?').bind(ctx.user.id, ctx.user.sid),
  ]);
  await audit(ctx, 'password_cambiata');
  return json({ ok: true });
}
