// MyManga — lettura: capitoli contenuti in ogni volume (Wikipedia inglese) e ultimo capitolo uscito
// (MangaUpdates, MANGA Plus se collegato, e i capitoli "non ancora in volume" di Wikipedia).
// Salva tutto nella scheda della serie; il segnalibro (capitolo / volume letto) lo scrive l'app.
import { bad, notFound, json, readJson } from './lib.js';
import { checkId } from './library.js';

const UA = { 'user-agent': 'MyManga/1.0 (collezione personale di manga; una lettura ogni 12 ore per serie)' };
const doFetch = (ctx) => ctx.env.FETCH || fetch;
async function getJson(ctx, url, init = {}) {
  try {
    const r = await doFetch(ctx)(url, { ...init, headers: { accept: 'application/json', ...UA, ...(init.headers || {}) } });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// ---------- Wikipedia: pagine "List of … chapters" ----------
const WIKI = 'https://en.wikipedia.org/w/api.php';
// cambia quando cambia il modo di leggere le fonti: l'app riaggiorna subito le serie
export const CAP_VER = 2;

// Dall'HTML della pagina: per ogni volume (riga con id="volN") le liste numerate dei capitoli.
// Il numero di un capitolo è il "start" della lista (o il "value" della voce) più la posizione.
// Le liste fuori dalle tabelle dei volumi sono i capitoli non ancora raccolti.
export function parseChapterList(html) {
  const vols = {};
  let extra = 0;
  const re = /id="vol(\d{1,4})"|<\/table>|<ol\b([^>]*)>|<li\b([^>]*)>|<\/ol>/gi;
  let vol = null, inOl = false, next = 1, m;
  const add = (c) => {
    if (vol != null) { const r = (vols[vol] ||= [c, c]); r[0] = Math.min(r[0], c); r[1] = Math.max(r[1], c); }
    else extra = Math.max(extra, c);
  };
  while ((m = re.exec(html))) {
    const t = m[0];
    if (m[1]) { vol = +m[1]; continue; }
    if (/^<\/table>/i.test(t)) { vol = null; continue; }
    if (m[2] !== undefined) {
      const s = /\bstart\s*=\s*"?(\d{1,5})/i.exec(m[2]);
      // note e riferimenti della pagina non sono capitoli; fuori dai volumi contano solo le liste numerate di proposito
      inOl = !/class\s*=\s*"[^"]*reference/i.test(m[2]) && (vol != null || !!s);
      next = s ? +s[1] : null;
      continue;
    }
    if (/^<\/ol>/i.test(t)) { inOl = false; continue; }
    if (m[3] !== undefined && inOl) {
      const v = /\bvalue\s*=\s*"?(\d{1,5})/i.exec(m[3]);
      let c = v ? +v[1] : next;
      // lista senza "start" dentro un volume: continua dal volume precedente
      if (c == null) { const prev = Object.entries(vols).filter(([k]) => +k < (vol ?? 1e9)).map(([, r]) => r[1]); c = (prev.length ? Math.max(...prev) : 0) + 1; }
      add(c);
      next = c + 1;
    }
  }
  // i capitoli non ancora in volume devono seguire l'ultimo volume, e sono al massimo qualche decina
  const last = Math.max(0, ...Object.values(vols).map((r) => r[1]));
  if (extra && (extra <= last || (last && extra > last + 40))) extra = 0;
  return { vols, extra };
}

async function wikiTitles(ctx, names) {
  for (const n of names) {
    const q = `List of ${String(n).trim()} chapters`;
    const r = await getJson(ctx, `${WIKI}?action=opensearch&format=json&limit=20&namespace=0&redirects=resolve&search=${encodeURIComponent(q)}`);
    const titles = Array.isArray(r?.[1]) ? r[1] : [];
    const main = titles.filter((t) => norm(t).startsWith(norm(q)));
    if (main.length) return main.slice(0, 12);
  }
  return [];
}
async function wikiChapters(ctx, titles) {
  const vols = {};
  let extra = 0, used = [];
  for (const t of titles) {
    const r = await getJson(ctx, `${WIKI}?action=parse&format=json&formatversion=2&redirects=1&prop=text&page=${encodeURIComponent(t)}`);
    const html = r?.parse?.text;
    if (typeof html !== 'string') continue;
    const p = parseChapterList(html);
    if (!Object.keys(p.vols).length && !p.extra) continue;
    used.push(t);
    for (const [v, [a, b]] of Object.entries(p.vols)) { const o = vols[v]; vols[v] = o ? [Math.min(o[0], a), Math.max(o[1], b)] : [a, b]; }
    extra = Math.max(extra, p.extra);
  }
  return { vols, extra, used };
}

// ---------- MangaUpdates ----------
const MU = 'https://api.mangaupdates.com/v1';
async function muLatest(ctx, op, names) {
  let id = op.mu?.id;
  if (!id) {
    for (const n of names) {
      const r = await getJson(ctx, `${MU}/series/search`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ search: String(n).slice(0, 100), perpage: 10 }) });
      const recs = (r?.results || []).map((x) => x.record || x).filter((x) => x && x.series_id && !/novel/i.test(x.type || ''));
      // il titolo più vicino tra quelli che contengono un nome della serie, esclusi antologie, spin-off e simili
      const qs = names.map(norm).filter(Boolean);
      const sc = (x) => {
        const t = norm(x.title), h = norm(x.hit_title || '');
        if (/\b(anthology|novel|spin ?off|side story|gaiden|one shot|fanbook|data ?book|art ?book|official guide)\b/.test(t)) return 0;
        if (qs.includes(t) || (h && qs.includes(h))) return 100;
        return qs.some((q) => t.includes(q) || (h && h.includes(q))) ? 50 - t.length / 100 : 0;
      };
      const hit = recs.map((x) => ({ x, s: sc(x) })).filter((y) => y.s > 0).sort((a, b) => b.s - a.s)[0]?.x;
      if (hit) { id = String(hit.series_id); break; }
    }
  }
  if (!id) return null;
  const s = await getJson(ctx, `${MU}/series/${encodeURIComponent(id)}`);
  const c = Math.floor(+s?.latest_chapter || 0);
  return { id, latest: c > 0 ? c : null, url: s?.url || '' };
}

// ---------- MANGA Plus (solo se la serie è collegata a mano) ----------
export const mpId = (u) => /mangaplus\.shueisha\.co\.jp\/titles\/(\d{1,8})/.exec(String(u || ''))?.[1] || (/^\d{1,8}$/.test(String(u || '')) ? String(u) : null);
async function mpLatest(ctx, link) {
  const id = mpId(link);
  if (!id) return null;
  try {
    const r = await doFetch(ctx)(`https://jumpg-webapi.tokyo-cdn.com/api/title_detailV3?title_id=${id}&format=json`, { headers: { accept: 'application/json', ...UA } });
    if (!r.ok) return null;
    const text = await r.text();
    let max = 0;
    for (const m of text.matchAll(/"name"\s*:\s*"#?0*(\d{1,5})"/g)) max = Math.max(max, +m[1]);
    return max || null;
  } catch { return null; }
}

// ---------- aggiornamento della serie ----------
export async function sync(ctx) {
  const id = checkId(ctx.params.opera, 'Serie');
  const body = await readJson(ctx.req).catch(() => ({}));
  const row = await ctx.db.prepare('SELECT data FROM opere WHERE id = ?').bind(id).first('data');
  if (!row) throw notFound('Serie non trovata');
  const op = JSON.parse(row);
  // nomi con cui cercare: inglese da AnimeClick (se c'è), titolo della serie, titolo originale
  const names = [...new Set([...(op.en || '').split('/'), op.nome, op.orig].map((s) => String(s || '').trim()).filter(Boolean))];
  if (!names.length) throw bad('Serve il titolo della serie');

  const wikiForced = typeof body.wiki === 'string' ? body.wiki.trim().replace(/^https?:\/\/en\.wikipedia\.org\/wiki\//, '').replace(/_/g, ' ') : op.wiki || '';
  let titles = wikiForced ? [decodeURIComponent(wikiForced)] : [];
  if (wikiForced) {
    // la pagina indicata e, se esistono, le sue parti "(1–186)", "(187–388)"…
    const more = await wikiTitles(ctx, [wikiForced.replace(/^List of /i, '').replace(/ chapters.*$/i, '')]);
    titles = [...new Set([...titles, ...more])];
  } else titles = await wikiTitles(ctx, names);
  const w = titles.length ? await wikiChapters(ctx, titles) : { vols: {}, extra: 0, used: [] };

  const mp = typeof body.mp === 'string' ? body.mp.trim() : op.mp || '';
  const [mu, mpl] = await Promise.all([muLatest(ctx, op, names), mpLatest(ctx, mp)]);

  const lastVolCap = Math.max(0, ...Object.values(w.vols).map((r) => r[1]));
  const cands = [mu?.latest && { n: mu.latest, f: 'MangaUpdates' }, mpl && { n: mpl, f: 'MANGA Plus' }, w.extra && { n: w.extra, f: 'Wikipedia' }, lastVolCap && { n: lastVolCap, f: 'Wikipedia' }].filter(Boolean);
  const best = cands.sort((a, b) => b.n - a.n)[0] || null;

  // solo i campi della lettura: il segnalibro e il resto della scheda non si toccano
  const patch = { wiki: wikiForced, wikiPag: w.used, mp: mpId(mp) ? mp : '', capAgg: new Date().toISOString().slice(0, 16).replace('T', ' ') };
  if (Object.keys(w.vols).length) patch.capvol = w.vols;
  if (mu) patch.mu = { id: mu.id };
  patch.capUltimo = best ? best.n : null; patch.capFonte = best ? best.f : null;
  patch.capVer = CAP_VER;
  await ctx.db.prepare("UPDATE opere SET data = json_patch(data, ?), updated_at = datetime('now') WHERE id = ?").bind(JSON.stringify(patch), id).run();
  const now = JSON.parse(await ctx.db.prepare('SELECT data FROM opere WHERE id = ?').bind(id).first('data'));
  return json({ opera: { ...now, id }, volumi: Object.keys(w.vols).length, pagine: w.used, ultimo: best, mu: !!mu?.latest, mp: mpl });
}
