import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({ lignes: [] as unknown[], erreur: null as unknown }));
vi.mock("@/lib/supabase/client", () => {
  const appel = { order: () => appel, range: () => Promise.resolve({ data: m.erreur ? null : m.lignes, error: m.erreur }) };
  return { supabase: { rpc: () => appel } };
});

import type { Libelles } from "./analyse";
import { VueAnalysePosteurs, type LigneBase } from "./VueAnalysePosteurs";

const B = (o: Partial<LigneBase>): LigneBase => ({
  id: "p",
  nom: "Ana",
  email: null,
  handles: [],
  hmId: "hm1",
  hmNom: "Hugo",
  cohorte: "2026-11-16",
  etape: "posting",
  labels: [{ id: "l1", nom: "smart_girl" }],
  langues: ["fr"],
  pays: ["FR"],
  applications: ["sophia"],
  canal: "upwork",
  nbComptesActifs: 1,
  ...o,
});
const BASE = [
  B({ id: "a", nom: "Ana" }),
  B({ id: "b", nom: "Bruno", pays: ["DE"], canal: "mellow" }),
  B({ id: "c", nom: "Chloé", pays: ["DE"], labels: [{ id: "l2", nom: "alpha_male" }] }),
];
const LIB: Libelles = { etape: (e) => e, langue: (c) => c, pays: (c) => c, application: (s) => s, cohorte: (c) => c };

function Adresse() {
  return <output data-testid="adresse">{useLocation().search}</output>;
}

function monter(url: string) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[url]}>
        <VueAnalysePosteurs base={BASE} libelles={LIB} onOuvrirFiche={() => {}} />
        <Adresse />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const lignesAffichees = () =>
  [...document.querySelectorAll("tbody tr[data-posteur]")].map((tr) => tr.getAttribute("data-posteur"));

describe("Posteurs → vue Analyse", () => {
  it("lit les filtres dans l'adresse, montre la barre des filtres actifs, retire un filtre en un clic", async () => {
    m.lignes = [
      { poster_id: "a", posts_7: 5, posts_14: 5, posts_28: 5, vues_mediane_28: 800, vues_28: "4000", mellow_statut: null, vendredi_categories: null, vendredi_decisions: null },
    ];
    m.erreur = null;
    monter("/admin/posters?vue=analyse&a_pays=DE");
    expect(lignesAffichees()).toEqual(["b", "c"]);
    const actifs = screen.getByTestId("filtres-actifs");
    fireEvent.click(within(actifs).getByRole("button", { name: "Retirer Pays : DE" }));
    expect(lignesAffichees()).toEqual(["a", "b", "c"]);
    expect(screen.getByTestId("adresse").textContent).toBe("?vue=analyse");
    // L'activité arrive : la colonne Posts et les totaux se remplissent.
    expect((await screen.findAllByText("4k")).length).toBeGreaterThan(0);
  });

  it("coche une option : compteurs selon les autres filtres, adresse mise à jour, « Tout effacer »", () => {
    m.erreur = null;
    monter("/admin/posters?vue=analyse&a_canal=upwork");
    const filtrePays = screen.getByTestId("filtre-pays");
    fireEvent.click(within(filtrePays).getByRole("button", { name: /Pays/ }));
    // Avec Paie = Upwork : FR (Ana) 1, DE (Chloé) 1.
    const de = within(filtrePays).getByRole("checkbox", { name: /DE/ });
    expect(de.closest("label")?.textContent).toContain("1");
    fireEvent.click(de);
    expect(lignesAffichees()).toEqual(["c"]);
    expect(screen.getByTestId("adresse").textContent).toContain("a_pays=DE");
    fireEvent.click(screen.getByRole("button", { name: "Tout effacer" }));
    expect(lignesAffichees()).toEqual(["a", "b", "c"]);
    expect(screen.getByTestId("adresse").textContent).toBe("?vue=analyse");
  });

  it("tri par en-tête, gardé dans l'adresse", () => {
    monter("/admin/posters?vue=analyse");
    fireEvent.click(screen.getByRole("button", { name: "Posteur" }));
    expect(lignesAffichees()).toEqual(["c", "b", "a"]);
    expect(screen.getByTestId("adresse").textContent).toContain("a_sens=desc");
  });

  it("sans la fonction 0962 : les filtres d'activité sont grisés, le reste marche", async () => {
    m.erreur = { message: "function posteurs_analyse does not exist" };
    monter("/admin/posters?vue=analyse");
    const poste = within(screen.getByTestId("filtre-poste")).getByRole("button");
    await vi.waitFor(() => expect(poste.getAttribute("title")).toMatch(/0962/));
    expect((poste as HTMLButtonElement).disabled).toBe(true);
    expect(lignesAffichees()).toEqual(["a", "b", "c"]);
  });
});
