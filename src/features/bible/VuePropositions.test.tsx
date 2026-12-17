import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { type BesoinLabel, type FileTestLabel, type Proposition, RAISONS_REFUS } from "./propositions";
import type { SujetRecherche } from "./sujets";
import type { TweetVeille } from "./tweets";

const tw = vi.hoisted(() => ({ lireTweets: vi.fn(), deciderTweet: vi.fn() }));
vi.mock("./tweets", async (orig) => ({ ...(await orig<typeof import("./tweets")>()), ...tw }));
const pr = vi.hoisted(() => ({ lireCartesDecideesDuSujet: vi.fn(), lireDernierRangement: vi.fn() }));
vi.mock("./propositions", async (orig) => ({ ...(await orig<typeof import("./propositions")>()), ...pr }));

import { type ActionsProposition, VuePropositions } from "./VuePropositions";

const proposition = (o: Partial<Proposition>): Proposition => ({
  id: "p1", handle: "un.compte", langue: "en", sorte: "concept", labelId: null, labelNom: null, concept: "Un concept", pourquoi: "", risques: null, score: 50,
  piste: "exploration", statut: "propose", raisonRefus: null, note: null, creeLe: "2026-12-08T07:00:00Z", sujetId: null, sujetNom: null,
  chiffres: { posts: null, slideshows: null, vuesMediane: null, vuesMax: null, posts10k: null, posts100k: null, abonnes: null, postsTotal: null, dernierSlideshow: null, releveLe: null },
  exemples: [], ...o,
});
const tweet = (o: Partial<TweetVeille>): TweetVeille => ({
  id: "t1", jour: "2026-12-08", agent: "eclaireur-1", sujetId: null, url: "https://x.com/growth/status/1", auteur: "growth", publieLe: "2026-12-07T10:00:00Z",
  likes: 1520, vues: null, texte: "Thread: how we got 10M views with slideshows", technique: "Une accroche en question sur la 1re slide", pourquoi: "Le format marche chez nous aussi.",
  images: ["https://pbs.twimg.com/media/1.jpg"], liens: ["https://example.com/guide"], pseudos: ["compte.cite"], requete: null, statut: "propose", note: null,
  creeLe: "2026-12-08T08:00:00Z", ...o,
});
const actions: ActionsProposition = { onPasser: vi.fn(), onDecider: vi.fn(), onRefuserLot: vi.fn() };
const rendre = (propositions: Proposition[], o: Partial<React.ComponentProps<typeof VuePropositions>> = {}) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <VuePropositions propositions={propositions} recherche="" section="" sectionDe={() => "sophia"} handlesBible={new Set()} actions={actions} occupes={new Set()} {...o} />
  </QueryClientProvider>,
);

describe("onglet « Propositions » : fiche de style et Twitter", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tw.lireTweets.mockResolvedValue([]);
    tw.deciderTweet.mockResolvedValue(undefined);
    pr.lireDernierRangement.mockResolvedValue(null);
  });

  it("« Fiche de style » sur une proposition qui en a une : le résumé sous la carte, la grille au clic", () => {
    rendre([
      proposition({ id: "a", handle: "avec.fiche", ficheStyle: { mecanique: "liste", resume: "Une règle par slide, texte blanc.", nb_slides: { mediane: 7, min: 7, max: 7 } } }),
      proposition({ id: "b", handle: "sans.fiche" }),
      proposition({ id: "c", handle: "inactif", ficheStyle: { inactif: true, dernier_slideshow: "2026-10-01" } }),
    ]);
    const avec = document.querySelector<HTMLElement>('[data-proposition="avec.fiche"]')!;
    expect(within(avec).getByTestId("resume-avec.fiche")).toHaveTextContent("Une règle par slide, texte blanc.");
    for (const h of ["sans.fiche", "inactif"]) {
      const tuile = document.querySelector<HTMLElement>(`[data-proposition="${h}"]`)!;
      expect(within(tuile).queryByRole("button", { name: /Fiche de style/ })).toBeNull();
    }
    fireEvent.click(within(avec).getByRole("button", { name: /Fiche de style/ }));
    const dialogue = screen.getByRole("dialog");
    expect(within(dialogue).getByText("@avec.fiche")).toBeInTheDocument();
    expect(within(dialogue).getByText("7")).toBeInTheDocument();
  });

  it("la section Twitter : le compte, la technique en avant, les pseudos TikTok, « Garder » et « Écarter »", async () => {
    tw.lireTweets.mockResolvedValue([tweet({}), tweet({ id: "t2", auteur: "autre", statut: "garde", technique: "Un CTA en dernière slide" })]);
    rendre([proposition({})]);
    fireEvent.click(await screen.findByRole("button", { name: /Twitter 2/ }));
    expect(screen.getByTestId("compte-tweets")).toHaveTextContent("2 tweets, dont 1 gardé");
    const carte = document.querySelector<HTMLElement>('[data-tweet="t1"]')!;
    expect(within(carte).getByRole("link", { name: "@growth" })).toHaveAttribute("href", "https://x.com/growth/status/1");
    expect(within(carte).getByTestId("technique")).toHaveTextContent("Une accroche en question sur la 1re slide");
    expect(within(carte).getByRole("link", { name: "@compte.cite" })).toHaveAttribute("href", "https://www.tiktok.com/@compte.cite");
    const img = within(carte).getByRole("img");
    expect(img).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(img).toHaveAttribute("loading", "lazy");
    fireEvent.error(img);
    expect(within(carte).queryByRole("img")).toBeNull();

    const garde = document.querySelector<HTMLElement>('[data-tweet="t2"]')!;
    expect(within(garde).queryByRole("button", { name: /Garder/ })).toBeNull();

    fireEvent.click(within(carte).getByRole("button", { name: /Garder/ }));
    await waitFor(() => expect(tw.deciderTweet).toHaveBeenCalledWith("t1", "garde"));
    await waitFor(() => expect(tw.lireTweets).toHaveBeenCalledTimes(2));
    fireEvent.click(within(garde).getByRole("button", { name: /Écarter/ }));
    await waitFor(() => expect(tw.deciderTweet).toHaveBeenCalledWith("t2", "ecarte"));
  });

  it("sans tweet : « Aucun tweet pour l'instant. »", async () => {
    rendre([]);
    fireEvent.click(await screen.findByRole("button", { name: /Twitter 0/ }));
    expect(screen.getByText("Aucun tweet pour l'instant.")).toBeInTheDocument();
  });

  it("18/12 : le dernier passage du rangeur en tête (compte rendu à déplier), et sa raison sur les cartes qu'il a mises à plus tard", async () => {
    pr.lireDernierRangement.mockResolvedValue({
      fin: "2026-12-18T08:52:00Z", cartes: 3, aImporter: 2, prochainBatch: 0, plusTard: 1, compteRendu: "18/12 : 3 cartes nouvelles.\nAucune correction.",
    });
    const ps = [proposition({
      id: "b", handle: "de.cote", statut: "plus_tard", sorte: "label", labelId: "L1", labelNom: "male_fit", concept: null,
      rangeAuto: { rangement: "plus_tard", raison: "Pas adaptée : inactif depuis 4 mois.", le: "2026-12-18T08:52:00Z" },
    })];
    rendre(ps, { mise: "plus_tard" });
    const passage = await screen.findByTestId("dernier-rangement");
    expect(passage).toHaveTextContent("Rangement auto du vendredi 18 décembre à 9 h 52 : 3 cartes rangées — 2 dans À importer, 1 en Plus tard. Compte rendu");
    expect(passage).toHaveTextContent("Aucune correction.");
    expect(screen.getByTestId("range-auto-de.cote")).toHaveTextContent("Rangée par l'agent le 18 déc. : Pas adaptée : inactif depuis 4 mois.");
  });

  it("sans passage du rangeur : rien en tête, et une carte mise à plus tard par un humain ne dit rien de l'agent", async () => {
    rendre([proposition({ id: "b", handle: "de.cote", statut: "plus_tard" })], { mise: "plus_tard" });
    await waitFor(() => expect(pr.lireDernierRangement).toHaveBeenCalled());
    expect(screen.queryByTestId("dernier-rangement")).toBeNull();
    expect(screen.queryByTestId("range-auto-de.cote")).toBeNull();
  });

  it("11/12 : Sorties → Plus tard ne montre que les cartes mises de côté, sans Twitter ; « Idées → Autre » et le titre du label", () => {
    const onIdeesAutre = vi.fn();
    const onOuvrirLabel = vi.fn();
    const ps = [
      proposition({ id: "a", handle: "a.decider", sorte: "label", labelId: "L1", labelNom: "smart_girl", concept: null }),
      proposition({ id: "b", handle: "de.cote", statut: "plus_tard", sorte: "label", labelId: "L1", labelNom: "smart_girl", concept: null }),
    ];
    const { unmount } = rendre(ps, { mise: "plus_tard", actions: { ...actions, onIdeesAutre, onOuvrirLabel } });
    expect(screen.queryByRole("group", { name: /comptes ou tweets/ })).toBeNull();
    expect([...document.querySelectorAll<HTMLElement>("[data-proposition]")].map((t) => t.dataset.proposition)).toEqual(["de.cote"]);
    expect(screen.getByTestId("propositions-en-bref")).toHaveTextContent("1 proposition mise à plus tard");
    const tuile = document.querySelector<HTMLElement>('[data-proposition="de.cote"]')!;
    fireEvent.click(within(tuile).getByRole("button", { name: "Idées → Autre" }));
    expect(onIdeesAutre).toHaveBeenCalledWith(expect.objectContaining({ id: "b" }));
    fireEvent.click(screen.getByRole("button", { name: "smart_girl" }));
    expect(onOuvrirLabel).toHaveBeenCalledWith("L1");
    unmount();

    // À décider : sans bloc « Autre » dans les Idées, pas de bouton ; sans fiche à ouvrir, le titre reste un texte.
    rendre(ps);
    expect(screen.getByRole("group", { name: /comptes ou tweets/ })).toHaveTextContent("Comptes TikTok 1");
    expect([...document.querySelectorAll<HTMLElement>("[data-proposition]")].map((t) => t.dataset.proposition)).toEqual(["a.decider"]);
    expect(screen.queryByRole("button", { name: "Idées → Autre" })).toBeNull();
    expect(screen.queryByRole("button", { name: "smart_girl" })).toBeNull();
  });
});

describe("onglet « Propositions » : chercher par label, résultat d'une recherche (14/12)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tw.lireTweets.mockResolvedValue([]);
    pr.lireCartesDecideesDuSujet.mockResolvedValue([]);
  });
  const enLabel = (labelId: string, labelNom: string) => ({ sorte: "label" as const, labelId, labelNom, concept: null });
  const ps = [
    proposition({ id: "a", handle: "minuto.desalud", score: 84, sujetId: "libre", ...enLabel("L1", "dailyfit_calyra") }),
    proposition({ id: "b", handle: "femiqe.health", score: 78, sujetId: "libre", ...enLabel("L2", "radiant_calyra") }),
    proposition({ id: "c", handle: "noxstrip", score: 72, sujetId: "libre" }),
    proposition({ id: "d", handle: "autre.compte", score: 90, ...enLabel("L1", "dailyfit_calyra") }),
    proposition({ id: "e", handle: "plus.tard", score: 60, statut: "plus_tard", sujetId: "libre", ...enLabel("L2", "radiant_calyra") }),
  ];
  const affichees = () => [...document.querySelectorAll<HTMLElement>("[data-proposition]")].map((t) => t.dataset.proposition).sort();
  const sujet: SujetRecherche = {
    id: "libre", sujet: "Recherche libre", consigne: null, langues: [], labelNom: null, budgetUsd: 5, cartesMax: 5, jour: "2026-12-14", statut: "fait",
    agent: "eclaireur-3", prisLe: "2026-12-14T15:40:00Z", faitLe: "2026-12-14T16:10:00Z", compteRendu: "5 cartes.", creeLe: "2026-12-14T15:30:00Z", depenseUsd: 3.03, cartes: 6,
  };

  it("16/12 : les labels se cochent, plusieurs à la fois, avec le nombre de cartes de chaque label ; rien de coché : tous", () => {
    rendre(ps);
    fireEvent.click(screen.getByRole("button", { name: "Choisir les labels : Tous les labels" }));
    const liste = screen.getByTestId("choix-labels");
    expect(within(liste).getAllByRole("checkbox").map((c) => c.closest("label")?.textContent)).toEqual([
      "dailyfit_calyraSophia(2)", "radiant_calyraSophia(1)", "Concepts nouveaux(1)",
    ]);
    fireEvent.click(within(liste).getByRole("checkbox", { name: /dailyfit_calyra/ }));
    expect(affichees()).toEqual(["autre.compte", "minuto.desalud"]);
    expect(screen.getByRole("button", { name: "Choisir les labels : dailyfit_calyra" })).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(within(liste).getByRole("checkbox", { name: /Concepts nouveaux/ }));
    expect(affichees()).toEqual(["autre.compte", "minuto.desalud", "noxstrip"]);
    expect(screen.getByRole("button", { name: "Choisir les labels : 2 labels" })).toBeInTheDocument();
    fireEvent.click(within(liste).getByRole("checkbox", { name: /dailyfit_calyra/ }));
    expect(affichees()).toEqual(["noxstrip"]);
    fireEvent.click(within(liste).getByRole("button", { name: "Tous les labels" }));
    expect(affichees()).toHaveLength(4);
    expect(within(liste).getAllByRole("checkbox").every((c) => !(c as HTMLInputElement).checked)).toBe(true);
    fireEvent.click(within(liste).getByRole("button", { name: "Fermer" }));
    expect(screen.queryByTestId("choix-labels")).not.toBeInTheDocument();
  });

  it("17/12 : une carte « Label podz à créer (Calyra) » se range sous Calyra (groupe, filtre, menu « Podz à créer »), pas dans les concepts", () => {
    const apps = [{ cle: "sophia", libelle: "Sophia" }, { cle: "artura", libelle: "Artura" }, { cle: "calyra", libelle: "Calyra" }];
    const plus: ActionsProposition = { ...actions, onPodzACreer: vi.fn(), appsPodz: apps };
    const podz = proposition({ id: "f", handle: "grille.food", score: 88, concept: "Label podz à créer (Calyra)" });
    rendre([...ps, podz], { actions: plus });

    const groupe = document.querySelector<HTMLElement>('[data-groupe-label="podz_a_creer:calyra"]')!;
    expect(within(groupe).getByRole("heading")).toHaveTextContent("Label podz à créer (Calyra)");
    expect(groupe).toHaveTextContent("Calyra");
    expect(within(groupe).getByTestId("besoin-podz_a_creer:calyra")).toHaveTextContent("au format podz");
    expect(within(groupe).queryByText("concept nouveau")).toBeNull();
    const concepts = document.querySelector<HTMLElement>('[data-groupe-label="concepts"]')!;
    expect(concepts.querySelector('[data-proposition="grille.food"]')).toBeNull();
    // L'ordre des groupes : les labels, puis les « Label podz à créer », les concepts nouveaux à la fin.
    expect([...document.querySelectorAll<HTMLElement>("[data-groupe-label]")].map((g) => g.dataset.groupeLabel)).toEqual(["L1", "L2", "podz_a_creer:calyra", "concepts"]);

    // « Podz à créer » propose Calyra d'abord.
    fireEvent.click(within(groupe).getByRole("button", { name: /Podz à créer/ }));
    expect(within(screen.getByRole("menu", { name: "Podz à créer : l'application de @grille.food" })).getAllByRole("menuitem").map((b) => b.textContent))
      .toEqual(["Calyra (son app)", "Sophia", "Artura"]);

    // Dans la liste des labels à cocher : avant les concepts, avec son application.
    fireEvent.click(screen.getByRole("button", { name: "Choisir les labels : Tous les labels" }));
    const liste = screen.getByTestId("choix-labels");
    expect(within(liste).getAllByRole("checkbox").map((c) => c.closest("label")?.textContent)).toEqual([
      "dailyfit_calyraSophia(2)", "radiant_calyraSophia(1)", "Label podz à créer (Calyra)Calyra(1)", "Concepts nouveaux(1)",
    ]);
  });

  it("17/12 : le filtre par application garde les cartes « Label podz à créer » de cette application ; « Sans label » ne les montre pas", () => {
    const podz = proposition({ id: "f", handle: "grille.food", concept: "Label podz à créer (Calyra)" });
    const affichees = () => [...document.querySelectorAll<HTMLElement>("[data-proposition]")].map((t) => t.dataset.proposition).sort();
    const vue = rendre([...ps, podz], { section: "calyra" });
    expect(affichees()).toEqual(["grille.food"]);
    vue.unmount();
    rendre([...ps, podz], { section: "sans" });
    expect(affichees()).toEqual(["noxstrip"]);
  });

  it("16/12 : « Labels en manque » coche les labels où importer sert ; sous chaque label, s'il faut importer ou pas", () => {
    const file = (o: Partial<FileTestLabel>): FileTestLabel => ({ rythme: 18, jours: 3, imports: 20, importsFrais: 2, acceptes14j: 10, passagesTest: 2, fraisJours: 10, ...o });
    const besoin = (o: Partial<BesoinLabel>): BesoinLabel => ({ demandeJour: 100, reserveJours: 2, sources: 4, enRoute: 0, fileTest: file({}), ...o });
    const avecTrois = [...ps, proposition({ id: "f", handle: "psycho.compte", score: 70, ...enLabel("L3", "psychologiefaits") })];
    const besoins = new Map<string, BesoinLabel>([
      ["L1", besoin({})],
      ["L2", besoin({ centPodz: true, reservePodz: { pod: "remakes_corpse", podNom: "Remakes @corpseprize (Sophia + Artura)", actif: true, restants: 769, parJour: 1.43 } })],
      ["L3", besoin({ reserveJours: 9, fileTest: file({ jours: 28.1, imports: 261, importsFrais: 84, acceptes14j: 119 }) })],
    ]);
    rendre(avecTrois, { besoins });
    expect(screen.getByTestId("import-L3")).toHaveTextContent("Pas besoin d'importer");
    expect(screen.getByTestId("import-L3")).toHaveTextContent("Un nouvel import a peu de chance d'être testé à temps : 28 j de tests déjà en attente (261 imports)");
    expect(screen.getByTestId("import-L1")).toHaveTextContent(/^À importer/);
    // 17/12 : un label 100 % podz suit les remakes qu'il reste à son podz.
    expect(screen.getByTestId("import-L2")).toHaveTextContent("Pas besoin d'importer");
    expect(screen.getByTestId("import-L2")).toHaveTextContent("Le podz « Remakes @corpseprize (Sophia + Artura) » a encore 769 posts prouvés à refaire, soit ~538 j");
    expect(screen.queryByTestId("import-concepts")).not.toBeInTheDocument();

    const enManque = screen.getByRole("button", { name: "Labels en manque (1)" });
    fireEvent.click(enManque);
    expect(enManque).toHaveAttribute("aria-pressed", "true");
    expect(affichees()).toEqual(["autre.compte", "minuto.desalud"]);
    // La liste à cocher le montre aussi, les labels où importer sert en tête.
    fireEvent.click(screen.getByRole("button", { name: "Choisir les labels : dailyfit_calyra" }));
    const liste = screen.getByTestId("choix-labels");
    expect(within(liste).getAllByRole("checkbox").map((c) => [c.closest("label")?.querySelector("span")?.textContent, (c as HTMLInputElement).checked])).toEqual([
      ["dailyfit_calyra", true], ["psychologiefaits", false], ["radiant_calyra", false], ["Concepts nouveaux", false],
    ]);
    expect(within(liste).getByRole("checkbox", { name: /psychologiefaits/ }).closest("label")).toHaveTextContent("pas besoin");
    // Un label de plus à la main, puis « Labels en manque » rend la sélection d'origine ; recliqué, il décoche tout.
    fireEvent.click(within(liste).getByRole("checkbox", { name: /psychologiefaits/ }));
    expect(affichees()).toEqual(["autre.compte", "minuto.desalud", "psycho.compte"]);
    expect(enManque).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(within(liste).getByRole("button", { name: "Labels en manque (1)" }));
    expect(affichees()).toEqual(["autre.compte", "minuto.desalud"]);
    fireEvent.click(enManque);
    expect(affichees()).toHaveLength(5);
  });

  it("le résultat d'une recherche : ses cartes (plus tard comprises), celles déjà décidées, et « Revenir »", async () => {
    pr.lireCartesDecideesDuSujet.mockResolvedValue([{ handle: "deja.pris", statut: "valide", labelNom: "dailyfit_calyra" }, { handle: "non.merci", statut: "refuse", labelNom: null }]);
    const onFermerSujet = vi.fn();
    rendre(ps, { sujet, onFermerSujet });
    expect(affichees()).toEqual(["femiqe.health", "minuto.desalud", "noxstrip", "plus.tard"]);
    const cadre = screen.getByTestId("resultat-recherche");
    expect(cadre).toHaveTextContent("Recherche libre");
    expect(cadre).toHaveTextContent("eclaireur-3 · 14 déc. · 6 cartes");
    expect(cadre).toHaveTextContent("4 cartes à décider ou mises à plus tard, ci-dessous.");
    await waitFor(() => expect(cadre).toHaveTextContent("Validée : @deja.pris (dailyfit_calyra). Refusée : @non.merci."));
    expect(pr.lireCartesDecideesDuSujet).toHaveBeenCalledWith("libre");
    fireEvent.click(within(cadre).getByRole("button", { name: /Revenir à toutes les propositions/ }));
    expect(onFermerSujet).toHaveBeenCalled();
  });
});

describe("onglet « Propositions » : le TikTok sur place (14/12)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tw.lireTweets.mockResolvedValue([]);
  });

  it("un clic sur un post le lit ici, dans le lecteur officiel ; un seul lecteur, on change de post et on décide sans fermer", async () => {
    const ex = (n: number) => ({ url: `https://www.tiktok.com/@minuto.desalud/photo/75000000000000000${n}`, vues: 1000 * n, accroche: `post ${n}`, miniature: `https://img.test/${n}.jpg` });
    const p = proposition({ handle: "minuto.desalud", exemples: [ex(1), ex(2), ex(3)] });
    rendre([p]);
    fireEvent.click(screen.getByAltText("@minuto.desalud, TikTok 2").closest("button")!);

    const dialogue = screen.getByRole("dialog");
    expect(within(dialogue).getByText("@minuto.desalud sur TikTok")).toBeInTheDocument();
    expect(dialogue.querySelectorAll("iframe")).toHaveLength(1);
    expect(dialogue.querySelector("iframe")).toHaveAttribute("src", "https://www.tiktok.com/embed/v2/750000000000000002");
    expect(within(dialogue).getByRole("button", { name: /Post 2/ })).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(within(dialogue).getByRole("button", { name: /Post 3/ }));
    expect(dialogue.querySelectorAll("iframe")).toHaveLength(1);
    expect(dialogue.querySelector("iframe")).toHaveAttribute("src", "https://www.tiktok.com/embed/v2/750000000000000003");
    expect(within(dialogue).getByRole("link", { name: /tiktok\.com/ })).toHaveAttribute("href", "https://www.tiktok.com/@minuto.desalud");

    fireEvent.click(within(dialogue).getByRole("button", { name: /À importer/ }));
    expect(actions.onPasser).toHaveBeenCalledWith(p, "a_importer");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("« profil » sur la carte montre le module profil de TikTok du compte, un seul cadre ; on passe ensuite à un post", () => {
    const p = proposition({ handle: "femiqe.health", exemples: [{ url: "https://www.tiktok.com/@femiqe.health/photo/7500000000000000004", vues: 352000, accroche: "Hoog cortisol" }] });
    rendre([p]);
    fireEvent.click(screen.getByRole("button", { name: "Voir le profil de @femiqe.health ici" }));
    const dialogue = screen.getByRole("dialog");
    expect(within(dialogue).getByRole("button", { name: /Le profil/ })).toHaveAttribute("aria-pressed", "true");
    expect(dialogue.querySelectorAll("iframe")).toHaveLength(1);
    expect(within(dialogue).getByTitle("Profil de @femiqe.health sur TikTok")).toHaveAttribute("src", "https://www.tiktok.com/embed/@femiqe.health");
    fireEvent.click(within(dialogue).getByRole("button", { name: /Post 1/ }));
    expect(dialogue.querySelectorAll("iframe")).toHaveLength(1);
    expect(dialogue.querySelector("iframe")).toHaveAttribute("src", "https://www.tiktok.com/embed/v2/7500000000000000004");
  });

  it("l'accroche d'un post l'ouvre aussi ; « Plus tard » depuis le lecteur", async () => {
    const p = proposition({ handle: "noxstrip", exemples: [{ url: "https://www.tiktok.com/@noxstrip/video/7500000000000000009", vues: 219000, accroche: "Dingen die je nachts doet" }] });
    rendre([p]);
    fireEvent.click(screen.getByRole("button", { name: "Dingen die je nachts doet" }));
    const dialogue = screen.getByRole("dialog");
    expect(dialogue.querySelector("iframe")).toHaveAttribute("src", "https://www.tiktok.com/embed/v2/7500000000000000009");
    fireEvent.click(within(dialogue).getByRole("button", { name: /Plus tard/ }));
    expect(actions.onDecider).toHaveBeenCalledWith(p, "plus_tard");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("onglet « Propositions » : « Une par une » (15/12)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tw.lireTweets.mockResolvedValue([]);
  });
  const ex = (h: string, n: number) => ({ url: `https://www.tiktok.com/@${h}/photo/76000000000000000${n}`, vues: 10000 * n, accroche: `post ${n}` });
  const cartes = [
    proposition({ id: "a", handle: "alpha", score: 90, exemples: [ex("alpha", 1)] }),
    proposition({ id: "b", handle: "bravo", score: 80 }),
    proposition({ id: "c", handle: "charlie", score: 70 }),
    proposition({ id: "d", handle: "delta", score: 60 }),
  ];
  const ouverte = () => screen.getByTestId("une-par-une").getAttribute("data-proposition-ouverte");

  it("les cartes s'ouvrent l'une après l'autre, profil TikTok ouvert ; on décide au clavier et la suivante arrive", () => {
    const vue = rendre(cartes);
    fireEvent.click(screen.getByRole("button", { name: "Une par une" }));
    expect(ouverte()).toBe("alpha");
    expect(screen.getByTestId("une-par-une-compte")).toHaveTextContent("4 cartes à voir");
    expect(screen.getByTitle("Profil de @alpha sur TikTok")).toHaveAttribute("src", "https://www.tiktok.com/embed/@alpha");
    expect(screen.getByTestId("une-par-une").querySelectorAll("iframe")).toHaveLength(1);

    // Un post d'exemple à un clic, puis la carte suivante rouvre sur son profil.
    fireEvent.click(screen.getByRole("button", { name: /Post 1/ }));
    expect(screen.getByTestId("une-par-une").querySelector("iframe")).toHaveAttribute("src", "https://www.tiktok.com/embed/v2/760000000000000001");

    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(actions.onDecider).toHaveBeenCalledWith(cartes[0], "plus_tard");
    expect(ouverte()).toBe("bravo");
    expect(screen.getByTitle("Profil de @bravo sur TikTok")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "2" });
    expect(actions.onDecider).toHaveBeenCalledWith(cartes[1], "refuse", RAISONS_REFUS[1].raison);
    expect(ouverte()).toBe("charlie");

    // → : la fenêtre du label s'ouvre (côté page) ; la carte reste jusqu'à ce qu'elle quitte la liste.
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(actions.onPasser).toHaveBeenCalledWith(cartes[2], "a_importer");
    expect(ouverte()).toBe("charlie");
    vue.rerender(
      <QueryClientProvider client={new QueryClient()}>
        <VuePropositions propositions={[cartes[3]]} recherche="" section="" sectionDe={() => "sophia"} handlesBible={new Set()} actions={actions} occupes={new Set()} />
      </QueryClientProvider>,
    );
    expect(ouverte()).toBe("delta");
    expect(screen.getByTestId("une-par-une-compte")).toHaveTextContent("1 carte à voir · 3 décidées, 0 passée ici");
  });

  it("Passer garde la carte à décider ; à la fin, « Revoir les cartes passées » ; les boutons font pareil", () => {
    rendre(cartes.slice(0, 2));
    fireEvent.click(screen.getByRole("button", { name: "Une par une" }));
    fireEvent.keyDown(window, { key: " " });
    expect(ouverte()).toBe("bravo");
    expect(actions.onDecider).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByRole("group", { name: "Refuser @bravo" })).getByRole("button", { name: /Images pas réutilisables/ }));
    expect(actions.onDecider).toHaveBeenCalledWith(cartes[1], "refuse", RAISONS_REFUS[2].raison);
    expect(screen.getByTestId("une-par-une")).toHaveTextContent("Toutes les cartes sont vues : 1 décidée ici, 1 passée (toujours à décider).");
    fireEvent.click(screen.getByRole("button", { name: /Revoir les cartes passées/ }));
    expect(ouverte()).toBe("alpha");
  });

  it("15/12 : on choisit le label à trier ; un label fini propose le suivant", () => {
    const L = (id: string, handle: string, labelId: string | null, labelNom: string | null, score: number) =>
      proposition({ id, handle, score, sorte: labelId ? "label" : "concept", labelId, labelNom });
    const ps = [
      L("1", "fit.un", "L1", "dailyfit_calyra", 90),
      L("2", "fit.deux", "L1", "dailyfit_calyra", 80),
      L("3", "radiant.un", "L2", "radiant_calyra", 95),
      L("4", "concept.un", null, null, 99),
    ];
    rendre(ps);
    fireEvent.click(screen.getByRole("button", { name: "Une par une" }));
    const choix = screen.getByRole("combobox", { name: "Label à trier" });
    expect([...choix.querySelectorAll("option")].map((o) => o.textContent)).toEqual([
      "Tous les labels (4)", "dailyfit_calyra · Sophia (2)", "radiant_calyra · Sophia (1)", "Concepts nouveaux (1)",
    ]);
    expect(ouverte()).toBe("fit.un");

    fireEvent.change(choix, { target: { value: "L2" } });
    expect(ouverte()).toBe("radiant.un");
    expect(screen.getByTestId("une-par-une-compte")).toHaveTextContent("1 carte à voir");
    // Le choix de la page suit.
    expect(screen.getByRole("button", { name: "Choisir les labels : radiant_calyra" })).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "4" });
    expect(actions.onDecider).toHaveBeenCalledWith(ps[2], "refuse", RAISONS_REFUS[3].raison);
    expect(screen.getByTestId("une-par-une")).toHaveTextContent("Toutes les cartes de ce label sont vues : 1 décidée ici.");
    fireEvent.click(screen.getByRole("button", { name: "Label suivant : dailyfit_calyra (2)" }));
    expect(screen.getByRole("combobox", { name: "Label à trier" })).toHaveValue("L1");
    expect(ouverte()).toBe("fit.un");
  });

  it("16/12 : I envoie dans Idées → Autre ; P puis un chiffre dans « Podz à créer » de l'app (celle du label en 1) ; Échap annule", () => {
    const apps = [{ cle: "sophia", libelle: "Sophia" }, { cle: "artura", libelle: "Artura" }, { cle: "calyra", libelle: "Calyra" }];
    const plus: ActionsProposition = { ...actions, onIdeesAutre: vi.fn(), onPodzACreer: vi.fn(), appsPodz: apps };
    const ps = [
      proposition({ id: "a", handle: "alpha", score: 90, sorte: "label", labelId: "LC", labelNom: "dailyfit_calyra" }),
      proposition({ id: "b", handle: "bravo", score: 80, sorte: "label", labelId: "LC", labelNom: "dailyfit_calyra" }),
      proposition({ id: "c", handle: "charlie", score: 70, sorte: "label", labelId: "LC", labelNom: "dailyfit_calyra" }),
    ];
    rendre(ps, { actions: plus, sectionDe: () => "calyra" });
    fireEvent.click(screen.getByRole("button", { name: "Une par une" }));

    fireEvent.keyDown(window, { key: "i" });
    expect(plus.onIdeesAutre).toHaveBeenCalledWith(ps[0]);
    expect(ouverte()).toBe("bravo");

    fireEvent.keyDown(window, { key: "p" });
    const choix = screen.getByRole("group", { name: "Podz à créer pour @bravo" });
    expect(within(choix).getAllByRole("button").map((b) => b.textContent)).toEqual(["1Calyra (son app)", "2Sophia", "3Artura"]);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("group", { name: "Podz à créer pour @bravo" })).toBeNull();
    // Sans P, le chiffre refuse : on rouvre le choix avant.
    fireEvent.keyDown(window, { key: "p" });
    fireEvent.keyDown(window, { key: "2" });
    expect(plus.onPodzACreer).toHaveBeenCalledWith(ps[1], "sophia");
    expect(actions.onDecider).not.toHaveBeenCalled();
    expect(ouverte()).toBe("charlie");

    // Aux boutons aussi.
    fireEvent.click(screen.getByRole("button", { name: /Podz à créer/ }));
    fireEvent.click(within(screen.getByRole("group", { name: "Podz à créer pour @charlie" })).getByRole("button", { name: /Calyra/ }));
    expect(plus.onPodzACreer).toHaveBeenCalledWith(ps[2], "calyra");
    expect(screen.getByTestId("une-par-une")).toHaveTextContent("Toutes les cartes sont vues : 3 décidées ici.");
  });

  it("16/12 : plusieurs labels cochés sur la page : « Label à trier » le dit ; la carte dit le conseil d'import de son label", () => {
    const L = (id: string, handle: string, labelId: string, labelNom: string, score: number) =>
      proposition({ id, handle, score, sorte: "label", labelId, labelNom });
    const ps = [L("1", "fit.un", "L1", "dailyfit_calyra", 90), L("2", "radiant.un", "L2", "radiant_calyra", 95), L("3", "autre.un", "L3", "autre_label", 99)];
    const besoins = new Map<string, BesoinLabel>([["L2", { demandeJour: 0, reserveJours: null, sources: 2, enRoute: 0 }]]);
    rendre(ps, { besoins });
    fireEvent.click(screen.getByRole("button", { name: "Choisir les labels : Tous les labels" }));
    const liste = screen.getByTestId("choix-labels");
    fireEvent.click(within(liste).getByRole("checkbox", { name: /dailyfit_calyra/ }));
    fireEvent.click(within(liste).getByRole("checkbox", { name: /radiant_calyra/ }));
    fireEvent.click(within(liste).getByRole("button", { name: "Fermer" }));
    fireEvent.click(screen.getByRole("button", { name: "Une par une" }));
    expect(screen.getByRole("combobox", { name: "Label à trier" })).toHaveValue("__plusieurs__");
    expect(screen.getByRole("option", { name: "Les 2 labels cochés (2)" })).toBeInTheDocument();
    expect(ouverte()).toBe("radiant.un");
    expect(screen.getByTestId("une-par-une-import")).toHaveTextContent("Pas besoin pour l'instant");
    fireEvent.keyDown(window, { key: " " });
    expect(ouverte()).toBe("fit.un");
    expect(screen.queryByTestId("une-par-une-import")).not.toBeInTheDocument();
    fireEvent.keyDown(window, { key: " " });
    expect(screen.getByTestId("une-par-une")).toHaveTextContent("Toutes les cartes de ces labels sont vues");
    expect(screen.getByRole("button", { name: "Label suivant : autre_label (1)" })).toBeInTheDocument();
  });

  it("le clavier ne décide rien quand une fenêtre est ouverte (choix du label) ou qu'on écrit dans un champ", () => {
    rendre(cartes.slice(0, 1));
    fireEvent.click(screen.getByRole("button", { name: "Une par une" }));
    fireEvent.keyDown(screen.getByRole("combobox", { name: "Label à trier" }), { key: "ArrowDown" });
    expect(actions.onDecider).not.toHaveBeenCalled();
    const fenetre = document.createElement("div");
    fenetre.setAttribute("role", "dialog");
    document.body.appendChild(fenetre);
    fireEvent.keyDown(window, { key: "1" });
    expect(actions.onDecider).not.toHaveBeenCalled();
    fenetre.remove();
    fireEvent.keyDown(window, { key: "1" });
    expect(actions.onDecider).toHaveBeenCalledWith(cartes[0], "refuse", RAISONS_REFUS[0].raison);
  });
});

describe("carré « Recherche spéciale » : trier une par une (17/12)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tw.lireTweets.mockResolvedValue([]);
  });
  const ouverte = () => screen.getByTestId("une-par-une").getAttribute("data-proposition-ouverte");
  const cartes = [
    proposition({ id: "l1", handle: "en.libre", score: 99 }),
    proposition({ id: "m1", handle: "du.matin", score: 98, sujetId: "M", sujetNom: "Sources pour le label History" }),
    proposition({ id: "a1", handle: "adhd.un", score: 50, sujetId: "S1", sujetNom: "ADHD + éloquence" }),
    proposition({ id: "r1", handle: "run.un", score: 90, sujetId: "S2", sujetNom: "running" }),
    proposition({ id: "a2", handle: "adhd.deux", score: 40, sujetId: "S1", sujetNom: "ADHD + éloquence" }),
  ];

  it("ouvre les seules trouvailles du carré, sujet par sujet, puis « Retour au carré »", () => {
    rendre(cartes);
    const carre = screen.getByTestId("recherche-speciale");
    expect(carre).toHaveTextContent("3 trouvailles à décider");
    fireEvent.click(within(carre).getByRole("button", { name: /Trier une par une/ }));

    expect(screen.queryByTestId("recherche-speciale")).toBeNull();
    expect(screen.getByTestId("tri-speciale")).toHaveTextContent("une par une · 3 trouvailles à décider");
    expect(screen.getByTestId("une-par-une-compte")).toHaveTextContent("3 cartes à voir");
    // L'ordre du carré : le 1er sujet en entier, puis le suivant ; ni la recherche libre ni les sources du matin.
    expect(ouverte()).toBe("adhd.un");
    fireEvent.keyDown(window, { key: "ArrowDown" });
    expect(actions.onDecider).toHaveBeenCalledWith(cartes[2], "plus_tard");
    expect(ouverte()).toBe("adhd.deux");
    fireEvent.keyDown(window, { key: "1" });
    expect(actions.onDecider).toHaveBeenCalledWith(cartes[4], "refuse", RAISONS_REFUS[0].raison);
    expect(ouverte()).toBe("run.un");
    fireEvent.keyDown(window, { key: " " });

    const fin = screen.getByTestId("une-par-une");
    expect(fin).toHaveTextContent("Toutes les cartes sont vues : 2 décidées ici, 1 passée (toujours à décider).");
    fireEvent.click(within(fin).getByRole("button", { name: "Retour au carré" }));
    expect(screen.queryByTestId("tri-speciale")).toBeNull();
    expect(screen.getByTestId("recherche-speciale")).toBeInTheDocument();
  });

  it("le choix d'un rangement (Par label…) referme le tri du carré", () => {
    rendre(cartes);
    fireEvent.click(within(screen.getByTestId("recherche-speciale")).getByRole("button", { name: /Trier une par une/ }));
    expect(screen.getByTestId("tri-speciale")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Par jour" }));
    expect(screen.queryByTestId("tri-speciale")).toBeNull();
    expect(screen.getByTestId("recherche-speciale")).toBeInTheDocument();
  });
});
