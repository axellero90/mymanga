// MyManga — AnimeClick: la pagina "edizioni" di una serie elenca tutti i volumi italiani di ogni edizione
// (blu, New Edition, Gazzetta, variant…) con la copertina. La leggiamo al massimo ogni 12 ore e ne teniamo
// solo l'elenco ridotto: titolo, numero, copertina. Uso personale, citando la fonte nell'app.
import { bad, notFound, json } from './lib.js';
import { checkId } from './library.js';
import { downloadImage, saveCover, coverParts } from './covers.js';

const UA = { 'user-agent': 'MyManga/1.0 (collezione personale; legge la pagina edizioni al massimo ogni 12 ore)' };
const doFetch = (ctx) => ctx.env.FETCH || fetch;

// Accetta qualsiasi indirizzo della scheda di una serie (…/manga/9556/one-piece, …/edizioni, …/recensioni)
export function editionsUrl(u) {
  const m = /^https?:\/\/(?:www\.)?animeclick\.it\/manga\/(\d{1,8})(?:\/([A-Za-z0-9%_.~-]+))?/.exec(String(u || '').trim());
  if (!m) return null;
  return `https://www.animeclick.it/manga/${m[1]}/${m[2] && m[2] !== 'edizioni' ? m[2] : '_'}/edizioni`;
}

const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", nbsp: ' ', egrave: 'è', eacute: 'é', agrave: 'à', ograve: 'ò', ugrave: 'ù', igrave: 'ì', deg: '°' };
const decode = (s) => s.replace(/&(#\d+|#x[0-9a-f]+|[a-z0-9]+);/gi, (m, e) => {
  if (e[0] === '#') { const c = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return Number.isFinite(c) ? String.fromCodePoint(c) : m; }
  return ENT[e.toLowerCase()] ?? m;
});
const clean = (s) => decode(String(s).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

// Un solo passaggio sulla pagina: ogni link a un volume (/edizione/ID/…) prende la copertina vista subito prima
export function parseEditions(html) {
  const re = /(?:data-src|src)\s*=\s*"([^"]*(?:Manga_Cover|immagini\/manga)[^"]*)"|<a\b[^>]*href\s*=\s*"((?:https?:\/\/(?:www\.)?animeclick\.it)?\/edizione\/(\d+)\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
  const rows = [];
  const seen = new Set();
  let img = null, m;
  while ((m = re.exec(html))) {
    if (m[1]) { img = decode(m[1]); continue; }
    const id = m[3], t = clean(m[4]);
    // copertina dentro il link del volume: la teniamo per il titolo che segue
    const inner = /(?:data-src|src)\s*=\s*"([^"]*(?:Manga_Cover|immagini\/manga)[^"]*)"/i.exec(m[4]);
    if (inner) img = decode(inner[1]);
    if (!t || seen.has(id)) continue;
    seen.add(id);
    const p = /^(.*\S)\s+(\d{1,4})\s*(\(.*\))?$/.exec(t);
    let src = img ? new URL(img.replace(/ /g, '%20'), 'https://www.animeclick.it/').href : null;
    if (src && !/^https:\/\/(www\.)?animeclick\.it\//.test(src)) src = null;
    rows.push({ id, t, prefix: p ? p[1] : t, n: p ? Number(p[2]) : null, reprint: !!(p && p[3] && /ristampa/i.test(p[3])), img: src });
    img = null;
  }
  return rows;
}

async function loadRows(ctx, operaId, refresh = false) {
  const op = await ctx.db.prepare('SELECT data FROM opere WHERE id = ?').bind(checkId(operaId, 'Serie')).first('data');
  if (!op) throw notFound('Serie non trovata');
  const url = editionsUrl(JSON.parse(op).animeclick);
  if (!url) throw bad('Collega prima la serie alla sua pagina AnimeClick');
  const cached = await ctx.db.prepare('SELECT url, rows, fetched_at FROM ac_cache WHERE opera = ?').bind(operaId).first();
  const fresh = cached && cached.url === url && !refresh && (await ctx.db.prepare("SELECT ? > datetime('now', '-12 hours') AS ok").bind(cached.fetched_at).first('ok'));
  if (fresh) return { url, rows: JSON.parse(cached.rows), fetched_at: cached.fetched_at };
  let html = '';
  try {
    const r = await doFetch(ctx)(url, { headers: { accept: 'text/html', ...UA } });
    if (r.ok) html = await r.text();
  } catch {}
  const rows = html ? parseEditions(html) : [];
  if (!rows.length) {
    if (cached && cached.url === url) return { url, rows: JSON.parse(cached.rows), fetched_at: cached.fetched_at, stale: true };
    throw bad('Non riesco a leggere la pagina AnimeClick di questa serie: controlla il collegamento o riprova più tardi');
  }
  await ctx.db.prepare("INSERT INTO ac_cache (opera, url, rows, fetched_at) VALUES (?,?,?, datetime('now')) ON CONFLICT(opera) DO UPDATE SET url = excluded.url, rows = excluded.rows, fetched_at = excluded.fetched_at")
    .bind(operaId, url, JSON.stringify(rows)).run();
  return { url, rows, fetched_at: new Date().toISOString().slice(0, 19).replace('T', ' ') };
}

// Elenco delle edizioni trovate su AnimeClick, per collegarle a quelle dell'app
export async function groups(ctx) {
  const { url, rows, fetched_at, stale } = await loadRows(ctx, ctx.params.opera, ctx.url.searchParams.get('refresh') === '1');
  const g = new Map();
  for (const r of rows) {
    const k = r.n == null ? '(volumi unici)' : r.prefix;
    const x = g.get(k) || { prefix: k, count: 0, max: 0, covers: 0, titles: [] };
    x.count++;
    if (r.img) x.covers++;
    if (r.n != null && !r.reprint) x.max = Math.max(x.max, r.n);
    if (r.n == null && x.titles.length < 40) x.titles.push(r.t);
    g.set(k, x);
  }
  return json({ url, fetched_at, stale: !!stale, groups: [...g.values()] });
}

// Variant, limited, edizioni speciali di un singolo volume: tutte quelle che AnimeClick elenca per la serie
export const VARIANT_RE = /variant|limited|special edition|deluxe|celebration|anniversar|collector|foil|cover edition/i;
export async function variants(ctx) {
  const { rows } = await loadRows(ctx, ctx.params.opera, ctx.url.searchParams.get('refresh') === '1');
  return json({ variants: rows.filter((r) => r.n != null && !r.reprint && VARIANT_RE.test(r.prefix)).map(({ id, prefix, n, img }) => ({ id, prefix, n, hasCover: !!img })) });
}

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Copertina di un volume presa da AnimeClick, secondo il collegamento edizione ↔ elenco AnimeClick (campo "ac")
export async function cover(ctx) {
  const c = coverParts(ctx.params.id);
  const row = await ctx.db.prepare('SELECT opera, data FROM edizioni WHERE id = ?').bind(c.ed).first();
  if (!row) throw notFound('Edizione non trovata');
  const ed = JSON.parse(row.data);
  const item = ['speciale', 'mondo', 'variant'].includes(ed.tipo) ? (ed.items || []).find((i) => Number(i.n) === c.n) : null;
  // gli elementi delle edizioni a elenco si cercano per titolo anche senza collegare l'edizione
  if (!ed.ac && !item) throw bad("Collega prima l'edizione a quella di AnimeClick");
  const { rows } = await loadRows(ctx, row.opera);
  let cands;
  if (item?.acId) {
    // variant: ogni elemento ricorda il suo volume su AnimeClick
    cands = rows.filter((r) => r.id === String(item.acId));
  } else if (item) {
    // volumi speciali: per titolo, preferendo i volumi unici
    const want = norm(item.t);
    cands = want ? rows.filter((r) => norm(r.t).includes(want)).sort((a, b) => (a.n == null ? 0 : 1) - (b.n == null ? 0 : 1)) : [];
  } else {
    cands = rows.filter((r) => r.prefix === ed.ac && r.n === c.n).sort((a, b) => a.reprint - b.reprint);
  }
  // elemento collegato a un volume AnimeClick che non sta nella pagina edizioni della serie
  // (per esempio i Data Book, che su AnimeClick sono opere a parte): si legge la pagina di quel volume
  if (item?.acId && !cands.some((r) => r.img) && /^\d{1,10}$/.test(String(item.acId))) {
    try {
      const r = await doFetch(ctx)(`https://www.animeclick.it/edizione/${item.acId}/_`, { headers: { accept: 'text/html', ...UA } });
      if (r.ok) {
        const m = /(?:data-src|src)\s*=\s*"([^"]*(?:Manga_Cover|immagini\/manga)[^"]*)"/i.exec(await r.text());
        if (m) {
          const src = new URL(decode(m[1]).replace(/ /g, '%20'), 'https://www.animeclick.it/').href;
          if (/^https:\/\/(www\.)?animeclick\.it\//.test(src)) cands = [{ img: src }];
        }
      }
    } catch {}
  }
  for (const r of cands) {
    if (!r.img) continue;
    for (const u of [r.img.replace(/-thumb-mini(\.\w+)$/, '$1'), r.img]) {
      const img = await downloadImage(ctx, u);
      if (img) return json({ cover: await saveCover(ctx, c, img.mime, img.b64, 'animeclick.it') });
    }
  }
  return json({ cover: null });
}
