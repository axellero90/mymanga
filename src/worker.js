// MyManga — Cloudflare Worker: API + pagine statiche. Database D1 (binding DB).
import { HttpError, json } from './lib.js';
import * as auth from './auth.js';
import * as lib from './library.js';
import * as cov from './covers.js';
import { getHd } from './starcomics.js';
import * as bk from './backup.js';
import * as ac from './animeclick.js';
import * as rd from './reading.js';
import { ensureMigrated } from './migrate.js';

// [metodo, percorso, gestore, pubblico?]
const routes = [
  ['GET', '/api/setup-status', auth.setupStatus, true],
  ['POST', '/api/setup', auth.setup, true],
  ['POST', '/api/login', auth.login, true],
  ['POST', '/api/logout', auth.logout, true],
  ['GET', '/api/me', auth.me, true],
  ['POST', '/api/me/password', auth.changePassword],

  ['GET', '/api/all', lib.all],
  ['PUT', '/api/doc/:col/:id', lib.putDoc],
  ['DELETE', '/api/doc/:col/:id', lib.deleteDoc],

  ['GET', '/api/isbn/:isbn', cov.isbn],
  ['GET', '/api/search', cov.search],
  ['GET', '/api/cover/:id', cov.getCover],
  ['PUT', '/api/cover/:id', cov.putCover],
  ['DELETE', '/api/cover/:id', cov.deleteCover],
  ['POST', '/api/cover/:id/fetch', cov.fetchCover],
  ['POST', '/api/cover/:id/auto', cov.autoCover],
  ['POST', '/api/cover/:id/move', cov.moveCover],
  ['GET', '/api/ac/:opera', ac.groups],
  ['GET', '/api/ac/:opera/variants', ac.variants],
  ['GET', '/api/ac/:opera/prices', ac.prices],
  ['GET', '/api/ac/:opera/rows', ac.rowsList],
  ['POST', '/api/ac/:opera/import', ac.importSeries],
  ['GET', '/api/catalogo/cerca', ac.searchWorks],
  ['POST', '/api/catalogo/aggiungi', ac.addSeries],
  ['POST', '/api/ac/:opera/undo', ac.undoImport],
  ['GET', '/api/ac/:opera/repair', ac.repairPreview],
  ['POST', '/api/ac/:opera/repair', ac.repairApply],
  ['POST', '/api/read/:opera/sync', rd.sync],
  ['POST', '/api/cover/:id/ac', ac.cover],
  ['POST', '/api/cover/:id/hd', ac.hdCover],
  ['GET', '/api/cover/:id/hd', getHd],

  ['GET', '/api/backup', bk.backupDownload],
  ['POST', '/api/backup/restore', bk.backupRestore],
].map(([method, path, handler, isPublic]) => {
  const keys = [];
  const re = new RegExp('^' + path.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '$');
  return { method, re, keys, handler, isPublic: !!isPublic };
});

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'same-origin',
  // la fotocamera serve allo scanner dei codici a barre
  'permissions-policy': 'camera=(self), geolocation=(), microphone=()',
};
// immagini delle anteprime nella ricerca copertine (Google Books, Open Library) e nella griglia delle variant (AnimeClick); lettore di codici a barre di riserva da jsDelivr
const PAGE_CSP = "default-src 'self'; img-src 'self' data: blob: https://img2.libreriauniversitaria.it https://books.google.com https://*.googleusercontent.com https://covers.openlibrary.org https://archive.org https://*.archive.org https://images-na.ssl-images-amazon.com https://m.media-amazon.com https://www.animeclick.it https://animeclick.it; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; script-src 'self' https://cdn.jsdelivr.net; connect-src 'self'; worker-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";

function withHeaders(res, extra) {
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(extra)) if (!r.headers.has(k)) r.headers.set(k, v);
  if (r.headers.get('content-type')?.includes('text/html')) r.headers.set('content-security-policy', PAGE_CSP);
  return r;
}

async function handleApi(req, env, url, exec) {
  const ctx = {
    req, env, url, db: env.DB, params: {}, user: null, ip: req.headers.get('cf-connecting-ip') || '',
    waitUntil: (p) => (exec?.waitUntil ? exec.waitUntil(p) : p.catch?.((e) => console.error(e))),
  };
  // Protezione CSRF: le richieste che modificano dati devono arrivare dall'app stessa
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const origin = req.headers.get('origin');
    if (origin && origin !== url.origin) return json({ error: 'Origine non consentita' }, 403);
    if (req.headers.get('x-requested-with') !== 'mymanga') return json({ error: 'Richiesta non valida' }, 403);
  }
  const match = routes.find((r) => r.method === req.method && r.re.test(url.pathname));
  if (!match) return json({ error: 'Non trovato' }, 404);
  const m = url.pathname.match(match.re);
  match.keys.forEach((k, i) => (ctx.params[k] = decodeURIComponent(m[i + 1])));
  try {
    await ensureMigrated(env.DB);
    ctx.user = await auth.loadUser(ctx);
    if (!match.isPublic && !ctx.user) return json({ error: 'Sessione scaduta, accedi di nuovo', code: 'AUTH' }, 401);
    return await match.handler(ctx);
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status);
    console.error(e);
    const detail = ctx.user && e?.message ? ` — ${String(e.message).replace(/\s+/g, ' ').slice(0, 200)}` : '';
    return json({ error: `Errore interno${detail}. Riprova tra poco.` }, 500);
  }
}

export default {
  async fetch(req, env, exec) {
    const url = new URL(req.url);
    const res = url.pathname.startsWith('/api/') ? await handleApi(req, env, url, exec) : await env.ASSETS.fetch(req);
    const extra = { ...SECURITY_HEADERS };
    if (url.protocol === 'https:') extra['strict-transport-security'] = 'max-age=31536000';
    return withHeaders(res, extra);
  },
};
