import type { ReactElement } from "react";
import { act, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/client", () => ({ supabase: { rpc } }));

import type { MonRythmeRuul } from "./api";
import { EncadreRythmeRuul } from "./EncadreRythmeRuul";
import { FriseRuul } from "./FriseRuul";
import { jourCourt, montantDollars, styleEtat } from "./logique";

const RYTHME_1_COMPTE: MonRythmeRuul = {
  minimum_eur: 50,
  minimum_usd: 60,
  tarif: 10,
  comptes: 1,
  gain_semaine: 10,
  rythme: 6,
  periode_debut: "2026-11-30",
  periode_fin: "2027-01-10",
  prochain_paiement: "2027-01-11",
  montant_prevu: 60,
  cumul_valide: 20,
  bonus_en_attente: 0,
  semaines: [
    { semaine: "2026-11-30", fin: "2026-12-06", etat: "validee", montant: 10, comptes: [{ handle: "abc.def123", faits: 14, objectif: 14 }] },
    { semaine: "2026-12-07", fin: "2026-12-13", etat: "non_validee", montant: null, comptes: [{ handle: "abc.def123", faits: 8, objectif: 14 }] },
    { semaine: "2026-12-14", fin: "2026-12-20", etat: "validee", montant: 10, comptes: [{ handle: "abc.def123", faits: 13, objectif: 14 }] },
    { semaine: "2026-12-21", fin: "2026-12-27", etat: "en_cours", montant: null, comptes: [{ handle: "abc.def123", faits: 4, objectif: 14 }] },
    { semaine: "2026-12-28", fin: "2027-01-03", etat: "a_venir", montant: null, comptes: [] },
    { semaine: "2027-01-04", fin: "2027-01-10", etat: "a_venir", montant: null, comptes: [] },
  ],
};

const RYTHME_2_COMPTES: MonRythmeRuul = {
  ...RYTHME_1_COMPTE,
  comptes: 2,
  gain_semaine: 20,
  rythme: 3,
  periode_fin: "2026-12-20",
  prochain_paiement: "2026-12-21",
  montant_prevu: 65,
  cumul_valide: 20,
  bonus_en_attente: 5,
  semaines: [
    {
      semaine: "2026-11-30", fin: "2026-12-06", etat: "validee", montant: 20,
      comptes: [{ handle: "abc.def123", faits: 14, objectif: 14 }, { handle: "ghi.jkl456", faits: 12, objectif: 14 }],
    },
    {
      semaine: "2026-12-07", fin: "2026-12-13", etat: "en_cours", montant: null,
      comptes: [{ handle: "abc.def123", faits: 6, objectif: 14 }, { handle: "ghi.jkl456", faits: 5, objectif: 14 }],
    },
    { semaine: "2026-12-14", fin: "2026-12-20", etat: "a_venir", montant: null, comptes: [] },
  ],
};

function rendre(ui: ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

beforeEach(async () => {
  rpc.mockReset();
  await i18n.changeLanguage("en");
});

describe("2/12 : la frise Ruul en haut du dashboard", () => {
  it("une case par semaine avec son état, ses posts, le cumul, le prochain paiement et l'explication", async () => {
    rpc.mockResolvedValue({ data: RYTHME_1_COMPTE, error: null });
    rendre(<FriseRuul />);
    const frise = await screen.findByTestId("frise-ruul");
    expect(rpc).toHaveBeenCalledWith("mon_rythme_ruul");

    const etats = RYTHME_1_COMPTE.semaines.map((s) => screen.getByTestId(`frise-ruul-semaine-${s.semaine}`).getAttribute("data-etat"));
    expect(etats).toEqual(["validee", "non_validee", "validee", "en_cours", "a_venir", "a_venir"]);

    const premiere = screen.getByTestId("frise-ruul-semaine-2026-11-30");
    expect(premiere).toHaveTextContent("30 Nov");
    expect(premiere).toHaveTextContent("✓");
    expect(premiere).toHaveTextContent("Validated");
    expect(premiere).toHaveTextContent("14/14 posts");
    expect(premiere).toHaveTextContent("10 $");
    expect(screen.getByTestId("frise-ruul-semaine-2026-12-07")).toHaveTextContent("✗Not validated8/14 posts");
    expect(screen.getByTestId("frise-ruul-semaine-2026-12-21")).toHaveTextContent("⏳In progress4/14 posts");
    expect(screen.getByTestId("frise-ruul-semaine-2027-01-04")).toHaveTextContent("Upcoming");
    // Un seul compte : pas de @ dans les cases.
    expect(frise).not.toHaveTextContent("@abc.def123");

    expect(screen.getByTestId("frise-ruul-cumul")).toHaveTextContent("Validated so far: 20 $");
    expect(screen.getByTestId("frise-ruul-prochain")).toHaveTextContent("Next payment: Monday 11 January – 60 $");
    expect(screen.getByTestId("frise-ruul-explication")).toHaveTextContent(
      "Your rate doesn't change. You're paid every 6 weeks, because our payment provider requires a minimum of 50 € per payment. With a 2nd account, you're paid more often.",
    );
    expect(frise.textContent?.toLowerCase()).not.toMatch(/\bbot\b|\bai\b|automat/);
  });

  it("à partir de 2 comptes : une ligne par compte, le bonus en attente, sans la phrase du 2e compte", async () => {
    rpc.mockResolvedValue({ data: RYTHME_2_COMPTES, error: null });
    rendre(<FriseRuul />);
    await screen.findByTestId("frise-ruul");
    const semaine = screen.getByTestId("frise-ruul-semaine-2026-11-30");
    expect(semaine).toHaveTextContent("@abc.def123 14/14");
    expect(semaine).toHaveTextContent("@ghi.jkl456 12/14");
    expect(semaine).toHaveTextContent("20 $");
    expect(screen.getAllByTestId("frise-ruul-compte")).toHaveLength(4);
    expect(screen.getByTestId("frise-ruul-bonus")).toHaveTextContent("Includes 5 $ bonus");
    expect(screen.getByTestId("frise-ruul-prochain")).toHaveTextContent("Next payment: Monday 21 December – 65 $");
    const explication = screen.getByTestId("frise-ruul-explication");
    expect(explication).toHaveTextContent("You're paid every 3 weeks");
    expect(explication).not.toHaveTextContent("2nd account");
  });

  it("en français", async () => {
    await i18n.changeLanguage("fr");
    rpc.mockResolvedValue({ data: RYTHME_1_COMPTE, error: null });
    rendre(<FriseRuul />);
    expect(await screen.findByTestId("frise-ruul-prochain")).toHaveTextContent("Prochain paiement : lundi 11 janvier – 60 $");
    expect(screen.getByTestId("frise-ruul-explication")).toHaveTextContent("Tu es payé·e toutes les 6 semaines");
  });

  it("pas payé par Ruul (null) : rien", async () => {
    rpc.mockResolvedValue({ data: null, error: null });
    const { container } = rendre(<FriseRuul />);
    await waitFor(() => expect(rpc).toHaveBeenCalled());
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(container).toBeEmptyDOMElement();
  });

  it("erreur de la RPC : rien, la page ne casse pas", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "function mon_rythme_ruul() does not exist" } });
    const { container } = rendre(<FriseRuul />);
    await waitFor(() => expect(rpc).toHaveBeenCalled());
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(container).toBeEmptyDOMElement();
  });

  it("données inattendues (pas de semaines) : rien", async () => {
    rpc.mockResolvedValue({ data: { ...RYTHME_1_COMPTE, semaines: null }, error: null });
    const { container } = rendre(<FriseRuul />);
    await waitFor(() => expect(rpc).toHaveBeenCalled());
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(container).toBeEmptyDOMElement();
  });
});

describe("2/12 : l'encadré Ruul de l'onboarding", () => {
  it("dit le rythme avec 1 compte, le minimum et le premier paiement estimé", async () => {
    rpc.mockResolvedValue({ data: { minimum_eur: 50, gain_semaine: 10, rythme: 6, premier_paiement_estime: "2027-01-11" }, error: null });
    rendre(<EncadreRythmeRuul />);
    expect(await screen.findByTestId("encadre-rythme-ruul")).toHaveTextContent(
      "Paid through Ruul: every 6 weeks with 1 account (minimum 50 € per payment). Estimated first payment: Monday 11 January.",
    );
    expect(rpc).toHaveBeenCalledWith("ruul_rythme_estime", { p_comptes: 1 });
  });

  it("null ou erreur : rien", async () => {
    rpc.mockResolvedValueOnce({ data: null, error: null });
    const a = rendre(<EncadreRythmeRuul />);
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(1));
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(a.container).toBeEmptyDOMElement();
    a.unmount();

    rpc.mockResolvedValueOnce({ data: null, error: { message: "boom" } });
    const b = rendre(<EncadreRythmeRuul />);
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(2));
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(b.container).toBeEmptyDOMElement();
  });
});

describe("logique", () => {
  it("montants en $, dates courtes, état inconnu", () => {
    expect(montantDollars(60)).toBe("60 $");
    expect(montantDollars(7.5)).toBe("7.50 $");
    expect(montantDollars(null)).toBe("0 $");
    expect(jourCourt("2026-11-30", "en")).toBe("30 Nov");
    expect(jourCourt("pas une date", "en")).toBe("pas une date");
    expect(styleEtat("bizarre").icone).toBe(styleEtat("a_venir").icone);
  });
});
