import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type * as React from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "@/locales";

const lancer = vi.fn();
const modifier = vi.fn();
const creer = vi.fn();
const APP = "00000000-0000-4000-8000-000000000003";

vi.mock("@/features/moteur/api", () => ({
  listerApplications: () => Promise.resolve([{ id: APP, slug: "calyra", nom: "Calyra", created_at: "2026-09-01" }]),
  listerLabels: () => Promise.resolve([{ id: "L1", nom: "fit_girl" }, { id: "L2", nom: "gym_bro" }, { id: "L3", nom: "autre" }]),
  listerSlideshowsLabelABlanc: (labelId: string) =>
    Promise.resolve([
      { id: `${labelId}-a`, titre: `${labelId} un`, langue_source: "en", vues_source: 1000, created_at: "2026-10-01", slides: ["https://x/1.jpg"] },
      { id: `${labelId}-b`, titre: `${labelId} deux`, langue_source: "en", vues_source: 2000, created_at: "2026-10-02", slides: [] },
    ]),
  lancerContenusABlanc: (...args: unknown[]) => lancer(...args),
}));

vi.mock("@/features/moteur/apiMultiApp", () => ({
  listerLiensLabels: () =>
    Promise.resolve([
      { label_id: "L1", application_id: APP },
      { label_id: "L2", application_id: APP },
    ]),
}));

vi.mock("@/features/moteur/apiAngles", () => ({
  listerAnglesPlacement: () =>
    Promise.resolve([
      { id: "A1", label_id: "L1", application_id: APP, texte: "ancien angle", statut: "actif", created_at: "", updated_at: "" },
    ]),
  modifierTexteAngle: (...args: unknown[]) => modifier(...args),
  creerAnglePlacement: (...args: unknown[]) => creer(...args),
}));

vi.mock("@/features/chaine/EditeurPrompt", () => ({
  EditeurPrompt: ({ cle }: { cle: string }) => <div data-testid="editeur-prompt">{cle}</div>,
}));

vi.mock("./assignationABlanc", async (orig) => ({
  ...(await orig<typeof import("./assignationABlanc")>()),
  iaBloqueeParLaNuit: () => false,
}));

import { IterationLabelsCard } from "./IterationLabelsCard";

function rendre(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("IterationLabelsCard", () => {
  beforeEach(() => {
    lancer.mockReset();
    modifier.mockReset();
    creer.mockReset();
    lancer.mockRejectedValue(new Error("arrêt du test"));
    modifier.mockResolvedValue(undefined);
    creer.mockResolvedValue(undefined);
  });

  it("lance un test par label coché, avec les slideshows de ce label", async () => {
    rendre(<IterationLabelsCard />);
    fireEvent.click(await screen.findByRole("button", { name: "fit_girl" }));
    fireEvent.click(screen.getByRole("button", { name: "gym_bro" }));
    // Un label qui ne sert pas l'application n'apparaît qu'avec « tous les labels ».
    expect(screen.queryByRole("button", { name: "autre" })).toBeNull();
    expect(screen.getByTestId("editeur-prompt").textContent).toBe("placement_calyra");

    await screen.findAllByText("L2 un");
    fireEvent.click(screen.getByRole("button", { name: /Run all labels/ }));
    await waitFor(() => expect(lancer).toHaveBeenCalledTimes(2));
    const ids = lancer.mock.calls.map((c) => [...(c[1] as string[])].sort());
    expect(ids).toEqual(expect.arrayContaining([["L1-a", "L1-b"], ["L2-a", "L2-b"]]));
    expect(lancer.mock.calls.every((c) => c[0] === APP)).toBe(true);
  });

  it("enregistre l'angle actif modifié, ou en crée un", async () => {
    rendre(<IterationLabelsCard />);
    fireEvent.click(await screen.findByRole("button", { name: "fit_girl" }));
    fireEvent.click(screen.getByRole("button", { name: "gym_bro" }));
    // La zone est recréée quand les angles arrivent : on la relit après.
    await waitFor(() =>
      expect((screen.getAllByRole("textbox", { name: "Active angle of the label" })[0] as HTMLTextAreaElement).value).toBe(
        "ancien angle",
      ),
    );
    const zones = screen.getAllByRole("textbox", { name: "Active angle of the label" });
    fireEvent.change(zones[0], { target: { value: "nouvel angle" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Save the angle" })[0]);
    await waitFor(() => expect(modifier).toHaveBeenCalledWith("A1", "nouvel angle"));

    fireEvent.change(zones[1], { target: { value: "angle neuf" } });
    fireEvent.click(screen.getAllByRole("button", { name: "Save the angle" })[1]);
    await waitFor(() => expect(creer).toHaveBeenCalledWith("L2", APP, "angle neuf", "actif"));
  });

  it("« Tick all » coche tous les labels visibles, « Untick all » les retire", async () => {
    rendre(<IterationLabelsCard />);
    await screen.findByRole("button", { name: "gym_bro" });
    fireEvent.click(screen.getByRole("button", { name: "Tick all" }));
    expect(await screen.findByTestId("section-label-L1")).toBeTruthy();
    expect(screen.getByTestId("section-label-L2")).toBeTruthy();
    expect(screen.queryByTestId("section-label-L3")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Show all labels" }));
    fireEvent.click(screen.getByRole("button", { name: "Tick all" }));
    expect(await screen.findByTestId("section-label-L3")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Untick all" }));
    expect(screen.queryByTestId("section-label-L1")).toBeNull();
  });
});
