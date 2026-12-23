// MyManga — AnimeClick: la pagina "edizioni" di una serie elenca tutti i volumi italiani di ogni edizione
// (blu, New Edition, Gazzetta, variant…) con la copertina. La leggiamo al massimo ogni 12 ore e ne teniamo
// solo l'elenco ridotto: titolo, numero, copertina. Uso personale, citando la fonte nell'app.
import { bad, notFound, json, readJson } from './lib.js';
import { checkId } from './library.js';
import { resolveHd } from './starcomics.js';
import { downloadImage, saveCover, coverParts, lookupIsbn, normIsbn, sizes } from './covers.js';

const UA = { 'user-agent': 'MyManga/1.0 (collezione personale; legge la pagina edizioni al massimo ogni 12 ore)' };
const doFetch = (ctx) => ctx.env.FETCH || fetch;

// Accetta qualsiasi indirizzo della scheda di una serie (…/manga/9556/one-piece, …/edizioni, …/recensioni)
export function editionsUrl(u) {
  const m = /^https?:\/\/(?:www\.)?animeclick\.it\/(manga|novel)\/(\d{1,8})(?:\/([A-Za-z0-9%_.~-]+))?/.exec(String(u || '').trim());
  if (!m) return null;
  return `https://www.animeclick.it/${m[1]}/${m[2]}/${m[3] && m[3] !== 'edizioni' ? m[3] : '_'}/edizioni`;
}
const workUrl = (u) => editionsUrl(u)?.replace(/\/edizioni$/, '');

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
    // prezzo di copertina: nella riga del volume, prima del link al volume successivo
    const after = html.slice(re.lastIndex, re.lastIndex + 600).split(/\/edizione\/\d/)[0];
    const pm = /(\d{1,4}(?:[.,]\d{2})?)\s*(?:&euro;|&#8364;|€)/i.exec(after);
    const price = pm ? Math.round(parseFloat(pm[1].replace(',', '.')) * 100) / 100 : null;
    rows.push({ id, t, prefix: p ? p[1] : t, n: p ? Number(p[2]) : null, reprint: !!(p && p[3] && /ristampa/i.test(p[3])), img: src, price });
    img = null;
  }
  return rows;
}

async function loadRows(ctx, operaId, refresh = false) {
  const op = await ctx.db.prepare('SELECT data FROM opere WHERE id = ?').bind(checkId(operaId, 'Serie')).first('data');
  if (!op) throw notFound('Serie non trovata');
  const url = editionsUrl(JSON.parse(op).animeclick);
  if (!url) throw bad('Collega prima la serie alla sua pagina AnimeClick');
  return rowsFor(ctx, operaId, url, refresh);
}
// righe della pagina edizioni di un'opera AnimeClick, con la copia salvata per 12 ore (key: serie, o serie~opera collegata)
async function rowsFor(ctx, operaId, url, refresh = false) {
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
  // anche titolo, miniatura e prezzo: servono alla griglia «È una variant» dopo una scansione
  return json({ variants: rows.filter((r) => r.n != null && !r.reprint && VARIANT_RE.test(r.prefix)).map(({ id, t, prefix, n, img, price }) => ({ id, t, prefix, n, hasCover: !!img, img: img || null, price: price ?? null })) });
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

// ======================= importazione automatica di una serie =======================
// Cerca la serie su AnimeClick, legge la scheda (autori, volumi, stato) e la pagina edizioni,
// e crea in un colpo le edizioni italiane: regolari (anche deluxe, new edition…), variant e volumi speciali
// (artbook, fanbook, più le opere collegate come anthology e romanzi). Ripetibile: aggiunge solo quello che manca.

async function getHtml(ctx, url) {
  try {
    const r = await doFetch(ctx)(url, { headers: { accept: 'text/html', ...UA } });
    return r.ok ? await r.text() : '';
  } catch { return ''; }
}

// Risultati della ricerca: solo fumetti e romanzi, con il titolo più completo trovato per ogni scheda
export function parseSearch(html) {
  const re = /<a\b([^>]*?)href\s*=\s*"((?:https?:\/\/(?:www\.)?animeclick\.it)?\/(manga|novel)\/(\d{1,8})\/([A-Za-z0-9%_.~-]*))"([^>]*)>([\s\S]*?)<\/a>/gi;
  const out = new Map();
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1] + ' ' + m[6];
    if (/\/edizioni$|\/recensioni$/.test(m[2])) continue;
    const alt = /(?:title|alt)\s*=\s*"([^"]+)"/i.exec(attrs + ' ' + m[7]);
    const t = clean(m[7]) || (alt ? clean(alt[1]) : '');
    const key = m[3] + '/' + m[4];
    const prev = out.get(key);
    if (!prev) out.set(key, { kind: m[3], id: m[4], url: `https://www.animeclick.it/${m[3]}/${m[4]}/${m[5] || '_'}`, title: t });
    else if (t.length > prev.title.length && t.length < 160) prev.title = t;
  }
  return [...out.values()].filter((x) => x.title);
}

// Campi della scheda: il testo tra un'etichetta nota e la successiva
const LABELS = ['Titolo originale', 'Titolo inglese', 'Titolo Kanji', 'Nazionalità', 'Casa Editrice', 'Storia e disegni', 'Storia', 'Disegni', 'Autori', 'Autore', 'Categoria', 'Genere', 'Anno', 'Volumi', 'Capitoli', 'Stato in patria', 'Stato in Italia', 'Serializzato su', 'Disponibilità', 'Valutazione', 'Opinioni', 'Note'];
export function parseInfo(html) {
  const text = ' ' + clean(String(html).replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')) + ' ';
  const start = text.indexOf('Titolo originale');
  const box = start >= 0 ? text.slice(start, start + 3000) : text.slice(0, 4000);
  const lab = new RegExp(`(?:^|\\s)(${LABELS.map((l) => l.replace(/ /g, '\\s+')).join('|')})\\s*:?\\s`, 'g');
  const found = [];
  let m;
  while ((m = lab.exec(box))) found.push({ k: m[1].replace(/\s+/g, ' '), i: m.index, j: lab.lastIndex });
  const f = {};
  found.forEach((x, k) => { if (!(x.k in f)) f[x.k] = box.slice(x.j, found[k + 1] ? found[k + 1].i : x.j + 120).trim().slice(0, 120); });
  const stato = (s) => {
    s = String(s || '').toLowerCase();
    if (!s) return '';
    if (/complet|conclus|termin/.test(s)) return 'Completa';
    if (/corso/.test(s)) return 'In corso';
    if (/pausa|sospes/.test(s)) return 'In pausa';
    if (/interrott|cancell/.test(s)) return 'Interrotta';
    return s[0].toUpperCase() + s.slice(1);
  };
  const autori = f['Storia e disegni'] || f.Autori || f.Autore || [...new Set([f.Storia, f.Disegni].filter(Boolean))].join(', ');
  let editore = String(f['Disponibilità'] || '').replace(/\(.*$/, '').trim();
  if (/^jpop$/i.test(editore)) editore = 'J-POP';
  if (/^(non disponibile|inedito|-)$/i.test(editore)) editore = '';
  const vol = /^\d{1,4}/.exec(f.Volumi || '');
  return { en: String(f['Titolo inglese'] || '').slice(0, 120), orig: String(f['Titolo originale'] || '').slice(0, 120), autore: autori.slice(0, 80), volumi: vol ? +vol[0] : null, statoJp: stato(f['Stato in patria']), statoIt: stato(f['Stato in Italia']), editore: editore.slice(0, 60) };
}

const IMPORT_VARIANT = /variant|limited|celebration|anniversar|foil|cover edition|collector|popstore/i;
const deTitle = (t, main) => {
  t = String(t);
  const b = norm(main);
  let r = t;
  // tolgo il titolo della serie all'inizio, lasciando il resto com'è scritto
  if (b && norm(t).startsWith(b)) for (let i = 1; i <= t.length; i++) if (norm(t.slice(0, i)) === b) { r = t.slice(i); break; }
  r = r.replace(/^[\s\-–—:·,]+/, '').trim();
  return r ? r[0].toUpperCase() + r.slice(1) : '';
};

// Scelta della scheda giusta tra i risultati: un fumetto, col titolo più vicino a quello della serie
export function pickWork(results, name) {
  const q = norm(name);
  const sc = (r) => {
    const t = norm(r.title);
    let s = 0;
    if (t === q) s = 100; else if (t.startsWith(q)) s = 80; else if (t.includes(q)) s = 60;
    else { const w = q.split(' ').filter((x) => x.length > 1); s = w.length && w.every((x) => t.includes(x)) ? 40 : 0; }
    return s ? s - t.length / 100 : 0;
  };
  return results.filter((r) => r.kind === 'manga').map((r) => ({ r, s: sc(r) })).filter((x) => x.s > 0).sort((a, b) => b.s - a.s)[0]?.r || null;
}

// stesso volume scritto in due modi: stesso numero e parole che lo distinguono contenute l'una nell'altra
const STOPW = new Set(['il', 'la', 'lo', 'i', 'gli', 'le', 'l', 'di', 'del', 'della', 'dei', 'e', 'the', 'of', 'film', 'movie', 'anime', 'comics', 'comic', 'vol', 'volume', 'edizione', 'manga']);
const baseT = (t) => String(t || '').replace(/[\s.,:–-]*(?:vol(?:ume)?\.?|n\.|nr\.?|#)?\s*\d{1,4}\s*$/i, '').trim() || String(t || '');
const itemTitle = (i) => (i && +i.nv ? `${baseT(i.t)} ${+i.nv}` : String(i?.t || ''));
export function itemKey(t, n, serie) {
  const sw = new Set(norm(serie).split(' '));
  let num = n != null && n !== '' ? +n : null;
  const m = /(\d{1,4})\s*$/.exec(norm(t));
  if (num == null && m) num = +m[1];
  return { num, words: new Set(norm(t).replace(/\d{1,4}\s*$/, '').split(' ').filter((w) => w && !STOPW.has(w) && !sw.has(w))) };
}
export function sameKey(a, b) {
  if ((a.num || 1) !== (b.num || 1) || !a.words.size || !b.words.size) return false;
  const [x, y] = a.words.size <= b.words.size ? [a.words, b.words] : [b.words, a.words];
  // uguali, oppure il più corto ha almeno due parole tutte nell'altro ("Blue" non è "Blue Deep")
  return [...x].every((w) => y.has(w)) && (x.size === y.size || x.size >= 2);
}

export async function importSeries(ctx) {
  return importCore(ctx, checkId(ctx.params.opera, 'Serie'), await readJson(ctx.req).catch(() => ({})));
}

// ======================= catalogo: qualsiasi serie di AnimeClick =======================
// Cerca le schede su AnimeClick (per aggiungere una serie che non è ancora in libreria)
export async function searchWorks(ctx) {
  const q = String(ctx.url.searchParams.get('q') || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  if (q.length < 2) throw bad('Scrivi almeno 2 lettere');
  const html = await getHtml(ctx, 'https://www.animeclick.it/cerca?name=' + encodeURIComponent(q));
  if (!html) throw bad('AnimeClick non risponde: riprova tra poco');
  const qn = norm(q);
  const res = parseSearch(html).filter((r) => r.kind === 'manga' || r.kind === 'novel')
    // prima i fumetti col titolo più vicino a quello cercato
    .map((r) => { const t = norm(r.title); return { ...r, s: (r.kind === 'manga' ? 1 : 0) + (t === qn ? 4 : t.startsWith(qn) ? 3 : t.includes(qn) ? 2 : 0) }; })
    .sort((a, b) => b.s - a.s || a.title.length - b.title.length)
    .slice(0, 20).map(({ s, ...r }) => r);
  // serie già in libreria (stessa scheda AnimeClick)
  const mine = {};
  for (const r of (await ctx.db.prepare("SELECT id, json_extract(data, '$.animeclick') AS u FROM opere").all()).results) {
    const m = /\/(manga|novel)\/(\d+)/.exec(r.u || '');
    if (m) mine[m[1] + m[2]] = r.id;
  }
  return json({ results: res.map((r) => ({ ...r, opera: mine[r.kind + r.id] || null })) });
}

// Aggiunge una serie dalla sua scheda AnimeClick e carica subito edizioni, variant e volumi speciali
export async function addSeries(ctx) {
  const body = await readJson(ctx.req);
  const url = workUrl(body.url);
  if (!url) throw bad('Scheda AnimeClick non valida');
  const [, kind, acId] = /\/(manga|novel)\/(\d+)/.exec(url);
  const ex = (await ctx.db.prepare("SELECT id, json_extract(data, '$.animeclick') AS u FROM opere").all()).results
    .find((r) => { const m = /\/(manga|novel)\/(\d+)/.exec(r.u || ''); return m && m[1] === kind && m[2] === acId; });
  if (ex) return json({ opera: ex.id, existing: true });
  const nome = String(body.title || '').replace(/\s+/g, ' ').trim().slice(0, 120) || 'Serie ' + acId;
  let id = (norm(nome).replace(/ /g, '-').slice(0, 40).replace(/-+$/, '')) || 'ac';
  if (await ctx.db.prepare('SELECT 1 FROM opere WHERE id = ?').bind(id).first()) id = (id + '-' + acId).slice(0, 60);
  checkId(id, 'Serie');
  const ordine = (await ctx.db.prepare('SELECT COUNT(*) AS n FROM opere').first('n')) + 1;
  await ctx.db.prepare("INSERT INTO opere (id, data, updated_at) VALUES (?,?, datetime('now'))")
    .bind(id, JSON.stringify({ nome, autore: '', note: '', animeclick: url, ordine })).run();
  try {
    const r = await importCore(ctx, id, { url });
    return json({ opera: id, existing: false, ...JSON.parse(await r.text()) });
  } catch (e) {
    // caricamento non riuscito: niente serie vuota lasciata in libreria
    await ctx.db.batch([ctx.db.prepare('DELETE FROM edizioni WHERE opera = ?').bind(id), ctx.db.prepare('DELETE FROM import_undo WHERE opera = ?').bind(id), ctx.db.prepare('DELETE FROM ac_cache WHERE opera = ?').bind(id), ctx.db.prepare('DELETE FROM opere WHERE id = ?').bind(id)]);
    throw e;
  }
}

async function importCore(ctx, operaId, body) {
  const row = await ctx.db.prepare('SELECT data FROM opere WHERE id = ?').bind(operaId).first('data');
  if (!row) throw notFound('Serie non trovata');
  const op = JSON.parse(row);

  // 1. la scheda della serie: link già salvato, link passato, oppure ricerca per titolo
  let url = workUrl(body.url) || workUrl(op.animeclick), title = '', related = [];
  const results = parseSearch(await getHtml(ctx, 'https://www.animeclick.it/cerca?name=' + encodeURIComponent(String(op.nome || '').slice(0, 80))));
  if (!url) {
    const w = pickWork(results, op.nome);
    if (!w) throw bad(`Non trovo «${op.nome}» su AnimeClick: incolla il link della sua scheda`);
    url = workUrl(w.url);
    title = w.title;
  }
  const mainId = /\/(?:manga|novel)\/(\d+)/.exec(url)[1];
  if (!title) title = results.find((r) => r.id === mainId)?.title || '';

  // 2. scheda: autori, volumi in Giappone, stato, editore italiano
  const info = parseInfo(await getHtml(ctx, url));
  const { rows } = await rowsFor(ctx, operaId, editionsUrl(url), true);
  if (!title) {
    // titolo italiano: il prefisso più comune tra i volumi numerati
    const cnt = {};
    for (const r of rows) if (r.n != null && !IMPORT_VARIANT.test(r.prefix)) cnt[r.prefix] = (cnt[r.prefix] || 0) + 1;
    title = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || op.nome;
  }
  // opere collegate trovate con la ricerca (anthology, spin-off, romanzi) che portano il titolo della serie
  const tn = norm(title);
  related = results.filter((r) => r.id !== mainId && tn && norm(r.title).startsWith(tn) && norm(r.title) !== tn).slice(0, 4);

  // 3. edizioni esistenti della serie
  const eds = (await ctx.db.prepare('SELECT id, data FROM edizioni WHERE opera = ?').bind(operaId).all()).results.map((r) => ({ ...JSON.parse(r.data), id: r.id }));
  let ordine = Math.max(0, ...eds.map((e) => +e.ordine || 0));
  const before = new Map(eds.map((e) => [e.id, JSON.parse(JSON.stringify(e))]));
  // tutto quello che la serie ha già, in qualsiasi sezione: non va mai riaggiunto (anche se l'hai spostato o tolto)
  const known = { ids: new Set(), keys: [] };
  for (const e of eds) {
    for (const x of e.exclude || []) known.ids.add(String(x));
    for (const i of e.items || []) { if (i.acId) known.ids.add(String(i.acId)); known.keys.push(itemKey(itemTitle(i), i.nv ?? (e.tipo === 'variant' ? i.vol : null), op.nome)); }
  }
  const isKnown = (id, t, n) => known.ids.has(String(id)) || known.keys.some((k) => sameKey(k, itemKey(t, n, op.nome)));
  const save = new Map();
  const touch = (e) => save.set(e.id, e);
  const baseEd = (id, nome, tipo, extra = {}) => ({ id, opera: operaId, nome, tipo, editore: info.editore, lingua: 'Italiano', usciti: 0, previsti: null, stato: '', colore: '#8a8a8a', note: '', verifica: false, ac: '', ordine: ++ordine, items: [], ...extra });
  const sid = (s) => (operaId + '-' + String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')).slice(0, 100);

  // gruppi di volumi numerati
  const groups = new Map();
  for (const r of rows) {
    if (r.n == null || r.reprint) continue;
    const g = groups.get(r.prefix) || { prefix: r.prefix, max: 0, list: [] };
    g.max = Math.max(g.max, r.n); g.list.push(r);
    groups.set(r.prefix, g);
  }
  const isVariant = (g) => IMPORT_VARIANT.test(g.prefix) || (/deluxe|special edition/i.test(g.prefix) && g.list.length === 1 && g.max <= 1);
  const created = [], updated = [];
  const regular = [...groups.values()].filter((g) => !isVariant(g)).sort((a, b) => (norm(a.prefix) === tn ? -1 : 0) - (norm(b.prefix) === tn ? -1 : 0) || b.list.length - a.list.length);
  for (const g of regular) {
    const main = norm(g.prefix) === tn || regular.length === 1;
    let e = eds.find((x) => x.ac === g.prefix);
    // la prima edizione regolare fatta a mano, ancora senza collegamento, diventa quella principale
    if (!e && main) e = eds.find((x) => x.tipo === 'regolare' && !x.ac && !save.has(x.id));
    if (e) {
      const up = { ...e, ac: g.prefix };
      if (g.max > (+e.usciti || 0)) up.usciti = g.max;
      if (!up.editore && info.editore) up.editore = info.editore;
      if (!up.stato && main && info.statoIt) up.stato = info.statoIt;
      if (JSON.stringify(up) !== JSON.stringify(e)) { touch(up); updated.push(up.nome); }
      continue;
    }
    if (!main && before.size && g.list.some((r) => isKnown(r.id, deTitle(g.prefix, title) || g.prefix, r.n))) continue;
    const nome = main ? 'Edizione regolare' : deTitle(g.prefix, title) || g.prefix;
    const ne = baseEd(sid(main ? 'ac-main' : 'ac-' + g.prefix), nome, 'regolare', { ac: g.prefix, usciti: g.max, stato: main ? info.statoIt : '' });
    touch(ne); eds.push(ne); created.push(ne.nome);
  }

  // variant: un'edizione a elenco, un elemento per volume AnimeClick
  const varRows = [...groups.values()].filter(isVariant).flatMap((g) => g.list);
  if (varRows.length) {
    let e = eds.find((x) => x.tipo === 'variant');
    const isNew = !e;
    if (!e) e = baseEd(sid('variant'), 'Variant e limited', 'variant');
    const items = [...(e.items || [])];
    let next = Math.max(0, ...items.map((i) => +i.n)) + 1, added = 0;
    for (const r of varRows.sort((a, b) => a.n - b.n)) {
      if (items.some((i) => String(i.acId) === r.id) || (e.exclude || []).includes(r.id) || known.ids.has(r.id)) continue;
      items.push({ n: next++, t: deTitle(r.prefix, title) || 'Variant', vol: r.n, acId: r.id, ed: '', isbn: '' });
      added++;
    }
    if (added) { touch({ ...e, items }); (isNew ? created : updated).push(e.nome); if (isNew) eds.push(e); }
  }

  // volumi speciali: quelli senza numero della serie + i volumi delle opere collegate
  const spec = rows.filter((r) => r.n == null).map((r) => ({ id: r.id, t: deTitle(r.t, title) || r.t }));
  for (const w of related) {
    const rel = await rowsFor(ctx, operaId + '~' + w.kind + w.id, editionsUrl(w.url)).catch(() => null);
    const wt = deTitle(w.title, title) || w.title;
    const list = rel?.rows?.filter((r) => !r.reprint) || [];
    const nums = new Set(list.map((r) => r.n));
    for (const r of list) {
      if (IMPORT_VARIANT.test(r.prefix) && list.length > 1) continue;
      spec.push({ id: r.id, t: wt + (r.n != null && nums.size > 1 ? ' ' + r.n : '') });
    }
  }
  if (spec.length) {
    let e = eds.find((x) => x.tipo === 'speciale');
    const isNew = !e;
    if (!e) e = baseEd(sid('speciali'), 'Volumi speciali', 'speciale');
    const items = [...(e.items || [])];
    let next = Math.max(0, ...items.map((i) => +i.n)) + 1, added = 0;
    for (const s of spec) {
      if (items.some((i) => String(i.acId) === s.id || norm(i.t) === norm(s.t)) || (e.exclude || []).includes(s.id) || isKnown(s.id, s.t, null)) continue;
      items.push({ n: next++, t: s.t.slice(0, 120), acId: s.id, ed: info.editore || '', isbn: '' });
      added++;
    }
    if (added) { touch({ ...e, items }); (isNew ? created : updated).push(e.nome); }
  }

  // 4. la serie: link e dati mancanti
  const opUp = { ...op, animeclick: url };
  if (!opUp.autore && info.autore) opUp.autore = info.autore;
  if (!opUp.jp && info.volumi) opUp.jp = info.volumi;
  if (!opUp.jpStato && info.statoJp) opUp.jpStato = info.statoJp;
  if (info.en) opUp.en = info.en;
  if (info.orig) opUp.orig = info.orig;
  delete opUp.id;
  const stmts = [ctx.db.prepare("UPDATE opere SET data = ?, updated_at = datetime('now') WHERE id = ?").bind(JSON.stringify(opUp), operaId)];
  for (const e of save.values()) {
    const { id, ...d } = e;
    stmts.push(ctx.db.prepare(`INSERT INTO edizioni (id, opera, data, updated_at) VALUES (?,?,?, datetime('now'))
      ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`).bind(id, operaId, JSON.stringify(d)));
  }
  // copia per «Annulla»: le edizioni com'erano prima e quelle nuove da togliere
  if (save.size) {
    const undo = { before: [...save.keys()].filter((id) => before.has(id)).map((id) => before.get(id)), created: [...save.keys()].filter((id) => !before.has(id)), op: { ...op } };
    stmts.push(ctx.db.prepare("INSERT INTO import_undo (opera, data, at) VALUES (?,?, datetime('now')) ON CONFLICT(opera) DO UPDATE SET data = excluded.data, at = excluded.at").bind(operaId, JSON.stringify(undo)));
    stmts[0] = ctx.db.prepare("UPDATE opere SET data = ?, updated_at = datetime('now') WHERE id = ?").bind(JSON.stringify({ ...opUp, annulla: new Date().toISOString() }), operaId);
  }
  await ctx.db.batch(stmts);
  return json({ url, title, related: related.map((r) => r.title), created, updated, editions: [...save.keys()], undo: save.size > 0 });
}

// Prezzi di copertina dei volumi (dalla stessa pagina edizioni, con la copia salvata)
export async function prices(ctx) {
  let r = await loadRows(ctx, ctx.params.opera);
  if (!r.rows.some((x) => 'price' in x)) r = await loadRows(ctx, ctx.params.opera, true);
  return json({ rows: r.rows.filter((x) => x.price).map(({ id, prefix, n, reprint, price }) => ({ id, prefix, n, reprint, price })) });
}

// Copertina più nitida: quando la ingrandisci, l'app chiede di cercarne una versione più grande
// (AnimeClick a piena risoluzione, Open Library grande, Google Books grande). La sostituisce solo se è davvero più grande.
export async function hdCover(ctx) {
  const c = coverParts(ctx.params.id);
  const cur = await ctx.db.prepare('SELECT length(b64) AS len, source FROM covers WHERE id = ?').bind(c.id).first();
  if (!cur) throw notFound('Copertina non trovata');
  // una foto fatta da te resta quella
  if (/foto/.test(cur.source || '')) return json({ cover: null });
  const row = await ctx.db.prepare('SELECT e.opera, e.data, o.data AS op FROM edizioni e LEFT JOIN opere o ON o.id = e.opera WHERE e.id = ?').bind(c.ed).first();
  if (!row) throw notFound('Edizione non trovata');
  const ed = JSON.parse(row.data);
  const item = ['speciale', 'mondo', 'variant'].includes(ed.tipo) ? (ed.items || []).find((i) => Number(i.n) === c.n) : null;
  // copertina ufficiale Star Comics (1200 px): quella della griglia resta com'è
  const hd = await resolveHd(ctx, c.id, JSON.parse(row.op || '{}'), ed, item, c.n);
  if (hd) return json({ cover: null, hd });
  if (/ hd$/.test(cur.source || '')) return json({ cover: null });
  const urls = [];
  // AnimeClick: l'immagine intera del volume collegato
  try {
    if (ed.ac || item?.acId) {
      const { rows } = await loadRows(ctx, row.opera);
      const r = item?.acId ? rows.find((x) => x.id === String(item.acId)) : rows.find((x) => x.prefix === ed.ac && x.n === c.n && !x.reprint);
      if (r?.img) urls.push(...sizes(r.img));
    }
  } catch {}
  // dal codice del volume
  const isbn = item?.isbn || ed.isbns?.[c.n] || (await ctx.db.prepare("SELECT json_extract(data,'$.isbn') AS i FROM copie WHERE ed = ? AND json_extract(data,'$.n') = ? AND json_extract(data,'$.isbn') <> '' LIMIT 1").bind(c.ed, c.n).first('i'));
  if (isbn) { try { for (const u of (await lookupIsbn(ctx, normIsbn(isbn))).covers || []) urls.push(...sizes(u)); } catch {} }
  let best = null;
  for (const u of [...new Set(urls)].slice(0, 6)) {
    const img = await downloadImage(ctx, u);
    if (img && img.b64.length > (best?.b64.length || 0)) best = img;
  }
  // segno comunque che ci ho provato, così non si riprova a ogni ingrandimento
  if (!best || best.b64.length < cur.len * 1.3) {
    await ctx.db.prepare("UPDATE covers SET source = COALESCE(source, '') || ' hd' WHERE id = ?").bind(c.id).run();
    return json({ cover: null });
  }
  return json({ cover: await saveCover(ctx, c, best.mime, best.b64, best.source + ' hd') });
}

// Tutti i volumi della pagina edizioni (per scegliere cosa aggiungere a un'edizione speciale)
export async function rowsList(ctx) {
  const r = await loadRows(ctx, ctx.params.opera, ctx.url.searchParams.get('refresh') === '1');
  const out = r.rows.map(({ id, t, prefix, n, reprint, img }) => ({ id, t, prefix, n, reprint, cover: !!img }));
  const ed = ctx.url.searchParams.get('ed');
  if (ed) out.push(...(await ownWorks(ctx, ctx.params.opera, checkId(ed, 'Edizione'))).filter((x) => !out.some((y) => y.id === x.id)));
  return json({ stale: !!r.stale, rows: out });
}
// Spin-off che hai già in un'edizione (per esempio One Piece Campus): su AnimeClick sono opere a parte, con la loro pagina.
// Si legge anche quella, così si vedono i volumi nuovi. «own» è il titolo con cui l'app li raggruppa.
async function ownWorks(ctx, operaId, edId) {
  const row = await ctx.db.prepare('SELECT e.data AS ed, o.data AS op FROM edizioni e JOIN opere o ON o.id = e.opera WHERE e.id = ? AND e.opera = ?').bind(edId, operaId).first();
  if (!row) return [];
  const ed = JSON.parse(row.ed), serie = JSON.parse(row.op).nome || '';
  if (ed.tipo !== 'speciale') return [];
  const bases = new Map();
  for (const i of ed.items || []) {
    if (!+i.nv && !/\d\s*$/.test(i.t || '')) continue; // solo quelli in più volumi
    const b = baseT(i.t);
    if (norm(b)) bases.set(norm(b), b);
  }
  const lists = await Promise.all([...bases.values()].slice(0, 10).map(async (b) => {
    const names = norm(b).startsWith(norm(serie)) ? [b] : [`${serie} ${b}`, b];
    const w = parseSearch(await getHtml(ctx, 'https://www.animeclick.it/cerca?name=' + encodeURIComponent(names[0])))
      .find((x) => x.kind === 'manga' && names.some((t) => norm(t) === norm(x.title)));
    if (!w) return [];
    const rel = await rowsFor(ctx, operaId + '~' + w.kind + w.id, editionsUrl(w.url), true).catch(() => null);
    return (rel?.rows || []).filter((x) => x.n != null && names.some((t) => norm(t) === norm(x.prefix)))
      .map(({ id, t, prefix, n, reprint, img }) => ({ id, t, prefix, n, reprint, cover: !!img, own: b }));
  }));
  return lists.flat();
}

// Annulla l'ultimo «Carica da AnimeClick» della serie: rimette le edizioni com'erano e toglie quelle create
export async function undoImport(ctx) {
  const operaId = checkId(ctx.params.opera, 'Serie');
  const r = await ctx.db.prepare('SELECT data FROM import_undo WHERE opera = ?').bind(operaId).first('data');
  if (!r) throw notFound('Non c\'è un caricamento da annullare');
  const u = JSON.parse(r), db = ctx.db, stmts = [];
  for (const e of u.before || []) { const { id, ...d } = e; stmts.push(db.prepare("UPDATE edizioni SET data = ?, updated_at = datetime('now') WHERE id = ? AND opera = ?").bind(JSON.stringify(d), id, operaId)); }
  for (const id of u.created || []) stmts.push(db.prepare('DELETE FROM copie WHERE ed = ?').bind(id), db.prepare('DELETE FROM covers WHERE ed = ?').bind(id), db.prepare('DELETE FROM edizioni WHERE id = ? AND opera = ?').bind(id, operaId));
  stmts.push(db.prepare("UPDATE opere SET data = json_remove(data, '$.annulla'), updated_at = datetime('now') WHERE id = ?").bind(operaId));
  stmts.push(db.prepare('DELETE FROM import_undo WHERE opera = ?').bind(operaId));
  await db.batch(stmts);
  return json({ ok: true, ripristinate: (u.before || []).length, tolte: (u.created || []).length });
}

// Ripara: trova i volumi rimessi in doppio da un caricamento (stesso volume in un'altra sezione) e le edizioni create
// da AnimeClick che ripetono volumi che hai già. GET = anteprima, POST = toglie solo quello che hai confermato.
async function repairPlan(ctx, operaId) {
  const op = JSON.parse((await ctx.db.prepare('SELECT data FROM opere WHERE id = ?').bind(operaId).first('data')) || 'null');
  if (!op) throw notFound('Serie non trovata');
  const eds = (await ctx.db.prepare('SELECT id, data FROM edizioni WHERE opera = ?').bind(operaId).all()).results.map((r) => ({ ...JSON.parse(r.data), id: r.id }));
  const copies = (await ctx.db.prepare('SELECT ed, data FROM copie WHERE ed IN (SELECT id FROM edizioni WHERE opera = ?)').bind(operaId).all()).results.map((r) => ({ ed: r.ed, ...JSON.parse(r.data) }));
  const mine = (ed, n) => copies.some((c) => c.ed === ed && +c.n === +n && (c.own || c.wish || c.prezzo || c.letto));
  // le sezioni dove il caricamento aggiunge: la prima variant e la prima di speciali
  const tVar = eds.find((e) => e.tipo === 'variant')?.id, tSpec = eds.find((e) => e.tipo === 'speciale')?.id;
  const all = eds.flatMap((e) => (e.items || []).map((i) => ({ e, i, k: itemKey(itemTitle(i), i.nv ?? (e.tipo === 'variant' ? i.vol : null), op.nome) })));
  const items = [], gone = new Set(), key = (x) => x.e.id + '_' + x.i.n;
  const isT = (x) => x.e.id === tVar || x.e.id === tSpec;
  for (const a of all) {
    if (!a.i.acId || mine(a.e.id, a.i.n) || gone.has(key(a))) continue;
    const twin = all.find((b) => {
      if (b === a || gone.has(key(b))) return false;
      const same = (b.i.acId && String(b.i.acId) === String(a.i.acId)) || sameKey(a.k, b.k);
      if (!same) return false;
      if (b.e.id === a.e.id) return !b.i.acId || +b.i.n < +a.i.n; // nella stessa sezione: resta il tuo, o il primo arrivato
      if (!isT(a)) return false; // il doppione si toglie solo dove aggiunge il caricamento
      return !isT(b) || mine(b.e.id, b.i.n) || +b.i.n < +a.i.n;
    });
    if (!twin) continue;
    gone.add(key(a));
    items.push({ ed: a.e.id, edNome: a.e.nome, n: +a.i.n, t: itemTitle(a.i) + (a.i.vol ? ` (vol. ${a.i.vol})` : ''), uguale: `${twin.e.nome} · ${itemTitle(twin.i)}` });
  }
  // edizioni create dal caricamento (id della serie + "-ac-"), senza niente di tuo
  const editions = eds.filter((e) => e.id.startsWith(operaId + '-ac-') && e.id !== operaId + '-ac-main' && !copies.some((c) => c.ed === e.id && (c.own || c.wish)))
    .map((e) => {
      const others = all.filter((x) => x.e.id !== e.id);
      const vols = Math.min(+e.usciti || 0, 300);
      let doppi = 0;
      for (let k = 1; k <= vols; k++) { const kk = itemKey(`${e.nome} ${k}`, k, op.nome); if (others.some((x) => sameKey(kk, x.k))) doppi++; }
      return { id: e.id, nome: e.nome, usciti: vols, doppia: doppi > 0, doppi };
    });
  return { items, editions };
}
export async function repairPreview(ctx) {
  return json(await repairPlan(ctx, checkId(ctx.params.opera, 'Serie')));
}
export async function repairApply(ctx) {
  const operaId = checkId(ctx.params.opera, 'Serie');
  const b = await readJson(ctx.req);
  const plan = await repairPlan(ctx, operaId);
  const okEd = new Set(plan.editions.map((e) => e.id)), okIt = new Set(plan.items.map((i) => i.ed + '_' + i.n));
  const wantEd = (b.editions || []).filter((id) => okEd.has(id));
  const wantIt = (b.items || []).map(String).filter((k) => okIt.has(k));
  const db = ctx.db, stmts = [];
  for (const id of wantEd) stmts.push(db.prepare('DELETE FROM copie WHERE ed = ?').bind(id), db.prepare('DELETE FROM covers WHERE ed = ?').bind(id), db.prepare('DELETE FROM edizioni WHERE id = ?').bind(id));
  const byEd = new Map();
  for (const k of wantIt) { const i = k.lastIndexOf('_'); const ed = k.slice(0, i), n = +k.slice(i + 1); if (wantEd.includes(ed)) continue; (byEd.get(ed) || byEd.set(ed, []).get(ed)).push(n); }
  for (const [ed, ns] of byEd) {
    const d = JSON.parse(await db.prepare('SELECT data FROM edizioni WHERE id = ?').bind(ed).first('data'));
    const gone = d.items.filter((i) => ns.includes(+i.n));
    d.items = d.items.filter((i) => !ns.includes(+i.n));
    // non riproporli più da AnimeClick in questa sezione
    d.exclude = [...new Set([...(d.exclude || []), ...gone.map((i) => String(i.acId)).filter(Boolean)])];
    stmts.push(db.prepare("UPDATE edizioni SET data = ?, updated_at = datetime('now') WHERE id = ?").bind(JSON.stringify(d), ed));
    for (const n of ns) stmts.push(db.prepare('DELETE FROM covers WHERE id = ?').bind(ed + '_' + n), db.prepare("DELETE FROM copie WHERE ed = ? AND json_extract(data, '$.n') = ?").bind(ed, n));
  }
  if (stmts.length) await db.batch(stmts);
  return json({ ok: true, edizioni: wantEd.length, volumi: wantIt.length });
}
