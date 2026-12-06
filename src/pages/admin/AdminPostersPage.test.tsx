import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "@/locales";
import type { PosterProfil } from "@/features/moteur/types";

const listerPosters = vi.fn();
const majZoneRecruteur = vi.fn();
const listerComptes = vi.fn();
const listerApplications = vi.fn();
const labelsDesComptes = vi.fn();
const listerLiensLabels = vi.fn();
const premiersJoursComptes = vi.fn();

vi.mock("@/features/auth/AuthContext", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/auth/AuthContext")>()),
  useAuth: () => ({ user: { id: "admin-1" }, role: "admin" }),
}));

vi.mock("@/features/moteur/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/moteur/api")>()),
  listerPosters: () => listerPosters(),
  listerComptesAvecDormants: () => listerComptes(),
  listerLanguesReference: async () => ["fr", "tr", "es"],
  listerApplications: () => listerApplications(),
  listerLabels: async () => [],
  labelsDesComptes: (ids: string[]) => labelsDesComptes(ids),
  majZoneRecruteur: (id: string, zone: string | null) => majZoneRecruteur(id, zone),
  premiersJoursComptes: () => premiersJoursComptes(),
}));

vi.mock("@/features/moteur/apiMultiApp", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/features/moteur/apiMultiApp")>()),
  listerLiensLabels: () => listerLiensLabels(),
}));

// Prompt 25 v4 : qui a posté (vide : personne n'est caché, comme avant).
const ayantPoste = vi.hoisted(() => ({ lirePosteursAyantPublie: vi.fn<() => Promise<Set<string>>>(async () => new Set()) }));
vi.mock("@/features/moteur/etapesApi", async (orig) => ({ ...(await orig<typeof import("@/features/moteur/etapesApi")>()), ...ayantPoste }));

// 04/12 : l'activité de la vue Analyse (RPC 0962), vide par défaut.
const activitePosteurs = vi.hoisted(() => ({ lireActivitePosteurs: vi.fn<() => Promise<Map<string, unknown>>>(async () => new Map()) }));
vi.mock("@/features/posteurs/analyseApi", () => activitePosteurs);

// 05/12 : zones de paie (0361) et tags des profils, lus à part.
const zonesApi = vi.hoisted(() => ({
  lireZonesPaiePosteurs: vi.fn(),
  lireTagsPosteurs: vi.fn<() => Promise<Map<string, string[]>>>(async () => new Map()),
}));
vi.mock("@/features/posteurs/zonesPaieApi", () => zonesApi);

import { AdminPostersPage } from "./AdminPostersPage";

const ZONES = {
  tarifs: new Map([["A", 14], ["B", 10], ["C", 7], ["US", 30]]),
  zoneDuPays: new Map([["FR", "A"], ["ES", "B"], ["TR", "C"], ["US", "US"]]),
};

function profil(over: Partial<PosterProfil> & { id: string; role: PosterProfil["role"] }): PosterProfil {
  return {
    prenom: over.id,
    nom: null,
    email: `${over.id}@sophia.com`,
    langues: ["fr"],
    nationalite: null,
    upwork_url: null,
    cout_mensuel: null,
    compte_id: null,
    handle_tiktok: null,
    reference_handle: null,
    persona_nom: null,
    persona_bio: null,
    avatar_url: null,
    classement: null,
    classement_maj_at: null,
    warmup_started_at: null,
    warmup_ends_at: null,
    manager_id: null,
    manager_nom: null,
    is_active: true,
    must_change_password: false,
    comptes: [],
    ...over,
  };
}

const PROFILS = [
  profil({ id: "admin-1", role: "admin", prenom: "Max" }),
  profil({ id: "amanda", role: "directing_manager", prenom: "Amanda", zone_recrutement: "Turkey + Israel" }),
  profil({
    id: "kris",
    role: "hiring_manager",
    prenom: "Kris",
    zone_recrutement: "Spain + Portugal",
    manager_id: "amanda",
    manager_nom: "Amanda",
  }),
  profil({ id: "remi", role: "hiring_manager", prenom: "Rémi" }),
  profil({ id: "taimoor", role: "hiring_manager", prenom: "Taimoor", is_active: false }),
  profil({ id: "beyza", role: "poster", prenom: "Beyza", manager_id: "amanda", manager_nom: "Amanda" }),
  profil({ id: "marta", role: "poster", prenom: "Marta", manager_id: "kris", manager_nom: "Kris" }),
  profil({ id: "elodie", role: "poster", prenom: "Élodie", manager_id: "remi", manager_nom: "Rémi" }),
  profil({ id: "seule", role: "poster", prenom: "Solo" }),
];

function renderPage(adresse = "/") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[adresse]}>
        <AdminPostersPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** La section d'une zone de paie, par son titre. */
function sectionZone(titre: string): HTMLElement {
  const h2 = screen.getByRole("heading", { level: 2, name: titre });
  return h2.closest("details") as HTMLElement;
}

/** Le bloc d'un pays dans une zone. */
function blocPays(zone: HTMLElement, pays: string): HTMLElement {
  return zone.querySelector(`details[data-pays="${pays}"]`) as HTMLElement;
}

const compte = (id: string, poster_id: string, pays: string | null, over: Record<string, unknown> = {}) => ({
  id,
  poster_id,
  handle_tiktok: id,
  persona_nom: id,
  langue: "fr",
  pays,
  type_compte: "perso",
  is_active: true,
  classement: "passable",
  warmup_started_at: null,
  warmup_ends_at: null,
  avatar_url: null,
  parts_applications: null,
  ugcv: false,
  ...over,
});

const activite = (vues28: number, mediane: number | null, posts7: number) => ({
  posts7,
  posts14: posts7,
  posts28: posts7,
  dernierPublie: null,
  vuesMediane28: mediane,
  vues28,
  postsMesures28: posts7,
  mellow: null,
  vendrediLundi: null,
  vendrediCategories: [],
  vendrediDecisions: [],
});

const ZONE_A = "Zone A · $14";
const ZONE_B = "Zone B · $10";
const ZONE_C = "Zone C · $7";

describe("AdminPostersPage — par zone de paie, puis par pays (05/12)", () => {
  beforeEach(() => {
    listerPosters.mockReset();
    listerPosters.mockResolvedValue(PROFILS);
    majZoneRecruteur.mockReset();
    majZoneRecruteur.mockResolvedValue(undefined);
    listerComptes.mockReset();
    // Beyza : Turquie (C). Marta : Espagne (B). Élodie : France (A), puis un 2e compte en Turquie (sa paie reste la France).
    // Solo : aucun compte (Sans zone).
    listerComptes.mockResolvedValue([
      compte("c-elodie-2", "elodie", "TR", { created_at: "2026-11-20T10:00:00Z" }),
      compte("c-beyza", "beyza", "TR", { created_at: "2026-10-01T10:00:00Z" }),
      compte("c-marta", "marta", "ES", { created_at: "2026-10-01T10:00:00Z" }),
      compte("c-elodie", "elodie", "FR", { created_at: "2026-10-01T10:00:00Z" }),
    ]);
    listerApplications.mockReset();
    listerApplications.mockResolvedValue([]);
    labelsDesComptes.mockReset();
    labelsDesComptes.mockResolvedValue(new Map());
    listerLiensLabels.mockReset();
    listerLiensLabels.mockResolvedValue([]);
    premiersJoursComptes.mockReset();
    premiersJoursComptes.mockResolvedValue(new Map());
    zonesApi.lireZonesPaiePosteurs.mockReset();
    zonesApi.lireZonesPaiePosteurs.mockResolvedValue(ZONES);
    zonesApi.lireTagsPosteurs.mockReset();
    zonesApi.lireTagsPosteurs.mockResolvedValue(new Map());
    activitePosteurs.lireActivitePosteurs.mockReset();
    activitePosteurs.lireActivitePosteurs.mockResolvedValue(new Map());
    ayantPoste.lirePosteursAyantPublie.mockResolvedValue(new Set());
  });

  it("range chaque créateur sous la zone de paie de son pays (plus ancien compte perso), puis par pays ; plus de bloc par HM", async () => {
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_A });
    const titres = screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent);
    expect(titres.indexOf(ZONE_A)).toBeLessThan(titres.indexOf(ZONE_B));
    expect(titres.indexOf(ZONE_B)).toBeLessThan(titres.indexOf(ZONE_C));
    expect(titres.indexOf(ZONE_C)).toBeLessThan(titres.indexOf("No zone"));

    expect(within(blocPays(sectionZone(ZONE_A), "FR")).getByText("Élodie")).toBeTruthy();
    expect(within(sectionZone(ZONE_C)).queryByText("Élodie")).toBeNull();
    expect(within(blocPays(sectionZone(ZONE_B), "ES")).getByText("Marta")).toBeTruthy();
    expect(within(blocPays(sectionZone(ZONE_C), "TR")).getByText("Beyza")).toBeTruthy();
    // Sans compte : « Sans zone », pays à renseigner.
    expect(within(sectionZone("No zone")).getByText("Solo")).toBeTruthy();
    // Les HM ne sont plus des titres de groupe : repliés dans « Recruteurs », leur fiche à un clic.
    expect(screen.queryByRole("heading", { level: 2, name: "Turkey + Israel" })).toBeNull();
    expect(within(screen.getByTestId("recruteurs")).getByText(/Recruiters \(HM, DM\) · 4/)).toBeTruthy();
  });

  it("du meilleur au pire par défaut (vues 28 j), avec le rang et le résumé du groupe ; « du pire au meilleur » au choix", async () => {
    listerComptes.mockResolvedValue([
      compte("c-beyza", "beyza", "TR"),
      compte("c-marta", "marta", "TR"),
      compte("c-elodie", "elodie", "TR"),
    ]);
    activitePosteurs.lireActivitePosteurs.mockResolvedValue(
      new Map([
        ["beyza", activite(1_000, 200, 2)],
        ["marta", activite(52_000, 4_000, 7)],
        ["elodie", activite(0, null, 0)],
      ]),
    );
    renderPage();
    await waitFor(() => expect(screen.getAllByTestId("perf-posteur").length).toBe(3));
    const turquie = blocPays(sectionZone(ZONE_C), "TR");
    const ordre = () => [...turquie.querySelectorAll("article")].map((a) => a.querySelector("span.font-semibold.tracking-tight")?.textContent);
    expect(ordre()).toEqual(["Marta", "Beyza", "Élodie"]);
    expect(within(turquie).getByText("#1")).toBeTruthy();
    expect(within(turquie).getByText("52k views (28 d) · median 4.0k / post · 7 post(s) in 7 d")).toBeTruthy();
    // Résumé : 3 posteurs, 2 ont posté en 7 j, 53k vues, médiane par posteur 1k.
    expect(within(turquie).getByText("3 poster(s) · 2 posted (7 d) · 53k views (28 d) · median 1.0k / poster")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Sort by"), { target: { value: "vues_asc" } });
    expect(ordre()).toEqual(["Élodie", "Beyza", "Marta"]);
  });

  it("filtre de zone par puce (dans l'adresse), compté avec les autres filtres ; « Seulement ce pays »", async () => {
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_A });
    const puces = screen.getByRole("group", { name: "Pay zone" });
    expect(within(puces).getByRole("button", { name: /Zone B/ }).textContent).toBe("Zone B · $10 1");
    fireEvent.click(within(puces).getByRole("button", { name: /Zone B/ }));
    expect(screen.queryByRole("heading", { level: 2, name: ZONE_A })).toBeNull();
    expect(screen.getByText("Marta")).toBeTruthy();
    expect(screen.queryByText("Beyza")).toBeNull();
    expect((screen.getByLabelText("Pay zone", { selector: "select" }) as HTMLSelectElement).value).toBe("B");

    fireEvent.click(within(puces).getByRole("button", { name: /^All/ }));
    fireEvent.click(within(blocPays(sectionZone(ZONE_C), "TR")).getByRole("button", { name: "Only this country" }));
    // Le filtre de pays existant : Élodie (un compte en Turquie) reste, rangée en France.
    expect(screen.getByText("Beyza")).toBeTruthy();
    expect(screen.queryByText("Marta")).toBeNull();
    expect(within(sectionZone(ZONE_A)).getByText("Élodie")).toBeTruthy();
  });

  it("?zone=C ouvre la zone C seule", async () => {
    renderPage("/admin/posters?zone=C");
    await screen.findByRole("heading", { level: 2, name: ZONE_C });
    expect(screen.queryByRole("heading", { level: 2, name: ZONE_A })).toBeNull();
    expect(screen.getByText("Beyza")).toBeTruthy();
  });

  it("zones de paie illisibles : personne ne disparaît, tout le monde en « Sans zone »", async () => {
    zonesApi.lireZonesPaiePosteurs.mockRejectedValue(new Error("permission denied"));
    renderPage();
    await screen.findByText(/Pay zones unreadable/);
    const sansZone = sectionZone("No zone");
    for (const nom of ["Beyza", "Marta", "Élodie", "Solo"]) expect(within(sansZone).getByText(nom)).toBeTruthy();
  });

  it("filtre Tag : caché sans tags ; avec « équipe maximilien kender », il filtre", async () => {
    const { unmount } = renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_A });
    expect(screen.queryByLabelText("Tag")).toBeNull();
    unmount();

    zonesApi.lireTagsPosteurs.mockResolvedValue(new Map([["marta", ["équipe maximilien kender"]]]));
    renderPage();
    const filtre = (await screen.findByLabelText("Tag")) as HTMLSelectElement;
    // L'option du filtre, et le tag sur la carte de Marta.
    expect(screen.getAllByText("équipe maximilien kender").length).toBe(2);
    fireEvent.change(filtre, { target: { value: "équipe maximilien kender" } });
    expect(screen.getByText("marta@sophia.com")).toBeTruthy();
    expect(screen.queryByText("beyza@sophia.com")).toBeNull();
  });

  it("15/11 : tous les posteurs par défaut ; la case rend « seulement ceux qui ont posté »", async () => {
    ayantPoste.lirePosteursAyantPublie.mockResolvedValue(new Set(["beyza", "marta", "elodie"]));
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_C });
    expect(screen.getByText("Solo")).toBeTruthy();
    expect(screen.queryByTestId("posters-onboarding")).toBeNull();
    fireEvent.click(screen.getByLabelText(/Only posters who have already posted/));
    expect((await screen.findByTestId("posters-onboarding")).textContent).toMatch(/1 recruits not posting yet/);
    expect(screen.getByRole("link", { name: "Posters (Recruitment Automation)" }).getAttribute("href")).toBe("/admin/auto/recruits");
    expect(within(sectionZone(ZONE_C)).getByText("Beyza")).toBeTruthy();
    expect(screen.queryByText("Solo")).toBeNull();
  });

  it("recherche sans accent", async () => {
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_A });
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "elodie" } });
    expect(screen.getByText("Élodie")).toBeTruthy();
    expect(screen.queryByText("Beyza")).toBeNull();
    expect(screen.queryByRole("heading", { level: 2, name: ZONE_C })).toBeNull();
  });

  it("la fiche d'un recruteur enregistre toujours sa zone de recrutement", async () => {
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_A });
    fireEvent.click(within(screen.getByTestId("recruteurs")).getByRole("button", { name: /^Rémi/ }));

    const champ = await screen.findByLabelText("Zone", { selector: "input" });
    fireEvent.change(champ, { target: { value: "  France  " } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(majZoneRecruteur).toHaveBeenCalledWith("remi", "France"));
  });

  it("l'éditeur de zone ne garde pas l'état d'un autre recruteur", async () => {
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_A });
    const recruteurs = screen.getByTestId("recruteurs");
    fireEvent.click(within(recruteurs).getByRole("button", { name: /^Kris/ }));
    fireEvent.change(await screen.findByLabelText("Zone", { selector: "input" }), {
      target: { value: "Spain + Portugal + Andorra" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(majZoneRecruteur).toHaveBeenCalledTimes(1));

    fireEvent.click(within(recruteurs).getByRole("button", { name: /^Amanda/ }));
    await screen.findByRole("heading", { level: 2, name: "Amanda" });
    expect(screen.queryByText("Zone saved.")).toBeNull();
    expect((screen.getByLabelText("Zone", { selector: "input" }) as HTMLInputElement).value).toBe("Turkey + Israel");
  });

  it("filtre de phase : les recruteurs restent visibles et cliquables", async () => {
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_A });
    fireEvent.click(screen.getByRole("checkbox", { name: "Warming up" }));
    const recruteurs = screen.getByTestId("recruteurs");
    for (const nom of ["Amanda", "Kris", "Rémi", "Taimoor"]) {
      expect(within(recruteurs).getByRole("button", { name: new RegExp(`^${nom}`) })).toBeTruthy();
    }
    expect(screen.queryByText("Marta")).toBeNull();
  });

  it("filtre d'étapes : plusieurs à la fois, « All » pour tout revoir", async () => {
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_A });
    const pasCree = screen.getByRole("checkbox", { name: "Account not created" });
    const posting = screen.getByRole("checkbox", { name: "Posting" });
    fireEvent.click(pasCree);
    fireEvent.click(posting);
    expect((pasCree as HTMLInputElement).checked).toBe(true);
    expect((posting as HTMLInputElement).checked).toBe(true);
    expect(screen.getByText("Solo")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expect((pasCree as HTMLInputElement).checked).toBe(false);
  });

  it("recherche : un recruteur sans créateur se trouve par son nom", async () => {
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_A });
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "taimoor" } });
    expect(within(screen.getByTestId("recruteurs")).getByRole("button", { name: /^Taimoor/ })).toBeTruthy();
    expect(screen.queryByText("No creator matches these filters.")).toBeNull();
  });

  it("recherche : « @handle » trouve le compte TikTok (stocké sans @)", async () => {
    listerComptes.mockResolvedValue([compte("c-beyza", "beyza", "TR", { handle_tiktok: "beyzareads", persona_nom: "Beyza", langue: "tr" })]);
    renderPage();
    await screen.findByText("@beyzareads");
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "@beyzareads" } });
    expect(screen.getByText("@beyzareads")).toBeTruthy();
    expect(screen.getByText("beyza@sophia.com")).toBeTruthy();
    expect(screen.queryByText("Marta")).toBeNull();
  });

  it("recherche par l'email d'un recruteur : ses créateurs restent affichés", async () => {
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_A });
    fireEvent.change(screen.getByLabelText("Search"), { target: { value: "kris@sophia" } });
    expect(screen.getByText("Marta")).toBeTruthy();
    expect(screen.queryByText("Beyza")).toBeNull();
  });

  it("carte d'un recruteur : les pays des comptes de ses créateurs, pas ceux de ses langues", async () => {
    listerPosters.mockResolvedValue([
      ...PROFILS,
      profil({ id: "erla", role: "hiring_manager", prenom: "Erla", langues: ["fi", "ru", "et"], zone_recrutement: "Estonia" }),
      profil({ id: "alua", role: "poster", prenom: "Alua", manager_id: "erla", manager_nom: "Erla" }),
      profil({ id: "kaisi", role: "poster", prenom: "Kaisi", manager_id: "erla", manager_nom: "Erla" }),
    ]);
    listerComptes.mockResolvedValue([compte("c-alua", "alua", "KZ"), compte("c-kaisi", "kaisi", "EE")]);
    renderPage();
    await screen.findByRole("heading", { level: 2, name: "No zone" });
    const carte = within(screen.getByTestId("recruteurs")).getByRole("button", { name: /^Erla/ });
    await waitFor(() => expect(within(carte).getByLabelText("Estonia, Kazakhstan")).toBeTruthy());
    expect(within(carte).queryByTitle("Russian")).toBeNull();
  });

  it("DM : la fiche garde le total de toute son équipe (HM compris)", async () => {
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_A });
    fireEvent.click(within(screen.getByTestId("recruteurs")).getByRole("button", { name: /^Amanda/ }));
    const fiche = (await screen.findByRole("heading", { level: 2, name: "Amanda" })).parentElement!.parentElement!;
    expect(within(fiche).getByText(/1 HM · 2 creator\(s\)/)).toBeTruthy();
  });

  it("filtre « application promue » : ce que les comptes publient, pas ce que leurs labels permettent", async () => {
    const SOPHIA = "00000000-0000-4000-8000-000000000001";
    const MICABO = "00000000-0000-4000-8000-000000000002";
    const UNSWIPE = "00000000-0000-4000-8000-000000000003";
    listerApplications.mockResolvedValue([
      { id: SOPHIA, slug: "sophia", nom: "Sophia", actif: true, langues: null },
      { id: MICABO, slug: "micabo", nom: "micabo", actif: true, langues: ["tr"] },
      { id: UNSWIPE, slug: "unswipe", nom: "Unswipe", actif: true, langues: null },
    ]);
    // beau_smart_girl sert Sophia + micabo + Unswipe ; classic_study micabo + Unswipe.
    listerLiensLabels.mockResolvedValue([
      { label_id: "l-bsg", application_id: SOPHIA },
      { label_id: "l-bsg", application_id: MICABO },
      { label_id: "l-bsg", application_id: UNSWIPE },
      { label_id: "l-cs", application_id: MICABO },
      { label_id: "l-cs", application_id: UNSWIPE },
    ]);
    // Beyza : compte Sophia par défaut (label partagé). Omer : compte micabo 100 %.
    listerPosters.mockResolvedValue([
      ...PROFILS,
      profil({ id: "omer", role: "poster", prenom: "Omer", manager_id: "amanda", manager_nom: "Amanda" }),
    ]);
    listerComptes.mockResolvedValue([
      compte("c-beyza", "beyza", "TR"),
      compte("c-omer", "omer", "TR", { parts_applications: { micabo: 100 } }),
    ]);
    labelsDesComptes.mockResolvedValue(
      new Map([
        ["c-beyza", [{ id: "l-bsg", nom: "beau_smart_girl", slug: "beau-smart-girl" }]],
        ["c-omer", [{ id: "l-cs", nom: "classic_study", slug: "classic-study" }]],
      ]),
    );
    renderPage();
    await screen.findByRole("heading", { level: 2, name: ZONE_C });
    await waitFor(() => expect(labelsDesComptes).toHaveBeenCalled());
    const filtre = screen.getByLabelText("Promoted app") as HTMLSelectElement;
    await waitFor(() => expect(within(filtre).getByRole("option", { name: /micabo/ })).toBeTruthy());

    fireEvent.change(filtre, { target: { value: "micabo" } });
    await waitFor(() => expect(screen.queryByText("beyza@sophia.com")).toBeNull());
    expect(screen.getByText("omer@sophia.com")).toBeTruthy();

    fireEvent.change(filtre, { target: { value: "unswipe" } });
    expect(screen.queryByText("beyza@sophia.com")).toBeNull();
    expect(screen.queryByText("omer@sophia.com")).toBeNull();
    expect(screen.getByText("No creator matches these filters.")).toBeTruthy();

    fireEvent.change(filtre, { target: { value: "sophia" } });
    expect(screen.getByText("beyza@sophia.com")).toBeTruthy();
    expect(screen.queryByText("omer@sophia.com")).toBeNull();
  });

  describe("cohortes du lundi", () => {
    const compte = (id: string, poster_id: string, warmup_ends_at: string | null = null) => ({
      id,
      poster_id,
      handle_tiktok: id,
      persona_nom: id,
      langue: "tr",
      type_compte: "perso",
      is_active: true,
      classement: "passable",
      warmup_started_at: warmup_ends_at ? "2026-10-20T10:00:00Z" : null,
      warmup_ends_at,
      avatar_url: null,
      parts_applications: null,
      ugcv: false,
    });

    beforeEach(() => {
      // Beyza : 1er post le mardi 20/10 (cohorte 19/10), puis un 2e compte (doublée) parti le 26/10.
      // Marta : partie le 12/10. Élodie : en warm-up jusqu'au lundi 26/10. Solo : aucun compte.
      listerComptes.mockResolvedValue([
        compte("c-beyza", "beyza"),
        compte("c-beyza-2", "beyza", "2026-10-25T23:00:00Z"),
        compte("c-marta", "marta"),
        compte("c-elodie", "elodie", "2026-10-25T23:00:00Z"),
      ]);
      premiersJoursComptes.mockResolvedValue(
        new Map([
          ["c-beyza", "2026-10-20"],
          ["c-marta", "2026-10-12"],
        ]),
      );
    });

    it("filtre par lundi de démarrage ; un posteur doublé reste dans sa cohorte d'origine", async () => {
      renderPage();
      await screen.findByRole("heading", { level: 2, name: "No zone" });
      const filtre = screen.getByLabelText("Cohort (start Monday)") as HTMLSelectElement;
      await waitFor(() => expect(within(filtre).getByRole("option", { name: /19 Oct · W43 \(1\)/ })).toBeTruthy());
      expect(within(filtre).getByRole("option", { name: /12 Oct · W42 \(1\)/ })).toBeTruthy();
      expect(within(filtre).getByRole("option", { name: "Not started yet (1)" })).toBeTruthy();

      fireEvent.change(filtre, { target: { value: "2026-10-19" } });
      await waitFor(() => expect(screen.queryByText("marta@sophia.com")).toBeNull());
      expect(screen.getByText("beyza@sophia.com")).toBeTruthy();
      expect(screen.queryByText("elodie@sophia.com")).toBeNull();
      expect(screen.queryByText("seule@sophia.com")).toBeNull();
      // Chaque compte d'un posteur à plusieurs comptes garde son propre lundi.
      expect(screen.getByText("started 26 Oct")).toBeTruthy();

      fireEvent.change(filtre, { target: { value: "pas-demarre" } });
      await waitFor(() => expect(screen.getByText("seule@sophia.com")).toBeTruthy());
      expect(screen.queryByText("beyza@sophia.com")).toBeNull();
    });

    it("la cohorte se lit dans l'adresse : un lien partagé ouvre la même cohorte", async () => {
      renderPage("/admin/posters?cohorte=2026-10-12");
      await waitFor(() => expect(screen.getByText("marta@sophia.com")).toBeTruthy());
      expect(screen.queryByText("beyza@sophia.com")).toBeNull();
      expect((screen.getByLabelText("Cohort (start Monday)") as HTMLSelectElement).value).toBe("2026-10-12");
      expect(screen.getByText(/^Cohort 12 Oct · week \d+$/)).toBeTruthy();
    });
  });
});

describe("AdminPostersPage — vue Analyse (04/12)", () => {
  beforeEach(() => {
    listerPosters.mockReset();
    listerPosters.mockResolvedValue(PROFILS);
    listerComptes.mockReset();
    listerComptes.mockResolvedValue([]);
    listerApplications.mockResolvedValue([]);
    labelsDesComptes.mockResolvedValue(new Map());
    listerLiensLabels.mockResolvedValue([]);
    premiersJoursComptes.mockResolvedValue(new Map());
    activitePosteurs.lireActivitePosteurs.mockReset();
    activitePosteurs.lireActivitePosteurs.mockResolvedValue(new Map());
  });

  it("?vue=analyse : une ligne par posteur (ni HM ni admin), son HM, et le filtre HM dans l'adresse", async () => {
    renderPage("/?vue=analyse&a_hm=kris");
    const vue = await screen.findByTestId("vue-analyse-posteurs");
    await waitFor(() => expect(vue.querySelectorAll("tbody tr[data-posteur]").length).toBe(1));
    const ligne = vue.querySelector('tbody tr[data-posteur="marta"]') as HTMLElement;
    expect(within(ligne).getByText("Kris")).toBeTruthy();
    fireEvent.click(within(screen.getByTestId("filtres-actifs")).getByRole("button", { name: "Tout effacer" }));
    await waitFor(() =>
      expect([...vue.querySelectorAll("tbody tr[data-posteur]")].map((tr) => tr.getAttribute("data-posteur")).sort()).toEqual(
        ["beyza", "elodie", "marta", "seule"],
      ),
    );
  });
});
