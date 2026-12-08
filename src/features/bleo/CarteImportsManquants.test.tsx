import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";

const m = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ supabase: { rpc: m.rpc } }));

import type { ImportsManquants, LabelImportsManquants } from "./api";
import { CarteImportsManquants } from "./CarteImportsManquants";

const SANS_REFUS = { note: 0, sticker: 0, slides: 0, pertinence: 0, nettoyage: 0, autre: 0 };

function label(p: Partial<LabelImportsManquants>): LabelImportsManquants {
  return {
    label_id: p.label ?? "l", label: "l", slug: "l", creneaux: 50, tests: 0, recolte: 20, gagnant_servi: 20, non_gagnant: 5,
    capacite: 10, utilise: 0, tests_au_dela: 0, age_max: 30, rythme: 10, imports: 0, imports_frais: 0, podz: 0,
    tests_restants: 0, tests_servis: 0, jours: 0, sources_actives: 3, candidats: 0, recus_14j: 0, acceptes_14j: 0,
    refuses_14j: 0, refus: SANS_REFUS, dernier_import: null, ...p,
  };
}

const DONNEES: ImportsManquants = {
  jour: "2026-12-08",
  run_id: "r",
  tirage_le: "2026-12-07T13:02:00Z",
  calcule_le: "2026-12-07T14:45:00Z",
  import_frais_jours: 10,
  passages_test: 2,
  labels: [
    label({ label: "History", jours: 37.7, imports: 197, imports_frais: 63, tests_restants: 377, tests_servis: 377, capacite: 10, tests: 10 }),
    label({
      label: "smart_girl", jours: 0.1, capacite: 35, recolte: 72, gagnant_servi: 47, podz: 2, tests_restants: 4, tests_servis: 4,
      sources_actives: 16, candidats: 5, recus_14j: 300, refuses_14j: 230,
      refus: { ...SANS_REFUS, note: 90, sticker: 130, slides: 10 }, dernier_import: "2026-12-03",
    }),
    label({
      label: "weight_loss_girl", jours: 2.6, imports: 1, imports_frais: 1, podz: 1, tests: 1, capacite: 1, utilise: 1, recolte: 0,
      gagnant_servi: 1, non_gagnant: 1, tests_restants: 1, tests_servis: 1, sources_actives: 1, recus_14j: 1, dernier_import: "2026-11-30",
    }),
    label({
      label: "alpha_male", jours: 0.1, capacite: 38, recolte: 83, gagnant_servi: 65, sources_actives: 11, recus_14j: 10, refuses_14j: 10,
      refus: { ...SANS_REFUS, note: 10 },
    }),
    label({
      label: "beau_smart_girl", jours: 0.4, capacite: 21, utilise: 4, tests: 4, imports: 4, recolte: 45, gagnant_servi: 27,
      sources_actives: 12, recus_14j: 90, refuses_14j: 60, refus: { ...SANS_REFUS, note: 60 },
    }),
    label({ label: "adhd", jours: 4.6, imports: 24, imports_frais: 5, podz: 24, tests: 18, capacite: 16 }),
    label({
      label: "clean_girl_run", jours: 13, imports: 223, tests_restants: 438, tests_servis: 156, capacite: 3, tests: 12,
      dernier_import: "2026-11-20",
    }),
  ],
};

function rendu() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <CarteImportsManquants />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("BLEO, carte « Où il manque des imports neufs »", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("fr");
    m.rpc.mockResolvedValue({ data: DONNEES, error: null });
  });

  it("dit les labels à sec, leurs places, les refus à l'import et qu'il leur faut des comptes", async () => {
    rendu();
    const aSec = await screen.findByTestId("imports-manquants-aSec");
    expect(m.rpc).toHaveBeenCalledWith("bleo_imports_manquants");
    expect(within(aSec).getByText("Plus aucun import à tester : alpha_male et smart_girl.")).toBeTruthy();
    expect(within(aSec).getByText("Presque plus : beau_smart_girl (4 imports).")).toBeTruthy();
    expect(within(aSec).getByText(/^À eux 3, ils ont 94 places de test par jour, et le plan du .+ n'en utilise que 4\.$/)).toBeTruthy();
    expect(within(aSec).getByText(/récoltes \(200\) et en gagnants resservis \(139\)/)).toBeTruthy();
    expect(
      within(aSec).getByText(
        "Ils ont pourtant 39 sources actives. Mais en 14 jours, 75 % de leurs 400 nouveaux posts ont été refusés à l'import : note sous le seuil (160), sticker de pub d'une autre appli (130) et moins de 3 slides (10).",
      ),
    ).toBeTruthy();
    expect(within(aSec).getByText("Il leur faut de nouveaux comptes.", { exact: false })).toBeTruthy();
    const lien = within(aSec).getByRole("link", { name: "5 comptes proposés attendent dans la Bible." });
    expect(lien.getAttribute("href")).toBe("/admin/bible");
  });

  it("donne les jours des labels bientôt à sec, et les semaines des autres", async () => {
    rendu();
    const bientot = await screen.findByTestId("imports-manquants-bientot");
    expect(within(bientot).getByText("weight_loss_girl (environ 3 jours de tests) et adhd (environ 5 jours de tests).")).toBeTruthy();
    const autres = screen.getByTestId("imports-manquants-autres");
    expect(within(autres).getByText("Les 2 autres labels d'import ont de 2 à 5 semaines de tests devant eux.")).toBeTruthy();
  });

  it("détaille chaque label, avec les tests perdus à la limite d'âge", async () => {
    rendu();
    await screen.findByTestId("imports-manquants-aSec");
    expect(screen.getByText("Le détail par label (7)")).toBeTruthy();
    const ligne = screen.getByText("clean_girl_run", { selector: "div.font-medium" }).closest("tr") as HTMLElement;
    expect(within(ligne).getByText("13 j")).toBeTruthy();
    expect(within(ligne).getByText("dont 282 perdus à 30 jours")).toBeTruthy();
    expect(within(ligne).getByText("223 imports, dont 0 frais")).toBeTruthy();
    const sg = screen.getByText("smart_girl", { selector: "div.font-medium" }).closest("tr") as HTMLElement;
    expect(within(sg).getByText("À sec")).toBeTruthy();
    expect(within(sg).getByText("surtout : sticker de pub d'une autre appli")).toBeTruthy();
    expect(within(sg).getByText("300 reçus · 230 refusés (77 %)")).toBeTruthy();
  });

  it("met le singulier là où il faut dans le détail", async () => {
    rendu();
    await screen.findByTestId("imports-manquants-aSec");
    const ligne = screen.getByText("weight_loss_girl", { selector: "div.font-medium" }).closest("tr") as HTMLElement;
    for (const texte of [
      "1 import, dont 1 frais",
      "1 contenu de podz",
      "1 test à faire",
      "1 utilisée sur 1 par jour",
      "1 test au plan",
      "0 récolte",
      "1 gagnant resservi",
      "1 non-gagnant",
      "1 reçu · 0 refusé (0 %)",
      "1 active",
      "dernier accepté le 30 nov.",
    ]) {
      expect(within(ligne).getByText(texte)).toBeTruthy();
    }
  });

  it("le dit quand il n'y a pas encore de plan", async () => {
    m.rpc.mockResolvedValue({ data: { jour: null, labels: [] }, error: null });
    rendu();
    expect(await screen.findByText("Pas encore de plan.")).toBeTruthy();
  });
});
