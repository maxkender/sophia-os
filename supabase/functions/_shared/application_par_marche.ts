/**
 * 17/12 (Max) : un marché peut être réservé à une application (réglage `application_par_marche`) :
 * `{ "langues": { "ko": "sophia" }, "pays": { "KR": "sophia" } }`. Les nouveaux comptes de ce marché vont sur cette
 * application, sans passer par la répartition ; le label est ensuite choisi comme d'habitude (performance, réserve,
 * diversité). La langue du compte d'abord, puis son pays.
 *
 * 18/12 (Max) : Taïwan → Artura seule (`"zh-tw": "artura"`, `"TW": "artura"`, migration 1143). Une langue régionale
 * est cherchée entière d'abord (« zh-tw »), puis par sa base (« zh ») : le chinois simplifié n'est pas pris pour Taïwan.
 */
export interface ApplicationParMarche {
  langues?: Record<string, string>;
  pays?: Record<string, string>;
}

export function applicationImposeeParMarche(
  valeur: unknown,
  langue: string | null | undefined,
  pays: string | null | undefined,
): string | null {
  if (!valeur || typeof valeur !== "object") return null;
  const v = valeur as ApplicationParMarche;
  const entiere = String(langue ?? "").trim().toLowerCase().replace(/_/g, "-");
  const l = entiere.split("-")[0];
  const p = String(pays ?? "").trim().toUpperCase();
  const langues = v.langues && typeof v.langues === "object" ? v.langues : undefined;
  const parLangue = !langues || !l ? undefined : typeof langues[entiere] === "string" && langues[entiere].trim() ? langues[entiere] : langues[l];
  if (typeof parLangue === "string" && parLangue.trim()) return parLangue.trim().toLowerCase();
  const parPays = p && v.pays && typeof v.pays === "object" ? v.pays[p] : undefined;
  if (typeof parPays === "string" && parPays.trim()) return parPays.trim().toLowerCase();
  return null;
}
