import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import i18next from "@/locales";
import { en as enBrut } from "@/locales/en";
import { fr as frBrut } from "@/locales/fr";
import { cleSens, entreDansTribu, etatSens, nettoyerEmoji, nomAvecEmoji, sensOuverts, type LabelTribu } from "@/features/bleo/tribus";

import { AdminBleoTribusPage } from "./AdminBleoTribusPage";

const SOPHIA = "a0000000-0000-4000-8000-000000000001";
const CALYRA = "a0000000-0000-4000-8000-000000000002";
const TRIBU = "70000000-0000-4000-8000-000000000001";
const CROSS = "70000000-0000-4000-8000-000000000002";
const PSYCHO = "1abe1000-0000-4000-8000-000000000001";
const ALPHA = "1abe1000-0000-4000-8000-000000000002";
const SAGACE = "1abe1000-0000-4000-8000-000000000003";
const ASIA = "1abe1000-0000-4000-8000-000000000004";
const DAILYFIT = "1abe1000-0000-4000-8000-000000000005";

function label(l: Partial<LabelTribu> & Pick<LabelTribu, "label_id" | "nom">): LabelTribu {
  return {
    slug: l.nom,
    genre: "homme",
    applications: ["sophia"],
    comptes: 50,
    langues: 20,
    podz_100: false,
    palier_podz: null,
    tribu_id: TRIBU,
    envoie: true,
    recoit: null,
    recoit_effectif: true,
    ...l,
  };
}

const labels: LabelTribu[] = [
  label({ label_id: PSYCHO, nom: "psychologiefaits", comptes: 67 }),
  label({ label_id: ALPHA, nom: "alpha_male", comptes: 102 }),
  label({ label_id: SAGACE, nom: "Sagace", comptes: 23, genre: null, podz_100: true, recoit_effectif: false }),
  label({ label_id: ASIA, nom: "asia_girl", comptes: 1, tribu_id: null, genre: "femme" }),
  label({ label_id: DAILYFIT, nom: "dailyfit_calyra", comptes: 5, tribu_id: null, applications: ["calyra"], podz_100: true, palier_podz: 1 }),
];

const api = vi.hoisted(() => ({
  fermerSens: vi.fn(() => Promise.resolve()),
  rouvrirSens: vi.fn(() => Promise.resolve()),
  mettreLabelDansTribu: vi.fn(() => Promise.resolve()),
  reglerLabelTribu: vi.fn(() => Promise.resolve()),
  retirerLabelDeTribu: vi.fn(() => Promise.resolve()),
  modifierTribu: vi.fn(() => Promise.resolve()),
  creerTribu: vi.fn(() => Promise.resolve()),
  supprimerTribu: vi.fn(() => Promise.resolve()),
}));

vi.mock("@/features/bleo/tribus", async (original) => ({
  ...(await original<typeof import("@/features/bleo/tribus")>()),
  ...api,
  listerTribus: () =>
    Promise.resolve([
      { id: CROSS, nom: "Psycho cross", application_id: null, active: true, emoji: null, note: null, cree_le: "2026-12-14T11:00:00Z", modifie_le: "2026-12-14T11:00:00Z" },
      { id: TRIBU, nom: "Sophia · homme", application_id: SOPHIA, active: false, emoji: "🧠", note: null, cree_le: "2026-12-14T10:00:00Z", modifie_le: "2026-12-14T10:00:00Z" },
    ]),
  listerLabelsTribus: () => Promise.resolve(labels),
  listerFermetures: () =>
    Promise.resolve([{ label_source_id: ALPHA, label_receveur_id: PSYCHO, raison: "pas le même ton", cree_le: "2026-12-14T10:05:00Z" }]),
  listerApplications: () =>
    Promise.resolve([
      { id: SOPHIA, slug: "sophia", nom: "Sophia", actif: true },
      { id: CALYRA, slug: "calyra", nom: "Calyra", actif: true },
    ]),
}));

function rendre() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <AdminBleoTribusPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("tribus : l'état d'un sens", () => {
  const [psycho, alpha, sagace] = labels;
  const fermes = new Set([cleSens(ALPHA, PSYCHO)]);

  it("un sens fermé ne ferme pas l'autre", () => {
    expect(etatSens(alpha, psycho, fermes)).toBe("ferme");
    expect(etatSens(psycho, alpha, fermes)).toBe("ouvert");
  });

  it("un label 100 % podz en auto ne reçoit pas, mais envoie", () => {
    expect(etatSens(psycho, sagace, fermes)).toBe("pas_recoit");
    expect(etatSens(sagace, psycho, fermes)).toBe("ouvert");
  });

  it("un label qui n'envoie pas ferme ses sens sortants, et le sien propre ne compte pas", () => {
    expect(etatSens({ ...psycho, envoie: false }, alpha, new Set())).toBe("pas_envoie");
    expect(etatSens(psycho, psycho, new Set())).toBe("meme");
    // psycho → alpha, sagace → psycho, sagace → alpha ; alpha → psycho est fermé, rien vers sagace.
    expect(sensOuverts([psycho, alpha, sagace], fermes)).toBe(3);
  });
});

describe("tribus : l'appli", () => {
  it("une tribu cross-app prend tous les labels, une tribu d'appli ceux qui la servent", () => {
    expect(entreDansTribu({ applications: ["calyra"] }, null)).toBe(true);
    expect(entreDansTribu({ applications: ["calyra"] }, "sophia")).toBe(false);
    expect(entreDansTribu({ applications: ["artura", "sophia"] }, "sophia")).toBe(true);
  });
});

describe("tribus : l'emoji", () => {
  it("vide donne aucun emoji, un texte sans pictogramme est refusé", () => {
    expect(nettoyerEmoji("  ")).toBeNull();
    expect(nettoyerEmoji(" 🦁 ")).toBe("🦁");
    expect(nettoyerEmoji("👩‍🎓")).toBe("👩‍🎓");
    expect(nettoyerEmoji("🇫🇷")).toBe("🇫🇷");
    expect(nettoyerEmoji("abc")).toBeUndefined();
    expect(nettoyerEmoji("🧠".repeat(9))).toBeUndefined();
  });

  it("le nom d'une tribu dans les listes porte son emoji", () => {
    expect(nomAvecEmoji({ nom: "Artura", emoji: "🎨" })).toBe("🎨 Artura");
    expect(nomAvecEmoji({ nom: "Artura", emoji: null })).toBe("Artura");
  });
});

describe("page Tribus", () => {
  beforeAll(async () => {
    await i18next.changeLanguage("fr");
  });
  beforeEach(() => {
    Object.values(api).forEach((f) => f.mockClear());
  });

  it("montre la tribu, ses réglages et les labels hors tribu", async () => {
    rendre();
    const carte = await screen.findByTestId("tribu-Sophia · homme");
    expect(within(carte).getByText("Proposée")).toBeTruthy();
    expect(within(carte).getByText(/3 labels · 2 reçoivent · sens ouverts : 3 · fermés à la main : 1/)).toBeTruthy();
    expect(within(carte).getByLabelText("Sagace reçoit les patates de la tribu")).toHaveProperty("value", "auto");
    expect(within(carte).getByText("Auto (non : 100 % podz)")).toBeTruthy();
    expect(screen.getByText("Labels hors tribu (2)")).toBeTruthy();
    // dailyfit_calyra ne sert que Calyra : seule la tribu cross-app lui est ouverte.
    const dailyfit = screen.getByLabelText("Mettre dailyfit_calyra dans une tribu");
    expect([...dailyfit.querySelectorAll("option")].map((o) => o.textContent)).toEqual(["Choisir une tribu…", "Psycho cross"]);
    const asia = screen.getByLabelText("Mettre asia_girl dans une tribu");
    expect([...asia.querySelectorAll("option")].map((o) => o.textContent)).toEqual([
      "Choisir une tribu…",
      "Psycho cross",
      "🧠 Sophia · homme",
    ]);
  });

  it("une tribu cross-app accepte les labels de toutes les applis", async () => {
    rendre();
    const cross = await screen.findByTestId("tribu-Psycho cross");
    expect(within(cross).getByLabelText("Appli de la tribu Psycho cross")).toHaveProperty("value", "");
    const ajout = within(cross).getByLabelText("Ajouter un label à la tribu Psycho cross");
    const options = [...ajout.querySelectorAll("option")].map((o) => o.textContent);
    expect(options[0]).toBe("Ajouter un label…");
    expect(options).toContain("dailyfit_calyra (5 comptes)");
    expect(options).toContain("alpha_male (102 comptes) : quitte 🧠 Sophia · homme");
    fireEvent.change(ajout, { target: { value: DAILYFIT } });
    fireEvent.click(within(cross).getByRole("button", { name: /Ajouter/ }));
    await waitFor(() => expect(api.mettreLabelDansTribu).toHaveBeenCalledWith(DAILYFIT, CROSS));
  });

  it("passer une tribu en cross-app, ou lui donner une appli", async () => {
    rendre();
    const carte = await screen.findByTestId("tribu-Sophia · homme");
    const appli = within(carte).getByLabelText("Appli de la tribu Sophia · homme");
    expect(appli).toHaveProperty("value", SOPHIA);
    // Une tribu Sophia ne propose pas les labels Calyra.
    const ajout = within(carte).getByLabelText("Ajouter un label à la tribu Sophia · homme");
    expect([...ajout.querySelectorAll("option")].map((o) => o.textContent)).not.toContain("dailyfit_calyra (5 comptes)");
    fireEvent.change(appli, { target: { value: "" } });
    await waitFor(() => expect(api.modifierTribu).toHaveBeenCalledWith(TRIBU, { application_id: null }));
    fireEvent.change(appli, { target: { value: CALYRA } });
    await waitFor(() => expect(api.modifierTribu).toHaveBeenCalledWith(TRIBU, { application_id: CALYRA }));
  });

  it("un clic dans la matrice ferme un sens ouvert et rouvre un sens fermé", async () => {
    rendre();
    const carte = await screen.findByTestId("tribu-Sophia · homme");
    fireEvent.click(
      within(carte).getByLabelText("Les comptes de alpha_male peuvent poster les patates de psychologiefaits (clic : fermer)"),
    );
    await waitFor(() => expect(api.fermerSens).toHaveBeenCalledWith(PSYCHO, ALPHA, null));
    fireEvent.click(
      within(carte).getByLabelText("Fermé : les comptes de psychologiefaits ne postent pas les patates de alpha_male (clic : rouvrir)"),
    );
    await waitFor(() => expect(api.rouvrirSens).toHaveBeenCalledWith(ALPHA, PSYCHO));
  });

  it("forcer la réception d'un label 100 % podz, et ranger un label hors tribu", async () => {
    rendre();
    const carte = await screen.findByTestId("tribu-Sophia · homme");
    fireEvent.change(within(carte).getByLabelText("Sagace reçoit les patates de la tribu"), { target: { value: "oui" } });
    await waitFor(() => expect(api.reglerLabelTribu).toHaveBeenCalledWith(SAGACE, { recoit: true }));
    const mettre = screen.getByLabelText("Mettre asia_girl dans une tribu");
    expect(within(mettre).getByText("🧠 Sophia · homme")).toBeTruthy();
    fireEvent.change(mettre, { target: { value: TRIBU } });
    await waitFor(() => expect(api.mettreLabelDansTribu).toHaveBeenCalledWith(ASIA, TRIBU));
  });

  it("fermer un sens entre deux labels depuis le formulaire, avec sa raison", async () => {
    rendre();
    await screen.findByTestId("tribu-Sophia · homme");
    fireEvent.change(screen.getByLabelText("Les comptes de…"), { target: { value: PSYCHO } });
    fireEvent.change(screen.getByLabelText("Label d'origine…"), { target: { value: SAGACE } });
    fireEvent.change(screen.getByLabelText("Raison (facultatif)"), { target: { value: "trop loin" } });
    fireEvent.click(screen.getByRole("button", { name: "Fermer ce sens" }));
    await waitFor(() => expect(api.fermerSens).toHaveBeenCalledWith(SAGACE, PSYCHO, "trop loin"));
    expect(screen.getByText("pas le même ton")).toBeTruthy();
  });

  it("choisir l'emoji d'une tribu, en taper un autre, ou l'enlever", async () => {
    rendre();
    const carte = await screen.findByTestId("tribu-Sophia · homme");
    const bouton = within(carte).getByRole("button", { name: "Choisir l'emoji de la tribu Sophia · homme" });
    expect(bouton.textContent).toBe("🧠");
    fireEvent.click(bouton);
    fireEvent.click(within(carte).getByRole("button", { name: "🦁" }));
    await waitFor(() => expect(api.modifierTribu).toHaveBeenCalledWith(TRIBU, { emoji: "🦁" }));

    fireEvent.click(bouton);
    const autre = within(carte).getByLabelText("Autre emoji…");
    fireEvent.change(autre, { target: { value: "abc" } });
    expect(within(carte).getByRole("button", { name: "OK" })).toHaveProperty("disabled", true);
    fireEvent.change(autre, { target: { value: "🐉" } });
    fireEvent.click(within(carte).getByRole("button", { name: "OK" }));
    await waitFor(() => expect(api.modifierTribu).toHaveBeenCalledWith(TRIBU, { emoji: "🐉" }));

    fireEvent.click(bouton);
    expect(within(carte).getByRole("dialog")).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(within(carte).queryByRole("dialog")).toBeNull();
    fireEvent.click(bouton);
    fireEvent.click(within(carte).getByRole("button", { name: "Aucun" }));
    await waitFor(() => expect(api.modifierTribu).toHaveBeenCalledWith(TRIBU, { emoji: null }));
  });

  it("créer une tribu avec son emoji", async () => {
    rendre();
    await screen.findByTestId("tribu-Sophia · homme");
    fireEvent.click(screen.getByRole("button", { name: "Choisir l'emoji de la nouvelle tribu" }));
    fireEvent.click(screen.getAllByRole("button", { name: "🎨" })[0]);
    fireEvent.change(screen.getByLabelText("Nom de la tribu"), { target: { value: "Artura · fille" } });
    fireEvent.change(screen.getByLabelText("Appli"), { target: { value: SOPHIA } });
    fireEvent.click(screen.getByRole("button", { name: /Créer/ }));
    await waitFor(() => expect(api.creerTribu).toHaveBeenCalledWith("Artura · fille", SOPHIA, "🎨"));
  });

  it("une tribu créée sans appli est cross-app", async () => {
    rendre();
    await screen.findByTestId("tribu-Sophia · homme");
    expect(screen.getByLabelText("Appli")).toHaveProperty("value", "");
    fireEvent.change(screen.getByLabelText("Nom de la tribu"), { target: { value: "Psycho" } });
    fireEvent.click(screen.getByRole("button", { name: /Créer/ }));
    await waitFor(() => expect(api.creerTribu).toHaveBeenCalledWith("Psycho", null, null));
  });

  it("supprimer une tribu demande confirmation", async () => {
    rendre();
    const carte = await screen.findByTestId("tribu-Sophia · homme");
    const confirmer = vi.spyOn(window, "confirm").mockReturnValueOnce(false);
    fireEvent.click(within(carte).getByRole("button", { name: /Supprimer/ }));
    expect(confirmer).toHaveBeenCalled();
    expect(api.supprimerTribu).not.toHaveBeenCalled();
    confirmer.mockRestore();
  });
});

describe("tribus : textes", () => {
  it("le bloc bleo.tribus a les mêmes clés en FR et en EN", () => {
    const cles = (o: unknown, p = ""): string[] =>
      Object.entries(o as Record<string, unknown>).flatMap(([k, v]) =>
        v && typeof v === "object" ? cles(v, `${p}${k}.`) : [`${p}${k}`],
      );
    const fr = (frBrut.translation as { bleo: { tribus: unknown } }).bleo.tribus;
    const en = (enBrut.translation as { bleo: { tribus: unknown } }).bleo.tribus;
    expect(cles(en).sort()).toEqual(cles(fr).sort());
  });
});
