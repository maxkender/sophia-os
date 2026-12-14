import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type * as React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Proposition } from "./propositions";
import type { TweetVeille } from "./tweets";

const tw = vi.hoisted(() => ({ lireTweets: vi.fn(), deciderTweet: vi.fn() }));
vi.mock("./tweets", async (orig) => ({ ...(await orig<typeof import("./tweets")>()), ...tw }));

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

describe("onglet « Propositions » : le tri en évidence (14/12)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tw.lireTweets.mockResolvedValue([]);
  });
  const tri = (verdict: "oui" | "a_voir" | "non", raison: string, o: Partial<NonNullable<Proposition["tri"]>> = {}) =>
    ({ verdict, motif: null, raison, doublonDe: null, le: "2026-12-14T11:00:00Z", ...o });
  const enLabel = { sorte: "label" as const, labelId: "L1", labelNom: "History", concept: null, labelAttendu: "Un fait court et choquant par slide." };
  const ps = [
    proposition({ id: "a", handle: "bon.compte", score: 60, tri: tri("oui", "Colle à History, médiane 40 k."), ...enLabel }),
    proposition({ id: "b", handle: "a.voir", score: 70, tri: tri("a_voir", "Bon sujet, slides à vérifier."), ...enLabel }),
    proposition({ id: "c", handle: "hors.app", score: 90, tri: tri("non", "Hors de l'app : recettes.", { motif: "hors_app" }), ...enLabel }),
    proposition({ id: "d", handle: "doublon", score: 80, tri: tri("non", "Même format qu'une source.", { motif: "doublon", doublonDe: "source.x" }), ...enLabel }),
    proposition({ id: "e", handle: "nouveau", score: 50, ...enLabel }),
  ];
  const ordre = () => [...document.querySelectorAll<HTMLElement>("[data-proposition]")].map((t) => t.dataset.proposition);

  it("les chiffres du tri en tête, un clic filtre, un second clic remet tout", () => {
    rendre(ps);
    const bandeau = screen.getByTestId("tri-en-bref");
    expect(bandeau).toHaveTextContent("Tri du 14 déc.");
    expect(bandeau).toHaveTextContent("4 cartes relues");
    const groupe = within(bandeau).getByRole("group", { name: "Filtrer par verdict du tri" });
    expect(within(groupe).getByRole("button", { name: "1 à valider" })).toBeInTheDocument();
    expect(within(groupe).getByRole("button", { name: "1 à regarder" })).toBeInTheDocument();
    expect(within(groupe).getByRole("button", { name: "1 pas encore triées" })).toBeInTheDocument();
    const refuser = within(groupe).getByRole("button", { name: "2 à refuser" });
    // Dans le label : à valider, à regarder, pas triée, à refuser (le score ne départage qu'à verdict égal).
    fireEvent.click(screen.getByRole("button", { name: /Voir l'autre carte/ }));
    expect(ordre()).toEqual(["bon.compte", "a.voir", "nouveau", "hors.app", "doublon"]);
    fireEvent.click(refuser);
    expect(refuser).toHaveAttribute("aria-pressed", "true");
    expect(ordre()).toEqual(["hors.app", "doublon"]);
    fireEvent.click(refuser);
    expect(ordre()).toHaveLength(5);
  });

  it("chaque carte dit son verdict et sa raison ; le label dit ce qu'on attend et compte ses verdicts", () => {
    rendre(ps);
    expect(within(document.querySelector<HTMLElement>('[data-proposition="bon.compte"]')!).getByTestId("tri-bon.compte"))
      .toHaveTextContent("À validerColle à History, médiane 40 k.");
    const doublon = within(document.querySelector<HTMLElement>('[data-proposition="hors.app"]')!).getByTestId("tri-hors.app");
    expect(doublon).toHaveTextContent("À refuser · hors de l'app");
    expect(screen.getByTestId("attendu-L1")).toHaveTextContent("Ce qu'on attend : Un fait court et choquant par slide.");
    expect(screen.getByTestId("verdicts-L1")).toHaveTextContent("1 à valider1 à regarder2 à refuser");
    expect(document.querySelector('[data-proposition="doublon"]')).toBeNull(); // la dernière (à refuser) est repliée : 4 cartes d'emblée
  });

  it("« Refuser les 2 « à refuser » » : chacune avec la raison du tri, après confirmation", () => {
    const onRefuserLot = vi.fn();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    rendre(ps, { actions: { ...actions, onRefuserLot } });
    fireEvent.click(screen.getByRole("button", { name: "Refuser les 2 « à refuser »" }));
    expect(window.confirm).toHaveBeenCalled();
    const [cartes, raison] = onRefuserLot.mock.calls[0] as [Proposition[], (p: Proposition) => string];
    expect(cartes.map((p) => p.handle)).toEqual(["hors.app", "doublon"]);
    expect(cartes.map(raison)).toEqual(["Hors de l'app : recettes.", "Même format qu'une source."]);
  });

  it("sans aucune carte triée, pas de bandeau du tri", () => {
    rendre([proposition({})]);
    expect(screen.queryByTestId("tri-en-bref")).toBeNull();
  });
});
