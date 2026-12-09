// 09/12 (Max) : le pays du visiteur, pour montrer sa paie dès l'accueil. Seulement le lien (?pays=GB, ou ?country=GB) :
// jamais la langue du navigateur (beaucoup de téléphones hors des États-Unis sont en en-US : un visiteur des
// Philippines verrait le tarif des États-Unis). Sans pays dans le lien, l'accueil montre la fourchette.

/** Le code pays (2 lettres, majuscules) du paramètre pays= ou country= ; "" sinon. */
export function paysDe(params: string): string {
  const p = new URLSearchParams(params);
  const brut = (p.get("pays") ?? p.get("country") ?? "").trim().toUpperCase();
  return /^[A-Z]{2}$/.test(brut) ? brut : "";
}

export function paysConnu(): string {
  try {
    return paysDe(location.search);
  } catch {
    return "";
  }
}
