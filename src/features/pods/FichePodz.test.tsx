import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";

import "@/locales";

const api = vi.hoisted(() => ({ listerRemakes: vi.fn() }));
vi.mock("./api", async (orig) => ({ ...(await orig<typeof import("./api")>()), ...api }));

import type { FichePod, RemakesPod } from "./api";
import { RythmePodz } from "./FichePodz";

const fiche = (p: Partial<FichePod> = {}): FichePod => ({
  slug: "originaux_rh",
  nom: "Originaux RH",
  label: "RH",
  voie: 1,
  cent_podz: false,
  langues_pod: null,
  comptes: 10,
  comptes_par_langue: { fr: 10 },
  publies_15j: 30,
  aujourdhui: { full_test: 0, declinaison: 1, remake: 2, a_valider: 0, rejetees: 0 },
  boite: null,
  resultats: null,
  ...p,
});

const remakes = (p: Partial<RemakesPod> & { pod: string }): RemakesPod => ({
  voie: 1,
  modeles: ["rh.compte"],
  prouves: 42,
  refaits: 37,
  importes: 0,
  ecartes: 0,
  restants: 5,
  restants_recents: 2,
  restants_50k: 1,
  par_jour: 2.5,
  jours_restants: 2,
  etat: "alerte",
  message: "plus que 5 post(s) prouvé(s) du compte modèle à refaire, environ 2 jour(s) à son rythme",
  besoin_par_jour: 2,
  besoin_raison: "plus d'imports (0 passage(s) de test par jour) : un filet de 2 livraison(s) par jour",
  ...p,
});

const rendre = (f: FichePod) =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RythmePodz fiche={f} />
    </QueryClientProvider>,
  );

describe("la fiche d'un podz : les remakes d'abord", () => {
  beforeEach(() => vi.clearAllMocks());

  it("l'état et la phrase de l'OS, les posts prouvés, le besoin du jour et sa raison", async () => {
    api.listerRemakes.mockResolvedValue([remakes({ pod: "autre_podz", etat: "remakes" }), remakes({ pod: "originaux_rh" })]);
    rendre(fiche());
    const bloc = await waitFor(() => {
      const b = document.querySelector<HTMLElement>('[data-remakes="originaux_rh"]');
      if (!b) throw new Error("pas encore lus");
      return b;
    });
    expect(screen.getByText("Remakes")).toBeInTheDocument();
    expect(bloc.querySelector("[data-etat-remakes]")).toHaveTextContent("Bientôt plus de remakes");
    expect(bloc).toHaveTextContent("plus que 5 post(s) prouvé(s) du compte modèle à refaire, environ 2 jour(s) à son rythme");
    expect(bloc).toHaveTextContent("Posts prouvés à refaire : 5 · dont 2 récents · dont 1 à 50 k+ · refaits : 37 / 42");
    expect(bloc).toHaveTextContent("Besoin du jour : 2 livraisons");
    expect(bloc).toHaveTextContent("un filet de 2 livraison(s) par jour");
  });

  it("un podz de remakes en full tests : pas de besoin du jour", async () => {
    api.listerRemakes.mockResolvedValue([
      remakes({
        pod: "remakes_fathom",
        voie: 2,
        restants: 0,
        restants_recents: 0,
        restants_50k: 0,
        refaits: 35,
        importes: 5,
        ecartes: 2,
        etat: "full_test",
        message: "plus aucun post prouvé du compte modèle à refaire (35 refait(s), 5 déjà dans le label par l'import, 2 écarté(s)) : déclinaisons de la boîte, puis full tests",
        besoin_par_jour: null,
        besoin_raison: null,
      }),
    ]);
    rendre(fiche({ slug: "remakes_fathom", voie: 2 }));
    const bloc = await waitFor(() => {
      const b = document.querySelector<HTMLElement>('[data-remakes="remakes_fathom"]');
      if (!b) throw new Error("pas encore lus");
      return b;
    });
    expect(bloc.querySelector("[data-etat-remakes]")).toHaveTextContent("Full tests");
    expect(bloc).toHaveTextContent("Posts prouvés à refaire : 0 · refaits : 35 / 42 · 5 déjà dans le label · 2 écartés");
    expect(bloc).toHaveTextContent("(35 refait(s), 5 déjà dans le label par l'import, 2 écarté(s))");
    expect(bloc).not.toHaveTextContent("Besoin du jour");
  });

  it("un podz que la base ne rend pas : pas de ligne Remakes", async () => {
    api.listerRemakes.mockResolvedValue([]);
    rendre(fiche());
    await waitFor(() => expect(api.listerRemakes).toHaveBeenCalled());
    expect(screen.queryByText("Remakes")).toBeNull();
  });
});
