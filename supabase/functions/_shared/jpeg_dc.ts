/**
 * 1101 (14/12) : les couleurs d'un JPEG sans le décoder en entier. Un JPEG est fait de blocs de 8 × 8 pixels ; le
 * premier coefficient de chaque bloc (DC) est sa couleur moyenne. On ne lit que lui (les autres sont sautés, sans
 * transformée inverse ni conversion de 4 millions de pixels) : une image 8 fois plus petite, assez pour les couleurs
 * (`couleurs.ts`), 5 à 10 fois moins de calcul que `jpeg-js` (une Edge Function n'a que 2 s de calcul). En
 * progressif, seul le premier passage (les DC) est lu.
 *
 * Gérés : JPEG de base et étendu (Huffman, 8 bits), progressif, 1 composante (gris) ou 3 (YCbCr, ou RVB Adobe),
 * tous sous-échantillonnages, intervalles de reprise. Sinon (CMJN, arithmétique, sans perte, 12 bits, fichier
 * abîmé) : null.
 */

export interface ImageDC {
  data: Uint8Array;
  largeur: number;
  hauteur: number;
  canaux: 3;
}

interface Huffman {
  look: Int32Array;
  maxcode: Int32Array;
  mincode: Int32Array;
  valptr: Int32Array;
  vals: Uint8Array;
}

interface Composante {
  id: number;
  h: number;
  v: number;
  tq: number;
  blocsLigne: number;
  blocsColonne: number;
  dc: Int32Array | null;
}

const LOOK_BITS = 9;

function huffman(compte: Uint8Array, vals: Uint8Array): Huffman {
  const look = new Int32Array(1 << LOOK_BITS);
  const maxcode = new Int32Array(17).fill(-1);
  const mincode = new Int32Array(17);
  const valptr = new Int32Array(17);
  let code = 0;
  let k = 0;
  for (let l = 1; l <= 16; l += 1) {
    const n = compte[l - 1];
    valptr[l] = k;
    mincode[l] = code;
    for (let i = 0; i < n; i += 1) {
      if (l <= LOOK_BITS) {
        const base = code << (LOOK_BITS - l);
        for (let j = 0; j < 1 << (LOOK_BITS - l); j += 1) look[base + j] = (l << 8) | vals[k];
      }
      code += 1;
      k += 1;
    }
    maxcode[l] = n ? code - 1 : -1;
    code <<= 1;
  }
  return { look, maxcode, mincode, valptr, vals };
}

/** Lecteur de bits des données compressées (octets 0xFF00 → 0xFF, arrêt sur un marqueur). */
class Bits {
  buf = 0;
  n = 0;
  marqueur = false;
  zeros = 0;
  constructor(private d: Uint8Array, public pos: number) {}

  private remplir() {
    while (this.n <= 24) {
      let b = 0;
      let lu = false;
      if (!this.marqueur && this.pos < this.d.length) {
        b = this.d[this.pos];
        if (b === 0xff) {
          const suivant = this.d[this.pos + 1];
          if (suivant === 0x00) {
            this.pos += 2;
            lu = true;
          } else {
            this.marqueur = true;
            b = 0;
          }
        } else {
          this.pos += 1;
          lu = true;
        }
      }
      // Au-delà des données (marqueur, fin du fichier) : des zéros, mais pas sans fin (fichier abîmé).
      if (!lu && ++this.zeros > 64) throw new Error("données coupées");
      this.buf = ((this.buf << 8) | b) >>> 0;
      this.n += 8;
    }
  }

  lire(s: number): number {
    if (s === 0) return 0;
    if (this.n < s) this.remplir();
    this.n -= s;
    return (this.buf >>> this.n) & ((1 << s) - 1);
  }

  decoder(h: Huffman): number {
    if (this.n < 16) this.remplir();
    const l = h.look[(this.buf >>> (this.n - LOOK_BITS)) & ((1 << LOOK_BITS) - 1)];
    if (l) {
      this.n -= l >> 8;
      return l & 0xff;
    }
    let code = (this.buf >>> (this.n - LOOK_BITS)) & ((1 << LOOK_BITS) - 1);
    this.n -= LOOK_BITS;
    for (let len = LOOK_BITS + 1; len <= 16; len += 1) {
      if (this.n < 1) this.remplir();
      this.n -= 1;
      code = (code << 1) | ((this.buf >>> this.n) & 1);
      if (code <= h.maxcode[len]) return h.vals[h.valptr[len] + code - h.mincode[len]];
    }
    throw new Error("code de Huffman invalide");
  }

  /** Reprise (marqueur RSTn) : les bits restants sont jetés, le marqueur sauté. */
  reprise() {
    this.buf = 0;
    this.n = 0;
    this.marqueur = false;
    this.zeros = 0;
    while (this.pos + 1 < this.d.length && this.d[this.pos] === 0xff && this.d[this.pos + 1] === 0xff) this.pos += 1;
    if (this.d[this.pos] === 0xff && this.d[this.pos + 1] >= 0xd0 && this.d[this.pos + 1] <= 0xd7) this.pos += 2;
  }
}

const etendre = (v: number, s: number) => (s && v < 1 << (s - 1) ? v - (1 << s) + 1 : v);

/** Fin des données compressées d'un passage : le prochain marqueur qui n'est ni 0xFF00 ni une reprise. */
function finDonnees(d: Uint8Array, pos: number): number {
  for (let i = pos; i + 1 < d.length; i += 1) {
    if (d[i] !== 0xff) continue;
    const m = d[i + 1];
    if (m === 0x00 || m === 0xff || (m >= 0xd0 && m <= 0xd7)) continue;
    return i;
  }
  return d.length;
}

/** L'image 8 fois plus petite d'un JPEG (la couleur moyenne de chaque bloc 8 × 8), en RVB. null : pas lisible ici. */
export function decoderJpegDC(d: Uint8Array): ImageDC | null {
  try {
    return lire(d);
  } catch {
    return null;
  }
}

function lire(d: Uint8Array): ImageDC | null {
  if (d.length < 4 || d[0] !== 0xff || d[1] !== 0xd8) return null;
  const quant = new Int32Array(4).fill(1);
  const dcTables: (Huffman | null)[] = [null, null, null, null];
  const acTables: (Huffman | null)[] = [null, null, null, null];
  let comps: Composante[] = [];
  let largeur = 0;
  let hauteur = 0;
  let hmax = 1;
  let vmax = 1;
  let mcusX = 0;
  let mcusY = 0;
  let progressif = false;
  let reprise = 0;
  let adobeRvb = false;
  let pos = 2;

  while (pos + 4 <= d.length) {
    if (d[pos] !== 0xff) {
      pos += 1;
      continue;
    }
    const m = d[pos + 1];
    if (m === 0xff || m === 0x00 || (m >= 0xd0 && m <= 0xd7) || m === 0x01) {
      pos += m === 0xff ? 1 : 2;
      continue;
    }
    if (m === 0xd9) break;
    const longueur = (d[pos + 2] << 8) | d[pos + 3];
    const debut = pos + 4;
    const fin = pos + 2 + longueur;
    if (longueur < 2 || fin > d.length) return null;

    if (m === 0xdb) {
      let p = debut;
      while (p < fin) {
        const pq = d[p] >> 4;
        const tq = d[p] & 15;
        quant[tq & 3] = pq ? (d[p + 1] << 8) | d[p + 2] : d[p + 1];
        p += 1 + 64 * (pq ? 2 : 1);
      }
    } else if (m === 0xc4) {
      let p = debut;
      while (p < fin) {
        const tc = d[p] >> 4;
        const th = d[p] & 3;
        const compte = d.subarray(p + 1, p + 17);
        const total = compte.reduce((a, b) => a + b, 0);
        const table = huffman(compte, d.subarray(p + 17, p + 17 + total));
        if (tc === 0) dcTables[th] = table;
        else acTables[th] = table;
        p += 17 + total;
      }
    } else if (m === 0xc0 || m === 0xc1 || m === 0xc2) {
      if (d[debut] !== 8) return null;
      progressif = m === 0xc2;
      hauteur = (d[debut + 1] << 8) | d[debut + 2];
      largeur = (d[debut + 3] << 8) | d[debut + 4];
      const n = d[debut + 5];
      if (!largeur || !hauteur || (n !== 1 && n !== 3)) return null;
      comps = [];
      for (let i = 0; i < n; i += 1) {
        const p = debut + 6 + i * 3;
        comps.push({
          id: d[p],
          h: Math.max(1, d[p + 1] >> 4),
          v: Math.max(1, d[p + 1] & 15),
          tq: d[p + 2] & 3,
          blocsLigne: 0,
          blocsColonne: 0,
          dc: null,
        });
      }
      hmax = Math.max(...comps.map((c) => c.h));
      vmax = Math.max(...comps.map((c) => c.v));
      mcusX = Math.ceil(largeur / (8 * hmax));
      mcusY = Math.ceil(hauteur / (8 * vmax));
      for (const c of comps) {
        c.blocsLigne = mcusX * c.h;
        c.blocsColonne = mcusY * c.v;
      }
    } else if (m >= 0xc3 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return null; // sans perte, hiérarchique, arithmétique
    } else if (m === 0xdd) {
      reprise = (d[debut] << 8) | d[debut + 1];
    } else if (m === 0xee) {
      if (longueur >= 12 && String.fromCharCode(...d.subarray(debut, debut + 5)) === "Adobe") adobeRvb = d[debut + 11] === 0;
    } else if (m === 0xda) {
      if (!comps.length) return null;
      const ns = d[debut];
      const scan: { c: Composante; dc: Huffman | null; ac: Huffman | null }[] = [];
      for (let i = 0; i < ns; i += 1) {
        const id = d[debut + 1 + i * 2];
        const t = d[debut + 2 + i * 2];
        const c = comps.find((x) => x.id === id);
        if (!c) return null;
        scan.push({ c, dc: dcTables[t >> 4], ac: acTables[t & 3] });
      }
      const ss = d[debut + 1 + ns * 2];
      const se = d[debut + 2 + ns * 2];
      const ah = d[debut + 3 + ns * 2] >> 4;
      const al = d[debut + 3 + ns * 2] & 15;
      const lireDc = ss === 0 && ah === 0;
      if (!lireDc) {
        pos = finDonnees(d, fin);
        continue;
      }
      const ac = !progressif && se > 0;
      const bits = new Bits(d, fin);
      const pred = new Int32Array(ns);
      for (const s of scan) {
        if (!s.dc || (ac && !s.ac)) return null;
        s.c.dc = s.c.dc ?? new Int32Array(s.c.blocsLigne * s.c.blocsColonne);
      }
      const bloc = (s: (typeof scan)[number], i: number, ligne: number, col: number) => {
        const t = bits.decoder(s.dc!);
        pred[i] += t ? etendre(bits.lire(t), t) : 0;
        s.c.dc![ligne * s.c.blocsLigne + col] = (pred[i] << al) * quant[s.c.tq];
        if (!ac) return;
        for (let k = 1; k < 64;) {
          const rs = bits.decoder(s.ac!);
          const r = rs >> 4;
          const taille = rs & 15;
          if (taille === 0) {
            if (r !== 15) break;
            k += 16;
          } else {
            k += r;
            bits.lire(taille);
            k += 1;
          }
        }
      };
      let unites = 0;
      const avantUnite = () => {
        if (reprise && unites > 0 && unites % reprise === 0) {
          bits.reprise();
          pred.fill(0);
        }
        unites += 1;
      };
      if (ns === 1) {
        const s = scan[0];
        const bx = Math.ceil(Math.ceil((largeur * s.c.h) / hmax) / 8);
        const by = Math.ceil(Math.ceil((hauteur * s.c.v) / vmax) / 8);
        for (let ligne = 0; ligne < by; ligne += 1) {
          for (let col = 0; col < bx; col += 1) {
            avantUnite();
            bloc(s, 0, ligne, col);
          }
        }
      } else {
        for (let my = 0; my < mcusY; my += 1) {
          for (let mx = 0; mx < mcusX; mx += 1) {
            avantUnite();
            scan.forEach((s, i) => {
              for (let v = 0; v < s.c.v; v += 1) {
                for (let h = 0; h < s.c.h; h += 1) bloc(s, i, my * s.c.v + v, mx * s.c.h + h);
              }
            });
          }
        }
      }
      // Toutes les couleurs moyennes sont lues : le reste du fichier ne sert pas.
      if (comps.every((c) => c.dc)) break;
      pos = finDonnees(d, bits.pos);
      continue;
    }
    pos = fin;
  }

  if (!comps.length || !comps.every((c) => c.dc)) return null;
  const l = Math.ceil(largeur / 8);
  const h = Math.ceil(hauteur / 8);
  const data = new Uint8Array(l * h * 3);
  const valeur = (c: Composante, y: number, x: number) => {
    const ligne = Math.min(c.blocsColonne - 1, Math.floor((y * c.v) / vmax));
    const col = Math.min(c.blocsLigne - 1, Math.floor((x * c.h) / hmax));
    return c.dc![ligne * c.blocsLigne + col] / 8 + 128;
  };
  const borne = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v));
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < l; x += 1) {
      const o = (y * l + x) * 3;
      if (comps.length === 1) {
        const g = borne(valeur(comps[0], y, x));
        data[o] = g;
        data[o + 1] = g;
        data[o + 2] = g;
        continue;
      }
      const a = valeur(comps[0], y, x);
      const b = valeur(comps[1], y, x);
      const c = valeur(comps[2], y, x);
      if (adobeRvb) {
        data[o] = borne(a);
        data[o + 1] = borne(b);
        data[o + 2] = borne(c);
      } else {
        data[o] = borne(a + 1.402 * (c - 128));
        data[o + 1] = borne(a - 0.344136 * (b - 128) - 0.714136 * (c - 128));
        data[o + 2] = borne(a + 1.772 * (b - 128));
      }
    }
  }
  return { data, largeur: l, hauteur: h, canaux: 3 };
}
