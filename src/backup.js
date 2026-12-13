// MyManga — backup e ripristino della libreria.
// Il formato è lo stesso della prima versione (quella provata dentro Claude): serie, edizioni, copie e copertine.
import { bad, json, readJson } from './lib.js';
import { audit } from './auth.js';
import { cleanDoc, checkId } from './library.js';
import { parseDataUrl } from './covers.js';

const parse = (r) => { try { return { ...JSON.parse(r.data), id: r.id }; } catch { return { id: r.id }; } };

export async function backupDownload(ctx) {
  const q = async (sql) => (await ctx.db.prepare(sql).all()).results;
  const created = new Date().toISOString();
  const data = {
    app: 'MyManga', versione: 1, creato: created,
    opere: (await q('SELECT id, data FROM opere')).map(parse),
    edizioni: (await q('SELECT id, data FROM edizioni')).map(parse),
    copie: (await q('SELECT id, data FROM copie')).map(parse),
    cover: (await q('SELECT id, ed, n, mime, b64 FROM covers')).map((c) => ({ id: c.id, ed: c.ed, n: c.n, foto: `data:${c.mime};base64,${c.b64}` })),
  };
  await audit(ctx, 'backup_scaricato');
  return new Response(JSON.stringify(data), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'content-disposition': `attachment; filename="MyManga-backup-${created.slice(0, 10)}.json"`, 'cache-control': 'no-store' },
  });
}

// Ripristino: sostituisce TUTTA la libreria con quella del file (l'accesso resta lo stesso)
export async function backupRestore(ctx) {
  const b = await readJson(ctx.req);
  if (b.confirm !== 'RIPRISTINA') throw bad('Per confermare scrivi RIPRISTINA');
  const d = b.data;
  if (d?.app !== 'MyManga' || !Array.isArray(d.opere) || !Array.isArray(d.edizioni) || !Array.isArray(d.copie)) throw bad('Il file non è un backup di MyManga');
  const db = ctx.db;
  const stmts = ['copie', 'covers', 'edizioni', 'opere'].map((t) => db.prepare(`DELETE FROM ${t}`));
  const add = (sql, list) => { for (let i = 0; i < list.length; i += 300) stmts.push(db.prepare(sql).bind(JSON.stringify(list.slice(i, i + 300)))); };
  const docs = (col, arr, link) => arr.filter((x) => x && typeof x.id === 'string').map((x) => {
    checkId(x.id);
    const { d: doc, text } = cleanDoc(col, x);
    return link ? { id: x.id, l: doc[link], data: text } : { id: x.id, data: text };
  });
  add("INSERT INTO opere (id, data) SELECT json_extract(value,'$.id'), json_extract(value,'$.data') FROM json_each(?)", docs('opere', d.opere));
  add("INSERT INTO edizioni (id, opera, data) SELECT json_extract(value,'$.id'), json_extract(value,'$.l'), json_extract(value,'$.data') FROM json_each(?)", docs('edizioni', d.edizioni, 'opera'));
  add("INSERT INTO copie (id, ed, data) SELECT json_extract(value,'$.id'), json_extract(value,'$.l'), json_extract(value,'$.data') FROM json_each(?)", docs('copie', d.copie, 'ed'));
  const covers = [];
  for (const c of Array.isArray(d.cover) ? d.cover : []) {
    if (!c || typeof c.id !== 'string') continue;
    checkId(c.id);
    const { mime, b64 } = parseDataUrl(c.foto);
    covers.push({ id: c.id, ed: String(c.ed), n: Number(c.n), mime, b64 });
  }
  // le copertine sono grandi: poche per volta
  for (let i = 0; i < covers.length; i += 20) {
    stmts.push(db.prepare("INSERT INTO covers (id, ed, n, mime, b64, source) SELECT json_extract(value,'$.id'), json_extract(value,'$.ed'), json_extract(value,'$.n'), json_extract(value,'$.mime'), json_extract(value,'$.b64'), 'backup' FROM json_each(?)")
      .bind(JSON.stringify(covers.slice(i, i + 20))));
  }
  await db.batch(stmts);
  await audit(ctx, 'backup_ripristinato', { opere: d.opere.length, edizioni: d.edizioni.length, copie: d.copie.length, copertine: covers.length });
  return json({ ok: true });
}
