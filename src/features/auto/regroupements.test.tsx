/**
 * 30/11 (nettoyage, étape 2) : les regroupements. Réglages est LA page des réglages
 * (grand interrupteur, freins, interrupteurs, relances Ruul, liens vers les autres
 * réglages, pages rangées) ; « Bot » réunit FAQ, Réponses officielles et Règles des
 * bots (admin seulement) ; Vue d'ensemble garde la santé, sans interrupteurs ni doublons.
 */
import fs from "node:fs";
import path from "node:path";

import { render, screen, within } from "@testing-library/react";
import type * as React from "react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";

const auth = vi.hoisted(() => ({ role: "admin" }));
vi.mock("@/features/auth/AuthContext", () => ({ useAuth: () => ({ role: auth.role }) }));
vi.mock("./GrandInterrupteur", () => ({ GrandInterrupteur: () => <div data-testid="grand-interrupteur" /> }));
vi.mock("./FreinsEnvoi", () => ({ FreinsEnvoi: () => <div data-testid="freins-envoi" /> }));
vi.mock("@/features/interrupteurs/Interrupteurs", () => ({ Interrupteurs: () => <div data-testid="interrupteurs" /> }));
vi.mock("@/features/ruul/RelancesRuul", () => ({ RelancesRuul: () => <div data-testid="relances-ruul" /> }));
vi.mock("@/pages/admin/AdminChatbotPage", () => ({ AdminChatbotPage: () => <div data-testid="bot-faq" /> }));
vi.mock("@/features/officielles/PageReponsesOfficielles", () => ({ PageReponsesOfficielles: () => <div data-testid="bot-officielles" /> }));
vi.mock("@/features/problemes/PageReglesBots", () => ({ PageReglesBots: () => <div data-testid="bot-regles" /> }));

import { PageBotAuto } from "./PageBotAuto";
import { PageReglagesAuto } from "./PageReglagesAuto";
import { ANCIENNES_PAGES } from "./pages";

const rendu = (el: React.ReactElement, adresse = "/") => render(<MemoryRouter initialEntries={[adresse]}>{el}</MemoryRouter>);

describe("Réglages : LA page des réglages", () => {
  beforeEach(async () => {
    auth.role = "admin";
    await i18n.changeLanguage("fr");
  });

  it("le grand interrupteur, les freins, les interrupteurs, les relances Ruul ; les autres réglages ; les pages rangées", () => {
    rendu(<PageReglagesAuto />);
    for (const id of ["grand-interrupteur", "freins-envoi", "interrupteurs", "relances-ruul"]) expect(screen.getByTestId(id)).toBeTruthy();
    const autres = screen.getByTestId("autres-reglages");
    expect(within(autres).getByText("Décisions › Réglages →").getAttribute("href")).toBe("/admin/auto/decisions?onglet=reglages");
    expect(within(autres).getByText("Paie › Réglages et zones →").getAttribute("href")).toBe("/admin/auto/payroll?onglet=reglages");
    expect(within(autres).getByText("Messages envoyés › Textes et règles →").getAttribute("href")).toBe("/admin/auto/sent?onglet=textes");
    expect(screen.getAllByTestId("page-rangee")).toHaveLength(ANCIENNES_PAGES.length);
  });

  it("Vue d'ensemble n'a plus les interrupteurs, ni les compteurs par HM, ni la carte du jour (déplacés, pas supprimés)", () => {
    const source = fs.readFileSync(path.join(process.cwd(), "src/features/auto/PagesAuto.tsx"), "utf8");
    const overview = source.slice(source.indexOf("export function OverviewPage"), source.indexOf("export function RecruitsPage"));
    for (const parti of ["<GrandInterrupteur", "<FreinsEnvoi", "<Interrupteurs", "<CompteursHm", "<CarteAujourdhui"]) expect(overview).not.toContain(parti);
    for (const reste of ["<ResumeNeedsYou", "<SanteAuto", "<CarteSemaine", "<CarteUpwork", "<Lien1000Card"]) expect(overview).toContain(reste);
    const sent = fs.readFileSync(path.join(process.cwd(), "src/features/auto/sent/PageMessagesEnvoyes.tsx"), "utf8");
    expect(sent).toContain("<CompteursHm />");
    expect(sent).toContain("<CarteAujourdhui />");
  });
});

describe("Ruul : les listes « à ajouter / inviter » à un seul endroit", () => {
  it("la page Ruul a la section ; Paie ne l'a plus ; chaque liste n'est montée que par la section", () => {
    const lire = (f: string) => fs.readFileSync(path.join(process.cwd(), f), "utf8");
    const pages = lire("src/features/auto/PagesAuto.tsx");
    const ruul = pages.slice(pages.indexOf("export function RuulSuiviPage"));
    expect(ruul).toContain("<SectionAjoutRuul />");
    expect(lire("src/features/ruul/PaieRuul.tsx")).not.toContain("AjouterSurRuul");
    const section = lire("src/features/ruul/SectionAjoutRuul.tsx");
    for (const bloc of ["<AjouterSurRuul />", "<PageAjoutRuul />", "<AgentRuul />"]) {
      expect(section).toContain(bloc);
      expect(pages).not.toContain(bloc);
    }
  });
});

describe("Bot : FAQ, Réponses officielles, Règles des bots", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("fr");
  });

  it("admin : trois onglets ; ?onglet= ouvre le bon", () => {
    auth.role = "admin";
    rendu(<PageBotAuto />, "/admin/auto/faq?onglet=regles");
    const onglets = screen.getByRole("tablist", { name: "Onglets de la page Bot" });
    expect(within(onglets).getAllByRole("tab").map((o) => o.textContent)).toEqual(["FAQ", "Réponses officielles", "Règles des bots"]);
    expect(screen.getByTestId("bot-regles")).toBeTruthy();
  });

  it("Head of Ops : FAQ et Réponses officielles ; les Règles des bots restent admin seulement", () => {
    auth.role = "head_of_ops";
    rendu(<PageBotAuto />, "/admin/auto/faq?onglet=regles");
    const onglets = screen.getByRole("tablist", { name: "Onglets de la page Bot" });
    expect(within(onglets).getAllByRole("tab").map((o) => o.textContent)).toEqual(["FAQ", "Réponses officielles"]);
    expect(screen.queryByTestId("bot-regles")).toBeNull();
    expect(screen.getByTestId("bot-faq")).toBeTruthy();
  });

  it("?onglet=officielles ouvre les réponses officielles", () => {
    auth.role = "head_of_ops";
    rendu(<PageBotAuto />, "/admin/auto/faq?onglet=officielles");
    expect(screen.getByTestId("bot-officielles")).toBeTruthy();
  });
});
