import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "@/locales";

import type { LigneMellow } from "./logique";

const api = vi.hoisted(() => ({
  lireLotMellow: vi.fn(),
  preparerLotMellow: vi.fn(),
  validerLigneMellow: vi.fn(async () => undefined),
  lireEtatMellow: vi.fn(),
  apercuPaiementMellow: vi.fn(),
  payerMellow: vi.fn(),
}));
vi.mock("./api", () => api);
vi.mock("./SuiviMellow", () => ({ SuiviMellow: () => null }));

import { PageMellow } from "./PageMellow";

const suivi = { poster_id: "p1", email: "ana@x.io", freelancer_id: 7, inscrit: true, profil_complet: true, verifie: true, pret: true, blocages: null, erreur: null };
const base: LigneMellow = {
  id: "1", poster_id: "p1", cle: "semaine:2026-11-23:p1", montant: 20, devise: "USD", statut: "a_creer", erreur: null,
  semaine: "2026-11-23", source: "semaine", detail: null, a_verifier: null, valide_at: null, payee_at: null, cree_at: null,
  nom: "Ana Silva", suivi,
};
const LIGNES: LigneMellow[] = [
  base,
  { ...base, id: "2", poster_id: "p2", cle: "semaine:2026-11-23:p2", nom: "Bo Li", montant: 45, a_verifier: ["au-dessus du plafond (30 $)"], suivi: null },
  { ...base, id: "3", cle: "bonus:b1", source: "bonus", montant: 10 },
  { ...base, id: "4", poster_id: "p3", cle: "semaine:2026-11-23:p3", nom: "Cy", statut: "payee", payee_at: "2026-11-30T10:00:00Z", montant: 15 },
];

function rendu() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}><PageMellow /></QueryClientProvider>);
}

describe("Page admin Mellow (03/12)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.lireLotMellow.mockResolvedValue(LIGNES);
    api.lireEtatMellow.mockResolvedValue({ ok: true, devise: "EUR", solde: { ok: true, data: { balanceAmount: 1234.5 } } });
    api.preparerLotMellow.mockResolvedValue({ ok: true, semaine: "2026-11-23", lignes: 3, posteurs: 2, total: 75, a_verifier: 1, annulees: 0 });
    api.apercuPaiementMellow.mockResolvedValue({ ok: true, executer: false, payees: 0, en_attente: 0, erreurs: 0, total: 30, details: [{ cle: base.cle, poster_id: "p1", etat: "apercu", montant: 20 }] });
    api.payerMellow.mockResolvedValue({ ok: true, executer: true, payees: 2, en_attente: 0, erreurs: 0, total: 30, details: [] });
  });

  it("solde, lignes rangées par statut, raison à vérifier et état Mellow", async () => {
    rendu();
    expect(await screen.findByTestId("mellow-solde-valeur")).toHaveTextContent("1 234,5 €");
    expect(await screen.findAllByTestId("mellow-ligne")).toHaveLength(4);
    const aPayer = screen.getByTestId("groupe-a_creer");
    expect(within(aPayer).getAllByTestId("mellow-ligne")).toHaveLength(3);
    expect(within(screen.getByTestId("groupe-payee")).getByText("Cy")).toBeTruthy();
    expect(screen.getByText("À vérifier : au-dessus du plafond (30 $)")).toBeTruthy();
    expect(screen.getByText("Pas sur Mellow")).toBeTruthy();
    expect(screen.getAllByText("Prêt chez Mellow").length).toBeGreaterThan(0);
  });

  it("solde sans devise renvoyée : EUR par défaut", async () => {
    api.lireEtatMellow.mockResolvedValue({ ok: true, solde: { ok: true, data: { balanceAmount: 50 } } });
    rendu();
    expect(await screen.findByTestId("mellow-solde-valeur")).toHaveTextContent("50 €");
  });

  it("Préparer le lot appelle mellow_lot_preparer pour la semaine choisie", async () => {
    rendu();
    await screen.findAllByTestId("mellow-ligne");
    fireEvent.click(screen.getByTestId("mellow-preparer"));
    await waitFor(() => expect(api.preparerLotMellow).toHaveBeenCalledWith(api.lireLotMellow.mock.calls[0]![0]));
    expect(await screen.findByTestId("mellow-preparer-resultat")).toHaveTextContent("3 lignes à payer");
  });

  it("Valider : seulement sur la ligne à vérifier", async () => {
    rendu();
    await screen.findAllByTestId("mellow-ligne");
    const boutons = screen.getAllByTestId("mellow-valider");
    expect(boutons).toHaveLength(1);
    fireEvent.click(boutons[0]!);
    await waitFor(() => expect(api.validerLigneMellow).toHaveBeenCalledWith("2"));
  });

  it("Aperçu : payer SANS executer, avec les lignes prêtes seulement", async () => {
    rendu();
    await screen.findAllByTestId("mellow-ligne");
    fireEvent.click(screen.getByTestId("mellow-apercu"));
    await waitFor(() => expect(api.apercuPaiementMellow).toHaveBeenCalledWith(["semaine:2026-11-23:p1", "bonus:b1"]));
    expect(api.payerMellow).not.toHaveBeenCalled();
    expect(await screen.findByTestId("mellow-apercu-resultat")).toHaveTextContent("Aperçu (rien n'est parti)");
  });

  it("Payer : rien ne part avant la confirmation, qui montre le total et le nombre", async () => {
    rendu();
    await screen.findAllByTestId("mellow-ligne");
    fireEvent.click(screen.getByTestId("mellow-payer"));
    expect(await screen.findByTestId("mellow-confirmation-resume")).toHaveTextContent("2 lignes · 1 posteur · total 30 $");
    expect(api.payerMellow).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("mellow-payer-confirmer"));
    await waitFor(() => expect(api.payerMellow).toHaveBeenCalledWith(["semaine:2026-11-23:p1", "bonus:b1"]));
    expect(api.payerMellow).toHaveBeenCalledTimes(1);
  });

  it("sans ligne prête, Payer et Aperçu sont désactivés", async () => {
    api.lireLotMellow.mockResolvedValue([LIGNES[1], LIGNES[3]]);
    rendu();
    await screen.findAllByTestId("mellow-ligne");
    expect(screen.getByTestId("mellow-payer")).toBeDisabled();
    expect(screen.getByTestId("mellow-apercu")).toBeDisabled();
  });
});
