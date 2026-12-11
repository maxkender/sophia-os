import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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
const rendre = (propositions: Proposition[]) => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <VuePropositions propositions={propositions} recherche="" section="" sectionDe={() => "sophia"} handlesBible={new Set()} actions={actions} occupes={new Set()} />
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
});
