// MyManga — AnimeClick: la pagina "edizioni" di una serie elenca tutti i volumi italiani di ogni edizione
// (blu, New Edition, Gazzetta, variant…) con la copertina. La leggiamo al massimo ogni 12 ore e ne teniamo
// solo l'elenco ridotto: titolo, numero, copertina. Uso personale, citando la fonte nell'app.
import { bad, notFound, json, readJson } from './lib.js';
import { checkId } from './library.js';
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

export async function importSeries(ctx) {
  const operaId = checkId(ctx.params.opera, 'Serie');
  const body = await readJson(ctx.req).catch(() => ({}));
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
      if (items.some((i) => String(i.acId) === r.id) || (e.exclude || []).includes(r.id)) continue;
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
      if (items.some((i) => String(i.acId) === s.id || norm(i.t) === norm(s.t)) || (e.exclude || []).includes(s.id)) continue;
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
  await ctx.db.batch(stmts);
  return json({ url, title, related: related.map((r) => r.title), created, updated, editions: [...save.keys()] });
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
  if (/foto| hd$/.test(cur.source || '')) return json({ cover: null });
  const row = await ctx.db.prepare('SELECT opera, data FROM edizioni WHERE id = ?').bind(c.ed).first();
  if (!row) throw notFound('Edizione non trovata');
  const ed = JSON.parse(row.data);
  const item = ['speciale', 'mondo', 'variant'].includes(ed.tipo) ? (ed.items || []).find((i) => Number(i.n) === c.n) : null;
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
  return json({ stale: !!r.stale, rows: r.rows.map(({ id, t, prefix, n, reprint, img }) => ({ id, t, prefix, n, reprint, cover: !!img })) });
}
