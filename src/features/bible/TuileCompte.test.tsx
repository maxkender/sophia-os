import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { CompteBible } from "./moodboard";
import { type ActionsTuile, TuileCompte } from "./TuileCompte";

const actions: ActionsTuile = {
  onEtape: vi.fn(), onChangerLabel: vi.fn(), onModifier: vi.fn(), onSupprimer: vi.fn(), onRestaurer: vi.fn(),
  onSupprimerDefinitivement: vi.fn(), onImporter: vi.fn(),
};

const compte = (c: Partial<CompteBible> = {}): CompteBible => ({
  id: "b1", handle: "un.compte", etape: "a_importer", label_propose_id: null, autres_cartes: [], note_import: null, remarque: null,
  posts: [], miniatures_statut: "ok", miniatures_erreur: null, vues_mediane: null, meilleur_post_vues: null, abonnes: null,
  ajoute_at: "2026-12-01T00:00:00Z", ...c,
});

const menu = () => {
  fireEvent.click(screen.getByRole("button", { name: "Actions de @un.compte" }));
  return screen.getAllByRole("menuitem").map((m) => m.textContent);
};

describe("TuileCompte : fiche de style (veille 0b)", () => {
  it("« Fiche de style » ouvre la grille du compte", () => {
    render(<TuileCompte c={compte({ style_profile: { mecanique: "liste", resume: "Une règle par slide.", nb_slides: { mediane: 6, min: 6, max: 6 } } })} actions={actions} />);
    expect(menu()).toContain("Fiche de style");
    fireEvent.click(screen.getByRole("menuitem", { name: /Fiche de style/ }));
    const dialogue = screen.getByRole("dialog");
    expect(within(dialogue).getByText("Une règle par slide.")).toBeInTheDocument();
    expect(within(dialogue).getByText("6")).toBeInTheDocument();
  });

  it("pas d'entrée sans fiche, ni pour un compte inactif", () => {
    const { unmount } = render(<TuileCompte c={compte()} actions={actions} />);
    expect(menu()).not.toContain("Fiche de style");
    unmount();
    render(<TuileCompte c={compte({ style_profile: { inactif: true, dernier_slideshow: "2026-10-04" } })} actions={actions} />);
    expect(menu()).not.toContain("Fiche de style");
  });
});
