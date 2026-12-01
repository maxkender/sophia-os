/**
 * Prompt 21, partie U6 : le résumé des problèmes en haut de Vue d'ensemble
 * (l'ancienne page « Needs you » redirige vers Problèmes depuis le 30/11).
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";

import type { CasNeedsYou } from "./api";
import { parCategorie, trier } from "./logique";

const api = vi.hoisted(() => ({
  lireNeedsYou: vi.fn(),
}));
vi.mock("./api", async (orig) => ({ ...(await orig<typeof import("./api")>()), ...api }));

import { ResumeNeedsYou } from "./ResumeNeedsYou";

function cas(o: Partial<CasNeedsYou>): CasNeedsYou {
  return {
    cle: "x", categorie: "pas_sur", type: "lien_introuvable", poster_id: "p1", nom: "Ana", cohorte: "2026-10-26", hm: "Lucia",
    pays: "PH", vu: "https://www.tiktok.com/@ana/photo/1", pense: "Introuvable sur TikTok", confiance: null, urgence: "paie",
    rang: 2, cree_at: "2026-10-28T10:00:00Z", actions: ["compter", "corriger_lien", "ignorer"], ref: "pa1",
    lien: "https://www.tiktok.com/@ana/photo/1", valeur: "https://www.tiktok.com/@ana/photo/1", compteur: 1, contestation: false, ...o,
  };
}

const LISTE: CasNeedsYou[] = [
  cas({ cle: "lien:pa1" }),
  cas({ cle: "lien:pa2", nom: "Bob", cohorte: "2026-11-02", ref: "pa2" }),
  cas({ cle: "compte:c1", type: "compte_introuvable", nom: "Cid", vu: "@cid_wrong", actions: ["corriger_handle", "ignorer"], ref: "c1", valeur: "cid_wrong", lien: null, urgence: "lundi", rang: 1 }),
  cas({ cle: "faq:abc", categorie: "pas_pu_repondre", type: "question_faq", nom: "Dee", vu: "How do I get paid?", actions: ["repondre", "ignorer"], ref: "q1,q2", valeur: null, compteur: 2, urgence: "rien", rang: 4, lien: "/admin/auto/faq" }),
];

describe("le résumé des problèmes (Vue d'ensemble)", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
    vi.clearAllMocks();
    api.lireNeedsYou.mockResolvedValue(LISTE);
  });

  it("tri : ce qui bloque lundi d'abord, puis la paie, puis le plus ancien ; compteurs par catégorie", () => {
    expect(trier(LISTE).map((c) => c.cle)).toEqual(["compte:c1", "lien:pa1", "lien:pa2", "faq:abc"]);
    expect(parCategorie(LISTE)).toEqual({ pas_pu_repondre: 1, bloque: 0, pas_sur: 3, a_la_main: 0 });
  });

  it("chaque ligne a « Régler », qui mène à la page Problèmes (plus à l'ancienne page Needs you)", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/admin/auto"]}>
          <ResumeNeedsYou />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    const fix = await waitFor(() => {
      const x = document.querySelector('[data-fix="compte:c1"]');
      if (!x) throw new Error("pas encore");
      return x;
    });
    expect(fix.textContent).toBe("Régler");
    expect(fix.getAttribute("href")).toBe("/admin/auto/problemes");
    expect(document.querySelectorAll("[data-fix]")).toHaveLength(4);
    expect(document.querySelector('a[href="/admin/auto/needs-you"]')).toBeNull();
  });
});
