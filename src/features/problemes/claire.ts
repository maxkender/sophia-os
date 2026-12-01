import type { Probleme } from "./api";

/** « depuis 3 h », « depuis 2 j ». */
export function depuis(at: string, maintenant = Date.now()): string {
  const h = Math.max(0, Math.round((maintenant - new Date(at).getTime()) / 3_600_000));
  return h < 24 ? `depuis ${h} h` : `depuis ${Math.round(h / 24)} j`;
}

/** Les 3 sections : 🔴 urgent, 🤖 chez les bots, 📅 samedi (regroupé par type, le plus nombreux d'abord). */
export function sections(liste: readonly Probleme[]) {
  const urgent = liste.filter((p) => p.niveau === "urgent").sort((a, b) => a.created_at.localeCompare(b.created_at));
  const bots = liste.filter((p) => p.niveau === "bots").sort((a, b) => a.created_at.localeCompare(b.created_at));
  const groupes = new Map<string, Probleme[]>();
  for (const p of liste.filter((x) => x.niveau === "samedi")) groupes.set(p.categorie, [...(groupes.get(p.categorie) ?? []), p]);
  const samedi = [...groupes.entries()].map(([categorie, l]) => ({ categorie, liste: l })).sort((a, b) => b.liste.length - a.liste.length);
  return { urgent, bots, samedi };
}

/** L'action proposée en une ligne (réponse proposée ou action du bot). */
export function actionProposee(p: Probleme): string | null {
  if (p.proposition_reponse?.trim()) return `Répondre : « ${p.proposition_reponse.trim().replace(/\s+/g, " ").slice(0, 110)} »`;
  if (p.proposition_action && p.proposition_action !== "none") return p.proposition_action;
  return null;
}
