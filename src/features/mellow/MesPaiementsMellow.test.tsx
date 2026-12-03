import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";

const m = vi.hoisted(() => {
  const etat = { data: [] as unknown[], filtres: [] as [string, string, unknown][] };
  const chaine: Record<string, unknown> = {};
  for (const f of ["select", "eq", "order"]) {
    chaine[f] = vi.fn((...a: unknown[]) => {
      if (f === "eq") etat.filtres.push(["eq", a[0] as string, a[1]]);
      return chaine;
    });
  }
  chaine.limit = vi.fn(async () => ({ data: etat.data, error: null }));
  return { etat, from: vi.fn(() => chaine), getUser: vi.fn(async () => ({ data: { user: { id: "moi" } } })) };
});
vi.mock("@/lib/supabase/client", () => ({ supabase: { from: m.from, auth: { getUser: m.getUser } } }));

import { MesPaiementsMellow } from "./MesPaiementsMellow";

function rendu() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}><MesPaiementsMellow /></QueryClientProvider>);
}

describe("Payments : ce qui a été payé par Mellow", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    m.etat.filtres = [];
    await i18n.changeLanguage("en");
  });

  it("liste les semaines et bonus payés (ses lignes « payee » seulement)", async () => {
    m.etat.data = [
      { cle: "semaine:2026-11-23:moi", montant: "20", devise: "USD", semaine: "2026-11-23", source: "semaine", payee_at: "2026-11-30T10:00:00Z" },
      { cle: "ruul:r1", montant: 12.5, devise: "USD", semaine: "2026-11-09", source: "reste_ruul", payee_at: "2026-11-30T10:00:00Z" },
      { cle: "bonus:b1", montant: 5, devise: "USD", semaine: "2026-11-23", source: "bonus", payee_at: "2026-11-30T10:00:00Z" },
    ];
    rendu();
    expect(await screen.findAllByTestId("paie-mellow")).toHaveLength(3);
    expect(screen.getByText("Paid through Mellow")).toBeTruthy();
    expect(screen.getByText("Week of November 23, 2026")).toBeTruthy();
    expect(screen.getByText("Week of November 9, 2026 (owed from Ruul)")).toBeTruthy();
    expect(screen.getByText("Bonus")).toBeTruthy();
    expect(screen.getByText("20.00 $")).toBeTruthy();
    expect(m.from).toHaveBeenCalledWith("mellow_taches");
    expect(m.etat.filtres).toEqual([["eq", "poster_id", "moi"], ["eq", "statut", "payee"]]);
  });

  it("rien tant qu'aucune ligne n'est payée", async () => {
    m.etat.data = [];
    const { container } = rendu();
    await waitFor(() => expect(m.from).toHaveBeenCalled());
    expect(container.textContent).toBe("");
  });
});
