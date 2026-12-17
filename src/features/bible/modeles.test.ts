import { beforeEach, describe, expect, it, vi } from "vitest";

const sb = vi.hoisted(() => {
  const requete = { select: vi.fn(), eq: vi.fn(), order: vi.fn() };
  requete.select.mockReturnValue(requete);
  requete.eq.mockReturnValue(requete);
  return { requete, from: vi.fn(() => requete), rpc: vi.fn() };
});
vi.mock("@/lib/supabase/client", () => ({ supabase: { from: sb.from, rpc: sb.rpc } }));

import { changerModelePodz, lireLabelsCentPodz, lireModelesPodz, lireReservesPodz, type PodzModeles } from "./api";
import { estModeleDe, filtrerPodzModeles, handleModele, podzDuLabel, podzParModele, remplacerModeles } from "./modeles";

const PODZ: PodzModeles[] = [
  { slug: "remakes_fathom", nom: "Remakes @fathom0g (Sophia)", modeles: ["fathom0g"] },
  { slug: "remakes_kaja", nom: "Remakes @kaja.learn (Sophia)", modeles: ["kaja.learn", "fathom0g"] },
  { slug: "originaux_adhd", nom: "Originaux adhd (Artura)", modeles: [] },
];

describe("comptes modèles des podz", () => {
  it("un compte s'écrit comme la base l'écrit : sans @, en minuscules", () => {
    expect(handleModele("@Fathom0g")).toBe("fathom0g");
    expect(handleModele("  @@kaja.learn ")).toBe("kaja.learn");
    expect(handleModele("")).toBe("");
  });

  it("pour chaque compte modèle, les podz qui refont ses posts, dans l'ordre des podz et sans doublon", () => {
    const m = podzParModele([...PODZ, { slug: "doublon", nom: "Remakes @kaja.learn (Sophia)", modeles: ["Kaja.Learn"] }]);
    expect(m.get("fathom0g")).toEqual(["Remakes @fathom0g (Sophia)", "Remakes @kaja.learn (Sophia)"]);
    expect(m.get("kaja.learn")).toEqual(["Remakes @kaja.learn (Sophia)"]);
    expect([...m.keys()]).toEqual(["fathom0g", "kaja.learn"]);
    expect(podzParModele([]).size).toBe(0);
  });

  it("la recherche répond par le nom, le slug ou un compte modèle (avec ou sans @)", () => {
    const slugs = (q: string) => filtrerPodzModeles(PODZ, q).map((p) => p.slug);
    expect(slugs("")).toEqual(["remakes_fathom", "remakes_kaja", "originaux_adhd"]);
    expect(slugs("ARTURA")).toEqual(["originaux_adhd"]);
    expect(slugs("remakes_k")).toEqual(["remakes_kaja"]);
    expect(slugs("@fathom0g")).toEqual(["remakes_fathom", "remakes_kaja"]);
    expect(slugs("personne")).toEqual([]);
  });

  it("0996 : le podz d'un label qui ne fait que du podz ; rien pour un label d'import ou sans podz actif", () => {
    const podz: PodzModeles[] = [
      { slug: "remakes_corpse", nom: "Remakes @corpseprize (Sophia + Artura)", modeles: ["corpseprize"], label_id: "l-corpse" },
      { slug: "originaux_adhd", nom: "Originaux adhd (Artura)", modeles: [], label_id: "l-adhd" },
    ];
    const centPodz = new Set(["l-corpse", "l-arrete"]);
    expect(podzDuLabel("l-corpse", centPodz, podz)?.slug).toBe("remakes_corpse");
    // adhd a un podz d'originaux ET des imports : pas 100 % podz, « Importer » y reste un import.
    expect(podzDuLabel("l-adhd", centPodz, podz)).toBeNull();
    // 100 % podz, mais son podz n'est plus actif (absent de la liste des podz actifs).
    expect(podzDuLabel("l-arrete", centPodz, podz)).toBeNull();
    expect(podzDuLabel(null, centPodz, podz)).toBeNull();
    expect(podzDuLabel(undefined, centPodz, podz)).toBeNull();
  });

  it("0996 : un compte est-il déjà un compte modèle du podz (sans @, sans majuscules) ?", () => {
    const corpse: PodzModeles = { slug: "remakes_corpse", nom: "Remakes @corpseprize", modeles: ["corpseprize", "anngela830"] };
    expect(estModeleDe("@Anngela830", corpse)).toBe(true);
    expect(estModeleDe("autre", corpse)).toBe(false);
    expect(estModeleDe("anngela830", null)).toBe(false);
  });

  it("après un geste, le podz touché prend les comptes rendus par la base ; les autres ne bougent pas", () => {
    const apres = remplacerModeles(PODZ, "remakes_kaja", ["kaja.learn"]);
    expect(apres.map((p) => p.modeles)).toEqual([["fathom0g"], ["kaja.learn"], []]);
    expect(apres[0]).toBe(PODZ[0]);
    expect(PODZ[1]!.modeles).toEqual(["kaja.learn", "fathom0g"]);
  });
});

describe("lecture et écriture des comptes modèles", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lit les podz actifs par nom ; un podz sans compte modèle a une liste vide", async () => {
    sb.requete.order.mockResolvedValue({
      data: [
        { slug: "remakes_fathom", nom: "Remakes @fathom0g (Sophia)", actif: true, modeles: ["fathom0g"], label_id: "l-fathom" },
        { slug: "originaux_adhd", nom: "Originaux adhd (Artura)", actif: true, modeles: null },
      ],
      error: null,
    });
    expect(await lireModelesPodz()).toEqual([
      { slug: "remakes_fathom", nom: "Remakes @fathom0g (Sophia)", modeles: ["fathom0g"], label_id: "l-fathom" },
      { slug: "originaux_adhd", nom: "Originaux adhd (Artura)", modeles: [], label_id: null },
    ]);
    expect(sb.from).toHaveBeenCalledWith("pods");
    expect(sb.requete.select).toHaveBeenCalledWith("slug, nom, actif, modeles, label_id");
    expect(sb.requete.eq).toHaveBeenCalledWith("actif", true);
    expect(sb.requete.order).toHaveBeenCalledWith("nom");
  });

  it("0996 : lit les labels qui ne font que du podz dans labels_100_podz ; l'erreur de la base remonte telle quelle", async () => {
    sb.requete.select.mockReturnValueOnce(Promise.resolve({ data: [{ label_id: "l-corpse" }, { label_id: "l-kaja" }], error: null }));
    expect(await lireLabelsCentPodz()).toEqual(["l-corpse", "l-kaja"]);
    expect(sb.from).toHaveBeenCalledWith("labels_100_podz");
    expect(sb.requete.select).toHaveBeenCalledWith("label_id");

    sb.requete.select.mockReturnValueOnce(Promise.resolve({ data: null, error: { message: "permission refusée" } }));
    await expect(lireLabelsCentPodz()).rejects.toThrow("permission refusée");
  });

  it("17/12 (1118) : lit la réserve du podz de chaque label 100 % podz, par id de label ; l'erreur remonte", async () => {
    sb.rpc.mockResolvedValueOnce({
      data: [
        { label_id: "l-kai", pod: "remakes_kai", pod_nom: "Remakes @kai.maxed (Calyra)", pod_actif: true, restants: 30, remakes_7j: 6, par_jour: "0.86" },
        { label_id: "l-bitter", pod: "remakes_bitter", pod_nom: null, pod_actif: null, restants: null, remakes_7j: 0, par_jour: null },
      ],
      error: null,
    });
    const r = await lireReservesPodz();
    expect(sb.rpc).toHaveBeenLastCalledWith("podz_reserve_modeles");
    expect(r.get("l-kai")).toEqual({ pod: "remakes_kai", podNom: "Remakes @kai.maxed (Calyra)", actif: true, restants: 30, parJour: 0.86 });
    expect(r.get("l-bitter")).toEqual({ pod: "remakes_bitter", podNom: null, actif: false, restants: 0, parJour: 0 });

    sb.rpc.mockResolvedValueOnce({ data: null, error: { message: "permission refusée" } });
    await expect(lireReservesPodz()).rejects.toThrow("permission refusée");
  });

  it("ajoute ou retire par podz_modele et rend les comptes du podz ; l'erreur de la base remonte telle quelle", async () => {
    sb.rpc.mockResolvedValueOnce({ data: ["fathom0g", "nouveau"], error: null });
    expect(await changerModelePodz("remakes_fathom", "@Nouveau")).toEqual(["fathom0g", "nouveau"]);
    expect(sb.rpc).toHaveBeenLastCalledWith("podz_modele", { p_pod: "remakes_fathom", p_compte: "@Nouveau", p_action: "ajouter" });

    sb.rpc.mockResolvedValueOnce({ data: null, error: { message: "Podz inconnu : « personne »" } });
    await expect(changerModelePodz("personne", "fathom0g", "retirer")).rejects.toThrow("Podz inconnu : « personne »");
    expect(sb.rpc).toHaveBeenLastCalledWith("podz_modele", { p_pod: "personne", p_compte: "fathom0g", p_action: "retirer" });

    sb.requete.order.mockResolvedValue({ data: null, error: { message: "permission refusée" } });
    await expect(lireModelesPodz()).rejects.toThrow("permission refusée");
  });
});
