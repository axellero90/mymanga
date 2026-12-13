// MyManga — catalogo di partenza, caricato una sola volta al primo avvio se la libreria è vuota.
// I totali segnati "verifica" vanno controllati: le fonti arrivavano a fine 2026.

const OPERE = [
  { id: 'one-piece', nome: 'One Piece', autore: 'Eiichirō Oda', jp: 115, jpStato: 'In corso', note: '', ordine: 1, animeclick: 'https://www.animeclick.it/manga/9556/one-piece/edizioni' },
  { id: 'dandadan', nome: 'Dandadan', autore: 'Yukinobu Tatsu', jp: null, jpStato: 'In corso', note: '', ordine: 2, animeclick: 'https://www.animeclick.it/manga/38190/dandadan/edizioni' },
  { id: 'solo-leveling', nome: 'Solo Leveling', autore: 'Chugong · Dubu (Redice Studio)', jp: null, jpStato: '', note: 'Opera coreana. In Italia Star Comics ha diviso ogni volume originale in due, quindi i volumi italiani sono il doppio.', ordine: 3, animeclick: 'https://www.animeclick.it/manga/27917/solo-leveling/edizioni' },
  { id: 'sakamoto-days', nome: 'Sakamoto Days', autore: 'Yuto Suzuki', jp: 29, jpStato: 'Ultimo volume (31) previsto ad aprile 2027', note: '', ordine: 4 },
];

const ed = (id, opera, nome, tipo, o) => ({ id, opera, nome, tipo, editore: '', lingua: 'Italiano', usciti: null, previsti: null, stato: '', colore: '#151515', note: '', verifica: false, items: [], extra: [], ...o });
const EDIZIONI = [
  ed('op-blu', 'one-piece', 'Edizione originale (blu)', 'regolare', { editore: 'Star Comics', usciti: 114, stato: 'In corso', colore: '#1d4ed8', note: 'Vol. 114 uscito il 6/10/2026, anche in Limited Edition.', ordine: 1, extra: [{ n: 111, v: 'Variant' }, { n: 114, v: 'Limited Edition' }] }),
  ed('op-new', 'one-piece', 'New Edition (bianca)', 'regolare', { editore: 'Star Comics', usciti: 111, stato: 'In corso', colore: '#f1f0ea', note: 'Il vol. 111 risulta uscito nel 2026: controlla se ce ne sono di più recenti.', verifica: true, ordine: 2 }),
  ed('op-gazzetta', 'one-piece', 'Gazzetta dello Sport / Sorrisi 2026', 'edicola', { editore: 'Star Comics · Gazzetta · TV Sorrisi', usciti: 40, previsti: 110, stato: 'In edicola ogni settimana', colore: '#f4a7bd', note: 'Raccolta settimanale partita il 10/3/2026: il numero di usciti è una stima, correggilo con «Modifica».', verifica: true, ordine: 3 }),
  ed('op-speciali', 'one-piece', 'Volumi speciali', 'speciale', { ordine: 4, note: 'Aggiungi i volumi speciali con «+ Volume».' }),
  ed('op-iosono', 'one-piece', 'Io sono One Piece', 'regolare', { editore: 'Mondadori', usciti: 3, previsti: 3, stato: 'Completa', note: 'I primi volumi di One Piece in formato grande cartonato (dal 2018). Scansiona il codice di ogni volume per titolo e copertina.', verifica: true, ordine: 5, isbns: { 2: '9788804717102', 3: '9788804721512' } }),
  ed('op-iosono-ink', 'one-piece', 'Io sono One Piece – Oscar Ink', 'regolare', { editore: 'Mondadori · Oscar Ink', usciti: 3, previsti: 3, stato: 'Completa', note: 'Edizione Oscar Ink (dal 2024). Vol. 1: ISBN 9788804792154. Scansiona il codice di ogni volume per titolo e copertina.', verifica: true, ordine: 6, isbns: { 1: '9788804792154', 2: '9788804802273', 3: '9788804812227' } }),
  ed('op-databook', 'one-piece', 'Data Book', 'speciale', { colore: '#0f766e', note: 'Aggiungi i tuoi Data Book con «+ Volume».', ordine: 5 }),
  ed('op-colorbook', 'one-piece', 'Color Book', 'speciale', { colore: '#ea580c', note: 'Aggiungi i tuoi Color Book con «+ Volume».', ordine: 6 }),
  ed('op-spinoff', 'one-piece', 'Spin-off', 'speciale', { colore: '#64748b', note: 'Aggiungi gli spin-off con «+ Volume».', ordine: 7 }),
  ed('op-mondo', 'one-piece', 'Volume 1 nel mondo', 'mondo', { lingua: '', colore: '#d62d1e', note: 'Ci sono altre lingue che non ricordi? Aggiungile con «+ Lingua».', ordine: 8, items: [
    { n: 1, t: 'Giapponese', ed: 'Shueisha', isbn: '' }, { n: 2, t: 'Inglese', ed: 'Viz Media', isbn: '' }, { n: 3, t: 'Francese', ed: 'Glénat', isbn: '' },
    { n: 4, t: 'Spagnolo', ed: 'Planeta Cómic', isbn: '' }, { n: 5, t: 'Russo', ed: '', isbn: '' }, { n: 6, t: 'Cinese', ed: '', isbn: '' },
  ] }),
  ed('dd-jpop', 'dandadan', 'Edizione J-POP', 'regolare', { editore: 'J-POP', usciti: 22, stato: 'In corso', colore: '#facc15', note: 'Vol. 22 uscito il 3/6/2026: controlla se è già uscito il 23.', verifica: true, ordine: 1 }),
  ed('dd-speciali', 'dandadan', 'Volumi speciali', 'speciale', { editore: 'J-POP', ordine: 2, items: [{ n: 1, t: 'Daizukan Fanbook', ed: 'J-POP', isbn: '9788834939772' }] }),
  ed('sl-star', 'solo-leveling', 'Edizione Star Comics', 'regolare', { editore: 'Star Comics', usciti: 26, colore: '#312e81', note: "Il vol. 26 è uscito ad aprile 2026 anche in edizione speciale con gadget. Controlla se la serie è conclusa.", verifica: true, ordine: 1, extra: [{ n: 1, v: 'Limited Edition' }, { n: 1, v: 'Variant Anime' }, { n: 1, v: 'Variant 2026' }, { n: 26, v: 'Edizione speciale' }] }),
  ed('sk-planet', 'sakamoto-days', 'Edizione Planet Manga', 'regolare', { editore: 'Planet Manga (Panini)', usciti: 25, previsti: 31, stato: 'In corso', colore: '#f97316', note: "Vol. 25 uscito l'11/6/2026, anche in variant: controlla se ne sono usciti altri.", verifica: true, ordine: 1, extra: [{ n: 25, v: 'Variant' }] }),
];

// il volume 1 di One Piece nelle sei lingue: l'utente ha detto di averli
const COPIE = [1, 2, 3, 4, 5, 6].map((n) => ({ id: `op-mondo_${n}_regolare`, ed: 'op-mondo', opera: 'one-piece', n, v: 'Regolare', own: true, wish: false }));

export async function seedCatalog(db) {
  if ((await db.prepare('SELECT COUNT(*) AS n FROM opere').first('n')) > 0) return;
  const strip = ({ id, ...rest }) => JSON.stringify(rest);
  await db.batch([
    ...OPERE.map((o) => db.prepare('INSERT INTO opere (id, data) VALUES (?,?)').bind(o.id, strip(o))),
    ...EDIZIONI.map((e) => db.prepare('INSERT INTO edizioni (id, opera, data) VALUES (?,?,?)').bind(e.id, e.opera, strip(e))),
    ...COPIE.map((c) => db.prepare('INSERT INTO copie (id, ed, data) VALUES (?,?,?)').bind(c.id, c.ed, strip(c))),
  ]);
}
