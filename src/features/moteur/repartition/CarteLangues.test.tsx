import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import "@/locales";

import { CarteLangues } from "./CarteLangues";
import { REGLAGES_CHOIX_LABEL_DEFAUT, type StatLabel } from "./scoreLabel";

function stat(p: Partial<StatLabel> & { label_id: string }): StatLabel {
  return {
    label_nom: p.label_id,
    comptes_langue: 0,
    comptes_pays: 0,
    comptes_total: 0,
    passages_restants: 1000,
    demande_jour: 10,
    passages: 500,
    perf_label: 1,
    perf_flotte: 1,
    recents_langue: 0,
    recence_langue: 0,
    recents_pays: 0,
    recence_pays: 0,
    ...p,
  };
}

const APPS = [
  { id: "id-sophia", slug: "sophia", langues: null },
  { id: "id-atala", slug: "atala", langues: null },
];
const MARCHES = {
  "id-sophia": [
    { langue: "hu", pays: "HU", stats: [
      stat({ label_id: "psychologiefaits", comptes_langue: 31, comptes_pays: 31, stock_langue: 281 }),
      stat({ label_id: "smart_girl", comptes_langue: 7, comptes_pays: 7, stock_langue: 1108 }),
    ] },
    { langue: "en", pays: "US", stats: [stat({ label_id: "smart_girl", comptes_langue: 4, comptes_pays: 1, stock_langue: 1264 })] },
    { langue: "en", pays: "GB", stats: [stat({ label_id: "smart_girl", comptes_langue: 4, comptes_pays: 3, stock_langue: 1264 })] },
  ],
  "id-atala": [{ langue: "fr", pays: "FR", stats: [stat({ label_id: "male_run", comptes_langue: 2, comptes_pays: 2, stock_langue: 24 })] }],
};
const R = { ...REGLAGES_CHOIX_LABEL_DEFAUT, decroissanceLangue: 0.5 };

describe("CarteLangues", () => {
  it("une ligne par langue, la plus peuplée d'abord, avec les comptes de chaque label", () => {
    render(<CarteLangues applications={APPS} applicationParDefaut="id-sophia" marchesParApp={MARCHES} reglages={R} />);
    const lignes = within(screen.getByTestId("table-langues")).getAllByRole("row").slice(1);
    expect(lignes).toHaveLength(2);
    const hu = screen.getByTestId("langue-hu");
    expect(lignes[0]).toBe(hu);
    expect(within(hu).getByText("38")).toBeInTheDocument();
    expect(within(hu).getByText("31")).toBeInTheDocument();
    // L'anglais replie ses deux pays : 4 comptes, pas 8.
    expect(within(screen.getByTestId("langue-en")).getAllByText("4").length).toBeGreaterThan(0);
  });

  it("met en alerte le label qui manque de contenus neufs dans la langue", () => {
    render(<CarteLangues applications={APPS} applicationParDefaut="id-sophia" marchesParApp={MARCHES} reglages={R} />);
    const hu = screen.getByTestId("langue-hu");
    // 281 contenus pour 31 comptes : 9 par compte.
    expect(hu.querySelectorAll("[data-sature]")).toHaveLength(1);
    expect(hu.querySelector("[data-sature]")?.textContent).toContain("psychologiefaits");
  });

  it("change d'application", () => {
    render(<CarteLangues applications={APPS} applicationParDefaut="id-sophia" marchesParApp={MARCHES} reglages={R} />);
    fireEvent.click(screen.getByRole("button", { name: /atala/i }));
    expect(screen.queryByTestId("langue-hu")).toBeNull();
    expect(screen.getByTestId("langue-fr").querySelectorAll("[data-sature]")).toHaveLength(1);
  });
});
