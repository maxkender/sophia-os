import fs from "node:fs";
import path from "node:path";

import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { ANCIENNES_ADRESSES } from "./pages";
import { Redirection } from "./Redirection";

function Ici() {
  const l = useLocation();
  return <p data-testid="ici">{`${l.pathname}${l.search}`}</p>;
}

function rendu(depart: string) {
  render(
    <MemoryRouter initialEntries={[depart]}>
      <Routes>
        {Object.entries(ANCIENNES_ADRESSES).map(([de, vers]) => (
          <Route key={de} path={de} element={<Redirection vers={vers} />} />
        ))}
        <Route path="*" element={<Ici />} />
      </Routes>
    </MemoryRouter>,
  );
  return screen.getByTestId("ici").textContent;
}

describe("prompt 22 : les anciennes adresses redirigent", () => {
  it.each([
    ["/admin/pipeline", "/admin/auto/recruits"],
    ["/admin/cohortes", "/admin/auto/recruits"],
    ["/admin/nudges", "/admin/auto/sent"],
    ["/admin/reponses", "/admin/auto/received"],
    ["/admin/paie", "/admin/auto/payroll"],
    ["/admin/recrutements", "/admin/auto/recruits"],
    ["/admin/recrutements/FR", "/admin/auto/recruits"],
    ["/admin/reviews", "/admin/quality-feedback"],
    ["/admin/retours-contestes", "/admin/quality-feedback"],
    ["/admin/assistant", "/admin/auto/faq"],
    ["/admin/check-kill-double", "/admin/auto/decisions"],
  ])("%s → %s", (de, vers) => {
    expect(rendu(de)).toBe(vers);
  });

  it("garde les paramètres de l'adresse", () => {
    expect(rendu("/admin/check-kill-double?onglet=samedi")).toBe("/admin/auto/decisions?onglet=samedi");
  });
});

describe("30/11 (nettoyage, étape 1) : les pages en double redirigent vers la page actuelle", () => {
  it.each([
    ["/admin/auto/needs-you", "/admin/auto/problemes"],
    ["/admin/auto/needs-you-ancien", "/admin/auto/problemes"],
    ["/admin/auto/problemes-v2", "/admin/auto/problemes"],
    ["/admin/auto/paie-ruul", "/admin/auto/payroll"],
    ["/admin/auto/cohortes-ruul", "/admin/auto/ruul"],
  ])("%s → %s", (de, vers) => {
    expect(rendu(de)).toBe(vers);
  });

  it("le routeur n'a plus de page à ces adresses : seulement la redirection", () => {
    const routeur = fs.readFileSync(path.join(process.cwd(), "src/app/router.tsx"), "utf8");
    for (const ancienne of ["/admin/auto/needs-you-ancien", "/admin/auto/problemes-v2", "/admin/auto/paie-ruul", "/admin/auto/cohortes-ruul"]) {
      expect(routeur).not.toContain(`path="${ancienne}"`);
      expect(ANCIENNES_ADRESSES[ancienne]).toBeTruthy();
    }
  });
});

describe("30/11 (nettoyage, étape 2) : les pages regroupées redirigent, avec le bon onglet ouvert", () => {
  it.each([
    ["/admin/auto/problemes-cartes", "/admin/auto/problemes"],
    ["/admin/auto/logs", "/admin/auto/sent?onglet=automatisation"],
    ["/admin/auto/reponses-officielles", "/admin/auto/faq?onglet=officielles"],
    ["/admin/auto/regles-bots", "/admin/auto/faq?onglet=regles"],
  ])("%s → %s", (de, vers) => {
    expect(rendu(de)).toBe(vers);
  });

  it.each([
    ["/admin/auto/logs?source=message&du=2026-11-30", "/admin/auto/sent?onglet=automatisation&source=message&du=2026-11-30"],
    ["/admin/auto/regles-bots?feedback=f1", "/admin/auto/faq?onglet=regles&feedback=f1"],
    ["/admin/auto/problemes-cartes?carte=c1", "/admin/auto/problemes?carte=c1"],
  ])("les paramètres suivent : %s → %s", (de, vers) => {
    expect(rendu(de)).toBe(vers);
  });

  it("le routeur n'a plus de page à ces adresses : seulement la redirection", () => {
    const routeur = fs.readFileSync(path.join(process.cwd(), "src/app/router.tsx"), "utf8");
    for (const ancienne of ["/admin/auto/problemes-cartes", "/admin/auto/logs", "/admin/auto/reponses-officielles", "/admin/auto/regles-bots"]) {
      expect(routeur).not.toContain(`path="${ancienne}"`);
      expect(ANCIENNES_ADRESSES[ancienne]).toBeTruthy();
    }
  });
});
