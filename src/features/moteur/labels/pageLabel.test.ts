import { describe, expect, it } from "vitest";

import { lireReglagesChoixLabel } from "@/features/moteur/repartition/scoreLabel";

import {
  aTester,
  dureeRemakes,
  estLabelInactif,
  jourDeParis,
  labelsEnPause,
  labelsFermes,
  languesDesExemples,
  languesDuStock,
  lireForme,
  motifLabelFerme,
  recoltesRestantes,
  serieJours,
  versCartes,
  versPageLabel,
  versRemakesLabels,
  versStocks,
  type ExempleLabel,
} from "./pageLabel";

const forme = (recente: number | null, avant: number | null, n = 20) => ({ recente, nRecente: n, avant, nAvant: n });
const ex = (langue: string, vues: number): ExempleLabel => ({
  id: `${langue}-${vues}`, langue, vues, likes: null, partages: null, publieAt: null, publieUrl: null, applicationId: null, handle: null, titre: null, slides: [],
});

describe("lireForme", () => {
  it("en hausse, stable ou en baisse selon l'écart des médianes à 3 jours", () => {
    expect(lireForme(forme(1300, 1000))).toEqual({ tendance: "hausse", ecart: 0.3 });
    expect(lireForme(forme(1100, 1000)).tendance).toBe("stable");
    expect(lireForme(forme(700, 1000)).tendance).toBe("baisse");
  });

  it("ne dit rien sans assez de posts dans une des deux semaines", () => {
    expect(lireForme({ recente: 5000, nRecente: 4, avant: 1000, nAvant: 30 })).toEqual({ tendance: null, ecart: null });
    expect(lireForme(forme(null, 1000)).tendance).toBeNull();
    expect(lireForme(null).tendance).toBeNull();
  });

  it("une semaine d'avant à zéro : hausse sans pourcentage", () => {
    expect(lireForme(forme(200, 0))).toEqual({ tendance: "hausse", ecart: null });
  });
});

describe("versCartes", () => {
  it("une carte par label, les chiffres absents à zéro ou à nul", () => {
    const cartes = versCartes([
      { label_id: "l1", posts: 12, vues: "34000", mediane: 900, percees: 1, meilleure: 31000, comptes: 3, forme_recente: 800, forme_n_recente: 6, forme_avant: 600, forme_n_avant: 7, couverture: "https://x/1.jpg", couverture_langue: "en" },
      { label_id: "l2", posts: 0, vues: 0, mediane: null, couverture: null },
      { posts: 3 },
    ]);
    expect(cartes.size).toBe(2);
    expect(cartes.get("l1")).toMatchObject({ vues: 34000, mediane: 900, couvertureLangue: "en", forme: { recente: 800, nRecente: 6, avant: 600, nAvant: 7 } });
    expect(cartes.get("l2")).toMatchObject({ posts: 0, mediane: null, couverture: null, forme: { recente: null, nRecente: 0 } });
    expect(versCartes(null).size).toBe(0);
  });

  it("1021 : la source de la couverture (post, bibliothèque, banque) ; sans source, une couverture vient d'un post", () => {
    const cartes = versCartes([
      { label_id: "l1", couverture: "https://x/1.jpg", couverture_source: "bibliotheque" },
      { label_id: "l2", couverture: "https://x/2.jpg", couverture_source: "banque" },
      { label_id: "l3", couverture: "https://x/3.jpg" },
      { label_id: "l4", couverture: null, couverture_source: null },
      { label_id: "l5", couverture: "https://x/5.jpg", couverture_source: "autre" },
    ]);
    expect(cartes.get("l1")?.couvertureSource).toBe("bibliotheque");
    expect(cartes.get("l2")?.couvertureSource).toBe("banque");
    expect(cartes.get("l3")?.couvertureSource).toBe("post");
    expect(cartes.get("l4")?.couvertureSource).toBeNull();
    expect(cartes.get("l5")?.couvertureSource).toBe("post");
  });
});

describe("estLabelInactif", () => {
  const maintenant = Date.parse("2026-12-08T12:00:00Z");
  const carte = (posts: number, comptes: number) => versCartes([{ label_id: "l", posts, comptes }]).get("l");
  it("ni post sur 30 jours ni compte actif, et créé il y a plus de 7 jours : inactif", () => {
    expect(estLabelInactif(carte(0, 0), "2026-11-06T00:00:00Z", maintenant)).toBe(true);
  });
  it("un post, un compte actif, un label neuf ou une carte pas encore lue : pas inactif", () => {
    expect(estLabelInactif(carte(3, 0), "2026-11-06T00:00:00Z", maintenant)).toBe(false);
    expect(estLabelInactif(carte(0, 1), "2026-11-06T00:00:00Z", maintenant)).toBe(false);
    expect(estLabelInactif(carte(0, 0), "2026-12-04T00:00:00Z", maintenant)).toBe(false);
    expect(estLabelInactif(carte(0, 0), null, maintenant)).toBe(false);
    expect(estLabelInactif(undefined, "2026-11-06T00:00:00Z", maintenant)).toBe(false);
  });
});

describe("labelsEnPause", () => {
  const podz = (label_id: string, nom: string, actif: boolean) => ({ label_id, nom, actif });
  it("un label 100 % podz dont aucun podz n'est actif est en pause, avec les noms de ses podz", () => {
    const enPause = labelsEnPause(
      [podz("milly", "Originaux @bdnf.milly (Sophia)", false), podz("kaja", "Remakes kaja", false), podz("kaja", "Originaux kaja", false)],
      [{ label_id: "milly" }, { label_id: "kaja" }],
    );
    expect(enPause.get("milly")).toEqual(["Originaux @bdnf.milly (Sophia)"]);
    expect(enPause.get("kaja")).toEqual(["Remakes kaja", "Originaux kaja"]);
  });
  it("un podz encore actif, un label avec des sources ou un label sans podz : pas en pause", () => {
    const enPause = labelsEnPause(
      [podz("mixte", "Remakes A", false), podz("mixte", "Remakes B", true), podz("sources", "Originaux RH", false)],
      [{ label_id: "mixte" }, { label_id: "seul" }],
    );
    // « mixte » a encore un podz actif ; « sources » a des sources (pas 100 % podz) ; « seul » n'a aucun podz.
    expect([...enPause.keys()]).toEqual([]);
  });
});

describe("les labels fermés dans les réglages (17/12)", () => {
  // Mêmes clés que `reglages.choix_labels` : « application:label ».
  const reglages = (v: Record<string, unknown>) => lireReglagesChoixLabel(v);
  it("fermé pour sa seule application : fermé, avec le motif de la fermeture", () => {
    expect(motifLabelFerme("yellow", ["sophia"], reglages({ labels_fermes_app: ["sophia:yellow"] }))).toBe("manuelle_app");
    expect(motifLabelFerme("yellow", ["sophia"], reglages({ labels_fermes: ["yellow"] }))).toBe("manuelle");
    expect(
      motifLabelFerme("film", ["sophia"], reglages({ fermes_auto: { "sophia:film": { depuis: "2026-10-16", perf: 0.4, posts: 300 } } })),
    ).toBe("auto");
  });
  it("une application le garde ouvert, une réouverture pour l'application, ou aucune application : pas fermé", () => {
    // RH sert Sophia et Unswipe : fermé pour Sophia seulement, il poste encore sur Unswipe.
    expect(motifLabelFerme("rh", ["sophia", "unswipe"], reglages({ labels_fermes_app: ["sophia:rh"] }))).toBeNull();
    // La réouverture pour une application gagne sur la fermeture globale (le plus précis l'emporte).
    expect(motifLabelFerme("rh", ["sophia"], reglages({ labels_fermes: ["rh"], labels_ouverts_app: ["sophia:rh"] }))).toBeNull();
    expect(motifLabelFerme("orphelin", [], reglages({ labels_fermes: ["orphelin"] }))).toBeNull();
    expect(motifLabelFerme("yellow", ["sophia"], reglages({}))).toBeNull();
  });
  it("labelsFermes : seulement les labels fermés partout, d'après leurs liens aux applications", () => {
    const liens = [
      { label_id: "yellow", application_id: "sophia" },
      { label_id: "rh", application_id: "sophia" },
      { label_id: "rh", application_id: "unswipe" },
      { label_id: "alpha", application_id: "sophia" },
    ];
    const fermes = labelsFermes(
      [{ id: "yellow" }, { id: "rh" }, { id: "alpha" }, { id: "orphelin" }],
      liens,
      reglages({ labels_fermes_app: ["sophia:yellow", "sophia:rh"], labels_fermes: ["orphelin"] }),
    );
    expect([...fermes.entries()]).toEqual([["yellow", "manuelle_app"]]);
  });
});

describe("versPageLabel", () => {
  it("les slides dans l'ordre, la slide de l'application marquée", () => {
    const page = versPageLabel({
      jours: [{ jour: "2026-12-01", posts: 2, vues: 500, mediane: 250 }],
      langues: [{ langue: "fr", posts: 2, vues: 500, mediane: 250, percees: 0, comptes: 1 }],
      forme: { recente: 100, n_recente: 9, avant: 80, n_avant: 8 },
      exemples: [{ id: "p1", langue: "fr", vues: 4220, handle: "ana", slides: [
        { position: 2, url: "u2", texte: "sophia", appli: true },
        { position: 1, url: "u1", texte: "accroche", appli: false },
      ] }],
    });
    expect(page.exemples[0]!.slides.map((s) => [s.position, s.appli])).toEqual([[1, false], [2, true]]);
    expect(page.forme).toEqual({ recente: 100, nRecente: 9, avant: 80, nAvant: 8 });
    expect(versPageLabel(null)).toMatchObject({ jours: [], langues: [], exemples: [] });
  });
});

describe("languesDesExemples", () => {
  it("anglais et français d'abord, puis les autres par meilleur post", () => {
    expect(languesDesExemples([ex("tr", 900_000), ex("fr", 10), ex("de", 5000), ex("en", 20), ex("tr", 3)])).toEqual(["en", "fr", "tr", "de"]);
    expect(languesDesExemples([ex("it", 1)])).toEqual(["it"]);
  });
});

describe("serieJours", () => {
  it("30 jours jusqu'à aujourd'hui, un jour sans post à zéro", () => {
    const serie = serieJours([{ jour: "2026-12-07", posts: 3, vues: 900, mediane: 300 }], "2026-12-08");
    expect(serie).toHaveLength(30);
    expect(serie[0]!.jour).toBe("2026-11-09");
    expect(serie[28]).toMatchObject({ jour: "2026-12-07", vues: 900 });
    expect(serie[29]).toEqual({ jour: "2026-12-08", posts: 0, vues: 0, mediane: null });
  });

  it("le jour se compte à l'heure de Paris", () => {
    expect(jourDeParis(new Date("2026-12-08T23:30:00Z"))).toBe("2026-12-09");
  });
});

describe("versStocks", () => {
  const stocks = versStocks([
    { label_id: "l1", imports: 192, imports_frais: 58, imports_trop_vieux: 3, remakes: 0, full_tests: 2, autres_podz: 1, tests_restants: 367, langues: [
      { langue: "bg", comptes: 2, gagnants: 55, a_prendre: 55 },
      { langue: "fr", comptes: 1, gagnants: 55, a_prendre: 51 },
      { langue: "en", comptes: 7, gagnants: 55, a_prendre: 17 },
    ] },
    { label_id: "l2" },
  ]);

  it("les posts à tester (imports et contenus de podz) et les récoltes restantes, toutes langues", () => {
    const s = stocks.get("l1")!;
    expect(aTester(s)).toBe(195);
    expect(recoltesRestantes(s)).toBe(123);
    expect(s).toMatchObject({ importsFrais: 58, importsTropVieux: 3, testsRestants: 367 });
    expect(stocks.get("l2")).toMatchObject({ imports: 0, langues: [] });
  });

  it("les langues du stock : anglais et français d'abord, puis par récoltes restantes", () => {
    expect(languesDuStock(stocks.get("l1")!).map((l) => l.langue)).toEqual(["en", "fr", "bg"]);
  });
});

describe("les remakes d'un label (1017)", () => {
  it("lit la réponse de labels_remakes : paliers du plus haut au plus bas, état inconnu nul, lignes sans podz écartées", () => {
    const r = versRemakesLabels([
      {
        label_id: "l1",
        pod: "remakes_corpse",
        originaux: false,
        modeles: ["corpseprize"],
        restants: 770,
        recents: 128,
        paliers: [
          { seuil: 10000, restants: 508, recents: 90 },
          { seuil: 5000, restants: 226, recents: 30 },
          { seuil: 3000, restants: 36, recents: 8 },
        ],
        par_jour: 1,
        jours_restants: 770,
        etat: "remakes",
        familles_en_boite: 0,
        semaines_gagnants: 0,
        a_agir: false,
        a_agir_raison: null,
      },
      { label_id: "l2", pod: "originaux_x", originaux: true, etat: "nouveau_etat", a_agir: "oui" },
      { label_id: null, pod: "sans_label" },
      { label_id: "l3", pod: "" },
    ]);
    expect(r.map((x) => x.pod)).toEqual(["remakes_corpse", "originaux_x"]);
    expect(r[0]).toMatchObject({ restants: 770, recents: 128, parJour: 1, joursRestants: 770, etat: "remakes", aAgir: false, aAgirRaison: null });
    expect(r[0]!.paliers.map((p) => [p.seuil, p.restants])).toEqual([[10000, 508], [5000, 226], [3000, 36]]);
    expect(r[1]).toMatchObject({ originaux: true, etat: null, aAgir: false, joursRestants: null, paliers: [], modeles: [] });
  });

  it("dit la durée en jours, en mois puis en années", () => {
    expect(dureeRemakes(2)).toEqual({ unite: "jours", n: 2 });
    expect(dureeRemakes(59)).toEqual({ unite: "jours", n: 59 });
    expect(dureeRemakes(90)).toEqual({ unite: "mois", n: 3 });
    expect(dureeRemakes(364)).toEqual({ unite: "mois", n: 12 });
    expect(dureeRemakes(770)).toEqual({ unite: "ans", n: 2.1 });
  });
});
