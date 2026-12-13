// MyManga — server di sviluppo locale SENZA dipendenze: esegue lo stesso Worker di produzione
// simulando D1 con SQLite di Node.
// Uso:  node dev/server.mjs        → http://localhost:8787
// Richiede Node 22.5 o superiore.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
execFileSync(process.execPath, [path.join(root, 'scripts', 'build-migrations.mjs')], { stdio: 'inherit' });
const { default: worker } = await import('../src/worker.js');

const dataDir = process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(root, '.data');
fs.mkdirSync(dataDir, { recursive: true });
const PORT = Number(process.env.PORT || 8787);

// ---------- D1 simulato ----------
const sqlite = new DatabaseSync(path.join(dataDir, 'mymanga.sqlite'));
sqlite.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
// le migrazioni le applica il Worker stesso al primo avvio (src/migrate.js), come online

const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
class Stmt {
  constructor(sql, args = []) { this.sql = sql; this.args = args; }
  bind(...args) { return new Stmt(this.sql, args.map(norm)); }
  _exec() {
    const st = sqlite.prepare(this.sql);
    if (/^\s*(SELECT|WITH|PRAGMA)/i.test(this.sql) || /RETURNING/i.test(this.sql)) {
      return { results: st.all(...this.args).map((r) => ({ ...r })), meta: { changes: 0, last_row_id: 0 } };
    }
    const r = st.run(...this.args);
    return { results: [], meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
  }
  async first(col) {
    const row = sqlite.prepare(this.sql).get(...this.args);
    if (!row) return null;
    return col ? row[col] : { ...row };
  }
  async all() { return { success: true, ...this._exec() }; }
  async run() { return { success: true, ...this._exec() }; }
}
const DB = {
  prepare: (sql) => new Stmt(sql),
  async batch(stmts) {
    sqlite.exec('BEGIN');
    try {
      const out = stmts.map((s) => ({ success: true, ...s._exec() }));
      sqlite.exec('COMMIT');
      return out;
    } catch (e) {
      sqlite.exec('ROLLBACK');
      throw e;
    }
  },
};

// ---------- file statici (come Workers Assets) ----------
const publicDir = path.join(root, 'public');
const MIME = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };
const ASSETS = {
  async fetch(req) {
    const u = new URL(req.url);
    let p = path.normalize(path.join(publicDir, decodeURIComponent(u.pathname)));
    if (!p.startsWith(publicDir)) return new Response('Not found', { status: 404 });
    if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
    if (!fs.existsSync(p)) p = path.join(publicDir, 'index.html'); // come not_found_handling = "single-page-application"
    return new Response(fs.readFileSync(p), { headers: { 'content-type': MIME[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-cache' } });
  },
};

const env = { DB, ASSETS, PBKDF2_ITERATIONS: process.env.PBKDF2_ITERATIONS, SEED_CATALOG: process.env.SEED_CATALOG, GOOGLE_BOOKS_KEY: process.env.GOOGLE_BOOKS_KEY, FETCH: process.env.MOCK_NET === '1' ? (await import('../test/mock-net.mjs')).mockFetch : undefined };
const exec = { waitUntil: (p) => Promise.resolve(p).catch((e) => console.error(e)) };

http
  .createServer(async (nreq, nres) => {
    try {
      const chunks = [];
      for await (const c of nreq) chunks.push(c);
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const headers = new Headers();
      for (const [k, v] of Object.entries(nreq.headers)) headers.set(k, Array.isArray(v) ? v.join(', ') : v);
      headers.set('cf-connecting-ip', nreq.socket.remoteAddress || '');
      const req = new Request(`http://${nreq.headers.host}${nreq.url}`, {
        method: nreq.method,
        headers,
        body: ['GET', 'HEAD'].includes(nreq.method) ? undefined : body,
      });
      const res = await worker.fetch(req, env, exec);
      nres.writeHead(res.status, Object.fromEntries(res.headers));
      nres.end(Buffer.from(await res.arrayBuffer()));
    } catch (e) {
      console.error(e);
      nres.writeHead(500).end('Errore');
    }
  })
  .listen(PORT, () => console.log(`MyManga in esecuzione su http://localhost:${PORT}`));
