// Applica al database D1 le migrazioni non ancora eseguite, una sola volta per istanza del Worker.
// Usa la stessa tabella "d1_migrations" di wrangler, quindi è compatibile anche con
// "wrangler d1 migrations apply" se un giorno lo si vuole usare a mano.
import migrations from './migrations.generated.js';

let ready = null; // promessa condivisa: le richieste in arrivo aspettano la fine delle migrazioni

// divide un file SQL in istruzioni (le migrazioni non contengono ";" dentro le stringhe)
export function splitSql(sql) {
  return sql
    .split('\n')
    .filter((line) => !line.trim().startsWith('--'))
    .join('\n')
    .split(/;\s*(?:\n|$)/)
    .map((s) => s.trim())
    .filter(Boolean);
}

async function run(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS d1_migrations (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, applied_at TEXT DEFAULT CURRENT_TIMESTAMP)').run();
  const { results } = await db.prepare('SELECT name FROM d1_migrations').all();
  const done = new Set(results.map((r) => r.name));
  for (const m of migrations) {
    if (done.has(m.name)) continue;
    const stmts = splitSql(m.sql).map((s) => db.prepare(s));
    stmts.push(db.prepare('INSERT INTO d1_migrations (name) VALUES (?)').bind(m.name));
    try {
      await db.batch(stmts); // tutto o niente
      console.log('Migrazione applicata:', m.name);
    } catch (e) {
      // un'altra istanza potrebbe averla appena applicata
      const again = await db.prepare('SELECT 1 FROM d1_migrations WHERE name = ?').bind(m.name).first();
      if (!again) throw new Error(`Migrazione ${m.name} non riuscita: ${e.message}`);
    }
  }
}

export function ensureMigrated(db) {
  if (!ready) ready = run(db).catch((e) => { ready = null; throw e; });
  return ready;
}
