// 09/12 (Max) : le pays du visiteur, pour montrer sa paie dès l'accueil. Sans service externe : le lien (?pays=GB,
// ou ?country=GB), sinon la région de la première langue du navigateur qui en donne une (« en-GB » → GB). Ce n'est
// qu'une supposition : l'accueil nomme le pays à côté du tarif, et la personne choisit son pays dans le formulaire.

/** Le code pays (2 lettres, majuscules) d'un paramètre ou d'une langue du navigateur ; "" sinon. */
export function paysDe(params: string, langues: readonly string[]): string {
  const p = new URLSearchParams(params);
  const brut = (p.get("pays") ?? p.get("country") ?? "").trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(brut)) return brut;
  for (const l of langues) {
    const region = String(l).split(/[-_]/).find((m, i) => i > 0 && /^[A-Za-z]{2}$/.test(m));
    if (region) return region.toUpperCase();
  }
  return "";
}

export function paysConnu(): string {
  try {
    return paysDe(location.search, navigator.languages?.length ? navigator.languages : [navigator.language]);
  } catch {
    return "";
  }
}
