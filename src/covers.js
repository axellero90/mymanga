// MyManga — copertine e ricerca dei dati di un libro dal codice a barre (ISBN).
// Fonti: Open Library e Google Books. Le immagini scaricate si salvano nel database,
// così l'app le mostra anche se un giorno la fonte cambia.
import { bad, notFound, json, readJson, HttpError } from './lib.js';
import { checkId } from './library.js';

const MAX_IMG = 900_000; // byte
const IMG_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Solo questi siti possono essere usati per scaricare copertine (protezione: il Worker non va su indirizzi qualsiasi)
export function allowedHost(u) {
  let url;
  try { url = new URL(u); } catch { return false; }
  if (url.protocol !== 'https:') return false;
  const h = url.hostname;
  return h === 'img2.libreriauniversitaria.it' || h === 'www.animeclick.it' || h === 'animeclick.it' || h === 'covers.openlibrary.org' || h === 'books.google.com' || h.endsWith('.googleusercontent.com') || h === 'archive.org' || h.endsWith('.archive.org') || h === 'images-na.ssl-images-amazon.com' || h === 'm.media-amazon.com'
    // copertine scelte a mano dai siti di editore e negozi (serie che non sono su AnimeClick, per esempio Whisper)
    || h === 'comicscorner.it' || h === 'senseimanga.it' || h === 'egress.storeden.net';
}
// copertina di Amazon dall'ISBN (per i libri il codice Amazon è l'ISBN a 10 cifre): utile per le edizioni straniere
export function amazonCover(isbn) {
  let s = String(isbn || '').replace(/[^0-9X]/gi, '').toUpperCase();
  if (/^978\d{10}$/.test(s)) { const b = s.slice(3, 12); let t = 0; for (let i = 0; i < 9; i++) t += (10 - i) * +b[i]; const c = (11 - (t % 11)) % 11; s = b + (c === 10 ? 'X' : String(c)); }
  return /^\d{9}[\dX]$/.test(s) ? `https://images-na.ssl-images-amazon.com/images/P/${s}.01.LZZZZZZZ.jpg` : null;
}

const doFetch = (ctx) => ctx.env.FETCH || fetch;
const UA = { 'user-agent': 'MyManga/1.0 (collezione personale)' };

async function getJson(ctx, url) {
  try {
    const r = await doFetch(ctx)(url, { headers: { accept: 'application/json', ...UA } });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

// ---------- ISBN ----------
export function normIsbn(v) {
  const s = String(v || '').replace(/[^0-9Xx]/g, '').toUpperCase();
  if (!/^(\d{9}[\dX]|\d{13}|\d{8}|\d{12})$/.test(s)) throw bad('Codice non valido: servono 10 o 13 cifre');
  return s;
}

const https = (u) => (u ? String(u).replace(/^http:/, 'https:').replace('&edge=curl', '') : null);
// la stessa copertina in formato più grande, se la fonte lo permette (poi si riprova con quella normale)
export function sizes(u) {
  const s = String(u || '');
  if (/covers\.openlibrary\.org\/b\/(id|isbn)\/[^/]+-[SML]\.jpg/.test(s)) return [s.replace(/-[SML]\.jpg/, '-L.jpg'), s.replace(/-[SML]\.jpg/, '-M.jpg')];
  if (/books\.google\.com\/books\/(content|publisher)/.test(s) || /googleusercontent\.com/.test(s)) {
    const base = s.replace(/&zoom=\d/, '').replace(/&fife=[^&]*/, '');
    return [base + '&fife=w1000', base + '&zoom=3', s];
  }
  if (/animeclick\.it/.test(s)) return [s.replace(/-thumb-mini(\.\w+)$/, '$1'), s].filter((x, i, a) => a.indexOf(x) === i);
  return [s];
}

async function fromOpenLibrary(ctx, isbn) {
  const d = await getJson(ctx, `https://openlibrary.org/isbn/${isbn}.json`);
  if (!d || !d.title) return null;
  return {
    title: [d.title, d.subtitle].filter(Boolean).join(' – '),
    publisher: Array.isArray(d.publishers) ? d.publishers[0] : null,
    date: d.publish_date || null,
    pages: d.number_of_pages || null,
    covers: (d.covers || []).filter((c) => c > 0).slice(0, 2).map((c) => `https://covers.openlibrary.org/b/id/${c}-L.jpg`),
  };
}

function gbKey(ctx) {
  return ctx.env.GOOGLE_BOOKS_KEY ? `&key=${encodeURIComponent(ctx.env.GOOGLE_BOOKS_KEY)}` : '';
}

async function fromGoogle(ctx, isbn) {
  const d = await getJson(ctx, `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}${gbKey(ctx)}`);
  const v = d?.items?.[0]?.volumeInfo;
  if (!v) return null;
  const img = v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail;
  return {
    title: [v.title, v.subtitle].filter(Boolean).join(' – '),
    authors: v.authors || [],
    publisher: v.publisher || null,
    date: v.publishedDate || null,
    pages: v.pageCount || null,
    covers: img ? [https(img)] : [],
  };
}

export async function lookupIsbn(ctx, isbn) {
  const cached = await ctx.db.prepare("SELECT data FROM isbn_cache WHERE isbn = ? AND fetched_at > datetime('now', '-30 days')").bind(isbn).first('data');
  if (cached) {
    const c = JSON.parse(cached);
    // risposte salvate prima che ci fosse Libreria Universitaria: per i libri italiani si richiedono
    if (!(/^97[89]88/.test(isbn) && c.lu === undefined)) return c;
  }
  let out;
  if (/^977/.test(isbn) || isbn.length < 10) {
    // codice da edicola (periodico): non indica il volume, le banche dati dei libri non lo conoscono
    out = { isbn, found: false, periodical: true, covers: [] };
  } else {
    const [ol, gb] = await Promise.all([fromOpenLibrary(ctx, isbn), fromGoogle(ctx, isbn)]);
    const a = gb || {}, b = ol || {};
    // libri italiani (978-88…): anche la copertina di Libreria Universitaria, che si ricava dall'ISBN
    const lu = /^97[89]88\d{8}$/.test(isbn) ? [`https://img2.libreriauniversitaria.it/BIT/500/${isbn.slice(9, 12)}/${isbn}.jpg`] : [];
    out = {
      isbn, found: !!(ol || gb), lu: lu.length > 0,
      title: a.title || b.title || null, authors: a.authors || [], publisher: a.publisher || b.publisher || null,
      date: a.date || b.date || null, pages: a.pages || b.pages || null,
      covers: [...lu, ...(b.covers || []), ...(a.covers || []), `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`],
    };
  }
  await ctx.db.prepare("INSERT INTO isbn_cache (isbn, data, fetched_at) VALUES (?,?, datetime('now')) ON CONFLICT(isbn) DO UPDATE SET data = excluded.data, fetched_at = excluded.fetched_at")
    .bind(isbn, JSON.stringify(out)).run();
  return out;
}

export async function isbn(ctx) {
  return json(await lookupIsbn(ctx, normIsbn(ctx.params.isbn)));
}

// Ricerca libera (titolo, numero, editore) per scegliere una copertina quando l'ISBN non c'è
export async function search(ctx) {
  const q = String(ctx.url.searchParams.get('q') || '').trim().slice(0, 120);
  if (q.length < 2) throw bad('Scrivi cosa cercare');
  // un codice ISBN: copertine da quel codice (banche dati dei libri e Amazon)
  const code = q.replace(/[\s-]/g, '');
  if (/^(\d{9}[\dXx]|\d{13})$/.test(code)) {
    const info = await lookupIsbn(ctx, normIsbn(code));
    const urls = [...new Set([...(info.covers || []).filter((u) => !/default=false/.test(u)), amazonCover(code)].filter(Boolean))];
    const title = info.title || 'ISBN ' + code;
    return json({ results: urls.map((u) => ({ title, publisher: info.publisher || '', date: info.date || '', isbn: code, thumb: u, source: new URL(u).hostname.replace(/^www\./, '') })) });
  }
  const [gb, ol] = await Promise.all([
    getJson(ctx, `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=20&printType=books${gbKey(ctx)}`),
    getJson(ctx, `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}&limit=12&fields=title,cover_i,isbn,publisher,first_publish_year`),
  ]);
  const out = [];
  for (const it of gb?.items || []) {
    const v = it.volumeInfo || {};
    const img = v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail;
    if (!img) continue;
    const isbn13 = (v.industryIdentifiers || []).find((x) => x.type === 'ISBN_13')?.identifier || null;
    out.push({ title: [v.title, v.subtitle].filter(Boolean).join(' – '), publisher: v.publisher || '', date: v.publishedDate || '', isbn: isbn13, thumb: https(img), source: 'Google Books' });
  }
  for (const d of ol?.docs || []) {
    if (!d.cover_i) continue;
    out.push({ title: d.title || '', publisher: (d.publisher || [])[0] || '', date: d.first_publish_year ? String(d.first_publish_year) : '', isbn: (d.isbn || []).find((x) => x.length === 13) || null, thumb: `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`, source: 'Open Library' });
  }
  return json({ results: out.slice(0, 30) });
}

// ---------- copertine salvate ----------
function coverId(id) {
  checkId(id, 'Copertina');
  const i = id.lastIndexOf('_');
  const n = Number(id.slice(i + 1));
  if (i < 1 || !Number.isInteger(n) || n < 1) throw bad('Copertina non valida');
  return { id, ed: id.slice(0, i), n };
}

async function save(ctx, c, mime, b64, source) {
  await ctx.db.prepare(`INSERT INTO covers (id, ed, n, mime, b64, source, updated_at) VALUES (?,?,?,?,?,?, datetime('now'))
    ON CONFLICT(id) DO UPDATE SET mime = excluded.mime, b64 = excluded.b64, source = excluded.source, updated_at = excluded.updated_at`)
    .bind(c.id, c.ed, c.n, mime, b64, source).run();
  return ctx.db.prepare('SELECT id, ed, n, source, updated_at FROM covers WHERE id = ?').bind(c.id).first();
}

function toB64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export function parseDataUrl(v) {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(v || ''));
  if (!m) throw bad('Immagine non valida');
  if (m[2].length * 0.75 > MAX_IMG) throw bad('Immagine troppo grande');
  return { mime: m[1], b64: m[2] };
}

export async function getCover(ctx) {
  const { id } = coverId(ctx.params.id);
  const r = await ctx.db.prepare('SELECT mime, b64 FROM covers WHERE id = ?').bind(id).first();
  if (!r) throw notFound('Copertina non trovata');
  const bin = atob(r.b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  // l'indirizzo cambia a ogni nuova copertina (?v=…), quindi si può tenere in memoria a lungo
  return new Response(bytes, { headers: { 'content-type': r.mime, 'cache-control': 'private, max-age=31536000, immutable' } });
}

// Foto caricata dal telefono (già rimpicciolita dall'app)
export async function putCover(ctx) {
  const c = coverId(ctx.params.id);
  const { mime, b64 } = parseDataUrl((await readJson(ctx.req)).data);
  return json({ cover: await save(ctx, c, mime, b64, 'foto') });
}

export async function deleteCover(ctx) {
  const { id } = coverId(ctx.params.id);
  await ctx.db.prepare('DELETE FROM covers WHERE id = ?').bind(id).run();
  return json({ ok: true });
}

// Scarica un'immagine da un sito consentito, seguendo i reindirizzamenti solo verso siti consentiti
async function download(ctx, url) {
  let u = url;
  for (let hop = 0; hop < 4; hop++) {
    if (!allowedHost(u)) return null;
    let r;
    try { r = await doFetch(ctx)(u, { redirect: 'manual', headers: UA }); } catch { return null; }
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { u = new URL(r.headers.get('location'), u).href; continue; }
    if (!r.ok) return null;
    const mime = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!IMG_TYPES.includes(mime)) return null;
    const buf = await r.arrayBuffer();
    // le immagini minuscole sono quasi sempre "copertina non disponibile"
    if (buf.byteLength < 2500 || buf.byteLength > MAX_IMG) return null;
    return { mime, b64: toB64(buf), source: new URL(url).hostname };
  }
  return null;
}

// Cerca e salva la copertina di un volume: da un indirizzo scelto nella ricerca, oppure dall'ISBN
export async function fetchCover(ctx) {
  const c = coverId(ctx.params.id);
  const b = await readJson(ctx.req);
  let list = [];
  if (b.url) {
    if (!allowedHost(b.url)) throw bad('Sito non consentito per le copertine');
    list = [b.url];
  } else if (b.isbn) {
    const info = await lookupIsbn(ctx, normIsbn(b.isbn));
    list = [...(info.covers || []), amazonCover(b.isbn)].filter(Boolean);
  } else throw bad("Serve l'ISBN o un'immagine scelta");
  for (const url of list.flatMap(sizes).slice(0, 6)) {
    const img = await download(ctx, url);
    if (img) return json({ cover: await save(ctx, c, img.mime, img.b64, img.source) });
  }
  throw new HttpError(404, 'Nessuna copertina trovata per questo volume');
}

// ---------- copertine automatiche per un'intera edizione ----------
// Per ogni volume senza copertina l'app chiama questa funzione: cerca su Google Books (e Open Library)
// un libro con il titolo della serie e lo stesso numero, e lo accetta solo se è abbastanza sicuro che sia quello giusto.
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const SPECIAL = ['new edition', 'limited', 'variant', 'deluxe', 'color', 'colour', 'box', 'perfect edition', 'ultimate', 'celebration', 'gazzetta', 'party', 'campus', 'data book', 'databook', 'novel', 'romanzo', 'fanbook', 'anime comics'];

export function matches(cand, want) {
  const t = norm([cand.title, cand.subtitle].filter(Boolean).join(' '));
  if (!t.includes(norm(want.serie))) return false;
  if (want.titolo) {
    // volumi speciali: deve contenere tutte le parole importanti del titolo
    const words = norm(want.titolo).split(' ').filter((w) => w.length > 2 && !norm(want.serie).split(' ').includes(w));
    if (!words.every((w) => t.includes(w))) return false;
  } else {
    const numbers = (t.match(/\d+/g) || []).map(Number);
    if (!numbers.includes(want.n)) return false;
  }
  // una versione speciale (new edition, variant…) va bene solo se lo è anche l'edizione cercata
  const edName = norm(want.edNome + ' ' + (want.titolo || ''));
  for (const k of SPECIAL) if (t.includes(k) !== edName.includes(k)) return false;
  if (want.editore && cand.publisher) {
    const p = norm(cand.publisher), e = norm(want.editore).split(' ').filter((w) => w.length > 2);
    if (e.length && !e.some((w) => p.includes(w))) return false;
  }
  return true;
}

export async function autoCover(ctx) {
  const c = coverId(ctx.params.id);
  const row = await ctx.db.prepare('SELECT e.data AS ed, o.data AS op FROM edizioni e LEFT JOIN opere o ON o.id = e.opera WHERE e.id = ?').bind(c.ed).first();
  if (!row) throw notFound('Edizione non trovata');
  const ed = JSON.parse(row.ed), op = JSON.parse(row.op || '{}');
  const item = ['speciale', 'mondo', 'variant'].includes(ed.tipo) ? (ed.items || []).find((i) => Number(i.n) === c.n) : null;
  const want = { serie: op.nome || '', n: c.n, titolo: item ? item.t : '', edNome: ed.nome || '', editore: (item && item.ed) || ed.editore || '' };
  if (!want.serie) throw bad('La serie non ha un titolo');
  const tries = [];
  // copertina indicata nei dati (elemento o volume): è la più sicura, si prova per prima
  const given = item?.img || ed.imgs?.[c.n];
  if (given && allowedHost(given)) {
    tries.push(given);
    // WordPress: se l'originale non c'è, la miniatura da 300x380
    if (/\/wp-content\/uploads\//.test(given) && !/-\d+x\d+\.\w+$/.test(given)) tries.push(given.replace(/(\.\w+)$/, '-300x380$1'));
  }
  const isbnKnown = item?.isbn || (ed.isbns && ed.isbns[c.n]) || (await ctx.db.prepare("SELECT json_extract(data,'$.isbn') AS i FROM copie WHERE ed = ? AND json_extract(data,'$.n') = ? AND json_extract(data,'$.isbn') <> '' LIMIT 1").bind(c.ed, c.n).first('i'));
  if (isbnKnown) {
    try { tries.push(...(await lookupIsbn(ctx, normIsbn(isbnKnown))).covers); } catch {}
    const az = amazonCover(isbnKnown); if (az) tries.push(az);
  }
  const it = /ital/i.test(ed.lingua || '') ? '&langRestrict=it' : '';
  const q = `intitle:${want.serie} ${want.titolo || want.n}`;
  const gb = await getJson(ctx, `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}&maxResults=20&printType=books${it}${gbKey(ctx)}`);
  for (const x of gb?.items || []) {
    const v = x.volumeInfo || {};
    const img = v.imageLinks?.thumbnail || v.imageLinks?.smallThumbnail;
    if (img && matches({ title: v.title, subtitle: v.subtitle, publisher: v.publisher }, want)) tries.push(https(img));
  }
  if (!tries.length) {
    const ol = await getJson(ctx, `https://openlibrary.org/search.json?title=${encodeURIComponent(want.serie + ' ' + (want.titolo || want.n))}&limit=10&fields=title,subtitle,cover_i,publisher`);
    for (const d of ol?.docs || []) {
      if (d.cover_i && matches({ title: d.title, subtitle: d.subtitle, publisher: (d.publisher || [])[0] }, want)) tries.push(`https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`);
    }
  }
  for (const url of tries.slice(0, 3).flatMap(sizes).slice(0, 7)) {
    const img = await download(ctx, url);
    if (img) return json({ cover: await save(ctx, c, img.mime, img.b64, img.source) });
  }
  return json({ cover: null });
}

export { download as downloadImage, save as saveCover, coverId as coverParts };

// Sposta la copertina di un volume su un altro volume (quando un elemento cambia edizione)
export async function moveCover(ctx) {
  const from = coverId(ctx.params.id);
  const to = coverId(String((await readJson(ctx.req)).to || ''));
  await ctx.db.batch([
    ctx.db.prepare('DELETE FROM covers WHERE id = ?').bind(to.id),
    ctx.db.prepare("UPDATE covers SET id = ?, ed = ?, n = ?, updated_at = datetime('now') WHERE id = ?").bind(to.id, to.ed, to.n, from.id),
  ]);
  const c = await ctx.db.prepare('SELECT id, ed, n, source, updated_at FROM covers WHERE id = ?').bind(to.id).first();
  return json({ cover: c || null });
}
