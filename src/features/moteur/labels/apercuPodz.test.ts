import { describe, expect, it } from "vitest";

import { cleReleve, derniersReleves, modelesDuPodz, releveEnAttente, type ReleveModele, type StatutReleve, versApercuPodz, versReleves } from "./apercuPodz";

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

describe("relevés des comptes modèles (1020)", () => {
  it("lit les relevés ; un statut inconnu est écarté, les chiffres absents restent nuls", () => {
    expect(versReleves([
      { pod: "page_blanche", compte: "amayareading", statut: "fini", demande_le: "2026-12-08T14:00:00Z", fini_le: "2026-12-08T14:03:00Z", posts: 66, posts_10k: "30", erreur: " " },
      { pod: "page_blanche", compte: "x", statut: "bizarre", demande_le: "2026-12-08T14:00:00Z" },
      { pod: "page_blanche", compte: "detourdares", statut: "en_cours", demande_le: "2026-12-08T15:00:00Z", fini_le: null, posts: null, posts_10k: null, erreur: null },
    ])).toEqual([
      { pod: "page_blanche", compte: "amayareading", statut: "fini", demandeLe: "2026-12-08T14:00:00Z", finiLe: "2026-12-08T14:03:00Z", posts: 66, posts10k: 30, erreur: null },
      { pod: "page_blanche", compte: "detourdares", statut: "en_cours", demandeLe: "2026-12-08T15:00:00Z", finiLe: null, posts: null, posts10k: null, erreur: null },
    ]);
    expect(versReleves(null)).toEqual([]);
  });

  it("le dernier relevé de chaque compte de chaque podz ; un relevé annulé ne compte pas", () => {
    const r = (compte: string, statut: StatutReleve, demandeLe: string, pod = "page_blanche"): ReleveModele =>
      ({ pod, compte, statut, demandeLe, finiLe: null, posts: null, posts10k: null, erreur: null });
    const m = derniersReleves([
      r("amayareading", "fini", "2026-12-01T10:00:00Z"),
      r("amayareading", "en_cours", "2026-12-08T15:00:00Z"),
      r("detourdares", "annule", "2026-12-08T15:00:00Z"),
      r("detourdares", "echec", "2026-12-02T10:00:00Z"),
      r("amayareading", "fini", "2026-12-03T10:00:00Z", "autre_podz"),
    ]);
    expect(m.get(cleReleve("page_blanche", "@AmayaReading"))?.statut).toBe("en_cours");
    expect(m.get(cleReleve("page_blanche", "detourdares"))?.statut).toBe("echec");
    expect(m.get(cleReleve("autre_podz", "amayareading"))?.statut).toBe("fini");
    expect(releveEnAttente(m.get(cleReleve("page_blanche", "amayareading")))).toBe(true);
    expect(releveEnAttente(m.get(cleReleve("page_blanche", "detourdares")))).toBe(false);
    expect(releveEnAttente(undefined)).toBe(false);
  });
});
