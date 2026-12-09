import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/supabase/client", () => ({ supabase: {} }));
vi.mock("@/features/moteur/api", () => ({ invoke: vi.fn() }));

import { payerMellow } from "./api";

describe("payerMellow par paquets (08/12)", () => {
  it("rappelle en excluant les clés vues tant qu'il en reste, et additionne", async () => {
    const invoquer = vi.fn()
      .mockResolvedValueOnce({ ok: true, payees: 2, en_attente: 1, erreurs: 0, total: 20, pas_prets: 3, montant_pas_prets: 30,
        details: [{ cle: "x", poster_id: "p", etat: "pas_pret" }], vues: ["a", "b", "c"], restantes: 2 })
      .mockResolvedValueOnce({ ok: true, payees: 1, en_attente: 0, erreurs: 1, total: 10, pas_prets: 3,
        details: [{ cle: "x", poster_id: "p", etat: "pas_pret" }, { cle: "e", poster_id: "q", etat: "erreur" }], vues: ["d", "e"], restantes: 0 });
    const r = await payerMellow(["a", "b"], invoquer as never);
    expect(invoquer).toHaveBeenCalledTimes(2);
    expect(invoquer.mock.calls[1][1]).toMatchObject({ action: "payer", executer: true, exclure: ["a", "b", "c"] });
    expect([r.ok, r.payees, r.en_attente, r.erreurs, r.total, r.pas_prets]).toEqual([true, 3, 1, 1, 30, 3]);
    expect(r.details.map((d) => d.etat)).toEqual(["pas_pret", "erreur"]);
  });

  it("s'arrête sur une erreur du serveur (verrou pris) et la rend", async () => {
    const invoquer = vi.fn().mockResolvedValueOnce({ ok: false, error: "un paiement Mellow est déjà en cours" });
    const r = await payerMellow([], invoquer as never);
    expect(r.ok).toBe(false);
    expect(invoquer).toHaveBeenCalledTimes(1);
  });
});
