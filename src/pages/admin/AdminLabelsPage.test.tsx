import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { lireReglagesChoixLabel } from "@/features/moteur/repartition/scoreLabel";
import i18n from "@/locales";
import { TooltipProvider } from "@/components/ui/tooltip";

const ID_SOPHIA = "00000000-0000-4000-8000-000000000001";
const ID_UNSWIPE = "00000000-0000-4000-8000-000000000003";

const api = vi.hoisted(() => ({
  listerLabels: vi.fn(),
  majLabel: vi.fn(),
  creerLabel: vi.fn(),
  supprimerLabel: vi.fn(),
  definirApplicationsLabel: vi.fn(),
}));

vi.mock("@/features/moteur/api", () => ({
  listerLabels: () => api.listerLabels(),
  majLabel: (id: string, patch: unknown) => api.majLabel(id, patch),
  creerLabel: (nom: string, couleur: string, opts: unknown) => api.creerLabel(nom, couleur, opts),
  supprimerLabel: (id: string) => api.supprimerLabel(id),
}));
const bible = vi.hoisted(() => ({ lireSources: vi.fn(), lireCartes: vi.fn() }));
vi.mock("@/features/bible/sources", async (orig) => ({
  ...(await orig<typeof import("@/features/bible/sources")>()),
  lireSources: () => bible.lireSources(),
}));
vi.mock("@/features/bible/moodboard", async (orig) => ({
  ...(await orig<typeof import("@/features/bible/moodboard")>()),
  lireCartes: () => bible.lireCartes(),
}));
const podzApercu = vi.hoisted(() => ({ lireApercuPodz: vi.fn() }));
vi.mock("@/features/moteur/labels/apercuPodz", async (orig) => ({
  ...(await orig<typeof import("@/features/moteur/labels/apercuPodz")>()),
  lireApercuPodz: (id: string) => podzApercu.lireApercuPodz(id),
}));
const angles = vi.hoisted(() => ({ listerAnglesPlacement: vi.fn(), listerLabelsSlidesFinies: vi.fn(), listerLabels100Podz: vi.fn(), listerPodzDesLabels: vi.fn() }));
vi.mock("@/features/moteur/apiAngles", async (orig) => ({
  ...(await orig<typeof import("@/features/moteur/apiAngles")>()),
  listerAnglesPlacement: () => angles.listerAnglesPlacement(),
  listerLabelsSlidesFinies: () => angles.listerLabelsSlidesFinies(),
  listerLabels100Podz: () => angles.listerLabels100Podz(),
  listerPodzDesLabels: () => angles.listerPodzDesLabels(),
}));
vi.mock("@/features/moteur/apiMultiApp", () => ({
  definirApplicationsLabel: (id: string, apps: string[]) => api.definirApplicationsLabel(id, apps),
  definirSeuilPertinenceLabel: vi.fn(),
}));
vi.mock("@/features/moteur/ApplicationContext", () => ({
  useApplication: () => ({
    applicationId: ID_SOPHIA,
    application: { id: ID_SOPHIA, slug: "sophia", nom: "Sophia" },
    slug: "sophia",
    applications: [
      { id: ID_SOPHIA, slug: "sophia", nom: "Sophia", actif: true },
      { id: ID_UNSWIPE, slug: "unswipe", nom: "Unswipe", actif: true },
    ],
  }),
}));
const reserve = (label_id: string, reserve_jours: number | null) => ({
  label_id,
  nom: label_id,
  slug: label_id,
  application_id: ID_SOPHIA,
  application_slug: "sophia",
  contenus_prets: 10,
  passages_restants: 10,
  comptes: 2,
  demande_jour: 2,
  reserve_jours,
});
vi.mock("@/features/moteur/multiapp/useLabelsApplications", () => ({
  useLabelsApplications: () => ({
    multiDispo: true,
    schemaAbsent: false,
    erreurLiens: null,
    reservesHistoriques: null,
    liens: [
      { label_id: "l1", application_id: ID_SOPHIA, pertinence_min: 50 },
      { label_id: "l1", application_id: ID_UNSWIPE, pertinence_min: 60 },
      { label_id: "l2", application_id: ID_SOPHIA, pertinence_min: 50 },
    ],
    reservesParLabel: new Map([
      ["l1", new Map([[ID_SOPHIA, reserve("l1", 2)]])],
      ["l2", new Map([[ID_SOPHIA, reserve("l2", 18)]])],
    ]),
  }),
}));
const reglages = vi.hoisted(() => ({ lireReglagesRepartition: vi.fn() }));
vi.mock("@/features/moteur/repartition/apiRepartition", async (orig) => ({
  ...(await orig<typeof import("@/features/moteur/repartition/apiRepartition")>()),
  lireReglagesRepartition: () => reglages.lireReglagesRepartition(),
}));
const remakes = vi.hoisted(() => ({ lireRemakesLabels: vi.fn() }));
vi.mock("@/features/moteur/labels/pageLabel", async (orig) => ({
  ...(await orig<typeof import("@/features/moteur/labels/pageLabel")>()),
  lireRemakesLabels: () => remakes.lireRemakesLabels(),
}));
// Ces deux cartes ont leurs propres tests.
vi.mock("@/features/moteur/multiapp/ApplicationsCard", () => ({ ApplicationsCard: () => null }));
vi.mock("@/features/moteur/multiapp/ReplisCard", () => ({ ReplisCard: () => null }));

import { AdminLabelsPage } from "./AdminLabelsPage";

const LABELS = [
  { id: "l1", nom: "RH", couleur: "#8b5cf6", genre: "femme", style_theme: "Ton direct", prompt_creation: null, exemples_feed: [] },
  { id: "l2", nom: "white_bg", couleur: "#64748b", genre: "femme", style_theme: null, prompt_creation: null, exemples_feed: [] },
];

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={["/admin/labels?vue=tableau"]}>
        <TooltipProvider>
          <AdminLabelsPage />
        </TooltipProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const groupe = (slug: string) => within(screen.getByTestId(`groupe-labels-${slug}`));
/** La ligne d'un label dans le groupe d'une application (un label partagé est dans ses deux groupes). */
const ligne = (nom: string, slug = "sophia") => groupe(slug).getByText(nom).closest("tr") as HTMLElement;

describe("AdminLabelsPage", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
    angles.listerAnglesPlacement.mockResolvedValue([]);
    angles.listerLabelsSlidesFinies.mockResolvedValue([]);
    angles.listerLabels100Podz.mockResolvedValue([]);
    angles.listerPodzDesLabels.mockResolvedValue([]);
    podzApercu.lireApercuPodz.mockReset();
    podzApercu.lireApercuPodz.mockResolvedValue({ podz: [], contenus: [] });
    bible.lireSources.mockResolvedValue({ sources: [], file: null, semaine: null, regles: null, labels: [] });
    bible.lireCartes.mockResolvedValue([]);
    remakes.lireRemakesLabels.mockReset();
    remakes.lireRemakesLabels.mockResolvedValue([]);
    reglages.lireReglagesRepartition.mockReset();
    reglages.lireReglagesRepartition.mockResolvedValue(lireReglagesChoixLabel({}));
    Object.values(api).forEach((f) => f.mockReset());
    api.listerLabels.mockResolvedValue(LABELS);
    api.majLabel.mockResolvedValue(undefined);
    api.creerLabel.mockResolvedValue({ id: "l3", nom: "neuf" });
    api.definirApplicationsLabel.mockResolvedValue(undefined);
  });

  it("range les labels par application : un label partagé est dans ses deux groupes, avec le stock de chacune", async () => {
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    expect(groupe("sophia").getByText(/culture générale · 2 labels/)).toBeInTheDocument();
    expect(groupe("sophia").getByText("RH")).toBeInTheDocument();
    expect(groupe("sophia").getByText("white_bg")).toBeInTheDocument();
    // Unswipe : RH seulement (white_bg ne la sert pas).
    expect(groupe("unswipe").getByText("RH")).toBeInTheDocument();
    expect(groupe("unswipe").queryByText("white_bg")).not.toBeInTheDocument();
    // Les logos des applis servies, sur chaque ligne.
    expect(within(ligne("RH")).getByRole("img", { name: "Unswipe" })).toBeInTheDocument();
    expect(within(ligne("white_bg")).queryByRole("img", { name: "Unswipe" })).not.toBeInTheDocument();
    // Sous 7 jours, en rouge, comme sur la page Allocation.
    expect(within(ligne("RH")).getByText("2,0")).toHaveClass("text-destructive");
    expect(within(ligne("white_bg")).getByText("18,0")).not.toHaveClass("text-destructive");
    // Aucun label sans application ici : pas de groupe « Sans application ».
    expect(screen.queryByTestId("groupe-labels-sans")).not.toBeInTheDocument();
  });

  it("08/12 : les labels à agir en tête de page, et leur ligne surlignée avec le badge et la phrase de l'OS", async () => {
    const { versRemakesLabels } = await import("@/features/moteur/labels/pageLabel");
    const raison = "plus que 4 remakes à faire (environ 1,5 jour à son rythme) et aucune famille gagnante à décliner : il va passer en full test.";
    remakes.lireRemakesLabels.mockResolvedValue(
      versRemakesLabels([
        { label_id: "l2", pod: "page_blanche", restants: 4, jours_restants: 1.5, etat: "alerte", a_agir: true, a_agir_raison: raison },
        { label_id: "l1", pod: "originaux_rh", restants: 300, etat: "remakes", a_agir: false },
      ]),
    );
    renderPage();
    const bandeau = await screen.findByTestId("labels-a-agir");
    expect(within(bandeau).getByRole("heading", { name: "1 label à agir" })).toBeInTheDocument();
    expect(within(bandeau).getByTestId("a-agir-ligne-white_bg")).toHaveTextContent("4 remakes à faire · ≈ 1,5 j à son rythme · aucun gagnant");
    expect(within(bandeau).queryByText("RH")).not.toBeInTheDocument();
    // Le bandeau est au-dessus de la carte des labels.
    const groupeSophia = await screen.findByTestId("groupe-labels-sophia");
    expect(bandeau.compareDocumentPosition(groupeSophia) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    await waitFor(() => expect(ligne("white_bg").hasAttribute("data-a-agir")).toBe(true));
    expect(within(ligne("white_bg")).getByText("à agir")).toHaveAttribute("title", raison);
    expect(ligne("RH").hasAttribute("data-a-agir")).toBe(false);
  });

  it("une ligne se déplie sur les angles du label pour l'application de son groupe (plus de style d'écriture)", async () => {
    angles.listerAnglesPlacement.mockResolvedValue([
      { id: "a1", label_id: "l1", application_id: ID_SOPHIA, texte: "Le temps récupéré", statut: "actif", created_at: "2026-11-01T00:00:00Z" },
      { id: "a2", label_id: "l1", application_id: ID_UNSWIPE, texte: "Angle Unswipe", statut: "actif", created_at: "2026-11-01T00:00:00Z" },
      { id: "a3", label_id: "l2", application_id: ID_SOPHIA, texte: "Angle white_bg", statut: "actif", created_at: "2026-11-01T00:00:00Z" },
    ]);
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    fireEvent.click(groupe("sophia").getByText("RH"));
    const carte = await screen.findByTestId("carte-angles");
    expect(await within(carte).findByText(/Le temps récupéré/)).toBeInTheDocument();
    expect(screen.queryByText(/Angle Unswipe/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Angle white_bg/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Thème / style")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Enregistrer le style" })).not.toBeInTheDocument();
  });

  it("30/11 : « new » sur un label de moins de 7 jours ; « angles missing » sans angle actif pour l'appli du groupe", async () => {
    const ilYA = (jours: number) => new Date(Date.now() - jours * 86_400_000).toISOString();
    api.listerLabels.mockResolvedValue([
      { ...LABELS[0], created_at: ilYA(6) },
      { ...LABELS[1], created_at: ilYA(40) },
    ]);
    // RH : un angle actif pour Sophia, un angle seulement en test pour Unswipe. white_bg : aucun angle.
    angles.listerAnglesPlacement.mockResolvedValue([
      { id: "a1", label_id: "l1", application_id: ID_SOPHIA, texte: "Le temps récupéré", statut: "actif", created_at: "2026-11-01T00:00:00Z" },
      { id: "a2", label_id: "l1", application_id: ID_UNSWIPE, texte: "À l'essai", statut: "test", created_at: "2026-11-01T00:00:00Z" },
    ]);
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    expect(within(ligne("RH")).getByText("new")).toBeInTheDocument();
    expect(within(ligne("white_bg")).queryByText("new")).toBeNull();
    expect(await within(ligne("white_bg")).findByText("angles missing")).toBeInTheDocument();
    expect(within(ligne("RH")).queryByText("angles missing")).toBeNull();
    // Un angle en test ne suffit pas : le moteur ne lit que l'actif.
    expect(within(ligne("RH", "unswipe")).getByText("angles missing")).toBeInTheDocument();
  });

  it("30/11 : « angles missing » aussi sur un label de podz à slides finies, tant qu'il n'a aucun angle", async () => {
    angles.listerLabels100Podz.mockResolvedValue([{ label_id: "l2", voie: 2 }]);
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    expect(await within(ligne("RH")).findByText("angles missing")).toBeInTheDocument();
    const badge = await within(ligne("white_bg")).findByText("angles missing");
    expect(badge).toHaveAttribute("title", "Ce label de podz n’a aucun angle. Déplie la ligne pour en ajouter un et l’activer : le podz le lira.");
  });

  it("02/12 : label de podz à slides finies, un angle en test est « en test, pas lu », un angle actif est « lu par le podz »", async () => {
    angles.listerLabels100Podz.mockResolvedValue([{ label_id: "l2", voie: 2 }]);
    angles.listerAnglesPlacement.mockResolvedValue([
      { id: "a9", label_id: "l2", application_id: ID_SOPHIA, texte: "La carte promet 5 minutes par jour", statut: "test", created_at: "2026-11-30T00:00:00Z" },
    ]);
    const { unmount } = renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    expect(await within(ligne("white_bg")).findByText("angle en test, pas lu")).toBeInTheDocument();
    expect(within(ligne("white_bg")).queryByText("angle lu par le podz")).toBeNull();
    expect(within(ligne("white_bg")).queryByText("angles missing")).toBeNull();
    unmount();
    angles.listerAnglesPlacement.mockResolvedValue([
      { id: "a9", label_id: "l2", application_id: ID_SOPHIA, texte: "La carte promet 5 minutes par jour", statut: "actif", created_at: "2026-11-30T00:00:00Z" },
    ]);
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    expect(await within(ligne("white_bg")).findByText("angle lu par le podz")).toBeInTheDocument();
    expect(within(ligne("white_bg")).queryByText("angle en test, pas lu")).toBeNull();
  });

  it("« 100 % podz » sur un label dont tout le stock vient d'un podz, qu'il livre des slides finies ou du texte", async () => {
    angles.listerLabels100Podz.mockResolvedValue([{ label_id: "l2", voie: 1 }]);
    angles.listerAnglesPlacement.mockResolvedValue([
      { id: "a1", label_id: "l1", application_id: ID_SOPHIA, texte: "Le temps récupéré", statut: "actif", created_at: "2026-11-01T00:00:00Z" },
    ]);
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    expect(await within(ligne("white_bg")).findByText("100 % podz")).toBeInTheDocument();
    expect(within(ligne("RH")).queryByText("100 % podz")).toBeNull();
    // Voie 1 : l'OS place l'appli lui-même, donc l'angle est attendu comme sur un label d'import.
    expect(within(ligne("white_bg")).getByText("angles missing")).toBeInTheDocument();
  });

  it("02/12 : sur un label de podz à slides finies, un angle s'active comme ailleurs (le podz lit l'actif)", async () => {
    angles.listerLabels100Podz.mockResolvedValue([{ label_id: "l2", voie: 2 }]);
    angles.listerAnglesPlacement.mockResolvedValue([
      { id: "a9", label_id: "l2", application_id: ID_SOPHIA, texte: "La carte promet 5 minutes par jour", statut: "test", created_at: "2026-11-30T00:00:00Z" },
    ]);
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    expect(await within(ligne("white_bg")).findByText("angle en test, pas lu")).toBeInTheDocument();
    fireEvent.click(ligne("white_bg"));
    const carte = await screen.findByTestId("carte-angles");
    expect(within(carte).queryByTestId("angles-a-blanc")).toBeNull();
    expect(within(carte).getByRole("button", { name: "Activer" })).toBeInTheDocument();
    expect(within(carte).getByRole("button", { name: "Ajouter actif" })).toBeInTheDocument();
    expect(within(carte).getByRole("button", { name: "Ajouter en test" })).toBeInTheDocument();
  });

  it("une ligne dépliée montre la DA du label en petit et ses comptes de référence", async () => {
    const src = (o: Record<string, unknown>) => ({
      id: "s1", handle: "une.source", langue: "fr", actif: true, labels: [{ id: "l1", nom: "RH" }], slides: [], importes: 10, valides: 5,
      perf: { posts: 10, r: 1, vuesMediane: 1000, rVsLabel: 1, labelNom: "RH" }, essaiMax: null, essaiVerdict: null, dernierImport: null,
      neuve: null, attente: null, sequence: null, restant: 0, semaine: null, etape: "weekly", ...o,
    });
    bible.lireSources.mockResolvedValue({
      sources: [
        src({ id: "s1", handle: "careers.emma", perf: { vuesMediane: 9000 }, slides: [{ url: "https://img.test/a.jpg", post: "https://www.tiktok.com/@careers.emma/photo/1" }] }),
        src({ id: "s2", handle: "vieux.compte", actif: false, etape: "arretees" }),
        src({ id: "s3", handle: "autre.label", labels: [{ id: "l2", nom: "white_bg" }] }),
      ],
      file: null, semaine: null, regles: null, labels: [],
    });
    bible.lireCartes.mockResolvedValue([{ id: "k1", label_id: "l1", description_da: "Fond crème, texte noir, conseils chiffrés" }]);
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    fireEvent.click(groupe("sophia").getByText("RH"));
    const refs = await screen.findByTestId("references-label");
    expect(within(refs).getByText("Fond crème, texte noir, conseils chiffrés")).toBeInTheDocument();
    expect(within(refs).getByRole("img", { name: "Slide de @careers.emma" })).toHaveAttribute("src", "https://img.test/a.jpg");
    expect(within(refs).getByText("2 comptes de référence")).toBeInTheDocument();
    expect(within(refs).getAllByRole("link").map((a) => a.textContent)).toEqual(["", "@careers.emmaMise à jour hebdo", "@vieux.compteArrêtées"]);
    expect(within(refs).queryByText(/autre\.label/)).not.toBeInTheDocument();
  });

  it("08/12 : un label avec des sources montre aussi les comptes modèles de ses podz, qu'on peut y ajouter (10/12)", async () => {
    const src = (o: Record<string, unknown>) => ({
      id: "s1", handle: "une.source", langue: "fr", actif: true, labels: [{ id: "l1", nom: "RH" }], slides: [], importes: 10, valides: 5,
      perf: { posts: 10, r: 1, vuesMediane: 1000, rVsLabel: 1, labelNom: "RH" }, essaiMax: null, essaiVerdict: null, dernierImport: null,
      neuve: null, attente: null, sequence: null, restant: 0, semaine: null, etape: "weekly", ...o,
    });
    bible.lireSources.mockResolvedValue({
      sources: [
        src({ id: "s1", handle: "careers.emma", perf: { vuesMediane: 9000 } }),
        src({ id: "s2", handle: "vieux.compte", actif: false, etape: "arretees" }),
      ],
      file: null, semaine: null, regles: null, labels: [],
    });
    // Deux podz sur le label : un modèle en commun (casse différente) compte une fois ; un compte à la fois source et
    // modèle n'apparaît qu'en modèle.
    podzApercu.lireApercuPodz.mockImplementation(async (id: string) =>
      id === "l1"
        ? {
            podz: [
              { slug: "originaux_rh", nom: "Originaux RH", actif: true, modeles: ["careerswemma", "Careers.Emma"] },
              { slug: "rh_bis", nom: "RH bis", actif: false, modeles: ["CAREERSWEMMA"] },
            ],
            contenus: [],
          }
        : { podz: [], contenus: [] });
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    fireEvent.click(groupe("sophia").getByText("RH"));
    const refs = await screen.findByTestId("references-label");
    // 10/12 (#2997) : le label a un podz : ses comptes modèles passent par le formulaire d'ajout (un bloc par podz),
    // et les pastilles ne gardent que les sources qui ne sont pas des comptes modèles, avec leur étape.
    const modeles = await within(refs).findByTestId("modeles-podz-label");
    expect(podzApercu.lireApercuPodz).toHaveBeenCalledWith("l1");
    expect(within(refs).getByText("2 comptes de référence · 2 comptes modèles de podz")).toBeInTheDocument();
    expect([...modeles.querySelectorAll("[data-modele]")].map((e) => e.getAttribute("data-modele"))).toEqual(["careerswemma", "Careers.Emma", "CAREERSWEMMA"]);
    expect(within(modeles).getAllByRole("textbox")).toHaveLength(2);
    expect(within(refs).getAllByRole("link").map((a) => a.textContent)).toEqual([
      "@vieux.compteArrêtées", "@careerswemma", "@Careers.Emma", "@CAREERSWEMMA",
    ]);
    expect(within(refs).queryByTestId("apercu-podz")).toBeNull();
  });

  it("« + podz » sur un label normal dont le stock vient aussi d'un podz ; un 100 % podz garde son seul badge", async () => {
    angles.listerLabels100Podz.mockResolvedValue([{ label_id: "l2", voie: 2 }]);
    angles.listerPodzDesLabels.mockResolvedValue([
      { label_id: "l1", nom: "Originaux RH", actif: true },
      { label_id: "l2", nom: "Page blanche", actif: true },
    ]);
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    const badge = await within(ligne("RH")).findByText("+ podz");
    expect(badge).toHaveAttribute("title", "Ce label a des sources, et son stock est aussi nourri par un podz : Originaux RH.");
    expect(within(ligne("RH")).queryByText("100 % podz")).toBeNull();
    expect(within(ligne("white_bg")).getByText("100 % podz")).toBeInTheDocument();
    expect(within(ligne("white_bg")).queryByText("+ podz")).toBeNull();
  });

  it("10/12 : « en pause » sur un label 100 % podz dont aucun podz n'est actif, avec le nom du podz", async () => {
    angles.listerLabels100Podz.mockResolvedValue([{ label_id: "l2", voie: 1 }]);
    angles.listerPodzDesLabels.mockResolvedValue([
      { label_id: "l1", nom: "Originaux RH", actif: false },
      { label_id: "l2", nom: "Originaux @bdnf.milly (Sophia)", actif: false },
    ]);
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    const badge = await within(ligne("white_bg")).findByText("en pause");
    expect(badge).toHaveAttribute(
      "title",
      "Label en pause : son podz est arrêté (Originaux @bdnf.milly (Sophia)) et ne livre plus de contenus. Ceux qu’il a livrés restent en base.",
    );
    expect(ligne("white_bg")).toHaveAttribute("data-en-pause");
    // RH a des sources : son podz arrêté ne le met pas en pause.
    expect(within(ligne("RH")).queryByText("en pause")).toBeNull();
    expect(ligne("RH")).not.toHaveAttribute("data-en-pause");
  });

  it("17/12 : « fermé » sur un label fermé dans les réglages pour toutes ses applications ; la fermeture passe avant la pause", async () => {
    // white_bg ne sert que Sophia, fermé pour elle ; RH sert Sophia et Unswipe, fermé pour Sophia seulement.
    reglages.lireReglagesRepartition.mockResolvedValue(
      lireReglagesChoixLabel({ labels_fermes_app: [`${ID_SOPHIA}:l2`, `${ID_SOPHIA}:l1`] }),
    );
    angles.listerLabels100Podz.mockResolvedValue([{ label_id: "l2", voie: 1 }]);
    angles.listerPodzDesLabels.mockResolvedValue([{ label_id: "l2", nom: "Originaux @bdnf.milly (Sophia)", actif: false }]);
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    const badge = await within(ligne("white_bg")).findByText("fermé");
    expect(badge).toHaveAttribute(
      "title",
      "Label fermé dans les réglages : plus aucun compte ne le reçoit, et la nuit le retire à ceux qui le portent encore. Ses contenus restent en base.",
    );
    expect(ligne("white_bg")).toHaveAttribute("data-ferme");
    expect(ligne("white_bg").className).toContain("opacity-60");
    expect(within(ligne("white_bg")).queryByText("en pause")).toBeNull();
    expect(ligne("white_bg")).not.toHaveAttribute("data-en-pause");
    // RH poste encore sur Unswipe : il n'est fermé dans aucun de ses deux groupes.
    expect(within(ligne("RH")).queryByText("fermé")).toBeNull();
    expect(ligne("RH")).not.toHaveAttribute("data-ferme");
    expect(ligne("RH", "unswipe")).not.toHaveAttribute("data-ferme");
  });

  it("0888 : un label sans source nourri par un podz montre le contenu du podz et ses comptes modèles", async () => {
    podzApercu.lireApercuPodz.mockImplementation(async (id: string) =>
      id === "l2"
        ? {
            podz: [{ slug: "page_blanche", nom: "Page blanche", actif: true, modeles: ["amayareading"] }],
            contenus: [
              { id: "c1", titre: "5 books that rewire your brain", url: "https://img.test/p1.jpg", slides: ["https://img.test/p1.jpg", "https://img.test/p1-2.jpg", "https://img.test/p1-3.jpg"], vues: 265_691, posts: 38 },
              { id: "c2", titre: null, url: "https://img.test/p2.jpg", slides: ["https://img.test/p2.jpg"], vues: null, posts: 0 },
            ],
          }
        : { podz: [], contenus: [] });
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    fireEvent.click(ligne("white_bg"));
    const refs = await screen.findByTestId("references-label");
    const bande = await within(refs).findByTestId("apercu-podz");
    expect(within(bande).getByRole("img", { name: "Slide du podz : 5 books that rewire your brain" })).toHaveAttribute("src", "https://img.test/p1.jpg");
    expect(within(bande).getByRole("img", { name: "Slide du podz : sans titre" })).toBeInTheDocument();
    expect(within(refs).getByText("Podz : Page blanche · ses 2 slideshows les plus vus chez nous")).toBeInTheDocument();
    expect(within(refs).getByRole("link", { name: /@amayareading/ })).toHaveAttribute("href", "https://www.tiktok.com/@amayareading");
    expect(within(refs).queryByText("Aucun compte de référence ne porte ce label.")).toBeNull();
    expect(podzApercu.lireApercuPodz).toHaveBeenCalledWith("l2");

    // 0889 : au clic sur une miniature, le slideshow entier s'ouvre, toutes ses slides dans l'ordre.
    fireEvent.click(within(bande).getByRole("button", { name: "Ouvrir le slideshow : 5 books that rewire your brain" }));
    const visionneuse = await screen.findByTestId("slideshow-podz");
    expect(within(visionneuse).getByText("5 books that rewire your brain")).toBeInTheDocument();
    expect(within(visionneuse).getByText(/3 slides · 266 k vues sur 38 posts|3 slides · .* vues sur 38 posts/)).toBeInTheDocument();
    expect(within(visionneuse).getAllByRole("img").map((i) => i.getAttribute("src"))).toEqual([
      "https://img.test/p1.jpg", "https://img.test/p1-2.jpg", "https://img.test/p1-3.jpg",
    ]);
  });

  it("0888 : un label sans source et sans podz garde le message d'avant", async () => {
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    fireEvent.click(ligne("white_bg"));
    const refs = await screen.findByTestId("references-label");
    expect(await within(refs).findByText("Aucun compte de référence ne porte ce label.")).toBeInTheDocument();
    expect(within(refs).queryByTestId("apercu-podz")).toBeNull();
  });

  it("changer le genre écrit le label sans déplier la ligne", async () => {
    renderPage();
    await screen.findByTestId("groupe-labels-sophia");
    fireEvent.change(within(ligne("RH")).getByRole("combobox", { name: "Genre" }), { target: { value: "homme" } });
    await waitFor(() => expect(api.majLabel).toHaveBeenCalledWith("l1", { genre: "homme" }));
    expect(screen.queryByLabelText("Thème / style")).not.toBeInTheDocument();
  });

  it("« Nouveau label » : il faut choisir l'application, puis le label la sert, elle seule", async () => {
    renderPage();
    fireEvent.click(await screen.findByRole("button", { name: /Nouveau label/ }));
    fireEvent.change(screen.getByLabelText("Nom"), { target: { value: "neuf" } });
    // Sans application choisie, rien ne part.
    expect(screen.getByRole("button", { name: "Créer" })).toBeDisabled();
    fireEvent.click(screen.getByRole("radio", { name: /Sophia/ }));
    fireEvent.click(screen.getByRole("button", { name: "Créer pour Sophia" }));
    await waitFor(() => expect(api.creerLabel).toHaveBeenCalledWith("neuf", "#2f6f4e", { genre: "femme" }));
    await waitFor(() => expect(api.definirApplicationsLabel).toHaveBeenCalledWith("l3", [ID_SOPHIA]));
    // Le formulaire reste ouvert sur la suite : sources, file des créateurs, style.
    expect(await screen.findByTestId("label-cree")).toHaveTextContent("Label « neuf » créé pour Sophia");
    expect(within(screen.getByTestId("label-cree")).getByRole("link", { name: "Sources" })).toHaveAttribute("href", "/admin/sources");
  });

  it("le bouton d'un groupe ouvre le formulaire sur son application ; le nom annonce l'identité des comptes", async () => {
    api.creerLabel.mockResolvedValue({ id: "l4", nom: "male_run" });
    renderPage();
    await screen.findByTestId("groupe-labels-unswipe");
    fireEvent.click(groupe("unswipe").getByRole("button", { name: "Label Unswipe" }));
    expect(groupe("unswipe").getByRole("radio", { name: /Unswipe/ })).toBeChecked();
    fireEvent.change(groupe("unswipe").getByLabelText("Nom"), { target: { value: "male_run" } });
    // « male_run » : genre homme proposé, et des @ tous différents (plus de « prenom.mot123 »).
    expect(groupe("unswipe").getByTestId("identite-label")).toHaveTextContent("homme");
    expect(groupe("unswipe").getByTestId("identite-label")).toHaveTextContent("des @ tous différents");
    expect(groupe("unswipe").getByTestId("identite-label")).toHaveTextContent("Ex. @lenaaa.k482, @magda.kwiat27");
    fireEvent.click(groupe("unswipe").getByRole("button", { name: "Créer pour Unswipe" }));
    await waitFor(() => expect(api.creerLabel).toHaveBeenCalledWith("male_run", "#2f6f4e", { genre: "homme" }));
    await waitFor(() => expect(api.definirApplicationsLabel).toHaveBeenCalledWith("l4", [ID_UNSWIPE]));
  });
});
