import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fa = vi.hoisted(() => ({
  lireACocher: vi.fn(), lireReglesFin: vi.fn(), cocherCompte: vi.fn(), cocherLot: vi.fn(), oublierRegleFin: vi.fn(),
}));
vi.mock("./finApp", async (orig) => ({ ...(await orig<typeof import("./finApp")>()), ...fa }));

import { DialogueACocher } from "./DialogueACocher";
import {
  choixPourPost, exemplesDuCompte, grouperParCompte, type PostACocher, remplacementPossible, verdictExemples,
} from "./finApp";

const slides = (n: number) => Array.from({ length: n }, (_, i) => ({ position: i + 1, url: `https://x/brut/${i + 1}.jpg` }));
const post = (id: string, compte: string | null, n = 6): PostACocher => ({
  id, titre: `post ${id}`, source_url: `https://www.tiktok.com/@${compte}/photo/1`, created_at: "2026-12-10T08:00:00Z",
  vues_source: 120000, langue_source: "en", compte_id: compte ? `id-${compte}` : null, handle: compte, regle_compte: null,
  labels: ["food_girl_carbs"], application: { id: "app-c", nom: "Calyra" }, slides: slides(n),
});
const posts = (compte: string, nombre: number, n = 6) => Array.from({ length: nombre }, (_, i) => post(`${compte}-${i + 1}`, compte, n));

const rendre = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <DialogueACocher ouvert onFermer={() => {}} />
  </QueryClientProvider>,
);

/** Les boutons d'un post d'exemple, dans la carte d'un compte. */
const lignes = (compte: string) => within(screen.getByRole("region", { name: `Compte @${compte}` })).getAllByTestId("post-a-cocher");
const cliquer = (ligne: HTMLElement, nom: RegExp) => fireEvent.click(within(ligne).getByRole("button", { name: nom }));

describe("finApp : décider par compte", () => {
  it("range les posts par compte, le plus fourni d'abord", () => {
    const comptes = grouperParCompte([post("a1", "a"), ...posts("b", 3), post("s1", null)]);
    expect(comptes.map((c) => [c.cle, c.posts.length])).toEqual([["id-b", 3], ["id-a", 1], ["sans-compte", 1]]);
    expect(comptes[2]!.handle).toBeNull();
  });

  it("prend 3 exemples, toujours les mêmes, dans l'ordre de la liste", () => {
    const liste = posts("b", 30);
    const ex = exemplesDuCompte(liste);
    expect(ex).toHaveLength(3);
    expect(exemplesDuCompte([...liste].reverse()).map((p) => p.id).sort()).toEqual(ex.map((p) => p.id).sort());
    expect(ex.map((p) => liste.indexOf(p))).toEqual([...ex.map((p) => liste.indexOf(p))].sort((x, y) => x - y));
    expect(exemplesDuCompte(posts("c", 2))).toHaveLength(2);
  });

  it("dit si les exemples sont choisis, et pareil", () => {
    const ex = posts("b", 3);
    expect(verdictExemples(ex, { "b-1": "remplacer" })).toEqual({ etat: "incomplet", restants: 2 });
    expect(verdictExemples(ex, { "b-1": "remplacer", "b-2": "remplacer", "b-3": "remplacer" })).toEqual({ etat: "unanime", choix: "remplacer" });
    expect(verdictExemples(ex, { "b-1": "remplacer", "b-2": "ajouter", "b-3": "remplacer" })).toEqual({ etat: "partage" });
    expect(verdictExemples([], {})).toEqual({ etat: "incomplet", restants: 0 });
  });

  it("n'enlève pas la dernière slide d'un post trop court : il l'ajoute", () => {
    expect(remplacementPossible(3)).toBe(true);
    expect(remplacementPossible(2)).toBe(false);
    expect(choixPourPost(post("x", "a", 2), "remplacer")).toBe("ajouter");
    expect(choixPourPost(post("x", "a", 6), "remplacer")).toBe("remplacer");
    expect(choixPourPost(post("x", "a", 2), "ecarter")).toBe("ecarter");
  });
});

describe("DialogueACocher", () => {
  beforeEach(() => {
    Object.values(fa).forEach((f) => f.mockReset());
    fa.lireReglesFin.mockResolvedValue([]);
    fa.lireACocher.mockResolvedValue({ total: 32, contenus: [...posts("jessicagxm", 30), ...posts("cleancloe", 2)] });
  });

  it("montre 3 exemples par compte, puis applique le même choix à tout le compte", async () => {
    fa.cocherCompte.mockResolvedValue({ faits: 30, echecs: 0, replis: 0 });
    rendre();
    await screen.findByRole("region", { name: "Compte @jessicagxm" });
    expect(lignes("jessicagxm")).toHaveLength(3);
    expect(lignes("cleancloe")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /Appliquer/ })).toBeNull();
    for (const l of lignes("jessicagxm")) cliquer(l, /Remplacer la dernière/);
    fireEvent.click(screen.getByRole("button", { name: "Appliquer « Remplacer la dernière » aux 30 posts de @jessicagxm" }));
    await waitFor(() => expect(fa.cocherCompte).toHaveBeenCalledWith("id-jessicagxm", "remplacer"));
    expect(await screen.findByText(/@jessicagxm : 30 posts cochés « Remplacer la dernière »\. Ses prochains posts aussi\./)).toBeTruthy();
  });

  it("quand les exemples diffèrent, montre tous les posts du compte et valide post par post", async () => {
    fa.lireACocher.mockResolvedValue({ total: 5, contenus: posts("thatgirlvaultco", 5) });
    fa.cocherLot.mockResolvedValue({ faits: 4, echecs: 0, replis: 0 });
    rendre();
    await screen.findByRole("region", { name: "Compte @thatgirlvaultco" });
    const [a, b, c] = lignes("thatgirlvaultco");
    cliquer(a!, /Ajouter à la fin/);
    cliquer(b!, /Ne pas importer/);
    cliquer(c!, /Ajouter à la fin/);
    expect(screen.queryByRole("button", { name: /Appliquer/ })).toBeNull();
    expect(screen.getByText(/choisis post par post/)).toBeTruthy();
    const toutes = lignes("thatgirlvaultco");
    expect(toutes).toHaveLength(5);
    cliquer(toutes[3]!, /Ajouter à la fin/);
    fireEvent.click(screen.getByRole("button", { name: "Valider les 4 posts choisis" }));
    await waitFor(() => expect(fa.cocherLot).toHaveBeenCalledTimes(1));
    const envoi = fa.cocherLot.mock.calls[0]![0] as { id: string; choix: string }[];
    expect(envoi).toHaveLength(4);
    expect(envoi.filter((x) => x.choix === "ecarter")).toHaveLength(1);
  });

  it("ne propose pas de remplacer la dernière slide d'un post de deux slides", async () => {
    fa.lireACocher.mockResolvedValue({ total: 1, contenus: [post("c2", "visionboards4u", 2)] });
    rendre();
    await screen.findByRole("region", { name: "Compte @visionboards4u" });
    const [l] = lignes("visionboards4u");
    expect((within(l!).getByRole("button", { name: /Remplacer la dernière/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("coche en lot les posts sans compte, sans règle", async () => {
    fa.lireACocher.mockResolvedValue({ total: 2, contenus: [post("s1", null), post("s2", null, 2)] });
    fa.cocherLot.mockResolvedValue({ faits: 2, echecs: 0, replis: 0 });
    rendre();
    const carte = await screen.findByRole("region", { name: "Compte Sans compte" });
    const [a, b] = within(carte).getAllByTestId("post-a-cocher");
    cliquer(a!, /Ajouter à la fin/);
    cliquer(b!, /Ajouter à la fin/);
    fireEvent.click(screen.getByRole("button", { name: "Appliquer « Ajouter à la fin » aux 2 posts de Sans compte" }));
    await waitFor(() => expect(fa.cocherLot).toHaveBeenCalledWith([{ id: "s1", choix: "ajouter" }, { id: "s2", choix: "ajouter" }]));
    expect(fa.cocherCompte).not.toHaveBeenCalled();
  });

  it("montre les règles des comptes et en retire une", async () => {
    fa.lireACocher.mockResolvedValue({ total: 0, contenus: [] });
    fa.lireReglesFin.mockResolvedValue([{ id: "id-cleancloe", handle_tiktok: "cleancloe", fin_app_choix: "ajouter", fin_app_choisi_le: null }]);
    fa.oublierRegleFin.mockResolvedValue(undefined);
    rendre();
    expect(await screen.findByText("Rien à cocher.")).toBeTruthy();
    expect(await screen.findByText(/@cleancloe →/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Oublier" }));
    await waitFor(() => expect(fa.oublierRegleFin).toHaveBeenCalledWith("id-cleancloe"));
    expect(await screen.findByText(/règle retirée/)).toBeTruthy();
  });

  it("dit ce qui a échoué", async () => {
    fa.cocherCompte.mockRejectedValue(new Error("à cocher : réservé aux admins"));
    rendre();
    await screen.findByRole("region", { name: "Compte @jessicagxm" });
    for (const l of lignes("jessicagxm")) cliquer(l, /Ne pas importer/);
    fireEvent.click(screen.getByRole("button", { name: /Appliquer « Ne pas importer »/ }));
    expect(await screen.findByText("@jessicagxm : à cocher : réservé aux admins")).toBeTruthy();
  });
});
