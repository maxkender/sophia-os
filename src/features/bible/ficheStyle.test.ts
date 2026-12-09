import { describe, expect, it } from "vitest";

import { aUneFiche, type FicheStyle, lignesFiche, sansFiche } from "./ficheStyle";

const fiche: FicheStyle = {
  version: 2,
  releve_le: "2026-12-08",
  persona: { visage_createur: "non", visages_dans_slides: "celebrites", genre: "homme", age: "inconnu", ambiance: "discipline, noir et blanc" },
  images: { types: ["vraie_photo", "celebrite"], principal: "celebrite", detail: "photos sombres et granuleuses" },
  texte_image: {
    couverture: { police: "TikTok Classic", taille: "moyenne", position: "centre", couleur: "blanc", contour_fond: "ombre", casse: "majuscules", mots_en_couleur: false, emojis: false },
    interieur: { police: "TikTok Classic", taille: "moyenne", position: "centre", couleur: "blanc", contour_fond: "ombre", casse: "majuscules", mots_en_couleur: false, emojis: false },
  },
  mecanique: "liste",
  serie: false,
  couverture: true,
  accroche: { exemple: "5 habits that kill laziness", modele: "« [N] habits that [result] »" },
  nb_slides: { mediane: 6, min: 5, max: 10 },
  cta: { slide: "save this", legende: null, placement_produit: null },
  musique: "varie",
  regularite: 0.875,
  pub_probable: false,
  resume: "Un portrait sombre en couverture, une règle par slide.",
  preuves: ["https://www.tiktok.com/@exemple/photo/1"],
};

describe("fiche de style", () => {
  it("met la grille en lignes, sans les champs vides ni ce que la Bible a déjà", () => {
    const l = Object.fromEntries(lignesFiche(fiche).map((x) => [x.libelle, x.valeur]));
    expect(l.Persona).toBe("discipline, noir et blanc · sans visage · visages : celebrites · homme");
    expect(l.Images).toBe("vraie photo, celebrite : photos sombres et granuleuses");
    // Couverture et intérieur identiques : une seule ligne.
    expect(l["Texte sur l'image"]).toBe("TikTok Classic, moyenne, en majuscules, blanc, avec ombre, en centre");
    expect(l["Texte de couverture"]).toBeUndefined();
    expect(l.Accroche).toBe("« 5 habits that kill laziness »");
    expect(l.Slides).toBe("6 (de 5 à 10)");
    expect(l.CTA).toBe("slide : save this");
    expect(l["Régularité"]).toBe("88 %");
    expect(l.Attention).toBeUndefined();
    expect(Object.keys(l)).not.toContain("Abonnés");
  });

  it("sépare couverture et slides quand leur style diffère, et signale une pub probable", () => {
    const l = Object.fromEntries(lignesFiche({
      ...fiche,
      texte_image: { couverture: { police: "serif", couleur: "blanc" }, interieur: { police: "sans-serif fine", casse: "minuscules" } },
      couverture: false,
      cta: { slide: null, legende: null, placement_produit: "une appli de scan" },
      pub_probable: true,
    }).map((x) => [x.libelle, x.valeur]));
    expect(l["Texte de couverture"]).toBe("serif, blanc");
    expect(l["Texte des slides"]).toBe("sans-serif fine, en minuscules");
    expect(l["Mécanique"]).toBe("liste · sans couverture (la slide 1 est déjà le 1er point)");
    expect(l.CTA).toBe("aucun");
    expect(l["Placement de produit"]).toBe("une appli de scan");
    expect(l.Attention).toMatch(/pub probable/);
  });

  it("dit pourquoi il n'y a pas de fiche", () => {
    expect(sansFiche(null)).toBe("pas encore de fiche");
    expect(sansFiche({ inactif: true, dernier_slideshow: "2026-10-04" })).toBe("inactif : dernier slideshow le 04/10");
    expect(sansFiche({ pas_de_slideshow: true })).toBe("aucun slideshow");
    expect(aUneFiche({ inactif: true })).toBe(false);
    expect(aUneFiche(fiche)).toBe(true);
  });
});
