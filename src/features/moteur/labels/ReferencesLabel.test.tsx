import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import "@/locales";
import type { SourceBible } from "@/features/bible/sources";

import type { ApercuPodz } from "./apercuPodz";

const api = vi.hoisted(() => ({
  lireSources: vi.fn(),
  lireCartes: vi.fn(async () => []),
  lireApercuPodz: vi.fn(),
  lireRelevesPodz: vi.fn(async () => []),
}));
vi.mock("@/features/bible/sources", async (orig) => ({ ...(await orig<typeof import("@/features/bible/sources")>()), lireSources: api.lireSources }));
vi.mock("@/features/bible/moodboard", async (orig) => ({ ...(await orig<typeof import("@/features/bible/moodboard")>()), lireCartes: api.lireCartes }));
vi.mock("./apercuPodz", async (orig) => ({
  ...(await orig<typeof import("./apercuPodz")>()),
  lireApercuPodz: api.lireApercuPodz,
  lireRelevesPodz: api.lireRelevesPodz,
}));

import { ReferencesLabel } from "./ReferencesLabel";

const source = (handle: string, o: Partial<SourceBible> = {}): SourceBible =>
  ({ id: `s-${handle}`, handle, langue: "en", actif: true, labels: [{ id: "L1", nom: "corpse_sophia_art" }], slides: [], etape: "weekly", perf: null, ...o }) as unknown as SourceBible;

function rendre(sources: SourceBible[], apercu: ApercuPodz) {
  api.lireSources.mockResolvedValue({ sources, file: [], semaine: [], regles: null, labels: [] });
  api.lireApercuPodz.mockResolvedValue(apercu);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <ReferencesLabel labelId="L1" />
    </QueryClientProvider>,
  );
}

describe("ReferencesLabel", () => {
  it("10/12 (corpse_sophia_art) : un label avec un podz ET une source arrêtée garde le champ pour ajouter un compte modèle", async () => {
    rendre(
      [source("anngela830", { actif: false, etape: "arretees" }), source("autre_source")],
      { podz: [{ slug: "remakes_corpse", nom: "Remakes @corpseprize (Sophia + Artura)", actif: true, modeles: ["corpseprize", "anngela830"] }], contenus: [] },
    );
    // Le champ d'ajout du podz est là.
    expect(await screen.findByRole("textbox", { name: /Remakes @corpseprize/ })).toBeInTheDocument();
    // Ses deux comptes modèles, chacun une fois, avec leur ✕ ; la source arrêtée qui est aussi modèle n'a plus de pastille « Arrêtées ».
    await waitFor(() => expect(document.querySelector('[data-modele="corpseprize"]')).not.toBeNull());
    expect(document.querySelector('[data-modele="anngela830"]')).not.toBeNull();
    expect(screen.queryByText("Arrêtées")).toBeNull();
    // La source qui n'est pas un compte modèle reste en pastille, avec son étape.
    expect(screen.getByRole("link", { name: /@autre_source/ })).toBeInTheDocument();
  });

  it("un label d'import sans podz : les sources seules, pas de champ d'ajout", async () => {
    rendre([source("arthur.lct")], { podz: [], contenus: [] });
    expect(await screen.findByRole("link", { name: /@arthur\.lct/ })).toBeInTheDocument();
    await waitFor(() => expect(api.lireApercuPodz).toHaveBeenCalled());
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});
