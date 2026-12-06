/**
 * 05/12 (Max) : la liste des posteurs se range par ZONE DE PAIE (A, B, C, US…), puis par pays, plus par HM.
 *
 * Règles (fonctions pures, testées dans zonesPaie.test.ts) :
 *   · le pays d'un posteur est celui de la paie : son plus ancien compte perso qui a un pays (paie_pays_posteur, 0361) ;
 *   · la zone vient de zones_paie_pays (pays retirés exclus) ; un pays sans zone, ou un posteur sans pays, va en « Sans zone » ;
 *   · ordre des zones : A, B, C, US, puis les autres zones, puis « Sans zone » ; dans une zone, les pays les plus fournis d'abord ;
 *   · « du meilleur au pire » : vues des 28 derniers jours (posteurs_analyse, 0962), puis la médiane par post.
 */

export const SANS_ZONE = "__sans_zone__";
export const SANS_PAYS = "__sans_pays__";
export const ORDRE_ZONES: readonly string[] = ["A", "B", "C", "US"];

export interface ZonesPaieLues {
  /** Tarif par zone (A → 14…). */
  tarifs: Map<string, number>;
  /** Pays (ISO, majuscules) → zone. */
  zoneDuPays: Map<string, string>;
}

export interface ComptePays {
  pays?: string | null;
  type_compte?: string | null;
  created_at?: string | null;
}

/** Le pays de paie d'un posteur : son plus ancien compte perso qui a un pays (null : aucun). */
export function paysPaie(comptes: readonly ComptePays[]): string | null {
  const persos = comptes.filter((c) => (c.type_compte ?? "perso") === "perso" && Boolean(c.pays?.trim()));
  if (persos.length === 0) return null;
  const dates = persos.filter((c) => c.created_at);
  // Sans date, les listes de l'OS sont du plus récent au plus ancien : le dernier est le plus ancien.
  const choisi =
    dates.length > 0
      ? dates.reduce((a, b) => (String(b.created_at) < String(a.created_at) ? b : a))
      : persos[persos.length - 1]!;
  return choisi.pays!.trim().toUpperCase();
}

export function zoneDuPays(pays: string | null, zones: ZonesPaieLues): string {
  if (!pays) return SANS_ZONE;
  return zones.zoneDuPays.get(pays.toUpperCase()) ?? SANS_ZONE;
}

/** Ce qui sert à classer un posteur (posteurs_analyse, 0962). */
export interface PerfPosteur {
  vues28: number;
  mediane28: number | null;
  posts7: number;
}

/** Du meilleur au pire : vues 28 j, puis médiane par post ; sans mesure, en dernier. */
export function comparerPerf(a: PerfPosteur | null | undefined, b: PerfPosteur | null | undefined): number {
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;
  return b.vues28 - a.vues28 || (b.mediane28 ?? -1) - (a.mediane28 ?? -1);
}

export function mediane(xs: readonly number[]): number | null {
  if (xs.length === 0) return null;
  const t = [...xs].sort((a, b) => a - b);
  const m = Math.floor(t.length / 2);
  return t.length % 2 ? t[m]! : Math.round((t[m - 1]! + t[m]!) / 2);
}

export interface ResumeGroupe {
  /** Posteurs du groupe. */
  n: number;
  /** Posteurs qui ont publié dans les 7 derniers jours. */
  actifs: number;
  /** Vues des 28 derniers jours, tous posteurs du groupe. */
  vues28: number;
  /** Médiane, par posteur, des vues des 28 derniers jours (null : aucune mesure). */
  medianeVues28: number | null;
}

export function resumer<T>(membres: readonly T[], perf: (m: T) => PerfPosteur | null | undefined): ResumeGroupe {
  const mesures = membres.map(perf).filter((p): p is PerfPosteur => Boolean(p));
  return {
    n: membres.length,
    actifs: mesures.filter((p) => p.posts7 > 0).length,
    vues28: mesures.reduce((s, p) => s + p.vues28, 0),
    medianeVues28: mediane(mesures.map((p) => p.vues28)),
  };
}

export interface GroupePays<T> {
  /** Code ISO, ou SANS_PAYS. */
  pays: string;
  membres: T[];
}

export interface GroupeZonePaie<T> {
  /** « A », « B »…, ou SANS_ZONE. */
  zone: string;
  tarif: number | null;
  pays: GroupePays<T>[];
  membres: T[];
}

function rangZone(zone: string): number {
  if (zone === SANS_ZONE) return ORDRE_ZONES.length + 1;
  const i = ORDRE_ZONES.indexOf(zone);
  return i >= 0 ? i : ORDRE_ZONES.length;
}

/** Zone → pays → posteurs (triés par `trier`). Seules les zones qui ont des posteurs sont rendues. */
export function regrouperParZonePaie<T>(
  membres: readonly T[],
  paysDe: (m: T) => string | null,
  zones: ZonesPaieLues,
  trier: (liste: T[]) => T[] = (l) => l,
): GroupeZonePaie<T>[] {
  const parZone = new Map<string, Map<string, T[]>>();
  for (const m of membres) {
    const pays = paysDe(m);
    const zone = zoneDuPays(pays, zones);
    const cle = pays ?? SANS_PAYS;
    const z = parZone.get(zone) ?? new Map<string, T[]>();
    z.set(cle, [...(z.get(cle) ?? []), m]);
    parZone.set(zone, z);
  }
  return [...parZone.entries()]
    .sort(([a], [b]) => rangZone(a) - rangZone(b) || a.localeCompare(b))
    .map(([zone, parPays]) => {
      const pays = [...parPays.entries()]
        .sort(
          ([a, la], [b, lb]) =>
            Number(a === SANS_PAYS) - Number(b === SANS_PAYS) || lb.length - la.length || a.localeCompare(b),
        )
        .map(([code, liste]) => ({ pays: code, membres: trier(liste) }));
      return {
        zone,
        tarif: zone === SANS_ZONE ? null : (zones.tarifs.get(zone) ?? null),
        pays,
        membres: pays.flatMap((p) => p.membres),
      };
    });
}

/** Les tags des profils (0 ou plusieurs), sans doublon, triés. */
export function tagsPresents(tags: ReadonlyMap<string, readonly string[]>, ids?: Iterable<string>): string[] {
  const vus = new Set<string>();
  const liste = ids ? [...ids].map((id) => tags.get(id) ?? []) : [...tags.values()];
  for (const t of liste) for (const x of t) if (x.trim()) vus.add(x.trim());
  return [...vus].sort((a, b) => a.localeCompare(b, "fr"));
}

/** « 12,3k », « 1,2M » : les vues en court. */
export function vuesCourtes(v: number | null | undefined): string {
  if (v == null) return "–";
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(v >= 10_000_000 ? 0 : 1)}M`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(v >= 10_000 ? 0 : 1)}k`;
  return String(Math.round(v));
}
