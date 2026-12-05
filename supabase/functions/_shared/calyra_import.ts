// Arrivée des créateurs Calyra (équipe Maximilien Kender), 05/12 : logique pure, testée.
// Une ligne du fichier = un compte ; un créateur = « Nom OS (identique Calyra) ».

export const TAG_KENDER = "équipe maximilien kender";

export type LigneCalyra = Record<string, string>;

export type CompteCalyra = {
  calyraId: string;
  plateforme: "tiktok" | "instagram";
  handle: string;
  langue: string;
  pays: string;
  label: string | null;
  personaNom: string | null;
  bio: string | null;
  avatarUrl: string | null;
  modele: string | null;
  postsParJour: number;
  creeLe: string | null;
  premierPost: string | null;
  abonnes: number | null;
  likes: number | null;
  videos: number | null;
  vues: number | null;
  statsDu: string | null;
  actif: false;
};

export type CreateurCalyra = {
  nom: string;
  email: string;
  nomUpwork: string;
  contratId: string | null;
  pays: string;
  langue: string;
  statutPaie: string;
  tarifSemaineTotal: number | null;
  tarifHebdoCompte: number | null;
  hm: string;
  comptes: CompteCalyra[];
  ecarts: string[];
};

const v = (l: LigneCalyra, k: string): string => String(l[k] ?? "").trim();
const n = (s: string): number | null => {
  if (!s) return null;
  const x = Number(s.replace(",", "."));
  return Number.isFinite(x) ? x : null;
};
const d = (s: string): string | null => (/^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : null);

/** Le handle tel qu'il est dans le fichier, sans @ ni espaces (on garde la casse et les points). */
export function handlePropre(s: string): string {
  return s.trim().replace(/^@/, "");
}

export function regrouper(lignes: LigneCalyra[]): CreateurCalyra[] {
  const parNom = new Map<string, LigneCalyra[]>();
  for (const l of lignes) {
    const nom = v(l, "Nom OS (identique Calyra)");
    if (!nom) continue;
    parNom.set(nom, [...(parNom.get(nom) ?? []), l]);
  }
  const sortie: CreateurCalyra[] = [];
  for (const [nom, ls] of parNom) {
    const l0 = ls[0];
    const ecarts: string[] = [];
    for (const k of ["Adresse de connexion", "ID contrat Upwork", "Pays", "Tarif actuel ($/semaine)", "Statut paie"]) {
      if (new Set(ls.map((l) => v(l, k))).size > 1) ecarts.push(`${k} différent selon les comptes`);
    }
    const comptes: CompteCalyra[] = ls.map((l) => ({
      calyraId: v(l, "ID compte Calyra"),
      plateforme: v(l, "Plateforme").toLowerCase() === "instagram" ? "instagram" : "tiktok",
      handle: handlePropre(v(l, "Compte TikTok (handle)")),
      langue: v(l, "Langue") || "en",
      pays: v(l, "Code pays").toUpperCase(),
      label: v(l, "Label OS") || null,
      personaNom: v(l, "Nom affiché du compte") || null,
      bio: v(l, "Bio") || null,
      avatarUrl: v(l, "Photo de profil (URL)") || null,
      modele: v(l, "Modèle (visuels)") || null,
      postsParJour: n(v(l, "Posts par jour (objectif)")) ?? 2,
      creeLe: d(v(l, "Compte créé le")),
      premierPost: d(v(l, "Premier post")),
      abonnes: n(v(l, "Abonnés")),
      likes: n(v(l, "Likes totaux")),
      videos: n(v(l, "Vidéos")),
      vues: n(v(l, "Vues totales")),
      statsDu: d(v(l, "Stats du")),
      actif: false,
    }));
    const tiktok = comptes.filter((c) => c.plateforme === "tiktok").length;
    const total = n(v(l0, "Tarif actuel ($/semaine)"));
    const contratId = v(l0, "ID contrat Upwork") || null;
    if (!contratId) ecarts.push("ID contrat Upwork vide");
    if (total === null) ecarts.push(`pas de tarif (${v(l0, "Statut paie") || "statut inconnu"})`);
    for (const c of comptes) {
      if (c.plateforme === "tiktok" && !c.label) ecarts.push(`@${c.handle} : pas de label OS`);
    }
    sortie.push({
      nom,
      email: v(l0, "Adresse de connexion").toLowerCase(),
      nomUpwork: v(l0, "Nom Upwork"),
      contratId,
      pays: v(l0, "Code pays").toUpperCase(),
      langue: v(l0, "Langue"),
      statutPaie: v(l0, "Statut paie"),
      tarifSemaineTotal: total,
      // L'OS paie « tarif × comptes actifs » : le tarif de la semaine du créateur est réparti sur ses comptes TikTok.
      tarifHebdoCompte: total !== null && tiktok > 0 ? Math.round((total / tiktok) * 100) / 100 : null,
      hm: v(l0, "HM actuel"),
      comptes,
      ecarts,
    });
  }
  return sortie;
}

/** Prénom pour les messages : le premier mot du nom Upwork, sinon du nom OS. */
export function prenomMessage(c: Pick<CreateurCalyra, "nomUpwork" | "nom">): string {
  const base = c.nomUpwork && !c.nomUpwork.includes("@") ? c.nomUpwork : c.nom;
  const mot = base.trim().split(/\s+/)[0] ?? "";
  return mot.charAt(0).toUpperCase() + mot.slice(1);
}
