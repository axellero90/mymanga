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
export const CAP_VER = 5;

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

// ---------- MANGA Plus: ultimo capitolo con la data e quando esce il prossimo ----------
export const mpId = (u) => /mangaplus\.shueisha\.co\.jp\/titles\/(\d{1,8})/.exec(String(u || ''))?.[1] || (/^\d{1,8}$/.test(String(u || '')) ? String(u) : null);
const MPAPI = 'https://jumpg-webapi.tokyo-cdn.com/api';
const MPAPI2 = 'https://jumpg-api.tokyo-cdn.com/api';
const MP_KNOWN = { 'one piece': '100020' };
// risponde il testo, oppure null; in ctx.mpErr resta il motivo dell'ultimo errore (per capire se MANGA Plus ci blocca)
async function mpText(ctx, path) {
  for (const base of [MPAPI, MPAPI2]) {
    try {
      const r = await doFetch(ctx)(`${base}/${path}${path.includes('?') ? '&' : '?'}format=json`, { headers: { accept: 'application/json', ...UA } });
      if (r.ok) { const x = await r.text(); if (x.trim().startsWith('{')) { ctx.mpErr = null; return x; } ctx.mpErr = 'risposta non leggibile'; }
      else ctx.mpErr = `errore ${r.status}`;
    } catch { ctx.mpErr = 'nessuna risposta'; }
  }
  return null;
}
// dalla scheda del titolo: capitoli ("#1201", con data di uscita) e data del prossimo
export function parseMpTitle(text) {
  let j;
  try { j = JSON.parse(text); } catch { return null; }
  let latest = 0, at = null, next = null;
  const ids = {};
  const walk = (x) => {
    if (!x || typeof x !== 'object') return;
    if (Array.isArray(x)) { x.forEach(walk); return; }
    const m = typeof x.name === 'string' && /^#?0*(\d{1,5})$/.exec(x.name.trim());
    if (m && /^\d{1,10}$/.test(String(x.chapterId ?? ''))) ids[+m[1]] = String(x.chapterId);
    if (m && +m[1] >= latest) { latest = +m[1]; at = +x.startTimeStamp || at; }
    for (const [k, v] of Object.entries(x)) {
      if (/^next\w*timestamp$/i.test(k) && +v > 1e9) next = Math.max(next || 0, +v);
      else walk(v);
    }
  };
  walk(j);
  // codici dei capitoli leggibili (gli ultimi usciti), per aprire il capitolo giusto
  const keep = Object.keys(ids).map(Number).sort((a, b) => b - a).slice(0, 12);
  const caps = keep.length ? Object.fromEntries(keep.map((n) => [n, ids[n]])) : null;
  return latest ? { latest, caps, at: at ? new Date(at * 1000).toISOString() : null, next: next ? new Date(next * 1000).toISOString() : null } : null;
}
async function mpInfo(ctx, link) {
  const id = mpId(link);
  if (!id) return null;
  const t = await mpText(ctx, `title_detailV3?title_id=${id}`);
  return t ? parseMpTitle(t) : null;
}
// cerca la serie nell'elenco dei titoli di MANGA Plus (versione inglese)
export function findMpTitle(text, names) {
  let j;
  try { j = JSON.parse(text); } catch { return null; }
  const qs = names.map(norm).filter(Boolean);
  let hit = null;
  const walk = (x, group) => {
    if (!x || typeof x !== 'object' || hit) return;
    if (Array.isArray(x)) { x.forEach((y) => walk(y, group)); return; }
    const g = typeof x.theTitle === 'string' ? x.theTitle : group;
    if (x.titleId && typeof x.name === 'string') {
      const lang = String(x.language ?? 'ENGLISH').toUpperCase();
      if ((lang === 'ENGLISH' || lang === '0') && (qs.includes(norm(x.name)) || (g && qs.includes(norm(g))))) { hit = String(x.titleId); return; }
    }
    for (const v of Object.values(x)) walk(v, g);
  };
  walk(j, null);
  return hit;
}

// data dell'ultima uscita su MangaUpdates (per le serie che non sono su MANGA Plus)
async function muLastDate(ctx, id, latest) {
  const r = await getJson(ctx, `${MU}/releases/search`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ search: String(id), search_type: 'series', perpage: 10 }) });
  let best = null;
  for (const x of r?.results || []) {
    const rec = x.record || x, c = Math.max(0, ...String(rec.chapter || '').split(/[^\d]+/).map(Number).filter(Boolean));
    if (c && rec.release_date && (!best || c > best.c)) best = { c, d: rec.release_date };
  }
  return best && (!latest || best.c >= latest) ? new Date(best.d).toISOString() : null;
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

  let mp = typeof body.mp === 'string' ? body.mp.trim() : op.mp || '';
  // «tolta a mano» delle versioni prima della 4 non conta: il vecchio modulo la mandava vuota anche cambiando solo Wikipedia
  const mpNo = typeof body.mp === 'string' ? !mp : !!op.mpNo && (+op.capVer || 0) >= 4;
  // non collegata a MANGA Plus: la cerco tra i loro titoli (al massimo una volta a settimana)
  let mpCheck = op.mpCheck || null;
  // serie note: il codice su MANGA Plus lo so già
  if (!mpId(mp) && !mpNo) { const k = names.map(norm).find((n) => MP_KNOWN[n]); if (k) mp = `https://mangaplus.shueisha.co.jp/titles/${MP_KNOWN[k]}`; }
  if (!mpId(mp) && !mpNo && (!mpCheck || Date.now() - Date.parse(mpCheck) > 7 * 86400e3)) {
    const list = await mpText(ctx, 'title_list/allV2');
    const found = list ? findMpTitle(list, names) : null;
    if (found) mp = `https://mangaplus.shueisha.co.jp/titles/${found}`;
    mpCheck = new Date().toISOString().slice(0, 10);
  }
  const [mu, mpi] = await Promise.all([muLatest(ctx, op, names), mpInfo(ctx, mp)]);
  const mpl = mpi?.latest || null;

  const lastVolCap = Math.max(0, ...Object.values(w.vols).map((r) => r[1]));
  const cands = [mu?.latest && { n: mu.latest, f: 'MangaUpdates' }, mpl && { n: mpl, f: 'MANGA Plus' }, w.extra && { n: w.extra, f: 'Wikipedia' }, lastVolCap && { n: lastVolCap, f: 'Wikipedia' }].filter(Boolean);
  const best = cands.sort((a, b) => b.n - a.n)[0] || null;

  // solo i campi della lettura: il segnalibro e il resto della scheda non si toccano
  const patch = { wiki: wikiForced, wikiPag: w.used, mp: mpId(mp) ? mp : '', capAgg: new Date().toISOString().slice(0, 16).replace('T', ' ') };
  if (Object.keys(w.vols).length) patch.capvol = w.vols;
  if (mu) patch.mu = { id: mu.id };
  patch.capUltimo = best ? best.n : null; patch.capFonte = best ? best.f : null;
  patch.mpNo = mpNo || null; patch.mpCheck = mpCheck;
  patch.mpCap = mpi?.caps || null;
  // esito dell'ultima lettura da MANGA Plus, da mostrare nel modulo
  patch.mpStato = !mpId(mp) ? null : mpi ? (mpi.caps ? 'ok' : 'senza codici dei capitoli') : ctx.mpErr || 'nessun capitolo trovato';
  // date: dell'ultimo capitolo (MANGA Plus, se no MangaUpdates) e del prossimo (solo MANGA Plus)
  let data = mpi && best && mpi.latest >= best.n ? mpi.at : null;
  if (!data && mu?.id && best) data = await muLastDate(ctx, mu.id, best.n).catch(() => null);
  patch.capData = data || null;
  patch.capNext = mpi?.next && Date.parse(mpi.next) > Date.now() - 6 * 3600e3 ? mpi.next : null;
  patch.capVer = CAP_VER;
  await ctx.db.prepare("UPDATE opere SET data = json_patch(data, ?), updated_at = datetime('now') WHERE id = ?").bind(JSON.stringify(patch), id).run();
  const now = JSON.parse(await ctx.db.prepare('SELECT data FROM opere WHERE id = ?').bind(id).first('data'));
  return json({ opera: { ...now, id }, volumi: Object.keys(w.vols).length, pagine: w.used, ultimo: best, mu: !!mu?.latest, mp: mpl, data: patch.capData, prossimo: patch.capNext });
}
