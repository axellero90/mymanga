// Genera src/migrations.generated.js con il testo delle migrazioni in migrations/*.sql.
// Il Worker le applica da solo al primo avvio di ogni nuova versione (vedi src/migrate.js),
// così la pubblicazione da GitHub non richiede comandi sul database.
// Uso: node scripts/build-migrations.mjs   (eseguito anche da "npm test" e da Cloudflare in fase di build)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'migrations');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
const list = files.map((name) => ({ name, sql: fs.readFileSync(path.join(dir, name), 'utf8') }));
const out = `// FILE GENERATO da scripts/build-migrations.mjs — non modificare a mano.\nexport default ${JSON.stringify(list, null, 1)};\n`;
const target = path.join(root, 'src', 'migrations.generated.js');
const prev = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
if (prev !== out) {
  fs.writeFileSync(target, out);
  console.log(`Migrazioni aggiornate (${files.length} file) → src/migrations.generated.js`);
}
