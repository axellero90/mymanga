// MyManga — libreria: serie (opere), edizioni, copie. Ogni elemento è un documento JSON con un id testuale.
import { bad, notFound, json, readJson } from './lib.js';

export const COLS = { opere: null, edizioni: 'opera', copie: 'ed' }; // tabella → colonna di collegamento
export const SYNC_KEYS = ['capvol', 'capUltimo', 'capFonte', 'capAgg', 'mu', 'wikiPag', 'mpCap', 'mpStato'];
export const ID_RE = /^[A-Za-z0-9_.~:@+-]{1,120}$/;

export function checkId(id, what = 'Identificativo') {
  if (typeof id !== 'string' || !ID_RE.test(id)) throw bad(`${what} non valido`);
  return id;
}

function checkCol(col) {
  if (!Object.hasOwn(COLS, col)) throw notFound('Elenco sconosciuto');
  return col;
}

const rows = async (db, sql) => (await db.prepare(sql).all()).results;
const parse = (r) => { try { return { ...JSON.parse(r.data), id: r.id }; } catch { return { id: r.id }; } };

// Tutta la libreria in una sola risposta (per 200–2000 volumi resta piccola: le copertine sono a parte)
export async function all(ctx) {
  const [opere, edizioni, copie, covers] = await Promise.all([
    rows(ctx.db, 'SELECT id, data FROM opere'),
    rows(ctx.db, 'SELECT id, data FROM edizioni'),
    rows(ctx.db, 'SELECT id, data FROM copie'),
    rows(ctx.db, 'SELECT id, ed, n, source, updated_at FROM covers'),
  ]);
  return json({ opere: opere.map(parse), edizioni: edizioni.map(parse), copie: copie.map(parse), covers });
}

// Validazione leggera del documento: oggetto JSON piccolo, con i campi di collegamento giusti
export function cleanDoc(col, body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw bad('Dati non validi');
  const d = { ...body };
  delete d.id;
  const text = JSON.stringify(d);
  if (text.length > 64_000) throw bad('Dati troppo grandi');
  if (col === 'opere') {
    if (typeof d.nome !== 'string' || !d.nome.trim()) throw bad('Serve il titolo della serie');
  }
  if (col === 'edizioni') {
    checkId(d.opera, 'Serie');
    if (typeof d.nome !== 'string' || !d.nome.trim()) throw bad("Serve il nome dell'edizione");
    if (!['regolare', 'edicola', 'speciale', 'mondo', 'variant'].includes(d.tipo)) throw bad('Tipo di edizione non valido');
  }
  if (col === 'copie') {
    checkId(d.ed, 'Edizione');
    if (!Number.isInteger(d.n) || d.n < 1 || d.n > 5000) throw bad('Numero del volume non valido');
    if (typeof d.v !== 'string' || !d.v.trim() || d.v.length > 60) throw bad('Versione non valida');
    delete d.foto; // le immagini stanno nella tabella delle copertine
  }
  return { d, text: JSON.stringify(d) };
}

export async function putDoc(ctx) {
  const col = checkCol(ctx.params.col);
  const id = checkId(ctx.params.id);
  let { d, text } = cleanDoc(col, await readJson(ctx.req));
  if (col === 'opere') {
    // i dati scritti dall'aggiornamento della lettura restano anche se l'app manda una scheda vecchia
    const old = await ctx.db.prepare('SELECT data FROM opere WHERE id = ?').bind(id).first('data');
    if (old) { const o = JSON.parse(old); let add = false; for (const k of SYNC_KEYS) if (!(k in d) && k in o) { d[k] = o[k]; add = true; } if (add) text = JSON.stringify(d); }
  }
  const link = COLS[col];
  if (link) {
    await ctx.db.prepare(`INSERT INTO ${col} (id, ${link}, data, updated_at) VALUES (?,?,?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET ${link} = excluded.${link}, data = excluded.data, updated_at = excluded.updated_at`).bind(id, d[link], text).run();
  } else {
    await ctx.db.prepare(`INSERT INTO ${col} (id, data, updated_at) VALUES (?,?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`).bind(id, text).run();
  }
  return json({ ok: true });
}

export async function deleteDoc(ctx) {
  const col = checkCol(ctx.params.col);
  const id = checkId(ctx.params.id);
  const db = ctx.db;
  const stmts = [db.prepare(`DELETE FROM ${col} WHERE id = ?`).bind(id)];
  // eliminando un'edizione o una serie spariscono anche copie e copertine collegate
  if (col === 'edizioni') {
    stmts.push(db.prepare('DELETE FROM copie WHERE ed = ?').bind(id), db.prepare('DELETE FROM covers WHERE ed = ?').bind(id));
  }
  if (col === 'opere') {
    stmts.unshift(
      db.prepare('DELETE FROM copie WHERE ed IN (SELECT id FROM edizioni WHERE opera = ?)').bind(id),
      db.prepare('DELETE FROM covers WHERE ed IN (SELECT id FROM edizioni WHERE opera = ?)').bind(id),
      db.prepare('DELETE FROM edizioni WHERE opera = ?').bind(id),
    );
  }
  await db.batch(stmts);
  return json({ ok: true });
}
