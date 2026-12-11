import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "@/locales";

const api = vi.hoisted(() => ({ listerRemakes: vi.fn(), lireRemakesLabels: vi.fn() }));
vi.mock("./api", async (orig) => ({ ...(await orig<typeof import("./api")>()), listerRemakes: api.listerRemakes }));
vi.mock("@/features/moteur/labels/pageLabel", async (orig) => ({
  ...(await orig<typeof import("@/features/moteur/labels/pageLabel")>()),
  lireRemakesLabels: () => api.lireRemakesLabels(),
}));

import { versRemakesLabels } from "@/features/moteur/labels/pageLabel";

import type { Pod, RemakesPod } from "./api";
import { assemblerPodz } from "./identite";
import { ListePodz } from "./ListePodz";

const pod = (p: Partial<Pod> & { slug: string }): Pod => ({
  nom: p.slug,
  actif: true,
  label: null,
  auto_validation: false,
  auto_validation_heures: 12,
  label_id: null,
  langues: null,
  langues_pretes: null,
  modeles: [],
  cree_le: null,
  apps: [],
  ...p,
});

const remakes = (p: Partial<RemakesPod> & { pod: string }): RemakesPod => ({
  voie: 2,
  modeles: [],
  prouves: 0,
  refaits: 0,
  importes: 0,
  ecartes: 0,
  restants: 0,
  restants_recents: 0,
  restants_50k: 0,
  par_jour: 0,
  jours_restants: null,
  etat: "sans_modele",
  message: null,
  besoin_par_jour: null,
  besoin_raison: null,
  ...p,
});

const LIGNES = assemblerPodz([
  pod({ slug: "remakes_fathom", nom: "Remakes @fathom0g (Sophia)", modeles: ["fathom0g"], langues: ["en"] }),
  pod({ slug: "originaux_rh", nom: "Originaux RH" }),
  pod({ slug: "remakes_sagace", nom: "Remakes @sagace.fr (Sophia)", modeles: ["sagace.fr"], langues: ["fr"] }),
]);

const rendre = () =>
  render(
    <MemoryRouter>
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <ListePodz lignes={LIGNES} ouvertures={[]} />
      </QueryClientProvider>
    </MemoryRouter>,
  );

const ligne = (nom: string) => screen.getByRole("link", { name: nom }).closest("tr") as HTMLElement;

describe("la liste des podz : les remakes d'abord", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.lireRemakesLabels.mockResolvedValue([]);
  });

  it("1017 : un podz sans assez de remakes ni de gagnants porte « À agir », la phrase de l'OS en bulle", async () => {
    api.listerRemakes.mockResolvedValue([remakes({ pod: "remakes_fathom", modeles: ["fathom0g"], prouves: 42, refaits: 37, restants: 5, etat: "alerte" })]);
    const raison = "plus que 5 remakes à faire (environ 2 jours à son rythme) et aucune famille gagnante à décliner";
    api.lireRemakesLabels.mockResolvedValue(
      versRemakesLabels([
        { label_id: "l1", pod: "remakes_fathom", restants: 5, etat: "alerte", a_agir: true, a_agir_raison: raison },
        { label_id: "l2", pod: "remakes_sagace", restants: 300, etat: "remakes", a_agir: false },
      ]),
    );
    rendre();
    const badge = await waitFor(() => {
      const b = ligne("Remakes @fathom0g (Sophia)").querySelector("[data-a-agir]");
      if (!b) throw new Error("pas encore lus");
      return b as HTMLElement;
    });
    expect(badge).toHaveTextContent("À agir");
    expect(badge).toHaveAttribute("title", raison);
    expect(ligne("Remakes @sagace.fr (Sophia)").querySelector("[data-a-agir]")).toBeNull();
    expect(ligne("Originaux RH").querySelector("[data-a-agir]")).toBeNull();
  });

  it("l'état à côté du format, les posts prouvés sous le modèle, le besoin du jour d'un podz d'originaux", async () => {
    api.listerRemakes.mockResolvedValue([
      remakes({
        pod: "remakes_fathom",
        modeles: ["fathom0g"],
        prouves: 42,
        refaits: 37,
        restants: 5,
        restants_recents: 2,
        etat: "alerte",
        message: "plus que 5 post(s) prouvé(s) du compte modèle à refaire : le podz va passer en full test",
      }),
      remakes({
        pod: "originaux_rh",
        voie: 1,
        message: "aucun post prouvé relevé chez son compte modèle",
        besoin_raison: "manque : 9 créneau(x) sur 120 du dernier plan servis faute de mieux : rythme normal",
      }),
    ]);
    rendre();

    const fathom = await waitFor(() => {
      const l = ligne("Remakes @fathom0g (Sophia)");
      if (!l.querySelector("[data-etat-remakes]")) throw new Error("pas encore lus");
      return l;
    });
    const alerte = fathom.querySelector("[data-etat-remakes]") as HTMLElement;
    expect(alerte).toHaveTextContent("Bientôt plus de remakes");
    expect(alerte).toHaveAttribute("title", "plus que 5 post(s) prouvé(s) du compte modèle à refaire : le podz va passer en full test");
    expect(fathom.querySelector("[data-remakes]")).toHaveTextContent("Posts prouvés à refaire : 5 · dont 2 récents · refaits : 37 / 42");
    expect(fathom).not.toHaveTextContent("Besoin du jour");

    const rh = ligne("Originaux RH");
    expect(rh.querySelector("[data-etat-remakes]")).toHaveTextContent("Sans compte modèle");
    // Aucun post prouvé : pas de chiffres, seulement le besoin du jour (sans plafond), raison en clair.
    expect(rh).not.toHaveTextContent("Posts prouvés");
    expect(rh.querySelector("[data-remakes]")).toHaveTextContent("Besoin du jour : sans plafond · manque : 9 créneau(x) sur 120");

    // Un podz que la base ne rend pas : rien de plus.
    const sagace = ligne("Remakes @sagace.fr (Sophia)");
    expect(sagace.querySelector("[data-etat-remakes]")).toBeNull();
    expect(sagace.querySelector("[data-remakes]")).toBeNull();
  });

  it("sans la fonction (lecture refusée) : la liste reste telle quelle", async () => {
    api.listerRemakes.mockRejectedValue(new Error("Could not find the function public.podz_remakes"));
    rendre();
    await waitFor(() => expect(api.listerRemakes).toHaveBeenCalled());
    expect(ligne("Remakes @fathom0g (Sophia)")).toBeInTheDocument();
    expect(document.querySelector("[data-etat-remakes]")).toBeNull();
    expect(document.querySelector("[data-remakes]")).toBeNull();
  });
});
