// Ritaglio automatico delle foto nel browser, senza librerie esterne (preso da Contabilità SenzaPalco):
// 1) trova il volume/foglio nella foto (lati dritti come le app di scansione, oppure zona di colore) e propone i 4 angoli,
// 2) l'utente li può spostare col dito (con la lente d'ingrandimento),
// 3) raddrizza la prospettiva. In MyManga si usa per le copertine: colori veri, risoluzione alta.

// ---------- rilevamento del foglio ----------
function otsu(hist, total) {
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0, wB = 0, best = 0, thr = 127;
  for (let i = 0; i < 256; i++) {
    wB += hist[i];
    if (!wB) continue;
    const wF = total - wB;
    if (!wF) break;
    sumB += i * hist[i];
    const mB = sumB / wB, mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) * (mB - mF);
    if (between > best) { best = between; thr = i; }
  }
  return thr;
}

function morph(mask, w, h, dilate) {
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = dilate ? 0 : 1;
      for (let dy = -1; dy <= 1 && (dilate ? !v : v); dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx, yy = y + dy;
          const m = xx < 0 || yy < 0 || xx >= w || yy >= h ? 0 : mask[yy * w + xx];
          if (dilate && m) { v = 1; break; }
          if (!dilate && !m) { v = 0; break; }
        }
      }
      out[y * w + x] = v;
    }
  }
  return out;
}

// componente più grande di una maschera binaria: { id, n, lab }
function largestComponent(mask, w, h) {
  const lab = new Int32Array(w * h);
  const stack = new Int32Array(w * h);
  let bestId = 0, bestN = 0, id = 0;
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p] || lab[p]) continue;
    id++;
    let n = 0, sp = 0;
    stack[sp++] = p; lab[p] = id;
    while (sp) {
      const q = stack[--sp]; n++;
      const x = q % w, y = (q - x) / w;
      if (x > 0 && mask[q - 1] && !lab[q - 1]) { lab[q - 1] = id; stack[sp++] = q - 1; }
      if (x < w - 1 && mask[q + 1] && !lab[q + 1]) { lab[q + 1] = id; stack[sp++] = q + 1; }
      if (y > 0 && mask[q - w] && !lab[q - w]) { lab[q - w] = id; stack[sp++] = q - w; }
      if (y < h - 1 && mask[q + w] && !lab[q + w]) { lab[q + w] = id; stack[sp++] = q + w; }
    }
    if (n > bestN) { bestN = n; bestId = id; }
  }
  return { id: bestId, n: bestN, lab };
}

// dai pixel della componente, due modi di trovare gli angoli: lungo le diagonali (foglio dritto o poco ruotato)
// e lungo gli assi (foglio ruotato di circa 45°); si tiene quello che "riempie" meglio la forma
function quadsOf(comp, w, h) {
  const { id, lab } = comp;
  let a = [Infinity], b = [-Infinity], c = [-Infinity], d = [Infinity];
  let l = [Infinity], r = [-Infinity], t = [Infinity], bo = [-Infinity];
  for (let p = 0; p < lab.length; p++) {
    if (lab[p] !== id) continue;
    const x = p % w, y = (p - x) / w;
    const s = x + y, df = x - y;
    if (s < a[0]) a = [s, x, y];
    if (s > b[0]) b = [s, x, y];
    if (df > c[0]) c = [df, x, y];
    if (df < d[0]) d = [df, x, y];
    if (x < l[0]) l = [x, x, y];
    if (x > r[0]) r = [x, x, y];
    if (y < t[0]) t = [y, x, y];
    if (y > bo[0]) bo = [y, x, y];
  }
  const norm = (pt) => [(pt[1] + 0.5) / w, (pt[2] + 0.5) / h];
  return [[a, c, b, d].map(norm), [t, r, bo, l].map(norm)];
}

// restituisce 4 angoli [TL, TR, BR, BL] in coordinate relative (0..1), oppure null
export function detectDocument(img) {
  // prima i lati dritti (il metodo più preciso); se non c'è un foglio convincente, le zone di colore
  const lq = lineQuads(img)[0];
  const rq = detectByRegion(img);
  if (!lq || lq.mean < 0.6) return rq.length ? rq[0].quad : null;
  // se una zona di colore coincide col foglio trovato, i suoi angoli sono quelli veri anche quando
  // la carta è un po' curva (le linee dritte seguono il tratto più lungo del lato, non l'angolo)
  const near = (q) => Math.max(...q.map((p, i) => Math.hypot(p[0] - lq.quad[i][0], p[1] - lq.quad[i][1])));
  const match = rq.filter((r) => near(r.quad) < 0.09).sort((a, b) => near(a.quad) - near(b.quad))[0];
  return match ? match.quad : lq.quad;
}

function detectByRegion(img) {
  const max = 260;
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const w = Math.max(8, Math.round(img.width * scale)), h = Math.max(8, Math.round(img.height * scale));
  const d = smallPixels(img, w, h);
  const N = w * h;
  // colore tipico del bordo della foto = sfondo (tavolo)
  const border = [];
  for (let x = 0; x < w; x += 2) { border.push(x, x + (h - 1) * w); }
  for (let y = 0; y < h; y += 2) { border.push(y * w, y * w + w - 1); }
  const med = (k) => { const v = border.map((p) => d[p * 4 + k]).sort((x, y) => x - y); return v[v.length >> 1]; };
  const bgR = med(0), bgG = med(1), bgB = med(2);

  // maschere candidate: (1) chiaro e poco colorato, (2) diverso dal colore del bordo
  const sA = new Uint8Array(N), sB = new Uint8Array(N);
  const hA = new Uint32Array(256), hB = new Uint32Array(256);
  for (let i = 0, p = 0; p < N; i += 4, p++) {
    const r0 = d[i], g0 = d[i + 1], b0 = d[i + 2];
    const mx = Math.max(r0, g0, b0), mn = Math.min(r0, g0, b0);
    const va = Math.max(0, Math.min(255, Math.round(0.299 * r0 + 0.587 * g0 + 0.114 * b0 - 0.6 * (mx - mn))));
    const vb = Math.min(255, Math.round(Math.hypot(r0 - bgR, g0 - bgG, b0 - bgB) * 0.8));
    sA[p] = va; hA[va]++; sB[p] = vb; hB[vb]++;
  }
  // soglie a due livelli: la prima spesso separa solo l'inchiostro scuro da tutto il resto,
  // la seconda (calcolata sulla parte chiara) separa la carta dal tavolo chiaro
  const above = (hist, t) => { const out = new Uint32Array(256); let n = 0; for (let i = t + 1; i < 256; i++) { out[i] = hist[i]; n += hist[i]; } return [out, n]; };
  const tA = otsu(hA, N), tB = Math.max(18, otsu(hB, N));
  const [hA2, nA2] = above(hA, tA), [hB2, nB2] = above(hB, tB);
  const tA2 = nA2 ? otsu(hA2, nA2) : 255, tB2 = nB2 ? otsu(hB2, nB2) : 255;
  const masks = [[sA, tA], [sA, tA2], [sB, tB], [sB, tB2]].filter(([, t]) => t < 250).map(([sc, t]) => sc.map((v) => (v > t ? 1 : 0)));

  const found = [];
  for (let mask of masks) {
    // chiude i buchi lasciati dal testo e toglie i puntini isolati
    mask = morph(morph(mask, w, h, true), w, h, true);
    mask = morph(morph(mask, w, h, false), w, h, false);
    const comp = largestComponent(mask, w, h);
    if (!comp.id || comp.n < N * 0.04 || comp.n > N * 0.97) continue;
    // una forma che tocca gran parte del bordo della foto è il tavolo, non il foglio
    // (si guarda una fascia di 4 pixel: l'erosione toglie sempre la riga più esterna)
    let touch = 0;
    const B = 4, at = (x, y) => comp.lab[y * w + x] === comp.id;
    for (let x = 0; x < w; x++) { let t = false, b = false; for (let k = 0; k < B; k++) { t ||= at(x, k); b ||= at(x, h - 1 - k); } touch += t + b; }
    for (let y = 0; y < h; y++) { let l = false, r = false; for (let k = 0; k < B; k++) { l ||= at(k, y); r ||= at(w - 1 - k, y); } touch += l + r; }
    if (touch / (2 * (w + h)) > 0.35) continue;
    for (const quad of quadsOf(comp, w, h)) {
      const qa = polyArea(quad);
      if (qa < 0.05 || qa > 0.995 || !isConvex(quad) || !isRectLike(quad, w, h)) continue;
      // quanto la forma trovata riempie il quadrilatero: un foglio vero sta vicino a 1
      const fill = comp.n / (qa * N);
      if (fill < 0.88 || fill > 1.12) continue;
      found.push({ quad, score: Math.min(fill, 1 / fill) * Math.sqrt(qa) });
    }
  }
  return found.sort((a, b) => b.score - a.score);
}

// un foglio fotografato resta un quadrilatero "quasi rettangolo": angoli tra 55° e 125°
function isRectLike(q, w, h) {
  const P = q.map(([x, y]) => [x * w, y * h]);
  for (let i = 0; i < 4; i++) {
    const a = P[(i + 3) % 4], b = P[i], c = P[(i + 1) % 4];
    const v1 = [a[0] - b[0], a[1] - b[1]], v2 = [c[0] - b[0], c[1] - b[1]];
    const cos = (v1[0] * v2[0] + v1[1] * v2[1]) / (Math.hypot(...v1) * Math.hypot(...v2) || 1);
    const ang = Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI;
    if (ang < 55 || ang > 125) return false;
  }
  return true;
}

function polyArea(q) {
  let a = 0;
  for (let i = 0; i < 4; i++) { const [x1, y1] = q[i], [x2, y2] = q[(i + 1) % 4]; a += x1 * y2 - x2 * y1; }
  return Math.abs(a) / 2;
}
function isConvex(q) {
  let sign = 0;
  for (let i = 0; i < 4; i++) {
    const [ax, ay] = q[i], [bx, by] = q[(i + 1) % 4], [cx, cy] = q[(i + 2) % 4];
    const z = (bx - ax) * (cy - by) - (by - ay) * (cx - bx);
    if (Math.abs(z) < 1e-9) continue;
    if (!sign) sign = Math.sign(z); else if (Math.sign(z) !== sign) return false;
  }
  return true;
}

// ---------- metodo sui lati dritti (come le app di scansione) ----------
// i lati di un foglio sono linee lunghe e dritte anche quando il contrasto col tavolo è debole
// (carta bianca su tavolo bianco): si cercano le linee nella foto (trasformata di Hough),
// si provano le combinazioni di 4 linee e si tiene il quadrilatero più grande
// i cui lati sono davvero percorsi da un contorno
// rimpicciolisce a metà per volta: un solo salto da 4000 a 480 pixel crea grana che sembra contorni
function smallPixels(img, w, h) {
  let src = img, sw = img.width, sh = img.height;
  while (sw > w * 2.5) {
    const c = document.createElement('canvas');
    c.width = Math.round(sw / 2); c.height = Math.round(sh / 2);
    c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
    src = c; sw = c.width; sh = c.height;
  }
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const cg = cv.getContext('2d', { willReadFrequently: true });
  cg.drawImage(src, 0, 0, w, h);
  return cg.getImageData(0, 0, w, h).data;
}

const angDiff = (a, b) => { const d = Math.abs(a - b) % 180; return Math.min(d, 180 - d); };

// mode 'lum': luminosità; mode 'tinta': solo il colore (carta e tavolo hanno quasi sempre una tinta diversa,
// mentre il testo nero o grigio non ha tinta e quindi sparisce)
function edgeField(d, w, h, mode) {
  const N = w * h;
  const blur = (a) => {
    // sfocatura (due passaggi di media 3×3, separabile): toglie la grana senza spostare i bordi
    const b = new Float32Array(N);
    for (let pass = 0; pass < 2; pass++) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x; b[p] = (a[x > 0 ? p - 1 : p] + a[p] + a[x < w - 1 ? p + 1 : p]) / 3; }
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = y * w + x; a[p] = (b[y > 0 ? p - w : p] + b[p] + b[y < h - 1 ? p + w : p]) / 3; }
    }
    return a;
  };
  const chans = [];
  if (mode === 'lum') {
    const a = new Float32Array(N);
    for (let i = 0, p = 0; p < N; i += 4, p++) a[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
    chans.push(blur(a));
  } else {
    const a = new Float32Array(N), b = new Float32Array(N);
    for (let i = 0, p = 0; p < N; i += 4, p++) { a[p] = 3 * (d[i + 2] - d[i]); b[p] = 1.5 * (2 * d[i + 1] - d[i] - d[i + 2]); }
    chans.push(blur(a), blur(b));
  }
  const mag = new Float32Array(N), ang = new Uint8Array(N);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const p = y * w + x;
    let bx = 0, by = 0, bm = -1;
    for (const c of chans) {
      const gx = c[p - w + 1] + 2 * c[p + 1] + c[p + w + 1] - c[p - w - 1] - 2 * c[p - 1] - c[p + w - 1];
      const gy = c[p + w - 1] + 2 * c[p + w] + c[p + w + 1] - c[p - w - 1] - 2 * c[p - w] - c[p - w + 1];
      const m = gx * gx + gy * gy;
      if (m > bm) { bm = m; bx = gx; by = gy; }
    }
    mag[p] = Math.sqrt(bm) / 4;
    ang[p] = Math.round(((Math.atan2(by, bx) * 180 / Math.PI) + 360) % 180) % 180;
  }
  // soglia bassa: anche i bordi deboli contano, il rumore lo filtrano direzione e lunghezza delle linee
  // mediana con un istogramma (più veloce che ordinare)
  const hist = new Uint32Array(1024);
  for (let p = 0; p < N; p++) hist[Math.min(1023, Math.floor(mag[p] * 4))]++;
  let acc = 0, med = 0;
  while (med < 1023 && (acc += hist[med]) < N / 2) med++;
  const thr = Math.max(1, med / 4);
  // contorni sottili (soppressione dei non-massimi lungo il gradiente)
  const edge = new Uint8Array(N);
  for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) {
    const p = y * w + x, m = mag[p];
    if (m < thr) continue;
    const t = ang[p];
    const o = t < 23 || t >= 158 ? 1 : t < 68 ? w + 1 : t < 113 ? w : w - 1;
    if (m >= mag[p - o] && m >= mag[p + o]) edge[p] = 1;
  }
  return { w, h, edge, ang };
}

function findLines(F, maxLines) {
  const { w, h, edge, ang } = F;
  // passo di 2 pixel sulla distanza: i bordi veri sono un po' ondulati (carta piegata o arricciata)
  const D = Math.ceil(Math.hypot(w, h) / 2), R = 2 * D + 1;
  const cs = new Float32Array(180), sn = new Float32Array(180);
  for (let t = 0; t < 180; t++) { cs[t] = Math.cos(t * Math.PI / 180); sn[t] = Math.sin(t * Math.PI / 180); }
  const acc = new Uint16Array(180 * R);
  for (let p = 0; p < edge.length; p++) {
    if (!edge[p]) continue;
    const x = p % w, y = (p - x) / w, a = ang[p];
    for (let dt = -2; dt <= 2; dt++) {
      const t = (a + dt + 180) % 180;
      acc[t * R + Math.round((x * cs[t] + y * sn[t]) / 2) + D]++;
    }
  }
  const minV = Math.max(10, Math.round(Math.min(w, h) * 0.05));
  const cells = [];
  for (let i = 0; i < acc.length; i++) if (acc[i] >= minV) cells.push(i);
  cells.sort((i, j) => acc[j] - acc[i]);
  const lines = [];
  for (const i of cells) {
    const t = Math.floor(i / R), r = ((i % R) - D) * 2;
    if (lines.some((L) => {
      let dt = Math.abs(L.t - t), rr = r;
      if (dt > 90) { dt = 180 - dt; rr = -r; }
      return dt <= 4 && Math.abs(L.r - rr) <= 6;
    })) continue;
    lines.push({ t, r, v: acc[i], c: cs[t], s: sn[t] });
    if (lines.length >= maxLines) break;
  }
  return lines;
}

// lungo la linea: dove c'è un contorno con la stessa direzione (somme cumulative per misurare in fretta ogni tratto)
function lineProfile(F, L) {
  const { w, h, edge, ang } = F;
  const T = Math.ceil(Math.hypot(w, h));
  const x0 = L.r * L.c, y0 = L.r * L.s, dx = -L.s, dy = L.c;
  const P = new Uint16Array(2 * T + 2);
  for (let k = 0; k <= 2 * T; k++) {
    const tt = k - T;
    let hit = 0;
    for (let o = -4; o <= 4 && !hit; o++) {
      const x = Math.round(x0 + tt * dx + o * L.c), y = Math.round(y0 + tt * dy + o * L.s);
      if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) continue;
      const p = y * w + x;
      if (edge[p] && angDiff(ang[p], L.t) <= 20) hit = 1;
    }
    P[k + 1] = P[k] + hit;
  }
  L.T = T; L.P = P; L.x0 = x0; L.y0 = y0;
  return L;
}

function coverage(L, A, B) {
  return covT(L, (A[0] - L.x0) * -L.s + (A[1] - L.y0) * L.c, (B[0] - L.x0) * -L.s + (B[1] - L.y0) * L.c);
}
function covT(L, ta, tb) {
  const lo = Math.max(0, Math.min(2 * L.T, Math.round(Math.min(ta, tb)) + L.T));
  const hi = Math.max(0, Math.min(2 * L.T, Math.round(Math.max(ta, tb)) + L.T));
  const len = Math.max(ta, tb) - Math.min(ta, tb);
  return len < 1 ? 0 : (L.P[hi + 1] - L.P[lo]) / len;
}

function cross(L1, L2) {
  const det = L1.c * L2.s - L1.s * L2.c;
  if (Math.abs(det) < 1e-6) return null;
  return [(L1.r * L2.s - L2.r * L1.s) / det, (L1.c * L2.r - L2.c * L1.r) / det];
}

// restituisce i quadrilateri candidati con un punteggio, il migliore per primo
function lineQuads(img) {
  const scale = Math.min(1, 480 / Math.max(img.width, img.height));
  const w = Math.max(16, Math.round(img.width * scale)), h = Math.max(16, Math.round(img.height * scale));
  const px = smallPixels(img, w, h);
  let cands = [];
  for (const mode of ['tinta', 'lum']) {
    const F = edgeField(px, w, h, mode);
    const lines = findLines(F, 90);
    quadsFromField(F, lines, 0, cands);
    quadsFromField(F, lines, 45, cands);
  }
  cands.sort((a, b) => b.s0 - a.s0);
  cands = cands.slice(0, 300);
  // i lati veri separano due colori diversi (dentro la carta, fuori il tavolo) per tutta la loro lunghezza
  for (const c of cands) {
    const cx = (c.P[0][0] + c.P[1][0] + c.P[2][0] + c.P[3][0]) / 4, cy = (c.P[0][1] + c.P[1][1] + c.P[2][1] + c.P[3][1]) / 4;
    c.con = [0, 1, 2, 3].map((i) => sideContrast(px, w, h, c.P[i], c.P[(i + 1) % 4], cx, cy));
    c.score = c.s0 * (0.6 + 0.4 * (c.con[0] + c.con[1] + c.con[2] + c.con[3]) / 4);
  }
  return cands.sort((a, b) => b.score - a.score);
}

function sideContrast(px, w, h, A, B, cx, cy) {
  const dx = B[0] - A[0], dy = B[1] - A[1], len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len, ny = dx / len;
  if ((cx - (A[0] + B[0]) / 2) * nx + (cy - (A[1] + B[1]) / 2) * ny < 0) { nx = -nx; ny = -ny; }
  const col = (x, y) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 1 || y < 1 || x >= w - 1 || y >= h - 1) return null;
    let r = 0, g = 0, b = 0;
    for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) { const i = (yy * w + xx) * 4; r += px[i]; g += px[i + 1]; b += px[i + 2]; }
    return [r / 9, g / 9, b / 9];
  };
  const S = 24;
  let ok = 0;
  for (let k = 0; k < S; k++) {
    const t = 0.08 + 0.84 * k / (S - 1), x = A[0] + dx * t, y = A[1] + dy * t;
    const a = col(x + nx * 4, y + ny * 4), b = col(x - nx * 4, y - ny * 4);
    if (!a || !b) continue;
    const dl = 0.299 * (a[0] - b[0]) + 0.587 * (a[1] - b[1]) + 0.114 * (a[2] - b[2]);
    const c1 = (a[2] - a[0]) - (b[2] - b[0]), c2 = (2 * a[1] - a[0] - a[2]) - (2 * b[1] - b[0] - b[2]);
    if (Math.hypot(dl, 1.5 * c1, 0.75 * c2) > 18) ok++;
  }
  return ok / S;
}

// rot = 0: lati circa orizzontali e verticali; rot = 45: foglio ruotato di circa 45°
function quadsFromField(F, lines, rot, out) {
  const { w, h } = F;
  const H = [], V = [];
  for (const L of lines) {
    const tt = (L.t - rot + 180) % 180;
    if (tt >= 45 && tt < 135) H.push(L);
    else V.push(tt >= 135 ? { ...L, t: L.t - 180, r: -L.r, c: -L.c, s: -L.s, P: undefined } : L);
  }
  const hs = H.slice(0, 30).map((L) => L.P ? L : lineProfile(F, L)), vs = V.slice(0, 30).map((L) => L.P ? L : lineProfile(F, L));
  // incroci tra linee orizzontali e verticali, calcolati una volta sola
  const nV = vs.length, X = [], tH = [], tV = [];
  const param = (L, p) => (p[0] - L.x0) * -L.s + (p[1] - L.y0) * L.c;
  for (let i = 0; i < hs.length; i++) for (let k = 0; k < nV; k++) {
    const p = cross(hs[i], vs[k]);
    const ok = p && p[0] > -0.03 * w && p[1] > -0.03 * h && p[0] < 1.03 * w && p[1] < 1.03 * h;
    X.push(ok ? p : null); tH.push(ok ? param(hs[i], p) : 0); tV.push(ok ? param(vs[k], p) : 0);
  }
  for (let i = 0; i < hs.length; i++) for (let j = 0; j < hs.length; j++) {
    const top = hs[i], bot = hs[j];
    // orizzontali: sopra e sotto; verticali: sinistra e destra (distanza misurata dall'origine)
    if (bot.r - top.r < 0.1 * h || angDiff(top.t, bot.t) > 30) continue;
    for (let k = 0; k < nV; k++) {
      const lef = vs[k], tl = X[i * nV + k], bl = X[j * nV + k];
      if (!tl || !bl) continue;
      const cl = covT(lef, tV[i * nV + k], tV[j * nV + k]);
      if (cl < 0.4) continue;
      for (let l = 0; l < nV; l++) {
        const rig = vs[l], tr = X[i * nV + l], br = X[j * nV + l];
        if (!tr || !br || rig.r - lef.r < 0.1 * w || angDiff(lef.t, rig.t) > 30) continue;
        const ct = covT(top, tH[i * nV + k], tH[i * nV + l]);
        if (ct < 0.4) continue;
        const cr = covT(rig, tV[i * nV + l], tV[j * nV + l]);
        if (cr < 0.4) continue;
        const cb = covT(bot, tH[j * nV + k], tH[j * nV + l]);
        const mean = (ct + cr + cb + cl) / 4;
        if (cb < 0.4 || mean < 0.6) continue;
        // area (in pixel, formula di Gauss): se nemmeno nel caso migliore può battere il migliore trovato, si salta
        const area = Math.abs((tl[0] * tr[1] - tr[0] * tl[1]) + (tr[0] * br[1] - br[0] * tr[1]) + (br[0] * bl[1] - bl[0] * br[1]) + (bl[0] * tl[1] - tl[0] * bl[1])) / 2 / (w * h);
        if (area < 0.04 || mean * mean * Math.sqrt(area) < 0.6 * (out.best || 0)) continue;
        const cov = [ct, cr, cb, cl];
        let P = [tl, tr, br, bl];
        // ordine orario, partendo dall'angolo più in alto a sinistra
        let sa = 0;
        for (let k = 0; k < 4; k++) { const A = P[k], B = P[(k + 1) % 4]; sa += A[0] * B[1] - B[0] * A[1]; }
        if (sa < 0) P = [P[0], P[3], P[2], P[1]];
        let k0 = 0;
        for (let k = 1; k < 4; k++) if (P[k][0] + P[k][1] < P[k0][0] + P[k0][1]) k0 = k;
        P = [0, 1, 2, 3].map((k) => P[(k + k0) % 4]);
        const q = P.map(([x, y]) => [Math.min(1, Math.max(0, x / w)), Math.min(1, Math.max(0, y / h))]);
        const qa = polyArea(q);
        if (qa < 0.04 || !isConvex(q) || !isRectLike(q, w, h)) continue;
        // anche le estremità dei lati devono avere il contorno: un lato che "sborda" oltre l'angolo del foglio è sbagliato
        const lerp = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
        const ends = [[top, tl, tr], [rig, tr, br], [bot, br, bl], [lef, bl, tl]].map(([L, A, B]) => (coverage(L, A, lerp(A, B, 0.2)) + coverage(L, lerp(A, B, 0.8), B)) / 2);
        const endMean = (ends[0] + ends[1] + ends[2] + ends[3]) / 4;
        const s0 = mean * mean * Math.sqrt(qa) * (0.5 + 0.5 * endMean);
        out.push({ quad: q, P, qa, cov, mean, ends, s0 });
        if (s0 > (out.best || 0)) out.best = s0;
      }
    }
  }
}

// ---------- prospettiva ----------
// omografia che porta il rettangolo di uscita (0,0)-(W,H) sui 4 punti della foto
function homography(src, dst) {
  const A = [], B = [];
  for (let i = 0; i < 4; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); B.push(u);
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y]); B.push(v);
  }
  // eliminazione di Gauss
  const n = 8;
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
    [A[i], A[p]] = [A[p], A[i]]; [B[i], B[p]] = [B[p], B[i]];
    for (let r = i + 1; r < n; r++) {
      const f = A[r][i] / A[i][i];
      for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
      B[r] -= f * B[i];
    }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = B[i];
    for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c];
    x[i] = s / A[i][i];
  }
  return [...x, 1];
}

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// quad in pixel della sorgente; restituisce un canvas raddrizzato
export function warpDocument(source, quad, maxSide = 1800) {
  const [tl, tr, br, bl] = quad;
  let W = Math.max(dist(tl, tr), dist(bl, br));
  let H = Math.max(dist(tl, bl), dist(tr, br));
  const s = Math.min(1, maxSide / Math.max(W, H));
  W = Math.max(1, Math.round(W * s)); H = Math.max(1, Math.round(H * s));
  const sw = source.width, sh = source.height;
  const sg = source.getContext('2d', { willReadFrequently: true });
  const sd = sg.getImageData(0, 0, sw, sh).data;
  const m = homography([[0, 0], [W, 0], [W, H], [0, H]], quad);
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  const og = out.getContext('2d');
  const od = og.createImageData(W, H);
  const o = od.data;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const den = m[6] * x + m[7] * y + 1;
      let u = (m[0] * x + m[1] * y + m[2]) / den;
      let v = (m[3] * x + m[4] * y + m[5]) / den;
      u = Math.min(sw - 1.001, Math.max(0, u)); v = Math.min(sh - 1.001, Math.max(0, v));
      const x0 = u | 0, y0 = v | 0, fx = u - x0, fy = v - y0;
      const i00 = (y0 * sw + x0) * 4, i10 = i00 + 4, i01 = i00 + sw * 4, i11 = i01 + 4;
      const k = (y * W + x) * 4;
      for (let ch = 0; ch < 3; ch++) {
        const a = sd[i00 + ch] + (sd[i10 + ch] - sd[i00 + ch]) * fx;
        const b = sd[i01 + ch] + (sd[i11 + ch] - sd[i01 + ch]) * fx;
        o[k + ch] = a + (b - a) * fy;
      }
      o[k + 3] = 255;
    }
  }
  og.putImageData(od, 0, 0);
  return out;
}

// "documento": foglio bianco e testo scuro, togliendo ombre e luce non uniforme
export function enhanceDocument(canvas) {
  const w = canvas.width, h = canvas.height;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  const gray = new Float32Array(w * h);
  for (let i = 0, p = 0; i < d.length; i += 4, p++) gray[p] = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  // sfondo stimato su una versione piccola e sfocata (massimi locali = carta)
  const f = 16, bw = Math.ceil(w / f), bh = Math.ceil(h / f);
  const bg = new Float32Array(bw * bh);
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      let mx = 0;
      for (let y = by * f; y < Math.min(h, (by + 1) * f); y += 2) for (let x = bx * f; x < Math.min(w, (bx + 1) * f); x += 2) mx = Math.max(mx, gray[y * w + x]);
      bg[by * bw + bx] = mx;
    }
  }
  const bg2 = new Float32Array(bw * bh);
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      let s = 0, n = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
        const xx = bx + dx, yy = by + dy;
        if (xx >= 0 && yy >= 0 && xx < bw && yy < bh) { s += bg[yy * bw + xx]; n++; }
      }
      bg2[by * bw + bx] = s / n;
    }
  }
  for (let y = 0, p = 0; y < h; y++) {
    for (let x = 0; x < w; x++, p++) {
      const fx = Math.min(bw - 1.001, Math.max(0, x / f - 0.5)), fy = Math.min(bh - 1.001, Math.max(0, y / f - 0.5));
      const x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0;
      const b = (bg2[y0 * bw + x0] * (1 - ax) + bg2[y0 * bw + x0 + 1] * ax) * (1 - ay) + (bg2[(y0 + 1) * bw + x0] * (1 - ax) + bg2[(y0 + 1) * bw + x0 + 1] * ax) * ay;
      let v = Math.min(1, gray[p] / Math.max(40, b));
      // curva: il grigio chiaro diventa bianco, il testo si scurisce
      v = v > 0.88 ? 1 : Math.pow(v / 0.88, 2.2);
      const c = Math.round(v * 255);
      const i = p * 4;
      d[i] = d[i + 1] = d[i + 2] = c;
    }
  }
  g.putImageData(img, 0, 0);
  return canvas;
}

// ---------- finestra di ritaglio ----------
function loadImage(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const i = new Image();
    i.onload = () => { res(i); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    i.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Immagine non leggibile. Usa JPG, PNG, WEBP o PDF.')); };
    i.src = url;
  });
}

// Mostra la foto con i 4 angoli da sistemare. Restituisce un File ritagliato, il file originale ("foto intera") o null se annullato.
export async function scanDialog(file, opt = {}) {
  const T = { title: 'Ritaglia lo scontrino', found: 'Ho trovato lo scontrino: sposta gli angoli se serve', manual: 'Sposta i 4 angoli sui bordi dello scontrino', enhance: true, maxSide: 1800, quality: 0.85, name: 'scontrino', maxSrc: 2600, ...opt };
  const img = await loadImage(file);
  // copia di lavoro a risoluzione contenuta (memoria dei telefoni)
  const maxSrc = T.maxSrc;
  const sc = Math.min(1, maxSrc / Math.max(img.naturalWidth, img.naturalHeight));
  const src = document.createElement('canvas');
  src.width = Math.round(img.naturalWidth * sc); src.height = Math.round(img.naturalHeight * sc);
  src.getContext('2d').drawImage(img, 0, 0, src.width, src.height);
  const found = detectDocument(src);
  let quad = found || [[0.06, 0.06], [0.94, 0.06], [0.94, 0.94], [0.06, 0.94]];

  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'scan-back';
    root.innerHTML = `
      <div class="scan" role="dialog" aria-label="${T.title}">
        <div class="scan-head">
          <button type="button" class="scan-x" data-act="cancel" aria-label="Annulla">✕</button>
          <b>${T.title}</b>
          <span class="scan-hint"></span>
        </div>
        <div class="scan-stage"><div class="scan-wrap"><canvas class="scan-img"></canvas><svg class="scan-svg"><polygon class="scan-poly"/></svg></div></div>
        <div class="scan-foot">
          ${T.enhance ? '<label class="scan-mode"><input type="checkbox" checked> Migliora la leggibilità (bianco e nero)</label>' : ''}
          <div class="scan-actions">
            <button type="button" class="btn" data-act="full">Usa foto intera</button>
            <button type="button" class="btn primary" data-act="ok">Ritaglia</button>
          </div>
        </div>
      </div>`;
    document.body.append(root);
    const hint = root.querySelector('.scan-hint');
    hint.textContent = found ? T.found : T.manual;
    const stage = root.querySelector('.scan-stage');
    const wrap = root.querySelector('.scan-wrap');
    const view = root.querySelector('.scan-img');
    const svg = root.querySelector('.scan-svg');
    const poly = root.querySelector('.scan-poly');
    const handles = quad.map((_, i) => {
      const el = document.createElement('div');
      el.className = 'scan-h';
      el.setAttribute('aria-label', ['Angolo in alto a sinistra', 'Angolo in alto a destra', 'Angolo in basso a destra', 'Angolo in basso a sinistra'][i]);
      wrap.append(el);
      return el;
    });
    let vw = 0, vh = 0;
    const layout = () => {
      const r = stage.getBoundingClientRect();
      const s = Math.min((r.width - 24) / src.width, (r.height - 24) / src.height);
      vw = Math.max(50, Math.round(src.width * s)); vh = Math.max(50, Math.round(src.height * s));
      view.width = vw; view.height = vh;
      view.getContext('2d').drawImage(src, 0, 0, vw, vh);
      wrap.style.width = vw + 'px'; wrap.style.height = vh + 'px';
      svg.setAttribute('width', vw); svg.setAttribute('height', vh); svg.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
      paint();
    };
    const paint = () => {
      poly.setAttribute('points', quad.map(([x, y]) => `${x * vw},${y * vh}`).join(' '));
      handles.forEach((el, i) => { el.style.left = quad[i][0] * vw + 'px'; el.style.top = quad[i][1] * vh + 'px'; });
    };
    // Lente d'ingrandimento : mentre si trascina un angolo mostra la zona sotto il dito, ingrandita, con un mirino
    const loupe = document.createElement('div');
    loupe.className = 'scan-loupe';
    const lc = document.createElement('canvas');
    loupe.append(lc);
    root.append(loupe);
    const LSIZE = 132, ZOOM = 3;
    const drawLoupe = (i) => {
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const px = Math.round(LSIZE * dpr);
      if (lc.width !== px) { lc.width = px; lc.height = px; }
      const g = lc.getContext('2d');
      const [qx, qy] = quad[i];
      // in pixel della foto: quanto della foto entra nella lente
      const k = src.width / vw;                // pixel foto per pixel a schermo
      const span = (LSIZE / ZOOM) * k;         // lato della zona di foto mostrata
      const cx = qx * src.width, cy = qy * src.height;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.fillStyle = '#0f171c'; g.fillRect(0, 0, px, px);
      g.drawImage(src, cx - span / 2, cy - span / 2, span, span, 0, 0, px, px);
      // lati del ritaglio vicini all'angolo
      const toL = ([x, y]) => [(x * src.width - cx) / span * px + px / 2, (y * src.height - cy) / span * px + px / 2];
      const a = toL(quad[(i + 3) % 4]), b = toL(quad[i]), c = toL(quad[(i + 1) % 4]);
      g.lineWidth = 2 * dpr; g.strokeStyle = '#ff3b45';
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.stroke();
      // mirino
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.5 * dpr;
      const m = px / 2, r = 9 * dpr;
      g.beginPath(); g.moveTo(m - r * 2, m); g.lineTo(m - r * .6, m); g.moveTo(m + r * .6, m); g.lineTo(m + r * 2, m);
      g.moveTo(m, m - r * 2); g.lineTo(m, m - r * .6); g.moveTo(m, m + r * .6); g.lineTo(m, m + r * 2); g.stroke();
      g.fillStyle = '#ff5a5a'; g.beginPath(); g.arc(m, m, 2.2 * dpr, 0, Math.PI * 2); g.fill();
    };
    const placeLoupe = (fx, fy) => {
      // sopra il dito; se non c'è spazio, di lato (dalla parte libera)
      const gap = 40, W = window.innerWidth;
      let x = fx - LSIZE / 2, y = fy - LSIZE - gap;
      if (y < 8) { y = Math.max(8, fy - LSIZE / 2); x = fx < W / 2 ? fx + gap : fx - LSIZE - gap; }
      x = Math.max(8, Math.min(W - LSIZE - 8, x));
      loupe.style.left = x + 'px'; loupe.style.top = y + 'px';
    };
    handles.forEach((el, i) => {
      // iPhone: senza questo una pressione lunga sull'angolo seleziona il testo vicino (menu Copia/Cerca/Traduci)
      el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
      el.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        window.getSelection?.().removeAllRanges();
        el.setPointerCapture(e.pointerId);
        el.classList.add('drag');
        loupe.classList.add('on');
        drawLoupe(i); placeLoupe(e.clientX, e.clientY);
        const move = (ev) => {
          const r = wrap.getBoundingClientRect();
          quad[i] = [Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height))];
          paint();
          drawLoupe(i); placeLoupe(ev.clientX, ev.clientY);
        };
        const up = () => { el.classList.remove('drag'); loupe.classList.remove('on'); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); };
        el.addEventListener('pointermove', move);
        el.addEventListener('pointerup', up);
        el.addEventListener('pointercancel', up);
      });
    });
    // niente selezione o menu del sistema dentro la finestra di ritaglio
    root.addEventListener('selectstart', (e) => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    const onResize = () => layout();
    window.addEventListener('resize', onResize);
    const done = (v) => { window.removeEventListener('resize', onResize); root.remove(); resolve(v); };
    root.addEventListener('click', async (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'cancel') done(null);
      else if (act === 'full') done(file);
      else if (act === 'ok') {
        if (!isConvex(quad) || polyArea(quad) < 0.01) { hint.textContent = 'Gli angoli si incrociano: sistemali e riprova'; return; }
        e.target.disabled = true; e.target.textContent = 'Elaboro…';
        await new Promise((r) => setTimeout(r, 30));
        const pts = quad.map(([x, y]) => [x * src.width, y * src.height]);
        let out = warpDocument(src, pts, T.maxSide);
        if (T.enhance && root.querySelector('.scan-mode input')?.checked) out = enhanceDocument(out);
        const blob = await new Promise((r) => out.toBlob(r, 'image/jpeg', T.quality));
        const base = (file.name || T.name).replace(/\.[^.]*$/, '');
        done(blob ? new File([blob], base + '-scansione.jpg', { type: 'image/jpeg' }) : file);
      }
    });
    requestAnimationFrame(layout);
  });
}
