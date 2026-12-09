/**
 * 08/12 (Max) : l'ajout de comptes se règle compte par compte. Pour chaque compte collé : on le prend ou pas, son app,
 * son label et sa consigne ; ce qui n'est pas choisi suit le choix de tout l'import. Une consigne de l'import vaut pour
 * tous ses comptes (elle va dans la note d'import, la consigne du compte dans sa remarque).
 */
import type { Section } from "./moodboard";

/** « Comme l'import » : la valeur vide, pour l'app comme pour le label. */
export const COMME_IMPORT = "";
/** Un compte qu'on veut sans label, même si l'import en a un. */
export const SANS_LABEL = "__sans__";

export interface ChoixCompte {
  /** Faux : le compte n'est pas ajouté. */
  prendre: boolean;
  /** Une app (section de la Bible), ou COMME_IMPORT. */
  app: Section | typeof COMME_IMPORT;
  /** La valeur du choix de label (un bloc, « label:<id> »), SANS_LABEL, ou COMME_IMPORT. */
  carte: string;
}

export const CHOIX_DEFAUT: ChoixCompte = { prendre: true, app: COMME_IMPORT, carte: COMME_IMPORT };

export interface GroupeImport {
  /** La valeur du label du groupe : celle de l'import ou celle choisie pour ces comptes ("" : sans label). */
  carte: string;
  /** Les apps du groupe ([] : celles du label). */
  apps: Section[];
  handles: string[];
}

/**
 * Les comptes à ajouter, groupés par label et apps (un appel d'ajout par groupe). `cles` : les comptes dans l'ordre du
 * collage ; `choix` : ce qui a été réglé pour chacun ; `importe` : le label et les apps de tout l'import.
 */
export function groupesImport(
  cles: string[],
  choix: Record<string, ChoixCompte | undefined>,
  importe: { carte: string; apps: Section[] },
): GroupeImport[] {
  const groupes = new Map<string, GroupeImport>();
  for (const h of cles) {
    const c = { ...CHOIX_DEFAUT, ...choix[h] };
    if (!c.prendre) continue;
    const carte = c.carte === COMME_IMPORT ? importe.carte : c.carte === SANS_LABEL ? "" : c.carte;
    const apps = c.app === COMME_IMPORT ? [...importe.apps] : [c.app];
    const cle = `${carte}|${[...apps].sort().join(",")}`;
    const g = groupes.get(cle) ?? { carte, apps, handles: [] };
    if (!g.handles.includes(h)) g.handles.push(h);
    groupes.set(cle, g);
  }
  return [...groupes.values()];
}

/** Le nombre de comptes pris, pour le bouton (« Ajouter 3 comptes »). */
export function nombrePris(cles: string[], choix: Record<string, ChoixCompte | undefined>): number {
  return cles.filter((h) => ({ ...CHOIX_DEFAUT, ...choix[h] }).prendre).length;
}
