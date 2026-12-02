import { describe, expect, it } from "vitest";

import { bilanAjout } from "./moodboard";

describe("le bilan d'un ajout dans la Bible (2/12)", () => {
  it("un ajout simple, et un compte déjà dans la Bible mais pas encore importé : rangé ici", () => {
    expect(bilanAjout({ crees: ["un", "deux"], deja: [] })).toBe("2 ajoutés. Les miniatures arrivent dans une minute.");
    expect(bilanAjout({ crees: ["un"], deja: ["vieux"], dejaImportes: [], sortisCorbeille: [] }))
      .toBe("1 ajouté. 1 déjà dans la Bible (rangé ici). Les miniatures arrivent dans une minute.");
  });

  it("un compte déjà importé : on dit l'onglet et le label de sa source, pas « rangé ici »", () => {
    const ou = (h: string) => (h === "the.glow_guide" ? { onglet: "Mise à jour hebdo", labels: ["faceless_female_fit"] } : null);
    expect(bilanAjout({ crees: [], deja: ["the.glow_guide"], dejaImportes: ["the.glow_guide"] }, ou)).toBe(
      "0 ajouté. @the.glow_guide est déjà importé : c'est une source, onglet « Mise à jour hebdo », label faceless_female_fit. Il n'apparaît plus dans « À importer ».",
    );
    // Source pas encore lue par la page : on renvoie quand même vers les onglets des sources.
    expect(bilanAjout({ crees: [], deja: ["autre"], dejaImportes: ["autre"] }, ou)).toContain("à chercher dans les onglets des sources");
  });

  it("un compte de la corbeille en ressort, et c'est dit", () => {
    expect(bilanAjout({ crees: [], deja: ["jete"], dejaImportes: [], sortisCorbeille: ["jete"] }))
      .toBe("0 ajouté. 1 sorti de la corbeille et rangé ici : @jete. Les miniatures arrivent dans une minute.");
  });
});
