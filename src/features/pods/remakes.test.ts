import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/client", () => ({ supabase: { rpc } }));

import { listerRemakes, type RemakesPod } from "./api";
import { besoinDuJour, chiffresRemakes, ETIQUETTE_REMAKES } from "./remakes";

const remakes = (p: Partial<RemakesPod> = {}): RemakesPod => ({
  pod: "remakes_fathom",
  voie: 2,
  modeles: ["fathom0g"],
  prouves: 42,
  refaits: 30,
  importes: 0,
  ecartes: 0,
  restants: 12,
  restants_recents: 4,
  restants_50k: 2,
  par_jour: 2.4,
  jours_restants: 5,
  etat: "remakes",
  message: "12 post(s) prouvé(s) du compte modèle à refaire, dont 4 récent(s) : remakes d'abord, pas de full test tant qu'il en reste",
  besoin_par_jour: null,
  besoin_raison: null,
  ...p,
});

describe("chiffresRemakes", () => {
  it("les posts prouvés à refaire, leurs « dont » quand il y en a, les refaits sur les prouvés", () => {
    expect(chiffresRemakes(remakes())).toEqual(["Posts prouvés à refaire : 12", "dont 4 récents", "dont 2 à 50 k+", "refaits : 30 / 42"]);
    expect(chiffresRemakes(remakes({ restants: 1, restants_recents: 1, restants_50k: 0, refaits: 41 }))).toEqual([
      "Posts prouvés à refaire : 1",
      "dont 1 récent",
      "refaits : 41 / 42",
    ]);
    // Plus rien à refaire (full tests) : ce qui a été refait reste lisible.
    expect(chiffresRemakes(remakes({ restants: 0, restants_recents: 0, restants_50k: 0, refaits: 42 }))).toEqual([
      "Posts prouvés à refaire : 0",
      "refaits : 42 / 42",
    ]);
  });

  it("ce qui n'est pas à refaire sans avoir été refait (déjà dans le label par l'import, écarté) se dit s'il y en a", () => {
    expect(chiffresRemakes(remakes({ refaits: 30, importes: 3, ecartes: 1, restants: 8, restants_recents: 0, restants_50k: 0 }))).toEqual([
      "Posts prouvés à refaire : 8",
      "refaits : 30 / 42",
      "3 déjà dans le label",
      "1 écarté",
    ]);
    expect(chiffresRemakes(remakes({ refaits: 37, importes: 0, ecartes: 2, restants: 3, restants_recents: 0, restants_50k: 0 }))).toEqual([
      "Posts prouvés à refaire : 3",
      "refaits : 37 / 42",
      "2 écartés",
    ]);
  });

  it("les grands nombres s'écrivent à la française", () => {
    expect(chiffresRemakes(remakes({ prouves: 1250, refaits: 250, restants: 1000, restants_recents: 0, restants_50k: 0 }))).toEqual([
      "Posts prouvés à refaire : 1 000",
      "refaits : 250 / 1 250",
    ]);
  });

  it("aucun post prouvé : rien (l'étiquette « Sans compte modèle » suffit)", () => {
    expect(chiffresRemakes(remakes({ prouves: 0, refaits: 0, restants: 0, restants_recents: 0, restants_50k: 0, etat: "sans_modele" }))).toBeNull();
  });
});

describe("besoinDuJour", () => {
  it("podz d'originaux : les livraisons permises aujourd'hui, et pourquoi", () => {
    expect(besoinDuJour(remakes({ voie: 1, besoin_par_jour: 2, besoin_raison: "plus d'imports : un filet de 2 livraison(s) par jour" }))).toEqual({
      libelle: "Besoin du jour : 2 livraisons",
      raison: "plus d'imports : un filet de 2 livraison(s) par jour",
    });
    expect(besoinDuJour(remakes({ voie: 1, besoin_par_jour: 1, besoin_raison: "un filet" }))?.libelle).toBe("Besoin du jour : 1 livraison");
    expect(besoinDuJour(remakes({ voie: 1, besoin_par_jour: 0, besoin_raison: "pas de besoin" }))?.libelle).toBe("Besoin du jour : 0 livraison");
  });

  it("un besoin nul avec une raison : sans plafond", () => {
    expect(besoinDuJour(remakes({ voie: 1, besoin_par_jour: null, besoin_raison: "manque : 9 créneau(x) sur 120" }))).toEqual({
      libelle: "Besoin du jour : sans plafond",
      raison: "manque : 9 créneau(x) sur 120",
    });
  });

  it("podz de remakes, ou règle éteinte (ni besoin ni raison) : rien", () => {
    expect(besoinDuJour(remakes())).toBeNull();
    expect(besoinDuJour(remakes({ voie: 1 }))).toBeNull();
    expect(besoinDuJour(remakes({ voie: 2, besoin_par_jour: 3, besoin_raison: "inattendu" }))).toBeNull();
  });
});

describe("ETIQUETTE_REMAKES", () => {
  it("chaque état a son texte : la couleur n'est jamais seule", () => {
    expect(Object.fromEntries(Object.entries(ETIQUETTE_REMAKES).map(([etat, e]) => [etat, e.libelle]))).toEqual({
      alerte: "Bientôt plus de remakes",
      full_test: "Full tests",
      remakes: "Remakes d'abord",
      sans_modele: "Sans compte modèle",
    });
  });
});

describe("listerRemakes", () => {
  beforeEach(() => rpc.mockReset());

  it("lit tous les podz actifs, ou un seul", async () => {
    rpc.mockResolvedValue({ data: [{ pod: "remakes_fathom", voie: 2, modeles: ["fathom0g"], par_jour: "1.5", etat: "full_test" }], error: null });
    expect(await listerRemakes()).toMatchObject([{ pod: "remakes_fathom", par_jour: 1.5, etat: "full_test", restants: 0 }]);
    expect(rpc).toHaveBeenCalledWith("podz_remakes", { p_pod: null });
    await listerRemakes("remakes_fathom");
    expect(rpc).toHaveBeenLastCalledWith("podz_remakes", { p_pod: "remakes_fathom" });
  });

  it("l'erreur de la base remonte (fonction absente avant 0986)", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "Could not find the function public.podz_remakes" } });
    await expect(listerRemakes()).rejects.toMatchObject({ message: "Could not find the function public.podz_remakes" });
  });
});
