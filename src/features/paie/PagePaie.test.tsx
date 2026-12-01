/**
 * 30/11 (nettoyage, étape 1) : /admin/auto/payroll avait deux h1 (celui de la
 * page, posé par PageAuto, et celui de la liste de paie). Dans PageAuto, celui
 * de la liste se tait ; ailleurs (Paiements de la vue HM), il reste.
 */
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";
import { PageAuto } from "@/features/auto/PageAuto";

vi.mock("@/features/auth/AuthContext", () => ({ useAuth: () => ({ role: "admin" }) }));
vi.mock("./DetailPaie", () => ({ DetailPaie: () => null }));
vi.mock("./ResumePlateformes", () => ({ ResumePlateformes: () => null }));
vi.mock("./liste/ListePaie", () => ({ ListePaie: () => null }));
vi.mock("./api-upwork/ListeAFinancer", () => ({ ListeAFinancer: () => null }));
vi.mock("./api-upwork/PaiementsManuels", () => ({ PaiementsManuels: () => null }));
vi.mock("./api-upwork/RattrapagePaie", () => ({ RattrapagePaie: () => null }));
vi.mock("./api-upwork/PlanPaie", () => ({ PlanPaie: () => null }));
vi.mock("./api-upwork/ReglagesPaiementApi", () => ({ ReglagesPaiementApi: () => null }));
vi.mock("./ReglagesPaie", () => ({ ReglagesPaie: () => null }));
vi.mock("@/features/questionnaire/BonusQuestionnairePaie", () => ({ BonusQuestionnairePaie: () => null }));
vi.mock("@/features/reglagesOs/ZonesPaie", () => ({ ZonesPaie: () => null }));

import { PagePaie } from "./PagePaie";

function rendu(el: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>{el}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Paie : un seul h1", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("dans Recruitment Automation (PageAuto), seul le titre de la page est un h1", () => {
    rendu(
      <PageAuto cle="payroll">
        <PagePaie />
      </PageAuto>,
    );
    const h1 = screen.getAllByRole("heading", { level: 1 });
    expect(h1).toHaveLength(1);
    expect(h1[0]!.textContent).toBe(i18n.t("auto.pages.payroll.titre"));
    // La phrase d'aide de la liste reste.
    expect(screen.getByText(i18n.t("paie.liste.sous"))).toBeTruthy();
  });

  it("ailleurs, la liste de paie garde son titre", () => {
    rendu(<PagePaie />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });
});
