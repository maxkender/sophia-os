/**
 * Prompt 22, partie 11 : une phrase en haut de chaque page (les 22 de PAGES_AUTO),
 * en français et en anglais, dans `auto.phrases.<page>`.
 * Elle est posée par PageAuto (en-tête commun) : aucune page n'a à l'écrire elle-même.
 */
import fs from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it } from "vitest";

import i18n from "@/locales";

import { PageAuto } from "./PageAuto";
import { MENU_AUTO, PAGES_AUTO } from "./pages";

// Le texte exact demandé (partie 11) ; Needs you et Logs se sont séparés depuis (prompt 21, U).
// 30/11 (étape 2) : le bouton rouge est dans Réglages ; « Bot » regroupe FAQ, Réponses officielles et Règles des bots.
const TEXTES_EN: Record<string, string> = {
  overview: "The automation's health on one page: Upwork connections, last run of every task, this week. The switches are in Settings.",
  reglages: "Every automation setting: the red button that stops every automatic action, the brakes, the off / test / on switches, Ruul reminders. At the bottom, the pages taken out of the menu.",
  recruits: "Every recruit until their first post: steps, messages sent, next reminder.",
  decisions: "Thursday: Nudge or Recreate, account by account; nothing goes out before Send. Saturday: Kill, Double or Keep; nothing happens before Validate.",
  sent: "Every message the OS sends to recruits and posters, the texts it uses, and the log of everything the automation did.",
  received: "Everything posters write to us, sorted by the OS.",
  payroll: "Monday pay for the week just finished.",
  faq: "What the bot knows, on one page: what it answers on Slack and in the dashboard (FAQ), the answers approved by Max that it gives first, and the rules the bots read.",
};

describe("les phrases en haut des pages (prompt 22, partie 11)", () => {
  beforeEach(async () => {
    await i18n.changeLanguage("en");
  });

  it("chacune des 22 pages a sa phrase, en anglais et en français", () => {
    expect(PAGES_AUTO).toHaveLength(22);
    for (const langue of ["en", "fr"]) {
      const t = i18n.getFixedT(langue);
      for (const p of PAGES_AUTO) {
        const phrase = t(`auto.phrases.${p.cle}`);
        expect(phrase, `${langue} ${p.cle}`).not.toBe(`auto.phrases.${p.cle}`);
        expect(phrase.length, `${langue} ${p.cle}`).toBeGreaterThan(20);
      }
    }
    const fr = i18n.getFixedT("fr");
    const en = i18n.getFixedT("en");
    for (const p of PAGES_AUTO) expect(fr(`auto.phrases.${p.cle}`)).not.toBe(en(`auto.phrases.${p.cle}`));
  });

  it("le texte anglais est celui demandé", () => {
    const t = i18n.getFixedT("en");
    for (const [cle, texte] of Object.entries(TEXTES_EN)) expect(t(`auto.phrases.${cle}`)).toBe(texte);
    expect(t("auto.phrases.sent")).toMatch(/the log of everything the automation did/);
    // Bloc C (2/11) : Needs you devient Problems.
    expect(t("auto.phrases.needs")).toMatch(/One problem per poster and per topic/);
  });

  it.each(PAGES_AUTO.map((p) => p.cle))("%s : le nom et la phrase en haut de la page", (cle) => {
    render(
      <MemoryRouter>
        <PageAuto cle={cle}>
          <p>contenu</p>
        </PageAuto>
      </MemoryRouter>,
    );
    expect(screen.getByText(i18n.t(`auto.phrases.${cle}`))).toBeTruthy();
    expect(screen.getByRole("heading", { name: i18n.t(`auto.pages.${cle}.titre`) })).toBeTruthy();
  });

  it("30/11 (étape 2) : « Bot » et ses onglets ; « Alertes système » ; les pages regroupées n'ont plus de titre", () => {
    const fr = i18n.getFixedT("fr");
    expect(fr("auto.pages.faq.titre")).toBe("Bot");
    expect(["faq", "officielles", "regles"].map((o) => fr(`autoOnglets.bot.onglets.${o}`))).toEqual(["FAQ", "Réponses officielles", "Règles des bots"]);
    expect(fr("autoOnglets.sent.onglets.automatisation")).toBe("Journal de l'automatisation");
    expect(fr("auto.pages.problems.titre")).toBe("Alertes système");
    for (const langue of ["en", "fr"]) {
      const t = i18n.getFixedT(langue);
      for (const mort of ["cartes", "logs", "officielles", "regles_bots"]) {
        expect(t(`auto.pages.${mort}.titre`)).toBe(`auto.pages.${mort}.titre`);
        expect(t(`auto.phrases.${mort}`)).toBe(`auto.phrases.${mort}`);
      }
    }
  });

  it("30/11 : les titres en français suivent le menu, sans nom anglais d'avant", () => {
    const fr = i18n.getFixedT("fr");
    expect(fr("auto.pages.recruits.titre")).toBe("Posteurs");
    expect(fr("auto.pages.recruits.titre")).toBe(fr("auto.menu.posteurs"));
    for (const p of PAGES_AUTO) {
      expect(fr(`auto.phrases.${p.cle}`), p.cle).not.toMatch(/Needs you|Overview|Switches|Messages sent|Weekly decisions/);
    }
    for (const mort of ["qualite", "cohortes", "candidats", "paie_ruul"]) {
      expect(fr(`auto.menu.${mort}`)).toBe(`auto.menu.${mort}`);
      expect(fr(`auto.menuDesc.${mort}`)).toBe(`auto.menuDesc.${mort}`);
    }
  });

  it("OS clair : chaque entrée du menu a son nom et sa phrase, en anglais et en français", () => {
    const menu = fs.readFileSync(path.join(process.cwd(), "src/components/layout/AdminLayout.tsx"), "utf8");
    expect(menu).toContain("description: t(`auto.menuDesc.${m.cle}`)");
    for (const langue of ["en", "fr"]) {
      const t = i18n.getFixedT(langue);
      for (const m of MENU_AUTO) {
        expect(t(`auto.menu.${m.cle}`), `${langue} ${m.cle}`).not.toBe(`auto.menu.${m.cle}`);
        expect(t(`auto.menuDesc.${m.cle}`), `${langue} ${m.cle}`).not.toBe(`auto.menuDesc.${m.cle}`);
      }
    }
  });
});
