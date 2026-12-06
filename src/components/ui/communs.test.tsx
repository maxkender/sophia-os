import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import i18n from "@/locales/index";

import { Badge } from "./badge";
import { Chargement, ErreurChargement } from "./etats";
import { Table, TBody, TCell, TH, THead, TRow } from "./tableau";

describe("30/11 (nettoyage /admin/auto, étape 3) : les briques communes", () => {
  it("le tableau défile dans son cadre, titres en petites capitales, nombres à droite", () => {
    const { container } = render(
      <Table>
        <THead>
          <TRow>
            <TH>Posteur</TH>
            <TH align="droite">Vues</TH>
          </TRow>
        </THead>
        <TBody>
          <TRow>
            <TCell>Alex</TCell>
            <TCell align="droite">12</TCell>
          </TRow>
        </TBody>
      </Table>,
    );
    expect(container.firstElementChild?.className).toContain("overflow-x-auto");
    expect(screen.getByRole("columnheader", { name: "Posteur" }).className).toContain("uppercase");
    expect(screen.getByRole("columnheader", { name: "Vues" }).className).toContain("text-right");
    expect(screen.getByRole("cell", { name: "12" }).className).toContain("tabular-nums");
  });

  it("« Chargement… » en français, et le message d'une erreur (même une erreur Supabase)", async () => {
    await i18n.changeLanguage("fr");
    render(<Chargement />);
    expect(screen.getByText("Chargement…")).toBeInTheDocument();
    const { container, rerender } = render(<ErreurChargement erreur={null} />);
    expect(container.textContent).toBe("");
    rerender(<ErreurChargement erreur={new Error("boum")} />);
    expect(screen.getByText("boum").className).toContain("text-destructive");
    rerender(<ErreurChargement erreur={{ message: "permission denied", code: "42501" }} />);
    expect(screen.getByText("permission denied")).toBeInTheDocument();
  });

  it("le badge neutre prend les couleurs du thème", () => {
    render(<Badge variant="neutral">exclu</Badge>);
    expect(screen.getByText("exclu").className).toContain("bg-muted");
  });
});
