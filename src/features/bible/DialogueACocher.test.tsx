import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fa = vi.hoisted(() => ({ lireACocher: vi.fn(), cocherFin: vi.fn(), decocherFin: vi.fn() }));
vi.mock("./finApp", async (orig) => ({ ...(await orig<typeof import("./finApp")>()), ...fa }));

import { DialogueACocher } from "./DialogueACocher";
import { choixDeTouche, postsRestants, remplacementPossible, slidesApres, type PostACocher } from "./finApp";

const slides = (n: number) => Array.from({ length: n }, (_, i) => ({ position: i + 1, url: `https://x/brut/${i + 1}.jpg` }));
const post = (id: string, handle: string, n = 6): PostACocher => ({
  id, titre: null, source_url: `https://www.tiktok.com/@${handle}/photo/1`, created_at: "2026-12-10T08:00:00Z", vues_source: 120000,
  langue_source: "en", handle, labels: ["louaannee_calyra"], application: { id: "app-c", nom: "Calyra" }, slides: slides(n),
});

const rendre = () => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <DialogueACocher ouvert onFermer={() => {}} />
  </QueryClientProvider>,
);

describe("finApp", () => {
  it("lit les touches R, A, N, X", () => {
    expect(choixDeTouche("r")).toBe("remplacer");
    expect(choixDeTouche("A")).toBe("ajouter");
    expect(choixDeTouche("n")).toBe("rien");
    expect(choixDeTouche("x")).toBe("ecarter");
    expect(choixDeTouche("q")).toBeNull();
  });

  it("compte les slides après le choix et refuse de remplacer sous trois slides", () => {
    expect(slidesApres(6, "remplacer")).toBe(6);
    expect(slidesApres(6, "ajouter")).toBe(7);
    expect(slidesApres(6, "rien")).toBe(6);
    expect(slidesApres(6, "ecarter")).toBeNull();
    expect(remplacementPossible(3)).toBe(true);
    expect(remplacementPossible(2)).toBe(false);
  });

  it("retire de la liste les posts déjà cochés", () => {
    expect(postsRestants([post("c1", "a"), post("c2", "b")], new Set(["c1"])).map((p) => p.id)).toEqual(["c2"]);
  });
});

describe("DialogueACocher", () => {
  beforeEach(() => {
    fa.cocherFin.mockReset();
    fa.decocherFin.mockReset();
    fa.lireACocher.mockResolvedValue({ total: 2, contenus: [post("c1", "louaannee_healthy"), post("c2", "thatgirlvaultco", 2)] });
  });

  it("montre le premier post, sa dernière slide en grand, et passe au suivant après un choix", async () => {
    fa.cocherFin.mockResolvedValue({ ok: true });
    rendre();
    expect(await screen.findByText(/@louaannee_healthy/)).toBeTruthy();
    expect(screen.getByAltText("Dernière slide (6)")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Remplacer la dernière/ }));
    await waitFor(() => expect(fa.cocherFin).toHaveBeenCalledWith("c1", "remplacer"));
    expect(await screen.findByText(/@thatgirlvaultco/)).toBeTruthy();
  });

  it("se pilote au clavier et défait le dernier choix", async () => {
    fa.cocherFin.mockResolvedValue({ ok: true });
    fa.decocherFin.mockResolvedValue({ ok: true });
    rendre();
    await screen.findByText(/@louaannee_healthy/);
    fireEvent.keyDown(window, { key: "a" });
    await waitFor(() => expect(fa.cocherFin).toHaveBeenCalledWith("c1", "ajouter"));
    await screen.findByText(/@thatgirlvaultco/);
    fireEvent.keyDown(window, { key: "z" });
    await waitFor(() => expect(fa.decocherFin).toHaveBeenCalledWith("c1"));
    expect(await screen.findByText(/revient à cocher/)).toBeTruthy();
  });

  it("ne propose pas de remplacer la dernière slide d'un post de deux slides", async () => {
    fa.lireACocher.mockResolvedValue({ total: 1, contenus: [post("c2", "thatgirlvaultco", 2)] });
    rendre();
    await screen.findByText(/@thatgirlvaultco/);
    expect((screen.getByRole("button", { name: /Remplacer la dernière/ }) as HTMLButtonElement).disabled).toBe(true);
    fireEvent.keyDown(window, { key: "r" });
    expect(await screen.findByText(/Trop peu de slides/)).toBeTruthy();
    expect(fa.cocherFin).not.toHaveBeenCalled();
  });

  it("dit pourquoi un choix est refusé", async () => {
    fa.cocherFin.mockResolvedValue({ ok: false, raison: "trop peu de slides pour en retirer une" });
    rendre();
    await screen.findByText(/@louaannee_healthy/);
    fireEvent.click(screen.getByRole("button", { name: /Ne pas importer/ }));
    expect(await screen.findByText("trop peu de slides pour en retirer une")).toBeTruthy();
  });
});
