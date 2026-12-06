import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";

const m = vi.hoisted(() => ({ rpc: vi.fn(), role: "admin" }));
vi.mock("@/lib/supabase/client", () => ({ supabase: { rpc: m.rpc } }));
vi.mock("@/features/auth/AuthContext", () => ({ useAuth: () => ({ role: m.role }) }));

import type { AutreLabelTenue, LabelTenue, TenueBleo } from "./api";
import { CarteTenue } from "./CarteTenue";

const SOPHIA = "00000000-0000-4000-8000-000000000001";

function label(p: Partial<LabelTenue>): LabelTenue {
  return {
    label_id: "l", label: "l", slug: "l", genre: "femme", applications: [SOPHIA], etat: "rouge", jours_etat: 7, historique: null,
    creneaux: 20, tests: 2, g10k: 4, gsans: 4, perdants: 0, r3: 0.1, r7: 0.05, r14: 0, r21: 0, nouveaux_10k_sem: 1,
    t_jours: 0.3, f: 0, imports_testables: 0, podz_testables: 0, imports_vieux: 0, imp7: 0, imp14: 0, dernier_import: null,
    capacite_test: 6, besoin_sem: 21, age_max_import: 30, vieux_imports_ouverts: false, candidats: 0, secours_propose: null,
    plan_b: null, ...p,
  };
}
const autre = (p: Partial<AutreLabelTenue>): AutreLabelTenue => ({
  label_id: "a", label: "a", slug: "a", genre: "femme", applications: [SOPHIA], etat: "vert", r14: 0.7, creneaux: 100, ...p,
});

const TENUE: TenueBleo = {
  jour: "2026-12-13",
  calcule_le: "2026-12-12T13:25:00Z",
  seuils: { r14_vert: 0.5, f_vert: 0.5, t_vert: 14, r7_rouge: 0.25, t_rouge: 3 },
  jours_rouges_plan_b: 7,
  duree_plan_b_jours: 14,
  vieux_imports_jours: 60,
  labels: [
    label({ label_id: "rh", label: "RH", slug: "rh", jours_etat: 7 }),
    label({ label_id: "cs", label: "clean_study", slug: "clean-study", jours_etat: 3, imports_vieux: 12, secours_propose: { label_id: "sg", label: "smart_girl" } }),
    label({ label_id: "sg", label: "smart_girl", slug: "smart-girl", etat: "vert", r3: 1, r7: 1, r14: 0.7, r21: 0.58 }),
  ],
  autres_labels: [
    autre({ label_id: "sg", label: "smart_girl", r14: 0.7 }),
    autre({ label_id: "wa", label: "weird_alpha", genre: "homme", r14: 0.91 }),
    autre({ label_id: "rh", label: "RH", r14: 0 }),
  ],
};

function rendu() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <CarteTenue />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const ligne = async (nom: string) => (await screen.findByText(nom, { selector: "div.font-medium" })).closest("tr") as HTMLElement;

describe("BLEO, carte « Tenue des labels »", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    m.role = "admin";
    await i18n.changeLanguage("fr");
    m.rpc.mockImplementation((fn: string) =>
      Promise.resolve(fn === "bleo_tenue" ? { data: TENUE, error: null } : { data: { ok: true }, error: null }),
    );
  });

  it("les rouges en haut, les verts repliés ; le plan B attend 7 jours rouges de suite", async () => {
    rendu();
    const rh = await ligne("RH");
    expect(within(rh).getByText("depuis 7 jours")).toBeTruthy();
    expect(within(rh).getByRole("button", { name: /Plan B…/ })).toBeEnabled();
    const cs = await ligne("clean_study");
    expect(within(cs).getByRole("button", { name: /Plan B dans 4 jours/ })).toBeDisabled();
    expect(within(cs).getByText("Secours proposé : smart_girl")).toBeTruthy();
    expect(screen.getByText("1 label tient")).toBeTruthy();
    expect(m.rpc).toHaveBeenCalledWith("bleo_tenue", { p_historique: 14 });
  });

  it("plan B de RH : aucun secours présélectionné, rien ne part avant le choix et la confirmation", async () => {
    rendu();
    fireEvent.click(within(await ligne("RH")).getByRole("button", { name: /Plan B…/ }));
    const select = (await screen.findByRole("combobox")) as HTMLSelectElement;
    expect(select.value).toBe("");
    expect(screen.getByText("Aucun secours proposé pour ce label : choisis-le.")).toBeTruthy();
    // La règle (même genre, R14 ≥ 50 %) d'abord ; weird_alpha reste possible mais marqué hors règle.
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual([
      "Choisir un label",
      "smart_girl · R14 70 % · 100 créneaux",
      "weird_alpha · R14 91 % · 100 créneaux (hors règle)",
    ]);
    expect(screen.getByRole("button", { name: /Lancer le plan B/ })).toBeDisabled();
    expect(m.rpc).not.toHaveBeenCalledWith("bleo_plan_b_lancer", expect.anything());

    fireEvent.change(select, { target: { value: "sg" } });
    fireEvent.click(screen.getByRole("button", { name: "Lancer le plan B avec smart_girl" }));
    await waitFor(() =>
      expect(m.rpc).toHaveBeenCalledWith("bleo_plan_b_lancer", { p_label: "rh", p_secours: "sg", p_note: null }),
    );
  });

  it("vieux imports : le bouton ouvre une confirmation, l'appel ne part qu'au clic sur « Ouvrir »", async () => {
    rendu();
    fireEvent.click(within(await ligne("clean_study")).getByRole("button", { name: "Ouvrir les vieux imports (12)" }));
    expect(await screen.findByText("Ouvrir les vieux imports de clean_study ?")).toBeTruthy();
    expect(m.rpc).not.toHaveBeenCalledWith("bleo_tenue_vieux_imports", expect.anything());
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir" }));
    await waitFor(() => expect(m.rpc).toHaveBeenCalledWith("bleo_tenue_vieux_imports", { p_label: "cs", p_ouvrir: true }));
  });

  it("hors admin : la carte se lit, sans aucun bouton", async () => {
    m.role = "manager";
    rendu();
    const rh = await ligne("RH");
    expect(within(rh).queryByRole("button")).toBeNull();
  });
});
