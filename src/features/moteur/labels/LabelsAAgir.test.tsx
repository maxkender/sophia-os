import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Label } from "@/features/moteur/types";
import i18n from "@/locales";

import { trierAAgir, versRemakesLabels } from "./pageLabel";

const api = vi.hoisted(() => ({ lireRemakesLabels: vi.fn() }));
vi.mock("./pageLabel", async (orig) => ({
  ...(await orig<typeof import("./pageLabel")>()),
  lireRemakesLabels: () => api.lireRemakesLabels(),
}));

import { LabelsAAgir } from "./LabelsAAgir";

const label = (id: string, nom: string): Label =>
  ({ id, nom, slug: nom, couleur: "#333", created_at: "2026-01-01T00:00:00Z", application_id: null, manuel: false, genre: "femme" }) as unknown as Label;
const LABELS = [label("l1", "ivy_art"), label("l2", "mariadiana_art"), label("l3", "corpse_sophia_art")];
const LIGNES = versRemakesLabels([
  {
    label_id: "l1",
    pod: "originaux_ivy",
    restants: 4,
    jours_restants: 1.5,
    etat: "alerte",
    familles_en_boite: 0,
    a_agir: true,
    a_agir_raison: "plus que 4 remakes à faire (environ 1,5 jour à son rythme) et aucune famille gagnante à décliner : il va passer en full test.",
  },
  {
    label_id: "l2",
    pod: "originaux_mariadiana",
    restants: 0,
    jours_restants: 0,
    etat: "full_test",
    familles_en_boite: 4,
    a_agir: true,
    a_agir_raison: "plus aucun remake à faire et 4 familles gagnantes à décliner, moins d'une semaine : il est en full test.",
  },
  { label_id: "l3", pod: "remakes_corpse", restants: 770, jours_restants: 770, etat: "remakes", a_agir: false },
]);

function rendre() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <LabelsAAgir labels={LABELS} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("LabelsAAgir", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
    api.lireRemakesLabels.mockReset();
  });

  it("les plus pressés d'abord : le moins de remakes, puis le moins de gagnants", () => {
    expect(trierAAgir(LIGNES).map((r) => r.pod)).toEqual(["originaux_mariadiana", "originaux_ivy"]);
  });

  it("en tête de page : combien, puis chaque label en lien, ses chiffres et la phrase de l'OS", async () => {
    api.lireRemakesLabels.mockResolvedValue(LIGNES);
    rendre();
    const bandeau = await screen.findByTestId("labels-a-agir");
    expect(screen.getByRole("heading", { name: "2 labels need action" })).toBeInTheDocument();
    const ivy = screen.getByTestId("a-agir-ligne-ivy_art");
    expect(ivy.getAttribute("href")).toBe("/admin/labels/l1");
    expect(ivy.textContent).toContain("originaux_ivy");
    expect(ivy.textContent).toContain("4 remakes to do · ≈ 1.5 d at its pace · no winners");
    expect(ivy.textContent).toContain("il va passer en full test.");
    const maria = screen.getByTestId("a-agir-ligne-mariadiana_art");
    expect(maria.textContent).toContain("0 remakes to do · 4 winning families");
    // corpse a encore 770 remakes : pas dans le bandeau.
    expect(bandeau.textContent).not.toContain("corpse_sophia_art");
  });

  it("rien quand aucun label n'est à agir, ou sans la lecture", async () => {
    api.lireRemakesLabels.mockResolvedValue(LIGNES.filter((r) => !r.aAgir));
    const { unmount } = rendre();
    await waitFor(() => expect(api.lireRemakesLabels).toHaveBeenCalled());
    expect(screen.queryByTestId("labels-a-agir")).toBeNull();
    unmount();
    api.lireRemakesLabels.mockReset();
    api.lireRemakesLabels.mockRejectedValue(new Error("permission denied for function labels_remakes"));
    rendre();
    await waitFor(() => expect(api.lireRemakesLabels).toHaveBeenCalled());
    expect(screen.queryByTestId("labels-a-agir")).toBeNull();
  });
});
