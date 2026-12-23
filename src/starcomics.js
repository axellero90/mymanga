// MyManga — copertine ufficiali di Star Comics in alta definizione (1200 px), usate solo quando si ingrandisce un volume.
// Nel database si salva solo l'indirizzo: l'immagine passa dal Worker al telefono, che poi la tiene in memoria.
import { notFound } from './lib.js';

const HOST = 'https://www.starcomics.com';
const UA = { 'user-agent': 'MyManga/1.0 (collezione personale)' };
const doFetch = (ctx) => ctx.env.FETCH || fetch;
export const slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '-').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const KINDS = ['variant', 'limited', 'celebration', 'collector'];
// solo le immagini «…-1200px»: per molti volumi vecchi (One Piece 45-94, Party 1-5) quella ufficiale è larga appena 184 px
const IMG_RE = /^https:\/\/www\.starcomics\.com\/files\/immagini\/fumetti-cover\/[A-Za-z0-9%_.~-]+-1200px(?:-\d+)?$/;

// testo di una pagina; '' se non esiste (404). Se il sito non risponde lancia un errore, così si riprova un'altra volta
async function page(ctx, path) {
  const r = await doFetch(ctx)(HOST + path, { headers: { accept: 'text/html', ...UA } });
  if (r.status === 404) return '';
  if (!r.ok) throw new Error('Star Comics ' + r.status);
  return r.text();
}
const links = (html) => [...html.matchAll(/href\s*=\s*"(?:https:\/\/www\.starcomics\.com)?\/fumetto\/([a-z0-9-]+)"/gi)].map((m) => m[1].toLowerCase());

// tutti i volumi di una serie (pagine da 20), con la copia salvata per 3 giorni
async function listing(ctx, s) {
  const key = '~sc~' + s;
  const c = await ctx.db.prepare("SELECT rows FROM ac_cache WHERE opera = ? AND fetched_at > datetime('now', '-3 days')").bind(key).first('rows');
  if (c) return JSON.parse(c);
  const path = '/titoli-fumetti/' + s, first = await page(ctx, path);
  const last = Math.min(10, Math.max(1, ...[...first.matchAll(/[?&](?:amp;)?pagina=(\d+)/g)].map((m) => +m[1])));
  const rest = await Promise.all(Array.from({ length: last - 1 }, (_, i) => page(ctx, `${path}?pagina=${i + 2}`)));
  // solo i volumi di questa serie: nelle pagine ci sono anche i consigliati
  const rows = [...new Set([first, ...rest].flatMap(links))].filter((x) => ('-' + x + '-').includes('-' + s + '-'));
  await ctx.db.prepare("INSERT INTO ac_cache (opera, url, rows, fetched_at) VALUES (?,?,?, datetime('now')) ON CONFLICT(opera) DO UPDATE SET url = excluded.url, rows = excluded.rows, fetched_at = excluded.fetched_at")
    .bind(key, HOST + path, JSON.stringify(rows)).run();
  return rows;
}

// cosa cercare per un volume: serie sul sito, numero, tipo di variant. null = non è un volume Star Comics
export function target(op, ed, item, n) {
  // editore non scritto: negli elenchi (spin-off, variant) si prova lo stesso, tanto conta il titolo esatto sul sito
  const editore = (item && item.ed) || ed.editore || '';
  if (editore ? !/star\s*comics/i.test(editore) : !item) return null;
  if (ed.lingua && !/ital/i.test(ed.lingua)) return null;
  const serie = slug(op.nome);
  if (!serie) return null;
  if (ed.tipo === 'variant') {
    const kind = KINDS.find((k) => slug(item?.t).includes(k));
    return item && +item.vol && kind && !/new-edition|deluxe/.test(slug(item.t)) ? { series: [serie], n: +item.vol, kind } : null;
  }
  if (ed.tipo === 'mondo') return null;
  if (!item) return { series: [slug(ed.ac) || (ed.tipo === 'regolare' && !/new|deluxe|gold|silver/i.test(ed.nome || '') ? serie : serie + '-' + slug(ed.nome))], n, kind: '' };
  const m = /^(.*\S)\s+(\d{1,4})\s*$/.exec(String(item.t || ''));
  const base = slug(m ? m[1] : item.t), num = +item.nv || (m ? +m[2] : null);
  if (!base) return null;
  return { series: base.startsWith(serie) ? [base] : [serie + '-' + base, base], n: num, kind: '' };
}
export const pick = (rows, s, n, kind) => {
  const re = new RegExp(`(?:^|-)${s}-${n}${kind ? `-(?:[a-z0-9]+-)*${kind}(?:-[a-z0-9]+)*` : ''}$`);
  const hit = rows.filter((x) => re.test(x));
  return hit.length === 1 || (hit.length && !kind) ? hit[0] : null; // variant: solo se non ci sono dubbi
};

async function find(ctx, t) {
  for (const s of t.series) {
    const p = t.n == null ? s : pick(await listing(ctx, s), s, t.n, t.kind);
    if (!p) continue;
    const m = /<meta\b[^>]*property\s*=\s*"og:image"[^>]*>/i.exec(await page(ctx, '/fumetto/' + p));
    const u = m && /content\s*=\s*"([^"]+)"/i.exec(m[0])?.[1];
    if (u && IMG_RE.test(u)) return u;
  }
  return '';
}

// versione (data) della copertina in alta definizione di un volume, o null se non c'è
export async function resolveHd(ctx, id, op, ed, item, n) {
  const t = target(op, ed, item, n);
  if (!t) return null;
  const k = JSON.stringify(t); // se il volume cambia titolo o numero si cerca di nuovo
  const cur = await ctx.db.prepare("SELECT k, url, updated_at, updated_at > datetime('now', '-14 days') AS fresh FROM covers_hd WHERE id = ?").bind(id).first();
  // un indirizzo salvato prima di escludere le immagini piccole non vale più: si cerca di nuovo
  if (cur && cur.k === k && (cur.url ? IMG_RE.test(cur.url) : cur.fresh)) return cur.url ? cur.updated_at : null;
  let url;
  try { url = await find(ctx, t); } catch { return null; }
  await ctx.db.prepare("INSERT INTO covers_hd (id, k, url, updated_at) VALUES (?,?,?, datetime('now')) ON CONFLICT(id) DO UPDATE SET k = excluded.k, url = excluded.url, updated_at = excluded.updated_at").bind(id, k, url).run();
  return url ? ctx.db.prepare('SELECT updated_at FROM covers_hd WHERE id = ?').bind(id).first('updated_at') : null;
}

export async function getHd(ctx) {
  const url = await ctx.db.prepare('SELECT url FROM covers_hd WHERE id = ?').bind(ctx.params.id).first('url');
  if (!url || !IMG_RE.test(url)) throw notFound('Copertina non trovata');
  let r;
  try { r = await doFetch(ctx)(url, { redirect: 'manual', headers: UA }); } catch { throw notFound('Copertina non raggiungibile'); }
  const type = (r.headers.get('content-type') || 'image/jpeg').split(';')[0].trim().toLowerCase();
  if (r.status !== 200 || !['image/jpeg', 'image/png', 'image/webp', 'application/octet-stream'].includes(type)) throw notFound('Copertina non raggiungibile');
  return new Response(r.body, { headers: { 'content-type': type.startsWith('image/') ? type : 'image/jpeg', 'cache-control': 'private, max-age=31536000, immutable' } });
}
