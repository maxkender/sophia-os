/**
 * Tirage de l'identité d'un compte (pseudo, nom affiché, bio) : pur, sans base
 * ni réseau, pour être testé (08/12, docs/realisme-identites.md).
 *
 * Une personne d'abord : prénom selon la LANGUE et le GENRE du compte, un
 * second prénom, un diminutif, un nom de famille accordé au genre. Puis :
 *  - le @, en quatre tirages (persona_handle.ts) : une base parmi huit sortes,
 *    zéro à trois déformations, les séparateurs, un nombre une fois sur deux ;
 *  - le nom affiché, tiré à part (persona_affichage.ts) ;
 *  - la bio, un à trois morceaux, jamais vide (persona_bios.ts).
 * Le thème du label ne touche plus le @ : un vrai @ ne parle pas d'un sujet.
 * Il ne reste que dans la phrase de la bio.
 */
import { themeMotsDuLabel, type Genre } from "./label_theme.ts";
import { nomDeFamille, replier, tirerNomAffiche } from "./persona_affichage.ts";
import { composerBio } from "./persona_bios.ts";
import { NOMS_PAR_LANGUE } from "./persona_donnees.ts";
import {
  HANDLE_MAX,
  MOTS_QUOTIDIEN,
  MOTS_QUOTIDIEN_F,
  MOTS_QUOTIDIEN_H,
  tirerDiminutif,
  tirerHandle,
} from "./persona_handle.ts";

export { HANDLE_MAX };

type Hasard = () => number;

/** La racine d'un @ : sans ses chiffres de fin, en minuscules. */
export function racineHandle(handle: string): string {
  return handle.replace(/\d+$/, "").toLowerCase();
}

export interface EntreeIdentite {
  langue: string;
  genre: Genre;
  labelNom?: string | null;
  /** Racines de @ déjà prises dans la base (voir `racineHandle`). */
  racinesPrises: Set<string>;
  /** Noms affichés déjà pris, en minuscules. */
  nomsPris: Set<string>;
  annee: number;
}

const ESSAIS = 400;

export function composerIdentite(
  entree: EntreeIdentite,
  hasard: Hasard = Math.random,
): { handle: string; nom: string; bio: string } {
  const jeu = NOMS_PAR_LANGUE[entree.langue] ?? NOMS_PAR_LANGUE.en!;
  const prenoms = entree.genre === "homme" ? jeu.prenomsH : jeu.prenomsF;
  const mots = entree.genre === "homme"
    ? [...MOTS_QUOTIDIEN, ...MOTS_QUOTIDIEN_H]
    : [...MOTS_QUOTIDIEN, ...MOTS_QUOTIDIEN_F];
  const tirer = <T>(liste: readonly T[], defaut: T): T => liste[Math.floor(hasard() * liste.length)] ?? defaut;

  let choisi: { handle: string; nom: string; prenom: string } | null = null;
  let secours: { handle: string; nom: string; prenom: string } | null = null;
  for (let essai = 0; essai < ESSAIS && !choisi; essai += 1) {
    const prenom = tirer(prenoms, "alex");
    let prenom2 = tirer(prenoms, "sam");
    if (prenom2 === prenom) prenom2 = tirer(prenoms, "sam");
    const nomListe = tirer(jeu.noms, "martin");
    // Le @ est en ASCII : le prénom y perd ses accents comme le nom (« zoe », « dabrowska »).
    const prenomAscii = replier(prenom, entree.langue).replace(/[^a-z0-9]/g, "") || "alex";
    const diminutif = tirerDiminutif(prenomAscii, hasard);
    const { ascii: nomAscii } = nomDeFamille(nomListe, entree.langue, entree.genre);
    const { handle } = tirerHandle(
      { prenom: prenomAscii, diminutif, nomFamille: nomAscii, genre: entree.genre, langue: entree.langue },
      hasard,
    );
    const nom = tirerNomAffiche(
      { prenom, prenom2, diminutif, nomListe, handle, langue: entree.langue, genre: entree.genre, mots },
      hasard,
    );
    const candidat = { handle, nom, prenom };
    secours ??= candidat;
    if (entree.racinesPrises.has(racineHandle(handle))) continue;
    if (essai < ESSAIS / 2 && entree.nomsPris.has(nom.toLowerCase())) continue;
    choisi = candidat;
  }
  // Tout est pris (jamais vu) : la première racine tirée, que seuls ses chiffres distingueront.
  const retenu = choisi ?? {
    ...secours!,
    handle: `${racineHandle(secours!.handle).slice(0, HANDLE_MAX - 3)}${Math.floor(hasard() * 900) + 100}`,
  };
  const bio = composerBio(
    { prenom: retenu.prenom, langue: entree.langue, theme: themeMotsDuLabel(entree.labelNom), annee: entree.annee },
    hasard,
  );
  return { handle: retenu.handle, nom: retenu.nom, bio };
}
