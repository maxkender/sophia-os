import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import i18n from "@/locales";

import type { ApercuPodz, PodzDuLabel, ReleveModele } from "./apercuPodz";

const api = vi.hoisted(() => ({
  changerModelePodz: vi.fn(),
  lancerRelevesModeles: vi.fn(async () => {}),
  lireRelevesPodz: vi.fn(),
}));
vi.mock("@/features/bible/api", async (orig) => ({
  ...(await orig<typeof import("@/features/bible/api")>()),
  changerModelePodz: api.changerModelePodz,
  lancerRelevesModeles: api.lancerRelevesModeles,
}));
vi.mock("./apercuPodz", async (orig) => ({ ...(await orig<typeof import("./apercuPodz")>()), lireRelevesPodz: api.lireRelevesPodz }));

import { ModelesPodzLabel } from "./ModelesPodzLabel";

const PODZ: PodzDuLabel = { slug: "page_blanche", nom: "Page blanche", actif: true, modeles: ["amayareading", "mind.in.motionx", "detourdares"] };
const releve = (o: Partial<ReleveModele>): ReleveModele => ({
  pod: "page_blanche", compte: "amayareading", statut: "fini", demandeLe: "2026-12-08T14:00:00Z", finiLe: "2026-12-08T14:03:00Z",
  posts: 66, posts10k: 30, erreur: null, ...o,
});

/** La base de test : `podz_modele` range le compte sans @ ni lien, en minuscules ; un compte ajouté part en relevé. */
let modeles: string[] = [];
let releves: ReleveModele[] = [];
async function podzModele(_pod: string, compte: string, action: "ajouter" | "retirer"): Promise<string[]> {
  const h = compte.trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//, "").replace(/^@+/, "").split(/[/?]/)[0]!.toLowerCase();
  if (!/^[a-z0-9._]{2,24}$/.test(h)) throw new Error(`compte TikTok invalide : « ${compte} »`);
  // 1022 : un compte modèle d'un autre podz actif est refusé.
  if (action === "ajouter" && h === "fraserparkinson0" && !modeles.includes(h)) {
    throw new Error("@fraserparkinson0 est déjà référencé dans le podz « Originaux adhd (Artura) » (originaux_adhd) : retire-le de ce podz d'abord.");
  }
  if (action === "retirer") {
    modeles = modeles.filter((x) => x !== h);
  } else if (!modeles.includes(h)) {
    modeles = [...modeles, h];
    releves = [releve({ compte: h, statut: "a_lancer", demandeLe: "2026-12-08T15:00:00Z", finiLe: null, posts: null, posts10k: null }), ...releves];
  }
  return modeles;
}

function rendre() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const apercu: ApercuPodz = { podz: [PODZ], contenus: [] };
  qc.setQueryData(["label-podz-apercu", "L1"], apercu);
  render(
    <QueryClientProvider client={qc}>
      <ModelesPodzLabel labelId="L1" podz={[PODZ]} />
    </QueryClientProvider>,
  );
  return qc;
}
const pastille = (h: string) => document.querySelector<HTMLElement>(`[data-modele="${h}"]`)!;

beforeEach(async () => {
  vi.clearAllMocks();
  await i18n.changeLanguage("fr");
  modeles = [...PODZ.modeles];
  releves = [
    releve({}),
    releve({ compte: "detourdares", statut: "echec", posts: 0, posts10k: 0, erreur: "aucun post lu : compte privé, renommé ou supprimé ?" }),
    // Un relevé plus ancien du même compte : seul le dernier compte.
    releve({ compte: "detourdares", statut: "fini", demandeLe: "2026-12-01T10:00:00Z" }),
  ];
  api.changerModelePodz.mockImplementation(podzModele);
  api.lireRelevesPodz.mockImplementation(async () => releves);
});

describe("Comptes modèles du podz sur la page d'un label (1020)", () => {
  it("chaque compte dit où en est son relevé ; un compte jamais relevé par l'OS reste « modèle du podz »", async () => {
    rendre();
    await waitFor(() => expect(pastille("amayareading")).toHaveTextContent("66 posts relevés · 30 à 10 k+"));
    expect(within(pastille("amayareading")).getByRole("link", { name: "@amayareading" })).toHaveAttribute("href", "https://www.tiktok.com/@amayareading");
    expect(pastille("detourdares")).toHaveTextContent("relevé raté");
    expect(within(pastille("detourdares")).getByText("relevé raté")).toHaveAttribute("title", "aucun post lu : compte privé, renommé ou supprimé ?");
    expect(pastille("mind.in.motionx")).toHaveTextContent("modèle du podz");
    expect(api.lireRelevesPodz).toHaveBeenCalledWith(["page_blanche"]);
  });

  it("ajouter un lien TikTok : la base le range, son relevé est lancé tout de suite et la pastille le dit", async () => {
    const qc = rendre();
    const champ = screen.getByLabelText("Compte modèle à ajouter à Page blanche");
    const ajouter = screen.getByRole("button", { name: "Ajouter" });
    expect(ajouter).toBeDisabled();

    fireEvent.change(champ, { target: { value: "https://www.tiktok.com/@Healthy.Reads?lang=fr" } });
    fireEvent.click(ajouter);
    await waitFor(() => expect(api.changerModelePodz).toHaveBeenCalledWith("page_blanche", "https://www.tiktok.com/@Healthy.Reads?lang=fr", "ajouter"));
    expect(await screen.findByRole("status")).toHaveTextContent("@healthy.reads ajouté : ses posts sont relevés et entrent dans la liste du podz dans quelques minutes.");
    expect(api.lancerRelevesModeles).toHaveBeenCalledTimes(1);
    expect(champ).toHaveValue("");
    // L'aperçu du label prend les comptes que la base a rendus.
    expect(qc.getQueryData<ApercuPodz>(["label-podz-apercu", "L1"])!.podz[0]!.modeles).toEqual([...PODZ.modeles, "healthy.reads"]);
  });

  it("un compte déjà modèle : rien de nouveau, la page le dit ; une erreur de la base se lit, la saisie reste", async () => {
    rendre();
    const champ = screen.getByLabelText("Compte modèle à ajouter à Page blanche");
    fireEvent.change(champ, { target: { value: "@AmayaReading" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(await screen.findByRole("status")).toHaveTextContent("@amayareading est déjà un compte modèle de ce podz.");

    fireEvent.change(champ, { target: { value: "pas un compte !" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("compte TikTok invalide : « pas un compte ! »");
    expect(champ).toHaveValue("pas un compte !");
  });

  it("1022 : un compte déjà modèle d'un autre podz est refusé, la page dit lequel ; aucun relevé n'est lancé", async () => {
    rendre();
    const champ = screen.getByLabelText("Compte modèle à ajouter à Page blanche");
    fireEvent.change(champ, { target: { value: "https://www.tiktok.com/@fraserparkinson0" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "@fraserparkinson0 est déjà référencé dans le podz « Originaux adhd (Artura) » (originaux_adhd) : retire-le de ce podz d'abord.",
    );
    expect(document.querySelector('[data-modele="fraserparkinson0"]')).toBeNull();
    expect(api.lancerRelevesModeles).not.toHaveBeenCalled();
  });

  it("✕ retire un compte après confirmation, sans lancer de relevé", async () => {
    const confirmer = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    rendre();
    const retirer = screen.getByRole("button", { name: "Retirer @detourdares de Page blanche" });
    fireEvent.click(retirer);
    expect(confirmer).toHaveBeenLastCalledWith("Retirer @detourdares de Page blanche ? Ses posts ne compteront plus pour ce podz.");
    expect(api.changerModelePodz).not.toHaveBeenCalled();

    fireEvent.click(retirer);
    await waitFor(() => expect(api.changerModelePodz).toHaveBeenCalledWith("page_blanche", "detourdares", "retirer"));
    expect(api.lancerRelevesModeles).not.toHaveBeenCalled();
    confirmer.mockRestore();
  });
});
