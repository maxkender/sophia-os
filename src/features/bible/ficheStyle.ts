/**
 * 08/12 (Max, veille 0b) : la fiche de style d'un compte, sa grille visuelle (`bible_comptes.style_profile`, 1014).
 * Remplie par l'éclaireur ou par le relevé des sources. Elle ne reprend pas ce que la Bible a déjà (abonnés, vues,
 * langue, derniers posts) : seulement le style. Ce module la met en lignes lisibles pour la fiche de la tuile.
 */

export interface StyleTexte {
  police?: string | null;
  taille?: string | null;
  position?: string | null;
  couleur?: string | null;
  contour_fond?: string | null;
  casse?: string | null;
  mots_en_couleur?: boolean | null;
  emojis?: boolean | null;
}

export interface FicheStyle {
  version?: number;
  releve_le?: string | null;
  fenetre?: { du?: string | null; au?: string | null } | null;
  /** Pas de slideshow depuis 60 jours : pas de fiche. */
  inactif?: boolean;
  dernier_slideshow?: string | null;
  introuvable?: boolean;
  pas_de_slideshow?: boolean;
  persona?: { visage_createur?: string | null; visages_dans_slides?: string | null; genre?: string | null; age?: string | null; ambiance?: string | null } | null;
  images?: { types?: string[] | null; principal?: string | null; detail?: string | null } | null;
  texte_image?: { couverture?: StyleTexte | null; interieur?: StyleTexte | null } | null;
  mecanique?: string | null;
  serie?: boolean | null;
  couverture?: boolean | null;
  accroche?: { exemple?: string | null; modele?: string | null } | null;
  nb_slides?: { mediane?: number | null; min?: number | null; max?: number | null } | null;
  cta?: { slide?: string | null; legende?: string | null; placement_produit?: string | null } | null;
  musique?: string | null;
  regularite?: number | null;
  pub_probable?: boolean | null;
  resume?: string | null;
  preuves?: string[] | null;
}

export interface LigneFiche {
  libelle: string;
  valeur: string;
}

const jolie = (s: string) => s.replace(/_/g, " ");

/** « Pas de fiche » : rien de rempli, ou un compte sans slideshow récent. Rend la raison, null si la fiche est là. */
export function sansFiche(f: FicheStyle | null | undefined): string | null {
  if (!f) return "pas encore de fiche";
  if (f.introuvable) return "compte introuvable au relevé";
  if (f.pas_de_slideshow) return "aucun slideshow";
  if (f.inactif) return `inactif : dernier slideshow ${f.dernier_slideshow ? `le ${dateCourte(f.dernier_slideshow)}` : "inconnu"}`;
  return null;
}

/** Une fiche est-elle montrable (au moins un champ de style) ? */
export const aUneFiche = (f: FicheStyle | null | undefined): f is FicheStyle => Boolean(f) && sansFiche(f) === null;

export function dateCourte(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}` : iso;
}

function texte(t: StyleTexte | null | undefined): string | null {
  if (!t) return null;
  const morceaux = [
    t.police,
    t.taille,
    t.casse && t.casse !== "normale" ? `en ${t.casse}` : null,
    t.couleur,
    t.contour_fond && t.contour_fond !== "aucun" ? `avec ${t.contour_fond}` : null,
    t.position ? `en ${t.position}` : null,
    t.mots_en_couleur ? "mots en couleur" : null,
    t.emojis ? "émojis" : null,
  ].filter((x): x is string => Boolean(x && String(x).trim()));
  return morceaux.length ? morceaux.join(", ") : null;
}

/** Les lignes de la fiche, dans l'ordre de la grille ; les champs vides sont sautés. */
export function lignesFiche(f: FicheStyle): LigneFiche[] {
  const l: LigneFiche[] = [];
  const ajouter = (libelle: string, valeur: string | null | undefined) => {
    if (valeur && valeur.trim()) l.push({ libelle, valeur: valeur.trim() });
  };
  const p = f.persona;
  if (p) {
    const visage = p.visage_createur === "oui" ? "le créateur se montre" : p.visage_createur === "non" ? "sans visage" : null;
    const dansSlides = p.visages_dans_slides && p.visages_dans_slides !== "aucun" ? `visages : ${jolie(p.visages_dans_slides)}` : null;
    const genre = p.genre && p.genre !== "aucun" ? p.genre : null;
    const age = p.age && p.age !== "inconnu" ? p.age : null;
    ajouter("Persona", [p.ambiance, visage, dansSlides, genre, age].filter(Boolean).join(" · "));
  }
  if (f.images) {
    const types = (f.images.types ?? []).map(jolie).join(", ");
    ajouter("Images", [types, f.images.detail].filter(Boolean).join(" : "));
  }
  const couv = texte(f.texte_image?.couverture);
  const inter = texte(f.texte_image?.interieur);
  if (couv && inter && couv === inter) ajouter("Texte sur l'image", couv);
  else {
    ajouter("Texte de couverture", couv);
    ajouter("Texte des slides", inter);
  }
  const mecanique = f.mecanique ? jolie(f.mecanique) : null;
  ajouter("Mécanique", [mecanique, f.serie ? "en série" : null, f.couverture === false ? "sans couverture (la slide 1 est déjà le 1er point)" : null].filter(Boolean).join(" · "));
  if (f.accroche) {
    ajouter("Accroche", f.accroche.exemple ? `« ${f.accroche.exemple.replace(/^«\s*|\s*»$/g, "")} »` : null);
    ajouter("Modèle", f.accroche.modele);
  }
  const n = f.nb_slides;
  if (n && n.mediane != null) ajouter("Slides", n.min != null && n.max != null && n.min !== n.max ? `${n.mediane} (de ${n.min} à ${n.max})` : `${n.mediane}`);
  if (f.cta) {
    ajouter("CTA", [f.cta.slide ? `slide : ${f.cta.slide}` : null, f.cta.legende ? `légende : ${f.cta.legende}` : null].filter(Boolean).join(" · ") || "aucun");
    ajouter("Placement de produit", f.cta.placement_produit);
  }
  ajouter("Musique", f.musique);
  if (typeof f.regularite === "number") ajouter("Régularité", `${Math.round(f.regularite * 100)} %`);
  if (f.pub_probable) ajouter("Attention", "pub probable (placement déguisé ou très peu de likes par vue)");
  return l;
}
