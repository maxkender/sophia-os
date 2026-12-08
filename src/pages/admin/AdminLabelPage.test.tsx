import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TooltipProvider } from "@/components/ui/tooltip";
import { versPageLabel, versRemakesLabels, versStocks } from "@/features/moteur/labels/pageLabel";
import i18n from "@/locales";

const ID_SOPHIA = "00000000-0000-4000-8000-000000000001";

const api = vi.hoisted(() => ({
  listerLabels: vi.fn(),
  majLabel: vi.fn(),
  lirePageLabel: vi.fn(),
  lireStocksLabels: vi.fn(),
  lireRemakesLabels: vi.fn(),
  listerLabels100Podz: vi.fn(),
}));
vi.mock("@/features/moteur/api", () => ({ listerLabels: () => api.listerLabels(), majLabel: (id: string, patch: unknown) => api.majLabel(id, patch) }));
vi.mock("@/features/moteur/labels/pageLabel", async (orig) => ({
  ...(await orig<typeof import("@/features/moteur/labels/pageLabel")>()),
  lirePageLabel: (id: string) => api.lirePageLabel(id),
  lireStocksLabels: (id?: string) => api.lireStocksLabels(id),
  lireRemakesLabels: () => api.lireRemakesLabels(),
}));
vi.mock("@/features/moteur/apiAngles", async (orig) => ({
  ...(await orig<typeof import("@/features/moteur/apiAngles")>()),
  listerAnglesPlacement: async () => [],
  listerLabels100Podz: () => api.listerLabels100Podz(),
}));
vi.mock("@/features/moteur/ApplicationContext", () => ({
  useApplication: () => ({ applications: [{ id: ID_SOPHIA, slug: "sophia", nom: "Sophia", actif: true }] }),
}));
vi.mock("@/features/moteur/multiapp/useLabelsApplications", () => ({
  useLabelsApplications: () => ({
    liens: [{ label_id: "l1", application_id: ID_SOPHIA }],
    multiDispo: true,
    schemaAbsent: false,
    erreurLiens: null,
    reservesParLabel: new Map([["l1", new Map([[ID_SOPHIA, { label_id: "l1", application_id: ID_SOPHIA, contenus_prets: 40, passages_restants: 120, comptes: 8, demande_jour: 30, reserve_jours: 4 }]])]]),
    reservesHistoriques: null,
  }),
}));
// Les blocs repris de la page Labels ont leurs propres tests.
vi.mock("@/features/moteur/labels/DetailLabel", () => ({ DetailLabel: () => <div data-testid="detail-label" /> }));
vi.mock("@/features/moteur/labels/ReferencesLabel", () => ({ ReferencesLabel: () => <div data-testid="references-label" /> }));
vi.mock("@/features/moteur/labels/AnglesDuLabel", () => ({ AnglesDuLabel: ({ nomApp }: { nomApp: string }) => <div data-testid="angles-du-label">{nomApp}</div> }));
vi.mock("@/features/moteur/multiapp/LabelApplications", () => ({ LabelApplications: () => <div data-testid="label-applications" /> }));

import { AdminLabelPage } from "./AdminLabelPage";

const slides = (n: number, appli: number) =>
  Array.from({ length: n }, (_, i) => ({ position: i + 1, url: `https://x/${i + 1}.jpg`, texte: i + 1 === appli ? "try the Sophia app" : `fact ${i + 1}`, appli: i + 1 === appli }));
const PAGE = versPageLabel({
  jours: [{ jour: "2026-12-01", posts: 4, vues: 52_000, mediane: 9000 }],
  langues: [
    { langue: "tr", posts: 2, vues: 40_000, mediane: 20_000, percees: 1, comptes: 1 },
    { langue: "en", posts: 2, vues: 12_000, mediane: 6000, percees: 0, comptes: 2 },
  ],
  forme: { recente: 11_450, n_recente: 140, avant: 4633, n_avant: 113 },
  exemples: [
    { id: "en1", langue: "en", vues: 9000, handle: "ana.facts", publie_url: "https://www.tiktok.com/@ana.facts/photo/1", application_id: ID_SOPHIA, slides: slides(5, 4) },
    { id: "tr1", langue: "tr", vues: 38_000, handle: "can", application_id: ID_SOPHIA, slides: slides(3, 3) },
  ],
});

function rendre(id = "l1") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[`/admin/labels/${id}`]}>
        <TooltipProvider>
          <Routes>
            <Route path="/admin/labels/:id" element={<AdminLabelPage />} />
          </Routes>
        </TooltipProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AdminLabelPage", () => {
  beforeEach(async () => {
    vi.clearAllMocks();
    await i18n.changeLanguage("en");
    api.listerLabels.mockResolvedValue([{ id: "l1", nom: "History", couleur: "#333", genre: "femme", created_at: "2026-01-01T00:00:00Z", manuel: false }]);
    api.lirePageLabel.mockResolvedValue(PAGE);
    api.listerLabels100Podz.mockResolvedValue([]);
    api.lireRemakesLabels.mockResolvedValue([]);
    api.lireStocksLabels.mockResolvedValue(versStocks([{ label_id: "l1", imports: 192, imports_frais: 58, imports_trop_vieux: 3, tests_restants: 367, langues: [
      { langue: "bg", comptes: 2, gagnants: 55, a_prendre: 55 },
      { langue: "fr", comptes: 1, gagnants: 55, a_prendre: 0 },
      { langue: "en", comptes: 7, gagnants: 55, a_prendre: 17 },
    ] }]));
  });

  it("le stock : les posts encore à tester (imports) et les récoltes restantes par langue, anglais et français d'abord", async () => {
    rendre();
    const aTester = await screen.findByTestId("stock-a-tester");
    expect(aTester.textContent).toContain("192");
    expect(aTester.textContent).toContain("192 imports, 58 under 10 days old");
    expect(aTester.textContent).toContain("367 test passes to place · 3 imports too old, no longer tested");
    expect(screen.getByTestId("stock-recoltes").textContent).toContain("72");
    expect(screen.getAllByTestId(/^recolte-/).map((l) => l.getAttribute("data-testid"))).toEqual(["recolte-en", "recolte-fr", "recolte-bg"]);
    expect(screen.getByTestId("recolte-en").textContent).toContain("English75517");
    expect(api.lireStocksLabels).toHaveBeenCalledWith("l1");
  });

  it("un label 100 % podz : ses remakes et ses full tests à la place des imports", async () => {
    api.listerLabels100Podz.mockResolvedValue([{ label_id: "l1", voie: 2 }]);
    api.lireStocksLabels.mockResolvedValue(versStocks([{ label_id: "l1", remakes: 30, full_tests: 12, tests_restants: 79, langues: [] }]));
    rendre();
    const aTester = await screen.findByTestId("stock-a-tester");
    await waitFor(() => expect(aTester.textContent).toContain("30 remakes · 12 full tests"));
    expect(aTester.textContent).toContain("42");
    expect(aTester.textContent).not.toContain("imports");
  });

  // 1017 (Adrien, 08/12, sur corpse_sophia_art) : « 770 à refaire, dont 128 récents ; à un par jour, environ 2 ans ».
  const CORPSE = {
    label_id: "l1",
    pod: "remakes_corpse",
    modeles: ["corpseprize", "anngela830"],
    restants: 770,
    recents: 128,
    paliers: [
      { seuil: 10000, restants: 508, recents: 102 },
      { seuil: 5000, restants: 226, recents: 18 },
      { seuil: 3000, restants: 36, recents: 8 },
    ],
    par_jour: 1,
    jours_restants: 770,
    etat: "remakes",
    familles_en_boite: 0,
    semaines_gagnants: 0,
    a_agir: false,
    a_agir_raison: null,
  };

  it("un label 100 % podz : ses remakes à faire, par palier, au rythme de son podz", async () => {
    api.listerLabels100Podz.mockResolvedValue([{ label_id: "l1", voie: 2 }]);
    api.lireStocksLabels.mockResolvedValue(versStocks([{ label_id: "l1", remakes: 2, tests_restants: 3, langues: [] }]));
    api.lireRemakesLabels.mockResolvedValue(versRemakesLabels([CORPSE]));
    rendre();
    const tuile = await screen.findByTestId("stock-remakes");
    await waitFor(() => expect(tuile.textContent).toContain("770"));
    expect(tuile.textContent).toContain("128 recent · 10 k+: 508 · 5–10 k: 226 · 3–5 k: 36");
    expect(within(tuile).getByTestId("remakes-rythme").textContent).toBe(
      "At the podz’s pace (1 a day over 7 days): about 2.1 years of remakes (770 days).",
    );
    expect(tuile.textContent).toContain("Winners to decline: 0 families");
    expect(within(tuile).queryByTestId("remakes-a-agir")).toBeNull();
  });

  it("un podz à agir : plus assez de remakes ni de gagnants, la phrase de l'OS en rouge", async () => {
    api.listerLabels100Podz.mockResolvedValue([{ label_id: "l1", voie: 2 }]);
    api.lireStocksLabels.mockResolvedValue(versStocks([{ label_id: "l1", remakes: 1, tests_restants: 2, langues: [] }]));
    const raison = "plus que 4 remakes à faire (environ 1,5 jour à son rythme) et aucune famille gagnante à décliner : il va passer en full test.";
    api.lireRemakesLabels.mockResolvedValue(
      versRemakesLabels([{ ...CORPSE, restants: 4, recents: 1, paliers: [{ seuil: 10000, restants: 4, recents: 1 }], par_jour: 2.7, jours_restants: 1.5, etat: "alerte", a_agir: true, a_agir_raison: raison }]),
    );
    rendre();
    const tuile = await screen.findByTestId("stock-remakes");
    await waitFor(() => expect(within(tuile).getByTestId("remakes-a-agir").textContent).toBe("action needed"));
    expect(within(tuile).getByTestId("remakes-a-agir-raison").textContent).toBe(raison);
    expect(within(tuile).getByTestId("remakes-rythme").textContent).toBe("At the podz’s pace (2.7 a day over 7 days): about 2 days of remakes (2 days).");
  });

  it("un label à imports : pas de tuile de remakes", async () => {
    api.lireRemakesLabels.mockResolvedValue(versRemakesLabels([CORPSE]));
    rendre();
    await screen.findByTestId("stock-a-tester");
    expect(screen.queryByTestId("stock-remakes")).toBeNull();
  });

  it("les chiffres du label : la forme à âge égal, les percées, le stock en jours", async () => {
    rendre();
    const chiffres = within(await screen.findByTestId("chiffres-label"));
    expect(chiffres.getByText("Rising")).toBeTruthy();
    expect(chiffres.getByText("11,450 views at 3 days, against 4,633 the week before")).toBeTruthy();
    const stock = screen.getByTestId("stock-sophia");
    expect(stock.textContent).toContain("4.0 d");
    expect(stock.textContent).toContain("40 contents ready · 120 passes left · 30 posts per day · 8 accounts");
    expect(screen.getByTestId("angles-sophia").textContent).toContain("Sophia");
  });

  it("les exemples s'ouvrent sur l'anglais, slide par slide, la slide de l'appli encadrée", async () => {
    rendre();
    const exemple = await screen.findByTestId("exemple-en1");
    expect(within(exemple).getAllByRole("listitem")).toHaveLength(5);
    const appli = exemple.querySelector("[data-appli]")!;
    expect(appli.textContent).toContain("try the Sophia app");
    expect(appli.textContent).toContain("Sophia slide");
    expect(exemple.textContent).toContain("Sophia on slide 4 of 5");
    expect(within(exemple).getByRole("link", { name: /View on TikTok/ }).getAttribute("href")).toBe("https://www.tiktok.com/@ana.facts/photo/1");
    expect(screen.queryByTestId("exemple-tr1")).toBeNull();
  });

  it("le français est proposé même sans post, et le dit ; une autre langue montre ses posts", async () => {
    rendre();
    await screen.findByTestId("exemple-en1");
    fireEvent.click(screen.getByRole("button", { name: /French/ }));
    expect(screen.getByTestId("exemples-vide").textContent).toBe("No post published in French in 90 days.");
    fireEvent.click(screen.getByRole("button", { name: /Turkish/ }));
    expect(screen.getByTestId("exemple-tr1")).toBeTruthy();
  });

  it("le tableau des langues : anglais d'abord, puis par vues", async () => {
    rendre();
    const lignes = (await screen.findAllByTestId(/^langue-/)).map((l) => l.getAttribute("data-testid"));
    expect(lignes).toEqual(["langue-en", "langue-tr"]);
  });

  it("un label inconnu le dit, avec le retour à la liste", async () => {
    rendre("inconnu");
    expect(await screen.findByText("This label does not exist, or no longer does.")).toBeTruthy();
    expect(screen.getByRole("link", { name: /Labels & apps/ }).getAttribute("href")).toBe("/admin/labels");
  });
});
