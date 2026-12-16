// Retouche par exemples, sans IA (reprise de l'atelier du podz 61, pods/filbateman/atelier/slides.ts, 15/12) :
// efface ses textes blancs posés sur ses photos pleine page.

/**
 * Retouche par exemples, sans IA, en deux temps :
 * 1. `combler` (Criminisi, Pérez et Toyama, 2004) : le trou est comblé du bord
 *    vers l'intérieur, les contours d'abord ; à chaque pas, le carré au bord
 *    du trou prend le carré de photo intacte le plus ressemblant dans un rayon
 *    de `rayon` px, qui recopie ses pixels dans le trou ;
 * 2. `voter` (Wexler, Shechtman et Irani, 2007, recherche PatchMatch de Barnes
 *    et al., 2009) : chaque petit carré qui touche le trou cherche son plus
 *    proche carré intact, et chaque pixel du trou prend la moyenne pondérée de
 *    ce que ses carrés y mettent : les coutures entre carrés recopiés se
 *    fondent, la texture reste nette.
 * Les sources sont toujours des carrés entièrement hors du trou d'origine.
 */
export function inpainter(d: Uint8ClampedArray, masque: Uint8Array, W: number, Hh: number) {
  // Réglages essayés sur lo-003 (01/12) : des carrés de 9 px pour combler, de 11 px pour voter (les plus petits laissent des pointes).
  combler(d, masque, W, Hh, 4, 64);
  voter(d, masque, W, Hh, 5, 96, 4);
}
/** Table cumulée d'un masque : `vide(x, y, demi)` dit si le carré centré en (x, y) est dans l'image et entièrement hors du masque. */
function carresIntacts(masque: Uint8Array, W: number, Hh: number) {
  const S = new Int32Array((W + 1) * (Hh + 1));
  for (let j = 0; j < Hh; j++) {
    let ligne = 0;
    for (let i = 0; i < W; i++) {
      ligne += masque[j * W + i];
      S[(j + 1) * (W + 1) + i + 1] = S[j * (W + 1) + i + 1] + ligne;
    }
  }
  return (x: number, y: number, demi: number) => {
    const x0 = x - demi, y0 = y - demi, x1 = x + demi + 1, y1 = y + demi + 1;
    if (x0 < 0 || y0 < 0 || x1 > W || y1 > Hh) return false;
    return S[y1 * (W + 1) + x1] - S[y0 * (W + 1) + x1] - S[y1 * (W + 1) + x0] + S[y0 * (W + 1) + x0] === 0;
  };
}
function combler(d: Uint8ClampedArray, masque: Uint8Array, W: number, Hh: number, demi: number, rayon: number) {
  const N = W * Hh;
  const trou = masque.slice();
  const conf = new Float32Array(N);
  for (let p = 0; p < N; p++) conf[p] = trou[p] ? 0 : 1;
  const vide = carresIntacts(masque, W, Hh);
  const lum = (q: number) => 0.299 * d[q * 4] + 0.587 * d[q * 4 + 1] + 0.114 * d[q * 4 + 2];
  const cout = (cx: number, cy: number, sx: number, sy: number, plafond: number) => {
    let e = 0, n = 0;
    for (let dj = -demi; dj <= demi; dj++) {
      const ty = cy + dj;
      if (ty < 0 || ty >= Hh) continue;
      for (let di = -demi; di <= demi; di++) {
        const tx = cx + di;
        if (tx < 0 || tx >= W) continue;
        const t = ty * W + tx;
        if (trou[t]) continue;
        const a = t * 4, b = ((sy + dj) * W + sx + di) * 4;
        const r = d[a] - d[b], g = d[a + 1] - d[b + 1], bl = d[a + 2] - d[b + 2];
        e += r * r + g * g + bl * bl;
        n++;
      }
      if (n > 8 && e / n > plafond) return Infinity;
    }
    return n ? e / n : Infinity;
  };
  const priorite = (p: number) => {
    const i = p % W, j = (p / W) | 0;
    let c = 0, n = 0, gmax = 0, gx0 = 0, gy0 = 0;
    for (let dj = -demi; dj <= demi; dj++)
      for (let di = -demi; di <= demi; di++) {
        const x = i + di, y = j + dj;
        if (x < 0 || y < 0 || x >= W || y >= Hh) continue;
        const q = y * W + x;
        c += conf[q];
        n++;
        if (trou[q] || x < 1 || y < 1 || x >= W - 1 || y >= Hh - 1) continue;
        if (trou[q - 1] || trou[q + 1] || trou[q - W] || trou[q + W]) continue;
        const gx = (lum(q + 1) - lum(q - 1)) / 2, gy = (lum(q + W) - lum(q - W)) / 2;
        const m = gx * gx + gy * gy;
        if (m > gmax) { gmax = m; gx0 = gx; gy0 = gy; }
      }
    const nx = (i < W - 1 ? trou[p + 1] : 1) - (i > 0 ? trou[p - 1] : 1);
    const ny = (j < Hh - 1 ? trou[p + W] : 1) - (j > 0 ? trou[p - W] : 1);
    const nn = Math.hypot(nx, ny) || 1;
    // L'isophote (le contour) est perpendiculaire au gradient : (-gy, gx).
    const dterm = Math.abs(-gy0 * (nx / nn) + gx0 * (ny / nn)) / 255;
    return (c / n) * (dterm + 0.02);
  };
  const auBord = (p: number) => {
    const i = p % W, j = (p / W) | 0;
    return (i > 0 && !trou[p - 1]) || (i < W - 1 && !trou[p + 1]) || (j > 0 && !trou[p - W]) || (j < Hh - 1 && !trou[p + W]);
  };
  const prio = new Float32Array(N).fill(-1);
  for (let p = 0; p < N; p++) if (trou[p] && auBord(p)) prio[p] = priorite(p);
  let reste = 0;
  for (let p = 0; p < N; p++) reste += trou[p];
  let x0 = 0, x1 = W - 1, y0 = 0, y1 = Hh - 1;
  for (let pas = 0; reste > 0 && pas < 200_000; pas++) {
    let p = -1, pm = -1, nx0 = W, nx1 = 0, ny0 = Hh, ny1 = 0;
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const q = y * W + x;
        if (!trou[q]) continue;
        if (x < nx0) nx0 = x;
        if (x > nx1) nx1 = x;
        if (y < ny0) ny0 = y;
        if (y > ny1) ny1 = y;
        if (prio[q] > pm) { pm = prio[q]; p = q; }
      }
    x0 = nx0; x1 = nx1; y0 = ny0; y1 = ny1;
    if (p < 0) break;
    const cx = p % W, cy = (p / W) | 0;
    let bx = -1, by = -1, best = Infinity;
    for (let r = rayon; bx < 0 && r <= rayon * 4; r *= 2)
      for (let sy = Math.max(demi, cy - r); sy <= Math.min(Hh - 1 - demi, cy + r); sy += 2)
        for (let sx = Math.max(demi, cx - r); sx <= Math.min(W - 1 - demi, cx + r); sx += 2) {
          // Jamais le carré voisin qui chevauche la cible : il étirerait la photo en traînées.
          if (Math.abs(sx - cx) <= demi && Math.abs(sy - cy) <= demi) continue;
          if (!vide(sx, sy, demi)) continue;
          const c = cout(cx, cy, sx, sy, best);
          if (c < best) { best = c; bx = sx; by = sy; }
        }
    if (bx < 0) { prio[p] = -1; trou[p] = 0; reste--; continue; }
    const gx = bx, gy = by;
    for (let sy = gy - 1; sy <= gy + 1; sy++)
      for (let sx = gx - 1; sx <= gx + 1; sx++) {
        if ((Math.abs(sx - cx) <= demi && Math.abs(sy - cy) <= demi) || !vide(sx, sy, demi)) continue;
        const c = cout(cx, cy, sx, sy, best);
        if (c < best) { best = c; bx = sx; by = sy; }
      }
    let cConf = 0, nConf = 0;
    for (let dj = -demi; dj <= demi; dj++)
      for (let di = -demi; di <= demi; di++) {
        const tx = cx + di, ty = cy + dj;
        if (tx < 0 || ty < 0 || tx >= W || ty >= Hh) continue;
        cConf += conf[ty * W + tx];
        nConf++;
      }
    const confPatch = cConf / nConf;
    for (let dj = -demi; dj <= demi; dj++)
      for (let di = -demi; di <= demi; di++) {
        const tx = cx + di, ty = cy + dj;
        if (tx < 0 || ty < 0 || tx >= W || ty >= Hh) continue;
        const t = ty * W + tx;
        if (!trou[t]) continue;
        const a = t * 4, b = ((by + dj) * W + bx + di) * 4;
        d[a] = d[b]; d[a + 1] = d[b + 1]; d[a + 2] = d[b + 2];
        trou[t] = 0;
        conf[t] = confPatch;
        prio[t] = -1;
        reste--;
      }
    for (let ty = Math.max(0, cy - 2 * demi - 1); ty <= Math.min(Hh - 1, cy + 2 * demi + 1); ty++)
      for (let tx = Math.max(0, cx - 2 * demi - 1); tx <= Math.min(W - 1, cx + 2 * demi + 1); tx++) {
        const q = ty * W + tx;
        prio[q] = trou[q] && auBord(q) ? priorite(q) : -1;
      }
  }
}
function voter(d: Uint8ClampedArray, masque: Uint8Array, W: number, Hh: number, demi: number, rayon: number, iterations: number) {
  const N = W * Hh;
  const c = new Float32Array(N * 3);
  for (let p = 0; p < N; p++) for (let k = 0; k < 3; k++) c[p * 3 + k] = d[p * 4 + k];
  const vide = carresIntacts(masque, W, Hh);
  const valide = (x: number, y: number) => vide(x, y, demi);
  const touche = new Uint8Array(N);
  for (let p = 0; p < N; p++) {
    if (!masque[p]) continue;
    const i = p % W, j = (p / W) | 0;
    for (let dj = -demi; dj <= demi; dj++)
      for (let di = -demi; di <= demi; di++) {
        const x = i + di, y = j + dj;
        if (x >= demi && y >= demi && x < W - demi && y < Hh - demi) touche[y * W + x] = 1;
      }
  }
  const cibles: number[] = [];
  for (let p = 0; p < N; p++) if (touche[p]) cibles.push(p);
  if (!cibles.length) return;
  const dist = (t: number, s: number, plafond: number) => {
    const ti = t % W, tj = (t / W) | 0, si = s % W, sj = (s / W) | 0;
    let e = 0;
    for (let dj = -demi; dj <= demi; dj++) {
      const a0 = ((tj + dj) * W + ti - demi) * 3, b0 = ((sj + dj) * W + si - demi) * 3;
      for (let k = 0; k < (2 * demi + 1) * 3; k++) {
        const v = c[a0 + k] - c[b0 + k];
        e += v * v;
      }
      if (e > plafond) return Infinity;
    }
    return e;
  };
  let alea = 12345;
  const hasard = () => (alea = (alea * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const f = new Int32Array(N).fill(-1);
  const fd = new Float64Array(N).fill(Infinity);
  const essayer = (t: number, x: number, y: number) => {
    if (!valide(x, y)) return;
    const s = y * W + x;
    if (s === f[t]) return;
    const e = dist(t, s, fd[t]);
    if (e < fd[t]) { fd[t] = e; f[t] = s; }
  };
  for (let it = 0; it < iterations; it++) {
    const sens = it % 2 === 0 ? 1 : -1;
    // Plusieurs passes PatchMatch avant chaque vote.
    for (let passe = 0; passe < 3; passe++)
      for (let k = 0; k < cibles.length; k++) {
        const t = cibles[(passe + it) % 2 === 0 ? k : cibles.length - 1 - k];
        const sn = (passe + it) % 2 === 0 ? sens : -sens;
        const ti = t % W, tj = (t / W) | 0;
        fd[t] = f[t] >= 0 ? dist(t, f[t], Infinity) : Infinity;
        if (f[t] < 0) for (let k2 = 0; k2 < 40 && f[t] < 0; k2++) essayer(t, ti + Math.round((hasard() * 2 - 1) * rayon), tj + Math.round((hasard() * 2 - 1) * rayon));
        for (const v of [t - sn, t - sn * W]) {
          if (v < 0 || v >= N || f[v] < 0) continue;
          const s = f[v] + (t - v);
          essayer(t, s % W, (s / W) | 0);
        }
        for (let r = rayon; r >= 1; r = Math.floor(r / 2)) {
          const base = f[t] >= 0 ? f[t] : t;
          let x = (base % W) + Math.round((hasard() * 2 - 1) * r), y = ((base / W) | 0) + Math.round((hasard() * 2 - 1) * r);
          if (Math.abs(x - ti) > rayon) x = ti + Math.sign(x - ti) * rayon;
          if (Math.abs(y - tj) > rayon) y = tj + Math.sign(y - tj) * rayon;
          essayer(t, x, y);
        }
      }
    const ds = cibles.map((t) => fd[t]).filter((e) => Number.isFinite(e)).sort((a, b) => a - b);
    // Des poids serrés : les carrés qui collent bien l'emportent (la texture reste nette).
    const sigma2 = Math.max(1, ds[Math.floor(ds.length * 0.25)] ?? 1);
    const acc = new Float64Array(N * 3), poids = new Float64Array(N);
    for (const t of cibles) {
      if (f[t] < 0) continue;
      const wgt = Math.exp(-fd[t] / (2 * sigma2));
      const ti = t % W, tj = (t / W) | 0, si = f[t] % W, sj = (f[t] / W) | 0;
      for (let dj = -demi; dj <= demi; dj++)
        for (let di = -demi; di <= demi; di++) {
          const q = (tj + dj) * W + ti + di;
          if (!masque[q]) continue;
          const sq = ((sj + dj) * W + si + di) * 3;
          acc[q * 3] += wgt * c[sq];
          acc[q * 3 + 1] += wgt * c[sq + 1];
          acc[q * 3 + 2] += wgt * c[sq + 2];
          poids[q] += wgt;
        }
    }
    for (let q = 0; q < N; q++) if (masque[q] && poids[q] > 1e-12) for (let k = 0; k < 3; k++) c[q * 3 + k] = acc[q * 3 + k] / poids[q];
  }
  for (let p = 0; p < N; p++) if (masque[p]) for (let k = 0; k < 3; k++) d[p * 4 + k] = Math.round(c[p * 3 + k]);
}
