import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

import i18n from "@/locales";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { PilotageDashboard } from "@/features/moteur/api";

const compte = (id: string, nom: string) => ({ compte_id: id, nom, handle: nom.toLowerCase() });

const DASH: PilotageDashboard = {
  vuesSerie: [
    { jour: "2026-10-22", vues: 100, posts: 4, comptes: 3, provisoire: false },
    { jour: "2026-10-23", vues: 150, posts: 5, comptes: 3, provisoire: true },
  ],
  recruteurs: [{ id: "r1", nom: "Camille Roux", partBien: 0.5, nbCreateurs: 4 }],
  postsVeille: [
    {
      id: "p1",
      titre: "Study hacks",
      handle: "emma",
      vues: 90_900,
      publie_url: null,
      compte_id: "c1",
      application_id: "app-unswipe",
    },
  ],
  classementTop: [],
  classementBas: [],
  alertes: {
    niveau1: [compte("c4", "Léa")],
    niveau2: [{ ...compte("c2", "Zoé"), joursSansPost: 4 }],
  },
  parCase: [
    { classement: "star", comptes: [compte("c1", "Emma")] },
    { classement: "bien", comptes: [] },
    { classement: "passable", comptes: [compte("c4", "Léa")] },
    { classement: "mauvaises_vues", comptes: [] },
    { classement: "inactif", comptes: [compte("c2", "Zoé")] },
  ],
  postsJours: [
    { jour: "2026-10-22", prevus: 3, publies: 3 },
    { jour: "2026-10-23", prevus: 4, publies: 3 },
  ],
};

vi.mock("@/features/moteur/api", () => ({
  chargerPilotageDashboard: async () => DASH,
  chargerTopPostsVeilleApplication: async (id: string) =>
    id === "app-sophia"
      ? [{ id: "p2", titre: "Stoic rules", handle: "lea", vues: 12_300, publie_url: null, compte_id: "c4", application_id: "app-sophia" }]
      : [],
  chargerVuesParJourApplication: async (id: string) =>
    id === "app-sophia" ? [{ jour: "2026-10-22", vues: 40, posts: 2, comptes: 1, provisoire: false }] : [],
  compterContestationsAVerifier: async () => 1,
  listerLabels: async () => [{ id: "l1", nom: "RH" }, { id: "l2", nom: "white_bg" }],
}));

vi.mock("@/features/moteur/ApplicationContext", () => ({
  useApplication: () => ({
    applicationId: "app-sophia",
    application: { slug: "sophia", nom: "Sophia" },
    slug: "sophia",
    applications: [
      { id: "app-sophia", slug: "sophia", nom: "Sophia" },
      { id: "app-unswipe", slug: "unswipe", nom: "UnSwipe" },
    ],
  }),
}));

vi.mock("@/features/moteur/multiapp/useLabelsApplications", () => ({
  useLabelsApplications: () => ({
    reservesHistoriques: null,
    reservesParLabel: new Map([
      ["l1", new Map([["app-sophia", { label_id: "l1", nom: "RH", comptes: 2, reserve_jours: 2 }]])],
      ["l2", new Map([["app-sophia", { label_id: "l2", nom: "white_bg", comptes: 3, reserve_jours: 12 }]])],
    ]),
  }),
}));

import { AdminPilotagePage } from "./AdminPilotagePage";

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <TooltipProvider>
          <AdminPilotagePage />
        </TooltipProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("AdminPilotagePage", () => {
  it("affiche les chiffres clés et ce qu'il y a à faire", async () => {
    await i18n.changeLanguage("fr");
    renderPage();

    // Posts d'hier : 3 publiés sur 4 prévus.
    expect(await screen.findByText("75 % du prévu")).toBeInTheDocument();
    expect(screen.getByText("/ 4")).toBeInTheDocument();

    // Les alertes calculées par le chargeur sont enfin affichées.
    const aFaire = screen.getByText("À faire aujourd’hui").closest("[data-slot=card]") as HTMLElement;
    expect(within(aFaire).getByText("Comptes sans post depuis 2 jours ou plus")).toBeInTheDocument();
    expect(within(aFaire).getByText("Labels sous 7 jours de stock")).toBeInTheDocument();
    expect(within(aFaire).getByText("Retours contestés à vérifier")).toBeInTheDocument();

    // Une ligne se déplie sur les comptes concernés.
    fireEvent.click(within(aFaire).getByText("Comptes sans post depuis 2 jours ou plus"));
    expect(within(aFaire).getByRole("link", { name: /Zoé/ })).toHaveAttribute("href", "/admin/createurs/c2");
    expect(within(aFaire).getByText("4 j")).toBeInTheDocument();
  });

  it("met en rouge le stock sous 7 jours et renvoie vers Labels & applications", async () => {
    await i18n.changeLanguage("fr");
    renderPage();

    const stock = (await screen.findByText("Stock des labels")).closest("[data-slot=card]") as HTMLElement;
    // Le logo de l'application à la place de son nom.
    expect(within(stock).getByRole("img", { name: "Sophia" })).toBeInTheDocument();
    expect(within(stock).getByText("2,0")).toHaveClass("text-destructive");
    expect(within(stock).getByText("12,0")).not.toHaveClass("text-destructive");
    expect(screen.getByRole("link", { name: /Labels & applications/ })).toHaveAttribute("href", "/admin/labels");

    // Chaque post d'hier montre le logo de l'application qu'il promeut.
    const posts = screen.getByText("Top posts d’hier").closest("[data-slot=card]") as HTMLElement;
    expect(within(posts).getByRole("img", { name: "Unswipe" })).toBeInTheDocument();
  });

  it("0886 : « Top posts d'hier » et « Vues par jour » se lisent application par application", async () => {
    await i18n.changeLanguage("fr");
    renderPage();

    // Top posts : « Toutes » par défaut, puis les posts de la seule application choisie.
    const posts = (await screen.findByText("Top posts d’hier")).closest("[data-slot=card]") as HTMLElement;
    expect(within(posts).getByRole("button", { name: "Toutes" })).toHaveAttribute("aria-pressed", "true");
    expect(within(posts).getByText("Study hacks")).toBeInTheDocument();
    fireEvent.click(within(posts).getByRole("button", { name: "Sophia" }));
    expect(await within(posts).findByText("Stoic rules")).toBeInTheDocument();
    expect(within(posts).queryByText("Study hacks")).toBeNull();
    // Une application sans post mesuré hier : le message de vide, pas les posts des autres.
    fireEvent.click(within(posts).getByRole("button", { name: "UnSwipe" }));
    expect(await within(posts).findByText("Aucun post d’hier mesuré pour l’instant.")).toBeInTheDocument();
    fireEvent.click(within(posts).getByRole("button", { name: "Toutes" }));
    expect(within(posts).getByText("Study hacks")).toBeInTheDocument();

    // Vues par jour : le même choix, sur sa carte ; les deux cartes ne sont pas liées.
    const vues = screen.getByText("Vues par jour", { selector: "[data-slot=card-title]" }).closest("[data-slot=card]") as HTMLElement;
    expect(within(vues).getByRole("button", { name: "Toutes" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(vues).getByRole("button", { name: "UnSwipe" }));
    expect(await within(vues).findByText("Pas encore de vues relevées sur les posts publiés.")).toBeInTheDocument();
    fireEvent.click(within(vues).getByRole("button", { name: "Sophia" }));
    expect(await within(vues).findByRole("button", { name: "Sophia", pressed: true })).toBeInTheDocument();
    await waitFor(() => expect(within(vues).queryByText("Pas encore de vues relevées sur les posts publiés.")).toBeNull());
  });
});
