/** Le nom d'une équipe pour un nom de fichier : sans accents, en minuscules, des tirets à la place du reste. */
export const slug = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
