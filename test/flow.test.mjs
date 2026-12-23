// Test end-to-end delle API: avvia il server locale su un database vuoto (con rete finta) e prova i flussi principali.
// Uso: npm test
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import assert from 'node:assert/strict';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mm-test-'));
const PORT = 8900 + Math.floor(Math.random() * 90);
const BASE = `http://localhost:${PORT}`;
const srv = spawn(process.execPath, ['dev/server.mjs'], { env: { ...process.env, PORT, DATA_DIR: dir, MOCK_NET: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
let srvErr = '';
srv.stderr.on('data', (d) => (srvErr += d));
await new Promise((r) => srv.stdout.on('data', (d) => String(d).includes('in esecuzione') && r()));

function client() {
  let cookie = '';
  return async function call(method, url, body, extraHeaders = {}) {
    const headers = { 'x-requested-with': 'mymanga', cookie, ...extraHeaders };
    let payload;
    if (body !== undefined) { headers['content-type'] = 'application/json'; payload = JSON.stringify(body); }
    const res = await fetch(BASE + url, { method, headers, body: payload });
    const sc = res.headers.get('set-cookie');
    if (sc) cookie = sc.split(';')[0];
    const ct = res.headers.get('content-type') || '';
    const data = ct.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer());
    return { status: res.status, data, headers: res.headers };
  };
}

let passed = 0;
async function step(name, fn) {
  try { await fn(); passed++; console.log('  ✓ ' + name); }
  catch (e) { console.error('  ✗ ' + name + '\n    ' + e.stack); console.error(srvErr.slice(-1500)); srv.kill(); process.exit(1); }
}
const me = client(), anon = client(), other = client();
const ok = (r) => { assert.ok(r.status < 300, `${r.status} ${JSON.stringify(r.data)}`); return r.data; };
const all = async () => ok(await me('GET', '/api/all'));
const calls = () => JSON.parse(fs.readFileSync(path.join(dir, 'calls.json'), 'utf8'));
const JPG = 'data:image/jpeg;base64,' + Buffer.from(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])).toString('base64');

console.log('MyManga — test dei flussi');

await step('primo avvio: crea l\'accesso una sola volta e carica il catalogo di partenza', async () => {
  assert.equal((await anon('GET', '/api/setup-status')).data.needsSetup, true);
  ok(await me('POST', '/api/setup', { first_name: 'Axel', email: 'axel@test.it', password: 'Password123' }));
  assert.equal((await other('POST', '/api/setup', { first_name: 'X', email: 'x@y.it', password: 'Password123' })).status, 403);
  const d = await all();
  assert.equal(d.opere.length, 4);
  assert.ok(d.edizioni.find((e) => e.id === 'op-blu' && e.usciti === 114 && e.extra.length === 2));
  assert.equal(d.copie.filter((c) => c.ed === 'op-mondo' && c.own).length, 6);
});

await step('senza accesso o da altri siti le richieste vengono bloccate', async () => {
  assert.equal((await anon('GET', '/api/all')).status, 401);
  assert.equal((await anon('GET', '/api/cover/op-blu_1')).status, 401);
  assert.equal((await me('PUT', '/api/doc/copie/x_1_regolare', { ed: 'x', n: 1, v: 'Regolare' }, { 'x-requested-with': '' })).status, 403);
  assert.equal((await me('PUT', '/api/doc/copie/x_1_regolare', { ed: 'x', n: 1, v: 'Regolare' }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await me('PUT', '/api/doc/utenti/x', { a: 1 })).status, 404);
  assert.equal((await me('PUT', '/api/doc/copie/..%2Fx', { ed: 'x', n: 1, v: 'R' })).status, 400);
});

await step('login: password sbagliata rifiutata, giusta accettata', async () => {
  assert.equal((await other('POST', '/api/login', { email: 'axel@test.it', password: 'Sbagliata123' })).status, 401);
  ok(await other('POST', '/api/login', { email: 'axel@test.it', password: 'Password123' }));
  assert.equal((await other('GET', '/api/me')).data.user.first_name, 'Axel');
  ok(await other('POST', '/api/logout'));
  assert.equal((await other('GET', '/api/all')).status, 401);
});

await step('copie: segnare, modificare e togliere un volume', async () => {
  ok(await me('PUT', '/api/doc/copie/op-blu_12_regolare', { ed: 'op-blu', opera: 'one-piece', n: 12, v: 'Regolare', own: true, prezzo: 5.9, data: '2026-12-13', foto: 'ignorata' }));
  let c = (await all()).copie.find((x) => x.id === 'op-blu_12_regolare');
  assert.equal(c.prezzo, 5.9);
  assert.equal(c.foto, undefined);
  ok(await me('PUT', '/api/doc/copie/op-blu_12_regolare', { ...c, letto: true }));
  assert.equal((await all()).copie.find((x) => x.id === 'op-blu_12_regolare').letto, true);
  assert.equal((await me('PUT', '/api/doc/copie/z_1_r', { ed: 'z', n: 0, v: 'R' })).status, 400);
  ok(await me('DELETE', '/api/doc/copie/op-blu_12_regolare'));
  assert.ok(!(await all()).copie.find((x) => x.id === 'op-blu_12_regolare'));
});

await step('serie ed edizioni: crea, modifica; eliminando la serie spariscono edizioni, copie e copertine', async () => {
  ok(await me('PUT', '/api/doc/opere/berserk-abc', { nome: 'Berserk', autore: 'Kentaro Miura' }));
  ok(await me('PUT', '/api/doc/edizioni/berserk-ed', { opera: 'berserk-abc', nome: 'Ultimate', tipo: 'regolare', usciti: 42 }));
  assert.equal((await me('PUT', '/api/doc/edizioni/bad', { opera: 'berserk-abc', nome: 'X', tipo: 'boh' })).status, 400);
  ok(await me('PUT', '/api/doc/copie/berserk-ed_1_regolare', { ed: 'berserk-ed', n: 1, v: 'Regolare', own: true }));
  ok(await me('PUT', '/api/cover/berserk-ed_1', { data: JPG }));
  ok(await me('DELETE', '/api/doc/opere/berserk-abc'));
  const d = await all();
  assert.ok(!d.opere.find((x) => x.id === 'berserk-abc'));
  assert.ok(!d.edizioni.find((x) => x.id === 'berserk-ed'));
  assert.ok(!d.copie.find((x) => x.ed === 'berserk-ed'));
  assert.ok(!d.covers.find((x) => x.ed === 'berserk-ed'));
});

await step('copertine: foto caricata, letta come immagine, sostituita e tolta', async () => {
  const r = ok(await me('PUT', '/api/cover/op-blu_3', { data: JPG }));
  assert.equal(r.cover.id, 'op-blu_3');
  const img = await me('GET', '/api/cover/op-blu_3');
  assert.equal(img.headers.get('content-type'), 'image/jpeg');
  assert.equal(img.data[0], 0xff);
  assert.equal((await me('PUT', '/api/cover/op-blu_3', { data: 'data:text/html;base64,PGI+' })).status, 400);
  assert.equal((await me('PUT', '/api/cover/senza-numero', { data: JPG })).status, 400);
  ok(await me('DELETE', '/api/cover/op-blu_3'));
  assert.equal((await me('GET', '/api/cover/op-blu_3')).status, 404);
});

await step('codice a barre: dati del libro da Open Library e Google Books, codice da edicola riconosciuto', async () => {
  const i = ok(await me('GET', '/api/isbn/978-88-226-0001-1'));
  assert.equal(i.found, true);
  assert.equal(i.publisher, 'Star Comics');
  assert.match(i.title, /One piece/);
  assert.ok(i.covers[0].startsWith('https://img2.libreriauniversitaria.it/') && i.covers.some((u) => u.startsWith('https://covers.openlibrary.org/b/id/')));
  assert.ok(i.covers.some((u) => u.startsWith('https://books.google.com/') && !u.includes('edge=curl')));
  const p = ok(await me('GET', '/api/isbn/9771234567003'));
  assert.equal(p.found, false);
  assert.equal(p.periodical, true);
  assert.equal((await me('GET', '/api/isbn/123')).status, 400);
});

await step('cerca copertina: dall\'ISBN (seguendo il reindirizzamento consentito) e dalla ricerca', async () => {
  const r = ok(await me('POST', '/api/cover/op-blu_12/fetch', { isbn: '9788822600011' }));
  assert.equal(r.cover.source, 'covers.openlibrary.org');
  assert.ok(calls().some((u) => u.endsWith('/b/id/123-L.jpg')), 'prova prima la copertina grande');
  // ingrandendo: copertina ufficiale Star Comics, senza toccare quella della griglia
  const hd = ok(await me('POST', '/api/cover/op-blu_12/hd', {}));
  assert.equal(hd.cover, null);
  assert.ok(hd.hd, 'trovata in alta definizione');
  assert.ok(calls().some((u) => u.endsWith('/fumetto/young-97-one-piece-12')));
  const im = await me('GET', '/api/cover/op-blu_12/hd');
  assert.equal(im.status, 200); assert.equal(im.data.length, 20000);
  assert.match(im.headers.get('cache-control'), /immutable/);
  assert.equal((await anon('GET', '/api/cover/op-blu_12/hd')).status, 401);
  assert.equal((await me('GET', '/api/cover/op-blu_99/hd')).status, 404);
  const n0 = calls().length;
  assert.equal(ok(await me('POST', '/api/cover/op-blu_12/hd', {})).cover, null);
  assert.equal(calls().length, n0, 'già provato: non riscarica');
  const s = ok(await me('GET', '/api/search?q=Dandadan%203'));
  assert.ok(s.results.length >= 2);
  const g = s.results.find((x) => x.source === 'Google Books');
  ok(await me('POST', '/api/cover/dd-jpop_3/fetch', { url: g.thumb }));
  assert.ok((await all()).covers.find((c) => c.id === 'dd-jpop_3'));
});

await step('cerca copertina: siti non consentiti e reindirizzamenti verso altri siti vengono rifiutati', async () => {
  assert.equal((await me('POST', '/api/cover/op-blu_5/fetch', { url: 'https://evil.example/x.jpg' })).status, 400);
  assert.equal((await me('POST', '/api/cover/op-blu_5/fetch', { url: 'http://books.google.com/x' })).status, 400);
  assert.equal((await me('POST', '/api/cover/op-blu_5/fetch', { url: 'https://covers.openlibrary.org/b/id/666-M.jpg' })).status, 404);
  assert.equal((await me('POST', '/api/cover/op-blu_5/fetch', { isbn: '9780000000002' })).status, 404);
});

await step('copertine automatiche: prende solo il volume giusto (numero, edizione, editore)', async () => {
  const r = ok(await me('POST', '/api/cover/dd-jpop_3/auto', {}));
  assert.ok(r.cover, 'Dandadan 3 trovato');
  assert.ok(calls().some((u) => u.includes('id=D3')) && !calls().some((u) => u.includes('id=D30')));
  assert.equal(ok(await me('POST', '/api/cover/op-blu_7/auto', {})).cover, null, 'una New Edition non va bene per la blu');
  assert.equal(ok(await me('POST', '/api/cover/op-new_9/auto', {})).cover, null, 'nessun risultato → nessuna copertina');
  assert.equal((await me('POST', '/api/cover/nessuna_1/auto', {})).status, 404);
});

await step('AnimeClick: legge le edizioni, aggiorna i totali e prende le copertine giuste', async () => {
  const op = (await all()).opere.find((o) => o.id === 'one-piece');
  assert.match(op.animeclick, /animeclick\.it\/manga\/9556/);
  const g = ok(await me('GET', '/api/ac/one-piece')).groups;
  const by = Object.fromEntries(g.map((x) => [x.prefix, x]));
  assert.equal(by['One Piece'].max, 3);
  assert.equal(by['One Piece'].covers, 2);
  assert.equal(by['One Piece New Edition'].max, 112);
  assert.equal(by['One Piece (Gazzetta dello Sport)'].max, 2, 'le ristampe non contano nel totale');
  assert.ok(by['(volumi unici)'].titles.includes('One Piece Strong World'));
  const pr = ok(await me('GET', '/api/ac/one-piece/prices')).rows;
  assert.deepEqual(pr.find((x) => x.id === '9114'), { id: '9114', prefix: 'One Piece', n: 1, reprint: false, price: 3.9 }, 'prezzo di copertina dalla riga del volume');
  assert.ok(!pr.some((x) => x.id === '9115'), 'riga senza prezzo: niente (non prende quello della riga dopo)');
  const pages = () => calls().filter((u) => u.includes('/manga/9556')).length;
  const before = pages();
  ok(await me('GET', '/api/ac/one-piece'));
  assert.equal(pages(), before, 'la pagina non si rilegge prima di 12 ore');
  // senza collegamento dell'edizione: errore chiaro
  assert.equal((await me('POST', '/api/cover/op-new_112/ac', {})).status, 400);
  const d = await all();
  const ed = (id) => d.edizioni.find((x) => x.id === id);
  ok(await me('PUT', '/api/doc/edizioni/op-new', { ...ed('op-new'), ac: 'One Piece New Edition' }));
  assert.ok(ok(await me('POST', '/api/cover/op-new_112/ac', {})).cover, 'immagine grande assente: usa la miniatura');
  ok(await me('PUT', '/api/doc/edizioni/op-gazzetta', { ...ed('op-gazzetta'), ac: 'One Piece (Gazzetta dello Sport)' }));
  ok(await me('POST', '/api/cover/op-gazzetta_1/ac', {}));
  assert.ok(calls().some((u) => u.includes('3068173')) && !calls().some((u) => u.includes('3083917')), "preferisce l'originale alla ristampa");
  ok(await me('PUT', '/api/doc/edizioni/op-blu', { ...ed('op-blu'), ac: 'One Piece' }));
  assert.equal(ok(await me('POST', '/api/cover/op-blu_3/ac', {})).cover, null, 'senza copertina su AnimeClick → niente');
  assert.equal(ok(await me('POST', '/api/cover/op-blu_99/ac', {})).cover, null);
  assert.equal((await me('GET', '/api/ac/sakamoto-days')).status, 400, 'serie non collegata');
  ok(await me('PUT', '/api/doc/opere/sakamoto-days', { ...d.opere.find((o) => o.id === 'sakamoto-days'), animeclick: 'https://www.animeclick.it/manga/11111/sakamoto-days' }));
  assert.equal((await me('GET', '/api/ac/sakamoto-days')).status, 400, 'pagina che non risponde');
});

await step('nuova serie: la trova su AnimeClick e crea edizioni, variant e speciali', async () => {
  ok(await me('PUT', '/api/doc/opere/frieren-ab12c', { nome: 'Frieren', autore: '', note: '', animeclick: '' }));
  // un'edizione fatta a mano prima: deve diventare quella principale, non un doppione
  ok(await me('PUT', '/api/doc/edizioni/frieren-mia', { opera: 'frieren-ab12c', nome: 'J-POP', tipo: 'regolare', usciti: 2, items: [] }));
  const r = ok(await me('POST', '/api/ac/frieren-ab12c/import', {}));
  assert.equal(r.title, 'Frieren - Oltre la fine del viaggio');
  assert.deepEqual(r.related, ['Frieren - Oltre la fine del viaggio - Anthology', 'Frieren - Oltre la fine del viaggio: preludio']);
  let d = await all();
  const op = d.opere.find((o) => o.id === 'frieren-ab12c');
  assert.equal(op.animeclick, 'https://www.animeclick.it/manga/32313/sousou-no-frieren');
  assert.equal(op.autore, 'Kanehito Yamada, Tsukasa Abe');
  assert.equal(op.jp, 15);
  assert.equal(op.jpStato, 'In corso');
  assert.equal(op.orig, 'Sōsō no Frieren');
  const es = d.edizioni.filter((e) => e.opera === 'frieren-ab12c');
  const mia = es.find((e) => e.id === 'frieren-mia');
  assert.equal(mia.ac, 'Frieren - Oltre la fine del viaggio');
  assert.equal(mia.usciti, 14, 'totale dal numero più alto, ristampe escluse');
  assert.equal(mia.editore, 'J-POP');
  assert.equal(mia.stato, 'In corso');
  assert.equal(es.filter((e) => e.tipo === 'regolare').length, 1, 'nessun doppione della regolare');
  const v = es.find((e) => e.tipo === 'variant');
  assert.deepEqual(v.items.map((i) => [i.vol, i.t]), [[1, 'Variant'], [1, 'Edizione deluxe'], [3, 'Variant Popstore']]);
  const sp = es.find((e) => e.tipo === 'speciale');
  assert.deepEqual(sp.items.map((i) => i.t), ['Art Works', 'Official Fanbook', 'Anthology', 'Preludio']);
  // copertine: regolare per numero, speciale di un'opera collegata dalla pagina del volume
  assert.ok(ok(await me('POST', '/api/cover/frieren-mia_13/ac', {})).cover);
  assert.ok(ok(await me('POST', `/api/cover/${encodeURIComponent(v.id + '_1')}/ac`, {})).cover);
  // di nuovo: non cambia niente e non crea doppioni
  const r2 = ok(await me('POST', '/api/ac/frieren-ab12c/import', {}));
  assert.deepEqual([r2.created, r2.updated], [[], []]);
  d = await all();
  assert.equal(d.edizioni.filter((e) => e.opera === 'frieren-ab12c').length, es.length);
  // serie che non c'è: errore chiaro, poi col link funziona
  ok(await me('PUT', '/api/doc/opere/boh-1', { nome: 'Titolo inesistente' }));
  const no = await me('POST', '/api/ac/boh-1/import', {});
  assert.equal(no.status, 400);
  assert.match(no.data.error, /link/);
  ok(await me('POST', '/api/ac/boh-1/import', { url: 'https://www.animeclick.it/manga/32313/sousou-no-frieren/edizioni' }));
  assert.ok((await all()).edizioni.some((e) => e.opera === 'boh-1' && e.nome === 'Edizione regolare' && e.usciti === 14));
  ok(await me('DELETE', '/api/doc/opere/boh-1'));
  // le tue modifiche restano: un volume spostato in un'altra sezione o tolto non torna con un nuovo caricamento
  d = await all();
  const ed = (id) => d.edizioni.find((x) => x.id === id);
  const varE = d.edizioni.find((x) => x.opera === 'frieren-ab12c' && x.tipo === 'variant');
  const specE = d.edizioni.find((x) => x.opera === 'frieren-ab12c' && x.tipo === 'speciale');
  const moved = varE.items.find((i) => i.t === 'Variant');
  ok(await me('PUT', '/api/doc/edizioni/frieren-mie', { opera: 'frieren-ab12c', nome: 'Le mie variant', tipo: 'speciale', items: [{ ...moved, n: 1 }] }));
  ok(await me('PUT', `/api/doc/edizioni/${varE.id}`, { ...varE, items: varE.items.filter((i) => i !== moved && i.t !== 'Edizione deluxe') }));
  ok(await me('PUT', `/api/doc/edizioni/${specE.id}`, { ...specE, items: specE.items.filter((i) => i.t !== 'Art Works'), exclude: [specE.items.find((i) => i.t === 'Art Works').acId] }));
  const r3 = ok(await me('POST', '/api/ac/frieren-ab12c/import', {}));
  d = await all();
  assert.deepEqual(ed(varE.id).items.map((i) => i.t).sort(), ['Edizione deluxe', 'Variant Popstore'], 'torna solo quello tolto senza escluderlo, non quello spostato');
  assert.ok(!ed(specE.id).items.some((i) => i.t === 'Art Works'), 'escluso: non torna');
  assert.equal(ed('frieren-mie').items.length, 1);
  assert.equal(r3.undo, true);
  // annulla: le sezioni tornano com'erano prima del caricamento
  ok(await me('POST', '/api/ac/frieren-ab12c/undo', {}));
  d = await all();
  assert.deepEqual(ed(varE.id).items.map((i) => i.t), ['Variant Popstore']);
  assert.ok(!d.opere.find((o) => o.id === 'frieren-ab12c').annulla);
  assert.equal((await me('POST', '/api/ac/frieren-ab12c/undo', {})).status, 404);
  // ripara: un doppione lasciato da un vecchio caricamento (lo stesso volume in Variant e nella tua sezione)
  ok(await me('PUT', `/api/doc/edizioni/${varE.id}`, { ...ed(varE.id), items: [...ed(varE.id).items, { ...moved, n: 50 }] }));
  const plan = ok(await me('GET', '/api/ac/frieren-ab12c/repair'));
  assert.deepEqual(plan.items.map((i) => [i.ed, i.n]), [[varE.id, 50]], 'propone di togliere quello in Variant, non il tuo');
  ok(await me('POST', '/api/ac/frieren-ab12c/repair', { items: [varE.id + '_50', 'frieren-mie_1'], editions: [] }));
  d = await all();
  assert.ok(!ed(varE.id).items.some((i) => i.n === 50));
  assert.equal(ed('frieren-mie').items.length, 1, 'quello non proposto non si tocca');
  assert.ok(ed(varE.id).exclude.includes(moved.acId));
  ok(await me('DELETE', '/api/doc/opere/frieren-ab12c'));
});

await step('lettura: capitoli per volume da Wikipedia, ultimo capitolo da MangaUpdates e MANGA Plus', async () => {
  // parser: liste con "start", con "value", senza numeri, capitoli non ancora in volume
  const { parseChapterList } = await import('../src/reading.js');
  const p = parseChapterList('<table><tr><th id="vol1">1</th></tr><tr><td><ol><li>a</li><li>b</li></ol></td></tr><tr><th id="vol2">2</th></tr><tr><td><ol><li>c</li></ol><ol start="4"><li>d</li></ol></td></tr></table><ol start="5"><li>e</li><li>f</li></ol>');
  assert.deepEqual(p, { vols: { 1: [1, 2], 2: [3, 4] }, extra: 6 });
  // le note della pagina (anche centinaia) e le liste senza numeri fuori dai volumi non sono capitoli
  const refs = '<ol class="references">' + '<li>nota</li>'.repeat(300) + '</ol>';
  assert.deepEqual(parseChapterList('<table><tr><th id="vol1">1</th></tr><tr><td><ol><li>a</li><li>b</li></ol></td></tr></table><ol><li>x</li></ol>' + refs), { vols: { 1: [1, 2] }, extra: 0 });
  assert.equal(parseChapterList('<table><tr><th id="vol1">1</th></tr><tr><td><ol><li>a</li></ol></td></tr></table><ol start="2"><li>b</li><li>c</li></ol>' + refs).extra, 3);
  ok(await me('PUT', '/api/doc/opere/fr-1', { nome: 'Frieren', en: 'Frieren at the Funeral / Frieren: Beyond Journey\'s End' }));
  let r = ok(await me('POST', '/api/read/fr-1/sync', {}));
  assert.deepEqual(r.opera.capvol, { 1: [1, 7], 2: [8, 16], 3: [17, 26] });
  assert.deepEqual(r.pagine, ['List of Frieren chapters']);
  assert.equal(r.opera.capUltimo, 31, 'MangaUpdates (31) supera Wikipedia (29)');
  assert.equal(r.opera.capFonte, 'MangaUpdates');
  assert.equal(r.opera.mu.id, '222', 'la serie, non l\'anthology né il romanzo');
  assert.equal(r.opera.capData, '2026-12-01T00:00:00.000Z', 'data dell\'ultimo capitolo da MangaUpdates');
  assert.ok(r.opera.capNext == null);
  assert.ok(!r.opera.mp, 'Frieren non è su MANGA Plus');
  // il segnalibro scritto dall'app non viene toccato
  ok(await me('PUT', '/api/doc/opere/fr-1', { ...r.opera, read: { cap: 20, vol: 2 } }));
  r = ok(await me('POST', '/api/read/fr-1/sync', { mp: 'https://mangaplus.shueisha.co.jp/titles/100020' }));
  assert.equal(r.opera.capUltimo, 1170);
  assert.equal(r.opera.capFonte, 'MANGA Plus');
  assert.equal(r.opera.capData, new Date(1765000000 * 1000).toISOString(), 'data del capitolo da MANGA Plus');
  assert.equal(r.opera.capNext, '2100-01-01T00:00:00.000Z', 'prossimo capitolo da MANGA Plus');
  assert.deepEqual(r.opera.mpCap, { 1168: '1023168', 1170: '1023170' }, 'codici dei capitoli per aprirli su MANGA Plus');
  assert.deepEqual(r.opera.read, { cap: 20, vol: 2 });
  // l'app manda la scheda senza i dati della lettura: restano
  ok(await me('PUT', '/api/doc/opere/fr-1', { nome: 'Frieren', read: { cap: 21, vol: null }, mp: r.opera.mp }));
  const kept = (await all()).opere.find((o) => o.id === 'fr-1');
  assert.deepEqual(kept.capvol, { 1: [1, 7], 2: [8, 16], 3: [17, 26] });
  assert.equal(kept.capUltimo, 1170);
  assert.equal((await all()).opere.find((o) => o.id === 'fr-1').mp, 'https://mangaplus.shueisha.co.jp/titles/100020');
  // serie divisa in più pagine
  ok(await me('PUT', '/api/doc/opere/op-x', { nome: 'One Piece' }));
  r = ok(await me('POST', '/api/read/op-x/sync', {}));
  assert.deepEqual(r.opera.capvol, { 1: [1, 8], 2: [9, 17], 3: [18, 20] });
  assert.equal(r.opera.mp, 'https://mangaplus.shueisha.co.jp/titles/100020', 'trovata da sola su MANGA Plus (versione inglese)');
  assert.equal(r.opera.capUltimo, 1170);
  // tolta a mano: non la ricollega
  r = ok(await me('POST', '/api/read/op-x/sync', { mp: '' }));
  assert.equal(r.opera.mp, '');
  assert.equal(r.opera.capUltimo, 20);
  r = ok(await me('POST', '/api/read/op-x/sync', {}));
  assert.equal(r.opera.mp, '');
  // pagina scelta a mano
  ok(await me('PUT', '/api/doc/opere/zz', { nome: 'Titolo sconosciuto' }));
  r = ok(await me('POST', '/api/read/zz/sync', {}));
  assert.equal(r.volumi, 0);
  r = ok(await me('POST', '/api/read/zz/sync', { wiki: 'https://en.wikipedia.org/wiki/List_of_Frieren_chapters' }));
  assert.equal(r.volumi, 3);
  assert.equal(r.opera.wiki, 'List of Frieren chapters');
  for (const id of ['fr-1', 'op-x', 'zz']) ok(await me('DELETE', '/api/doc/opere/' + id));
});

await step('catalogo: cerca qualsiasi serie su AnimeClick e la aggiunge in un tocco', async () => {
  ok(await me('PUT', '/api/doc/opere/fr-link', { nome: 'Frieren', animeclick: 'https://www.animeclick.it/manga/32313/sousou-no-frieren' }));
  const f = ok(await me('GET', '/api/catalogo/cerca?q=frieren')).results;
  assert.equal(f[0].id, '32313');
  assert.equal(f[0].opera, 'fr-link', 'già in libreria');
  assert.ok(!f.some((r) => r.kind === 'anime'));
  assert.equal((await me('GET', '/api/catalogo/cerca?q=k')).status, 400);
  const again = ok(await me('POST', '/api/catalogo/aggiungi', { url: f[0].url, title: f[0].title }));
  assert.deepEqual([again.opera, again.existing], ['fr-link', true]);
  const k = ok(await me('GET', '/api/catalogo/cerca?q=kaiju')).results;
  assert.equal(k[0].title, 'Kaiju No. 8');
  const r = ok(await me('POST', '/api/catalogo/aggiungi', { url: k[0].url, title: k[0].title }));
  assert.equal(r.existing, false);
  const d = await all();
  const op = d.opere.find((o) => o.id === r.opera);
  assert.equal(op.nome, 'Kaiju No. 8');
  assert.equal(op.autore, 'Naoya Matsumoto');
  const es = d.edizioni.filter((e) => e.opera === r.opera);
  assert.ok(es.some((e) => e.tipo === 'regolare' && e.usciti === 3));
  assert.deepEqual(es.find((e) => e.tipo === 'variant').items.map((i) => i.vol), [1]);
  // scheda che non si riesce a caricare: errore e nessuna serie vuota rimasta
  const bad = await me('POST', '/api/catalogo/aggiungi', { url: 'https://www.animeclick.it/manga/123456/boh', title: 'Boh' });
  assert.equal(bad.status, 400);
  assert.ok(!(await all()).opere.some((o) => o.nome === 'Boh'));
  ok(await me('DELETE', '/api/doc/opere/' + r.opera));
  ok(await me('DELETE', '/api/doc/opere/fr-link'));
});

await step('variant: elenco da AnimeClick e copertina di ogni variant', async () => {
  const v = ok(await me('GET', '/api/ac/one-piece/variants')).variants;
  assert.deepEqual(v.map((x) => [x.prefix, x.n]), [['One Piece Variant', 111], ['One Piece Limited Edition', 114]]);
  // per la griglia «È una variant» dopo una scansione: titolo e miniatura (solo da animeclick.it)
  assert.ok(v.every((x) => x.t && 'price' in x && (x.img === null || /^https:\/\/(www\.)?animeclick\.it\//.test(x.img))));
  assert.ok(v.some((x) => x.img));
  const d = await all();
  ok(await me('PUT', '/api/doc/edizioni/op-var', { opera: 'one-piece', nome: 'Variant', tipo: 'variant', items: [{ n: 1, t: 'Variant', vol: 111, acId: '5111' }, { n: 2, t: 'Limited Edition', vol: 114, acId: '5114' }] }));
  const r = ok(await me('POST', '/api/cover/op-var_2/ac', {}));
  assert.ok(r.cover);
  assert.ok(calls().some((u) => u.includes('5114')));
  ok(await me('PUT', '/api/doc/copie/op-var_2_regolare', { ed: 'op-var', opera: 'one-piece', n: 2, v: 'Regolare', own: true }));
  // spostare l'elemento in un'altra edizione porta con sé la copertina
  const m = ok(await me('POST', '/api/cover/op-var_2/move', { to: 'op-spinoff_1' }));
  assert.equal(m.cover.id, 'op-spinoff_1');
  const cv = (await all()).covers;
  assert.ok(cv.find((c) => c.id === 'op-spinoff_1') && !cv.find((c) => c.id === 'op-var_2'));
  assert.equal((await me('POST', '/api/cover/op-var_2/move', { to: '../x' })).status, 400);
  assert.ok(d.edizioni.length >= 12);
});

await step('spin-off: i volumi nuovi dalla scheda AnimeClick a parte (One Piece Campus oltre il 6); alta definizione per titolo e per variant', async () => {
  ok(await me('PUT', '/api/doc/edizioni/op-spin-test', { opera: 'one-piece', nome: 'Spin-off', tipo: 'speciale', editore: 'Star Comics', lingua: 'Italiano', items: [{ n: 1, t: 'One Piece Campus 1' }, { n: 2, t: 'One Piece Campus 6' }, { n: 3, t: 'One Piece Campus', nv: 7, nt: 7 }] }));
  const e = (await all()).edizioni.find((x) => x.id === 'op-spin-test');
  const rows = ok(await me('GET', `/api/ac/one-piece/rows?refresh=1&ed=${e.id}`)).rows.filter((r) => r.own);
  assert.deepEqual(rows.map((r) => r.n), [1, 6, 7, 8]);
  assert.ok(rows.every((r) => r.own === 'One Piece Campus'));
  assert.ok(!ok(await me('GET', '/api/ac/one-piece/rows')).rows.some((r) => r.own));
  const n = e.items.find((i) => i.t === 'One Piece Campus 6').n;
  ok(await me('POST', `/api/cover/${e.id}_${n}/fetch`, { url: 'https://www.animeclick.it/immagini/manga/x/edizioni/c-6.jpg' }));
  assert.ok(ok(await me('POST', `/api/cover/${e.id}_${n}/hd`, {})).hd);
  assert.ok(calls().some((u) => u.endsWith('/fumetto/one-piece-campus-6')));
  // la copertina ufficiale minuscola non si usa
  const n1 = e.items.find((i) => i.t === 'One Piece Campus 1').n;
  ok(await me('POST', `/api/cover/${e.id}_${n1}/fetch`, { url: 'https://www.animeclick.it/immagini/manga/x/edizioni/c-1.jpg' }));
  assert.ok(!ok(await me('POST', `/api/cover/${e.id}_${n1}/hd`, {})).hd);
  assert.ok(calls().some((u) => u.endsWith('/fumetto/one-piece-campus-1')));
  assert.equal((await me('GET', `/api/cover/${e.id}_${n1}/hd`)).status, 404);
  const { pick, target } = await import('../src/starcomics.js');
  const l = ['one-piece-111-variant-cover-edition', 'one-piece-111', 'young-87-one-piece-2', 'one-piece-party-1-one-piece-party-1'];
  assert.equal(pick(l, 'one-piece', 111, ''), 'one-piece-111');
  assert.equal(pick(l, 'one-piece', 111, 'variant'), 'one-piece-111-variant-cover-edition');
  assert.equal(pick(l, 'one-piece', 11, ''), null);
  assert.equal(pick(l, 'one-piece-party', 1, ''), 'one-piece-party-1-one-piece-party-1');
  assert.deepEqual(target({ nome: 'One Piece' }, { tipo: 'speciale', lingua: 'Italiano' }, { t: 'One Piece Campus', nv: 7 }, 9), { series: ['one-piece-campus'], n: 7, kind: '' });
  assert.equal(target({ nome: 'Dandadan' }, { tipo: 'regolare', editore: 'J-POP' }, null, 1), null);
  assert.equal(target({ nome: 'One Piece' }, { tipo: 'regolare', editore: 'La Gazzetta dello Sport' }, null, 1), null);
  ok(await me('DELETE', '/api/doc/edizioni/op-spin-test'));
});

await step('Io sono One Piece: due edizioni da 3 volumi; copertina dal codice via Libreria Universitaria', async () => {
  const d = await all();
  assert.equal(d.edizioni.find((e) => e.id === 'op-iosono').usciti, 3);
  assert.equal(d.edizioni.find((e) => e.id === 'op-iosono-ink').usciti, 3);
  assert.ok(!d.edizioni.find((e) => e.id === 'op-speciali').items.some((i) => /Io sono/.test(i.t)));
  const i = ok(await me('GET', '/api/isbn/9788804792154'));
  assert.equal(i.lu, true);
  assert.equal(i.covers[0], 'https://img2.libreriauniversitaria.it/BIT/500/215/9788804792154.jpg');
  assert.equal(d.edizioni.find((e) => e.id === 'op-iosono-ink').isbns['1'], '9788804792154');
  // «Copertine» usa il codice conosciuto del volume
  const r = ok(await me('POST', '/api/cover/op-iosono-ink_1/auto', {}));
  assert.equal(r.cover.source, 'img2.libreriauniversitaria.it');
});

await step('Data Book: copertina dalla pagina del volume su AnimeClick', async () => {
  const d = await all();
  const db = d.edizioni.find((e) => e.id === 'op-databook');
  ok(await me('PUT', '/api/doc/edizioni/op-databook', { ...db, items: [{ n: 1, t: 'One Piece Blue Deep - Characters World', acId: '1996670' }] }));
  const r = ok(await me('POST', '/api/cover/op-databook_1/ac', {}));
  assert.equal(r.cover.source, 'animeclick.it');
  assert.ok(calls().some((u) => u.includes('One%20Piece%20Blue%20Deep-edizione-1996670.jpg')));
});

await step('Film: copertina di un volume speciale cercata per titolo su AnimeClick', async () => {
  ok(await me('PUT', '/api/doc/edizioni/op-film', { opera: 'one-piece', nome: 'Film', tipo: 'speciale', items: [{ n: 1, t: 'Il Film: Stampede - Anime Comics 1' }, { n: 2, t: 'Film: Red - Anime Comics 1' }] }));
  assert.ok(ok(await me('POST', '/api/cover/op-film_1/ac', {})).cover);
  assert.equal(ok(await me('POST', '/api/cover/op-film_2/ac', {})).cover, null);
});

await step('backup: scarica, ripristina (anche il formato della prima versione) e torna uguale', async () => {
  const before = await all();
  const bk = await me('GET', '/api/backup');
  assert.match(bk.headers.get('content-disposition'), /MyManga-backup/);
  const data = bk.data;
  assert.equal(data.app, 'MyManga');
  assert.ok(data.cover.find((c) => c.id === 'op-blu_12' && c.foto.startsWith('data:image/jpeg;base64,')));
  assert.equal((await me('POST', '/api/backup/restore', { data })).status, 400);
  // formato della prima versione (dentro Claude): stessi campi, copertine come foto
  const v1 = { app: 'MyManga', versione: 1, opere: [{ id: 'x-serie', nome: 'Serie X', ordine: 1 }], edizioni: [{ id: 'x-ed', opera: 'x-serie', nome: 'Ed', tipo: 'regolare', usciti: 3 }], copie: [{ id: 'x-ed_2_regolare', ed: 'x-ed', opera: 'x-serie', n: 2, v: 'Regolare', own: true }], cover: [{ id: 'x-ed_2', ed: 'x-ed', n: 2, foto: JPG }] };
  ok(await me('POST', '/api/backup/restore', { confirm: 'RIPRISTINA', data: v1 }));
  let d = await all();
  assert.deepEqual(d.opere.map((o) => o.id), ['x-serie']);
  assert.equal(d.covers.length, 1);
  ok(await me('POST', '/api/backup/restore', { confirm: 'RIPRISTINA', data }));
  d = await all();
  assert.equal(d.opere.length, before.opere.length);
  assert.equal(d.copie.length, before.copie.length);
  assert.equal(d.covers.length, before.covers.length);
  assert.ok((await me('GET', '/api/me')).data.user, 'dopo il ripristino si resta dentro');
});

await step('pagina: intestazioni di sicurezza, fotocamera consentita solo al sito', async () => {
  const r = await anon('GET', '/');
  assert.match(r.headers.get('content-security-policy'), /script-src 'self' https:\/\/cdn\.jsdelivr\.net/);
  assert.equal(r.headers.get('permissions-policy'), 'camera=(self), geolocation=(), microphone=()');
  assert.equal(r.headers.get('x-frame-options'), 'DENY');
});

await step('cambio password', async () => {
  assert.equal((await me('POST', '/api/me/password', { current: 'sbagliata', new: 'Nuova12345' })).status, 400);
  ok(await me('POST', '/api/me/password', { current: 'Password123', new: 'Nuova12345' }));
  ok(await other('POST', '/api/login', { email: 'axel@test.it', password: 'Nuova12345' }));
});

srv.kill();
console.log(`\nTutti i ${passed} test superati.`);
