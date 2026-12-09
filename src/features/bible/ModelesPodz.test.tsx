import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { PodzModeles } from "./api";
import type { CompteBible } from "./moodboard";

const api = vi.hoisted(() => ({ lireModelesPodz: vi.fn(), changerModelePodz: vi.fn(), lancerRelevesModeles: vi.fn(async () => {}) }));
vi.mock("./api", async (orig) => ({ ...(await orig<typeof import("./api")>()), ...api }));

import { CLE_MODELES } from "./modeles";
import { DialogueCompteModele, DialogueModeles } from "./ModelesPodz";

const BASE: PodzModeles[] = [
  { slug: "remakes_fathom", nom: "Remakes @fathom0g (Sophia)", modeles: ["fathom0g"] },
  { slug: "remakes_kaja", nom: "Remakes @kaja.learn (Sophia)", modeles: ["kaja.learn", "kajastudy"] },
  { slug: "originaux_adhd", nom: "Originaux adhd (Artura)", modeles: [] },
];
/** La base de test : `podz_modele` range le compte sans @ ni lien, en minuscules, et refuse en français un compte invalide. */
let base: PodzModeles[] = BASE;
async function podzModele(pod: string, compte: string, action: "ajouter" | "retirer"): Promise<string[]> {
  const h = compte.trim().replace(/^https?:\/\/(www\.)?tiktok\.com\//, "").replace(/^@+/, "").split(/[/?]/)[0]!.toLowerCase();
  if (!/^[a-z0-9._]{2,24}$/.test(h)) throw new Error(`Compte TikTok invalide : « ${compte} »`);
  const avant = base.find((p) => p.slug === pod)!.modeles;
  const modeles = action === "retirer" ? avant.filter((x) => x !== h) : avant.includes(h) ? avant : [...avant, h];
  base = base.map((p) => (p.slug === pod ? { ...p, modeles } : p));
  return modeles;
}

const compte: CompteBible = {
  id: "c1", handle: "kajastudy", etape: "a_importer", label_propose_id: null, autres_cartes: [], note_import: null, remarque: null, posts: [],
  miniatures_statut: null, miniatures_erreur: null, vues_mediane: null, meilleur_post_vues: null, abonnes: null, ajoute_at: "2026-12-06T08:00:00Z",
};

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });
const rendre = (el: ReactNode, qc = client()) => render(<QueryClientProvider client={qc}>{el}</QueryClientProvider>);
/** La fenêtre comme la page la monte : les podz viennent de la requête des comptes modèles. */
function Banc() {
  const q = useQuery({ queryKey: CLE_MODELES, queryFn: () => api.lireModelesPodz() as Promise<PodzModeles[]> });
  return <DialogueModeles ouvert podz={q.data ?? []} chargement={q.isLoading} erreur={q.isError ? (q.error as Error).message : null} onFermer={() => {}} />;
}
const ligne = (slug: string) => document.querySelector<HTMLElement>(`[data-podz="${slug}"]`)!;
const slugs = () => [...document.querySelectorAll<HTMLElement>("[data-podz]")].map((l) => l.dataset.podz);

beforeEach(() => {
  vi.clearAllMocks();
  base = BASE;
  api.lireModelesPodz.mockImplementation(async () => base);
  api.changerModelePodz.mockImplementation(podzModele);
});

describe("« Comptes modèles des podz »", () => {
  it("une ligne par podz actif (nom, slug, comptes modèles) ; la recherche par podz ou par compte", async () => {
    rendre(<Banc />);
    expect(screen.getByRole("heading", { name: "Comptes modèles des podz" })).toBeInTheDocument();
    expect(screen.getByText(/Leurs posts sont relevés chaque lundi et jeudi ; un compte ajouté est relevé en entier tout de suite \(quelques minutes\)\./)).toBeInTheDocument();
    await waitFor(() => expect(slugs()).toEqual(["remakes_fathom", "remakes_kaja", "originaux_adhd"]));
    expect(screen.getByText("3 podz actifs · 3 comptes modèles")).toBeInTheDocument();
    const fathom = ligne("remakes_fathom");
    expect(fathom).toHaveTextContent("Remakes @fathom0g (Sophia)");
    expect(fathom).toHaveTextContent("remakes_fathom");
    expect(within(fathom).getByRole("link", { name: "@fathom0g" })).toHaveAttribute("href", "https://www.tiktok.com/@fathom0g");
    expect(ligne("originaux_adhd")).toHaveTextContent("Aucun compte modèle");

    const chercher = screen.getByLabelText("Chercher un podz ou un compte");
    fireEvent.change(chercher, { target: { value: "@KajaStudy" } });
    expect(slugs()).toEqual(["remakes_kaja"]);
    fireEvent.change(chercher, { target: { value: "artura" } });
    expect(slugs()).toEqual(["originaux_adhd"]);
    fireEvent.change(chercher, { target: { value: "personne" } });
    expect(slugs()).toEqual([]);
    expect(screen.getByText("Aucun podz ne répond à cette recherche.")).toBeInTheDocument();
  });

  it("✕ retire un compte modèle après confirmation ; la ligne prend ce que la base rend", async () => {
    const confirmer = vi.spyOn(window, "confirm").mockReturnValueOnce(false).mockReturnValueOnce(true);
    rendre(<Banc />);
    await waitFor(() => expect(slugs()).toHaveLength(3));
    const retirer = within(ligne("remakes_kaja")).getByRole("button", { name: "Retirer @kajastudy de Remakes @kaja.learn (Sophia)" });
    fireEvent.click(retirer);
    expect(confirmer).toHaveBeenLastCalledWith("Retirer @kajastudy de Remakes @kaja.learn (Sophia) ? Ses posts ne compteront plus pour ce podz.");
    expect(api.changerModelePodz).not.toHaveBeenCalled();

    fireEvent.click(retirer);
    await waitFor(() => expect(api.changerModelePodz).toHaveBeenCalledWith("remakes_kaja", "kajastudy", "retirer"));
    await waitFor(() => expect(within(ligne("remakes_kaja")).queryByRole("link", { name: "@kajastudy" })).toBeNull());
    expect(within(ligne("remakes_kaja")).getByRole("link", { name: "@kaja.learn" })).toBeInTheDocument();
    expect(screen.getByText("3 podz actifs · 2 comptes modèles")).toBeInTheDocument();
    // Retiré : aucun relevé à lancer.
    expect(api.lancerRelevesModeles).not.toHaveBeenCalled();
    confirmer.mockRestore();
  });

  it("ajoute un @compte ou un lien TikTok (la base le range) ; une erreur de la base se lit sous la ligne, la saisie reste", async () => {
    rendre(<Banc />);
    await waitFor(() => expect(slugs()).toHaveLength(3));
    const fathom = ligne("remakes_fathom");
    const champ = within(fathom).getByLabelText("Compte modèle à ajouter à Remakes @fathom0g (Sophia)");
    const ajouter = within(fathom).getByRole("button", { name: "Ajouter" });
    expect(ajouter).toBeDisabled();

    fireEvent.change(champ, { target: { value: "https://www.tiktok.com/@Studyy.Hackz?lang=fr" } });
    fireEvent.click(ajouter);
    await waitFor(() => expect(api.changerModelePodz).toHaveBeenCalledWith("remakes_fathom", "https://www.tiktok.com/@Studyy.Hackz?lang=fr", "ajouter"));
    expect(await within(ligne("remakes_fathom")).findByRole("link", { name: "@studyy.hackz" })).toHaveAttribute("href", "https://www.tiktok.com/@studyy.hackz");
    expect(champ).toHaveValue("");
    expect(within(ligne("remakes_fathom")).queryByRole("alert")).toBeNull();
    // 1020 : ajouté, son relevé part tout de suite.
    expect(api.lancerRelevesModeles).toHaveBeenCalledTimes(1);

    fireEvent.change(champ, { target: { value: "pas un compte !" } });
    fireEvent.click(ajouter);
    expect(await within(ligne("remakes_fathom")).findByRole("alert")).toHaveTextContent("Compte TikTok invalide : « pas un compte ! »");
    expect(champ).toHaveValue("pas un compte !");
    expect(within(ligne("remakes_kaja")).queryByRole("alert")).toBeNull();
    expect(within(ligne("remakes_fathom")).getAllByRole("link").map((a) => a.textContent)).toEqual(["@fathom0g", "@studyy.hackz"]);
  });

  it("la lecture des podz échoue : la fenêtre dit pourquoi", async () => {
    api.lireModelesPodz.mockRejectedValue(new Error("permission refusée"));
    rendre(<Banc />);
    expect(await screen.findByText("Les podz n'ont pas pu être lus : permission refusée")).toBeInTheDocument();
    expect(screen.queryByText("Aucun podz actif.")).toBeNull();
  });
});

describe("« Compte modèle d'un podz… » depuis une tuile", () => {
  it("on choisit un podz (ceux dont il est déjà le modèle sont grisés) ; ajouté, la liste en cache le prend et la page le dit", async () => {
    const qc = client();
    qc.setQueryData(CLE_MODELES, BASE);
    const onFini = vi.fn();
    const onFermer = vi.fn();
    rendre(<DialogueCompteModele compte={compte} podz={BASE} onFermer={onFermer} onFini={onFini} />, qc);
    expect(screen.getByRole("heading", { name: "Compte modèle d'un podz" })).toBeInTheDocument();
    expect(screen.getByText("Le podz choisi refera les posts de @kajastudy qui ont marché.")).toBeInTheDocument();
    const choix = screen.getByLabelText("Podz");
    expect(within(choix).getByRole("option", { name: "Remakes @kaja.learn (Sophia) · déjà modèle" })).toBeDisabled();
    expect(within(choix).getByRole("option", { name: "Remakes @fathom0g (Sophia)" })).toBeEnabled();
    expect(screen.getByText("Déjà compte modèle de Remakes @kaja.learn (Sophia).")).toBeInTheDocument();
    const ajouter = screen.getByRole("button", { name: "Ajouter" });
    expect(ajouter).toBeDisabled();

    fireEvent.change(choix, { target: { value: "remakes_fathom" } });
    fireEvent.click(ajouter);
    await waitFor(() => expect(onFini).toHaveBeenCalledWith("@kajastudy est un compte modèle de Remakes @fathom0g (Sophia) : ses posts sont relevés en entier, dans quelques minutes."));
    expect(api.changerModelePodz).toHaveBeenCalledWith("remakes_fathom", "kajastudy", "ajouter");
    expect(onFermer).toHaveBeenCalled();
    expect(qc.getQueryData<PodzModeles[]>(CLE_MODELES)!.find((p) => p.slug === "remakes_fathom")!.modeles).toEqual(["fathom0g", "kajastudy"]);
  });

  it("refusé par la base : l'erreur dans la fenêtre, qui reste ouverte ; « Annuler » la ferme", async () => {
    api.changerModelePodz.mockRejectedValueOnce(new Error("Podz inconnu ou arrêté : « originaux_adhd »"));
    const onFini = vi.fn();
    const onFermer = vi.fn();
    rendre(<DialogueCompteModele compte={compte} podz={BASE} onFermer={onFermer} onFini={onFini} />);
    fireEvent.change(screen.getByLabelText("Podz"), { target: { value: "originaux_adhd" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Podz inconnu ou arrêté : « originaux_adhd »");
    expect(onFini).not.toHaveBeenCalled();
    expect(onFermer).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(onFermer).toHaveBeenCalledTimes(1);
  });
});
