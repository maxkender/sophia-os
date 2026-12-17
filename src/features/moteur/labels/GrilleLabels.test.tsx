import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { LabelsApplications } from "@/features/moteur/multiapp/useLabelsApplications";
import { lireReglagesChoixLabel } from "@/features/moteur/repartition/scoreLabel";
import type { Label } from "@/features/moteur/types";
import i18n from "@/locales";

import { versCartes, versRemakesLabels, versStocks } from "./pageLabel";

const ID_SOPHIA = "00000000-0000-4000-8000-000000000001";
const ID_ARTURA = "00000000-0000-4000-8000-000000000005";

const api = vi.hoisted(() => ({
  lireGrilleLabels: vi.fn(),
  lireStocksLabels: vi.fn(),
  lireRemakesLabels: vi.fn(),
  listerAnglesPlacement: vi.fn(),
  listerLabels100Podz: vi.fn(),
  listerPodzDesLabels: vi.fn(),
  lireReglagesRepartition: vi.fn(),
}));
vi.mock("./pageLabel", async (orig) => ({
  ...(await orig<typeof import("./pageLabel")>()),
  lireGrilleLabels: () => api.lireGrilleLabels(),
  lireStocksLabels: () => api.lireStocksLabels(),
  lireRemakesLabels: () => api.lireRemakesLabels(),
}));
vi.mock("@/features/moteur/apiAngles", async (orig) => ({
  ...(await orig<typeof import("@/features/moteur/apiAngles")>()),
  listerAnglesPlacement: () => api.listerAnglesPlacement(),
  listerLabels100Podz: () => api.listerLabels100Podz(),
  listerPodzDesLabels: () => api.listerPodzDesLabels(),
}));
vi.mock("@/features/moteur/repartition/apiRepartition", async (orig) => ({
  ...(await orig<typeof import("@/features/moteur/repartition/apiRepartition")>()),
  lireReglagesRepartition: () => api.lireReglagesRepartition(),
}));

import { GrilleLabels } from "./GrilleLabels";

const label = (id: string, nom: string): Label =>
  ({ id, nom, slug: nom, couleur: "#333", created_at: "2026-01-01T00:00:00Z", application_id: ID_SOPHIA, manuel: false, genre: "femme" });
const LABELS = [label("l1", "history"), label("l2", "art_analyse"), label("l3", "orphelin")];
const reserve = (label_id: string, application_id: string, reserve_jours: number) =>
  ({ label_id, nom: label_id, slug: label_id, application_id, application_slug: "", contenus_prets: 1, passages_restants: 1, comptes: 1, demande_jour: 1, reserve_jours });
const MULTI = {
  liens: [
    { label_id: "l1", application_id: ID_SOPHIA },
    { label_id: "l2", application_id: ID_ARTURA },
  ],
  multiDispo: true,
  schemaAbsent: false,
  erreurLiens: null,
  reservesParLabel: new Map([
    ["l1", new Map([[ID_SOPHIA, reserve("l1", ID_SOPHIA, 21)]])],
    ["l2", new Map([[ID_ARTURA, reserve("l2", ID_ARTURA, 2.5)]])],
  ]),
  reservesHistoriques: null,
} as unknown as LabelsApplications;
const APPS = [
  { id: ID_SOPHIA, slug: "sophia", nom: "Sophia", actif: true },
  { id: ID_ARTURA, slug: "artura", nom: "Artura", actif: true },
];

function rendre() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <GrilleLabels labels={LABELS} multi={MULTI} applications={APPS} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}
const ordre = () => screen.getAllByTestId(/^carte-label-/).map((c) => c.getAttribute("data-testid")!.replace("carte-label-", ""));

describe("GrilleLabels", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
    api.listerLabels100Podz.mockResolvedValue([]);
    api.listerPodzDesLabels.mockResolvedValue([]);
    api.lireRemakesLabels.mockResolvedValue([]);
    api.lireReglagesRepartition.mockResolvedValue(lireReglagesChoixLabel({}));
    api.listerAnglesPlacement.mockResolvedValue([{ id: "a1", label_id: "l1", application_id: ID_SOPHIA, texte: "x", statut: "actif", created_at: "", updated_at: "" }]);
    api.lireStocksLabels.mockResolvedValue(versStocks([
      { label_id: "l1", imports: 192, imports_frais: 58, langues: [{ langue: "en", comptes: 7, gagnants: 55, a_prendre: 17 }, { langue: "fr", comptes: 1, gagnants: 55, a_prendre: 51 }] },
      { label_id: "l2", remakes: 3, full_tests: 1, langues: [{ langue: "en", comptes: 1, gagnants: 4, a_prendre: 0 }] },
      { label_id: "l3" },
    ]));
    api.lireGrilleLabels.mockResolvedValue(versCartes([
      { label_id: "l1", posts: 372, vues: 16_660_398, mediane: 6448, comptes: 35, forme_recente: 11_450, forme_n_recente: 140, forme_avant: 4633, forme_n_avant: 113, couverture: "https://x/h.jpg", couverture_langue: "en" },
      { label_id: "l2", posts: 40, vues: 90_000, mediane: 8000, comptes: 4, forme_recente: 500, forme_n_recente: 12, forme_avant: 1000, forme_n_avant: 12, couverture: "https://x/a.jpg", couverture_langue: "fr" },
    ]));
  });

  it("une carte par label : vues, forme, stock par application, et elle ouvre la page du label", async () => {
    rendre();
    const carte = screen.getByTestId("carte-label-history");
    await waitFor(() => expect(carte.textContent).toContain("Rising"));
    expect(carte.getAttribute("href")).toBe("/admin/labels/l1");
    expect(carte.textContent).toContain("372 posts · 35 accounts");
    expect(carte.textContent).toContain("21.0 d");
    // 08/12 : ce que compte le stock, au survol (Sophia : les posts forts seulement).
    expect(screen.getByTestId("stock-history-sophia").getAttribute("title")).toBe(
      "Sophia: 1 strong posts (BLEO value of at least 3) for 1 posts a day, i.e. 21.0 d. Weaker harvests and remakes to do don’t count.",
    );
    expect(screen.getByTestId("stock-art_analyse-artura").getAttribute("title")).toBe("Artura: 1 passages left for 1 posts a day, i.e. 2.5 d.");
    // Le stock : les récoltes restantes (toutes langues) et les posts encore à tester.
    await waitFor(() => expect(screen.getByTestId("stock-carte-history").textContent).toBe("68harvests left192posts to test"));
    expect(screen.getByTestId("stock-carte-art_analyse").textContent).toBe("0harvests left4posts to test");
    expect(carte.querySelector("img[src='https://x/h.jpg']")).toBeTruthy();
    const art = screen.getByTestId("carte-label-art_analyse");
    expect(art.textContent).toContain("Falling");
    expect(art.textContent).toContain("2.5 d");
    // art_analyse sert Artura sans angle actif ; history a le sien.
    await waitFor(() => expect(art.textContent).toContain("angles missing"));
    expect(carte.textContent).not.toContain("angles missing");
    expect(screen.getByTestId("carte-label-orphelin").textContent).toContain("No post in 30 days");
    expect(screen.getByTestId("carte-label-orphelin").textContent).toContain("Nothing in the library");
    // Une couverture venue d'un post n'a pas de badge.
    expect(screen.queryByTestId("couverture-bibliotheque-history")).toBeNull();
  });

  it("un label sans post sur 30 jours ni compte actif est grisé « inactive » et passe en fin de grille", async () => {
    api.lireGrilleLabels.mockResolvedValue(versCartes([
      { label_id: "l1", posts: 0, vues: 0, comptes: 0 },
      { label_id: "l2", posts: 40, vues: 90_000, mediane: 8000, comptes: 4 },
      { label_id: "l3", posts: 0, vues: 0, comptes: 1 },
    ]));
    rendre();
    await waitFor(() => expect(screen.getByTestId("inactif-history").textContent).toBe("inactive"));
    expect(screen.getByTestId("carte-label-history").hasAttribute("data-inactif")).toBe(true);
    expect(screen.getByTestId("inactif-history").getAttribute("title")).toBe(
      "Inactive label: no post in 30 days and no active account. It isn’t deleted; it goes to the end of the grid.",
    );
    // orphelin a encore un compte actif : il n'est pas inactif.
    expect(screen.queryByTestId("inactif-orphelin")).toBeNull();
    expect(ordre()).toEqual(["art_analyse", "orphelin", "history"]);
    // Trié par nom, l'ordre alphabétique reste.
    fireEvent.click(screen.getByRole("button", { name: "Name" }));
    expect(ordre()).toEqual(["art_analyse", "history", "orphelin"]);
  });

  it("10/12 : un label 100 % podz dont le podz est arrêté est « paused », grisé, en fin de grille, et a son filtre", async () => {
    api.listerLabels100Podz.mockResolvedValue([{ label_id: "l1", voie: 2 }, { label_id: "l2", voie: 2 }]);
    api.listerPodzDesLabels.mockResolvedValue([
      { label_id: "l1", nom: "Originaux @bdnf.milly (Sophia)", actif: false },
      { label_id: "l2", nom: "Remakes art", actif: true },
    ]);
    // history n'a plus ni post ni compte : il serait « inactive », mais la pause le dit déjà.
    api.lireGrilleLabels.mockResolvedValue(versCartes([
      { label_id: "l1", posts: 0, vues: 0, comptes: 0 },
      { label_id: "l2", posts: 40, vues: 90_000, mediane: 8000, comptes: 4 },
    ]));
    rendre();
    const badge = await screen.findByTestId("en-pause-history");
    expect(badge.textContent).toBe("paused");
    expect(badge.getAttribute("title")).toBe(
      "Paused label: its podz is stopped (Originaux @bdnf.milly (Sophia)) and no longer delivers content. What it already delivered stays in the database.",
    );
    expect(screen.getByTestId("carte-label-history").hasAttribute("data-en-pause")).toBe(true);
    expect(screen.queryByTestId("inactif-history")).toBeNull();
    // art_analyse a un podz actif : pas en pause.
    expect(screen.queryByTestId("en-pause-art_analyse")).toBeNull();
    expect(screen.getByTestId("carte-label-art_analyse").hasAttribute("data-en-pause")).toBe(false);
    expect(ordre()).toEqual(["art_analyse", "orphelin", "history"]);
    fireEvent.click(screen.getByRole("button", { name: "Paused (1)" }));
    expect(ordre()).toEqual(["history"]);
  });

  it("17/12 : un label fermé dans les réglages pour toutes ses applications est « closed », grisé, en fin de grille, et a son filtre", async () => {
    // history (Sophia) est fermé pour Sophia et poste encore (comme alpha_male_yellow le soir de sa fermeture) ;
    // art_analyse est fermé pour une autre application que la sienne : il reste ouvert.
    api.lireReglagesRepartition.mockResolvedValue(
      lireReglagesChoixLabel({ labels_fermes_app: [`${ID_SOPHIA}:l1`, `${ID_SOPHIA}:l2`] }),
    );
    // history est aussi un 100 % podz arrêté : la fermeture l'emporte sur la pause.
    api.listerLabels100Podz.mockResolvedValue([{ label_id: "l1", voie: 2 }]);
    api.listerPodzDesLabels.mockResolvedValue([{ label_id: "l1", nom: "Originaux history", actif: false }]);
    rendre();
    const badge = await screen.findByTestId("ferme-history");
    expect(badge.textContent).toBe("closed");
    expect(badge.getAttribute("title")).toBe(
      "Label closed in the settings: no account gets it anymore, and the night removes it from accounts that still carry it. Its content stays in the database.",
    );
    const carte = screen.getByTestId("carte-label-history");
    expect(carte.hasAttribute("data-ferme")).toBe(true);
    expect(carte.className).toContain("grayscale");
    expect(screen.queryByTestId("en-pause-history")).toBeNull();
    expect(carte.hasAttribute("data-en-pause")).toBe(false);
    expect(screen.queryByTestId("ferme-art_analyse")).toBeNull();
    expect(screen.getByTestId("carte-label-art_analyse").className).not.toContain("grayscale");
    // history a le plus de vues, mais un label fermé passe en fin de grille.
    expect(ordre()).toEqual(["art_analyse", "orphelin", "history"]);
    // La pause ne compte plus un label fermé : pas de filtre « Paused ».
    expect(screen.queryByRole("button", { name: /^Paused/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Closed (1)" }));
    expect(ordre()).toEqual(["history"]);
  });

  it("17/12 : un label fermé par la nuit dit « closed » avec l'aide de la nuit ; sans réglages lus, rien n'est fermé", async () => {
    api.lireReglagesRepartition.mockResolvedValue(
      lireReglagesChoixLabel({ fermes_auto: { [`${ID_ARTURA}:l2`]: { depuis: "2026-10-16", perf: 0.4, posts: 300 } } }),
    );
    rendre();
    const badge = await screen.findByTestId("ferme-art_analyse");
    expect(badge.getAttribute("title")).toBe("Label closed by the night on its numbers: no account gets it anymore. Its content stays in the database.");
    expect(screen.queryByTestId("ferme-history")).toBeNull();
  });

  it("17/12 : les réglages illisibles ne ferment rien", async () => {
    api.lireReglagesRepartition.mockRejectedValue(new Error("refusé"));
    rendre();
    await waitFor(() => expect(ordre()).toEqual(["history", "art_analyse", "orphelin"]));
    expect(screen.queryByTestId(/^ferme-/)).toBeNull();
    expect(screen.queryByRole("button", { name: /^Closed/ })).toBeNull();
  });

  it("1021 : sans post en 30 jours, la carte montre une image de la bibliothèque, avec un badge", async () => {
    api.lireGrilleLabels.mockResolvedValue(versCartes([
      { label_id: "l1", posts: 0, vues: 0, couverture: "https://x/bib.jpg", couverture_source: "bibliotheque" },
      { label_id: "l2", posts: 0, vues: 0, couverture: "https://x/banque.jpg", couverture_source: "banque" },
    ]));
    rendre();
    await waitFor(() => expect(screen.getByTestId("couverture-bibliotheque-history").textContent).toBe("library"));
    expect(screen.getByTestId("carte-label-history").querySelector("img[src='https://x/bib.jpg']")).toBeTruthy();
    expect(screen.getByTestId("couverture-bibliotheque-history").getAttribute("title")).toBe(
      "No post in 30 days: image taken from the label’s library.",
    );
    expect(screen.getByTestId("couverture-bibliotheque-art_analyse").textContent).toBe("image bank");
    expect(screen.queryByTestId("couverture-bibliotheque-orphelin")).toBeNull();
  });

  it("1017 : un label 100 % podz montre ses remakes à faire ; « à agir » surligné, avec sa phrase ; « Few remakes » les remonte", async () => {
    api.listerLabels100Podz.mockResolvedValue([{ label_id: "l2", voie: 2 }]);
    api.lireRemakesLabels.mockResolvedValue(versRemakesLabels([
      { label_id: "l1", pod: "originaux_history", originaux: true, restants: 50, etat: "remakes", a_agir: false },
      { label_id: "l2", pod: "remakes_art", restants: 4, etat: "alerte", a_agir: true, a_agir_raison: "plus que 4 remakes à faire" },
    ]));
    rendre();
    await waitFor(() => expect(screen.getByTestId("stock-carte-art_analyse").textContent).toBe("0harvests left4posts to test4remakes to do"));
    // history a un podz mais n'est pas 100 % podz : pas de colonne de remakes, pas de badge.
    expect(screen.getByTestId("stock-carte-history").textContent).toBe("68harvests left192posts to test");
    expect(screen.getByTestId("a-agir-art_analyse").textContent).toBe("action needed");
    expect(screen.getByTestId("a-agir-art_analyse").getAttribute("title")).toBe("plus que 4 remakes à faire");
    // La carte est surlignée et la phrase de l'OS se lit sur la carte, pas seulement au survol.
    expect(screen.getByTestId("carte-label-art_analyse").hasAttribute("data-a-agir")).toBe(true);
    expect(screen.getByTestId("a-agir-raison-art_analyse").textContent).toBe("plus que 4 remakes à faire");
    expect(screen.queryByTestId("a-agir-history")).toBeNull();
    expect(screen.getByTestId("carte-label-history").hasAttribute("data-a-agir")).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: "Few remakes" }));
    expect(ordre()).toEqual(["art_analyse", "history", "orphelin"]);
  });

  it("tri par vues d'abord ; « Low stock » remonte le stock le plus bas ; le filtre garde une application", async () => {
    rendre();
    await waitFor(() => expect(ordre()).toEqual(["history", "art_analyse", "orphelin"]));
    fireEvent.click(screen.getByRole("button", { name: "Low stock" }));
    expect(ordre()).toEqual(["art_analyse", "history", "orphelin"]);
    fireEvent.click(screen.getByRole("button", { name: "Few to test" }));
    await waitFor(() => expect(ordre()).toEqual(["orphelin", "art_analyse", "history"]));
    fireEvent.click(screen.getByRole("button", { name: /Artura/ }));
    expect(ordre()).toEqual(["art_analyse"]);
    fireEvent.click(screen.getByRole("button", { name: "No app" }));
    expect(ordre()).toEqual(["orphelin"]);
  });
});
