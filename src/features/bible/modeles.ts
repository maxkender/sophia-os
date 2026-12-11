/**
 * 6/12 (Max) : les comptes modèles des podz se tiennent depuis la Bible (`pods.modeles`, 0985). Un compte modèle est
 * un compte TikTok dont un podz refait les posts qui ont marché ; rien n'en est importé. Ses posts sont relevés chaque
 * lundi et jeudi ; 8/12 (1020) : un compte ajouté est relevé en entier tout de suite, par l'OS (fonction `pods`).
 */
import { useQueryClient } from "@tanstack/react-query";

import { changerModelePodz, lancerRelevesModeles, type PodzModeles } from "./api";

/** La liste des podz actifs et de leurs comptes modèles : sous « pods », elle se relit avec les pages des podz. */
export const CLE_MODELES = ["pods", "modeles"] as const;

/** Un compte comme la base l'écrit : sans @, en minuscules. */
export const handleModele = (handle: string): string => handle.trim().replace(/^@+/, "").toLowerCase();

/** Pour chaque compte modèle, les noms des podz qui refont ses posts (dans l'ordre des podz). */
export function podzParModele(podz: PodzModeles[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const p of podz) {
    for (const h of p.modeles) {
      const noms = out.get(handleModele(h)) ?? [];
      if (!noms.includes(p.nom)) out.set(handleModele(h), [...noms, p.nom]);
    }
  }
  return out;
}

/** Les podz qui répondent à une recherche : leur nom, leur slug ou l'un de leurs comptes modèles (« @compte » ou « compte »). */
export function filtrerPodzModeles(podz: PodzModeles[], recherche: string): PodzModeles[] {
  const q = handleModele(recherche);
  if (!q) return podz;
  return podz.filter((p) => p.nom.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q) || p.modeles.some((h) => handleModele(h).includes(q)));
}

/**
 * 7/12 (0996) : le podz d'un label qui ne fait que du podz (`labels_100_podz`). « Importer » y ajoute le compte aux
 * comptes modèles de ce podz, rien n'est importé. `null` : un label d'import, ou un label 100 % podz sans podz actif.
 */
export function podzDuLabel(labelId: string | null | undefined, centPodz: ReadonlySet<string>, podz: PodzModeles[]): PodzModeles | null {
  if (!labelId || !centPodz.has(labelId)) return null;
  return podz.find((p) => p.label_id === labelId) ?? null;
}

/** Ce compte est-il déjà un compte modèle de ce podz ? */
export const estModeleDe = (handle: string, podz: PodzModeles | null | undefined): boolean =>
  Boolean(podz?.modeles.some((h) => handleModele(h) === handleModele(handle)));

/** La liste après un geste : le podz touché prend les comptes que la base a rendus, les autres ne bougent pas. */
export function remplacerModeles(podz: PodzModeles[], slug: string, modeles: string[]): PodzModeles[] {
  return podz.map((p) => (p.slug === slug ? { ...p, modeles } : p));
}

/** 8/12 (1020) : les relevés des comptes modèles (`podz_releves_modeles`), sous « pods » eux aussi. */
export const CLE_RELEVES = ["pods", "releves"] as const;

/**
 * Ajouter ou retirer un compte modèle : la liste prend tout de suite ce que la base a rendu, puis tout ce qui dépend
 * des podz (leur page, leurs remakes) est relu. L'erreur de la base remonte telle quelle (en français). Un compte
 * ajouté est relevé tout de suite (1020) : la base l'a mis dans la file, on lance le relevé sans attendre le cron.
 */
export function useChangerModele() {
  const qc = useQueryClient();
  return async (pod: string, compte: string, action: "ajouter" | "retirer"): Promise<string[]> => {
    const modeles = await changerModelePodz(pod, compte, action);
    qc.setQueryData<PodzModeles[]>(CLE_MODELES, (avant) => (avant ? remplacerModeles(avant, pod, modeles) : avant));
    void qc.invalidateQueries({ queryKey: ["pods"] });
    if (action === "ajouter") void lancerRelevesModeles().then(() => qc.invalidateQueries({ queryKey: CLE_RELEVES }));
    return modeles;
  };
}
