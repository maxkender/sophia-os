import { describe, expect, it } from "vitest";

import { modelesDuPodz, versApercuPodz } from "./apercuPodz";

describe("aperçu d'un label nourri par un podz (0888)", () => {
  it("les comptes modèles : la colonne du podz, sinon les @ de son nom", () => {
    expect(modelesDuPodz(["fathom0g", "@kaja.learn", " "], "Remakes @autre (Sophia)")).toEqual(["fathom0g", "kaja.learn"]);
    expect(modelesDuPodz([], "Originaux @charl.focus (Sophia)")).toEqual(["charl.focus"]);
    expect(modelesDuPodz(null, "Originaux @ivy...quel (Artura)")).toEqual(["ivy...quel"]);
    expect(modelesDuPodz([], "Originaux RH")).toEqual([]);
  });

  it("lit la réponse de la base ; un slideshow sans image est écarté, des vues absentes restent nulles", () => {
    expect(versApercuPodz({
      podz: [{ slug: "originaux_charl", nom: "Originaux @charl.focus (Sophia)", actif: true, modeles: [] }],
      contenus: [
        { id: "c1", titre: " cómo ser más creativo ", url: "https://img.test/1.jpg", slides: ["https://img.test/1.jpg", "", null, "https://img.test/1b.jpg"], vues: "1200", posts: 3 },
        { id: "c2", titre: "", url: "https://img.test/2.jpg", vues: null, posts: 0 },
        { id: "c3", titre: "sans image", url: null, vues: 5, posts: 1 },
      ],
    })).toEqual({
      podz: [{ slug: "originaux_charl", nom: "Originaux @charl.focus (Sophia)", actif: true, modeles: ["charl.focus"] }],
      contenus: [
        { id: "c1", titre: "cómo ser más creativo", url: "https://img.test/1.jpg", slides: ["https://img.test/1.jpg", "https://img.test/1b.jpg"], vues: 1200, posts: 3 },
        // Sans la liste des slides (avant 0889) : la 1re slide seule.
        { id: "c2", titre: null, url: "https://img.test/2.jpg", slides: ["https://img.test/2.jpg"], vues: null, posts: 0 },
      ],
    });
    expect(versApercuPodz(null)).toEqual({ podz: [], contenus: [] });
  });
});
