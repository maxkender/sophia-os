import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const fa = vi.hoisted(() => ({
  lireSourcesFinPossibles: vi.fn(), lireReglesFin: vi.fn(), cocherCompte: vi.fn(), oublierRegleFin: vi.fn(),
}));
vi.mock("./finApp", async (orig) => ({ ...(await orig<typeof import("./finApp")>()), ...fa }));

import { RegleFinSource } from "./RegleFinSource";

const rendre = (compteId = "id-gym") => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <RegleFinSource compteId={compteId} handle="gymtipswithjournai" />
  </QueryClientProvider>,
);

describe("RegleFinSource : la règle de pub d'une source, sur sa tuile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    fa.lireSourcesFinPossibles.mockResolvedValue(new Map([["id-gym", "Calyra"]]));
    fa.lireReglesFin.mockResolvedValue([]);
  });

  it("rien pour une source dont aucun label ne sert une application avec une banque de fin", async () => {
    rendre("id-autre");
    await waitFor(() => expect(fa.lireSourcesFinPossibles).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: /Règle de pub|Pub :/ })).toBeNull();
  });

  it("pose « Remplacer la slide pub » avec des photos de repas", async () => {
    fa.cocherCompte.mockResolvedValue({ faits: 2, echecs: 0, replis: 0 });
    rendre();
    fireEvent.click(await screen.findByRole("button", { name: "Règle de pub" }));
    expect(screen.getByText("La slide Calyra")).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: /Remplacer la slide pub/ }));
    fireEvent.change(screen.getByRole("combobox", { name: /Photos de remplacement/ }), { target: { value: "bouffe" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() => expect(fa.cocherCompte).toHaveBeenCalledWith("id-gym", "remplacer_pub", "bouffe"));
    expect(await screen.findByText(/Règle enregistrée : « Remplacer la slide pub »\. 2 posts en attente cochés\./)).toBeTruthy();
  });

  it("montre la règle posée et la retire", async () => {
    fa.lireReglesFin.mockResolvedValue([{
      id: "id-gym", handle_tiktok: "gymtipswithjournai", fin_app_choix: "remplacer_pub", fin_app_choisi_le: null, fin_app_photo: "bouffe",
    }]);
    fa.oublierRegleFin.mockResolvedValue(undefined);
    rendre();
    fireEvent.click(await screen.findByRole("button", { name: "Pub : Remplacer la slide pub · repas" }));
    expect((screen.getByRole("radio", { name: /Remplacer la slide pub/ }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Oublier la règle" }));
    await waitFor(() => expect(fa.oublierRegleFin).toHaveBeenCalledWith("id-gym"));
    expect(await screen.findByText(/Règle retirée/)).toBeTruthy();
  });
});
