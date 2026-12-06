/**
 * L'espace du Head of Ops : la coquille de l'admin, restreinte à ses pages.
 *
 * SOURCE DE VÉRITÉ UNIQUE, lue à la fois par le routeur et par la barre de
 * navigation. Les deux doivent dire la même chose : un menu qui cache une page
 * que la route laisse passer n'est pas une restriction, c'est un mensonge
 * d'interface, et c'est exactement ce qui arrive quand la liste est recopiée à
 * deux endroits. Un test vérifie que le routeur lit bien cette liste.
 *
 * ATTENTION, CE N'EST PAS UNE FRONTIÈRE DE SÉCURITÉ. Le Head of Ops a les mêmes droits
 * de données que l'admin en base (`is_admin()` le reconnaît, voir la migration
 * 0260) : il peut donc lire et écrire via l'API ce que ces pages ne lui
 * montrent pas. La restriction est volontairement cosmétique, c'est le choix
 * qui a été fait. Pour en faire une vraie frontière il faudrait des policies
 * RLS distinctes table par table.
 *
 * À NE PAS CONFONDRE avec le directing manager, qui est un autre rôle, plus
 * ancien, et qui n'a RIEN de tout ceci : il garde son seul espace recrutement.
 */

import { PAGES_AUTO } from "@/features/auto/pages";

/** Les pages de l'espace admin ouvertes au Head of Ops. */
export const ROUTES_HO: readonly string[] = [
  // Prompt 22 : Recruitment Automation, les 22 pages de PAGES_AUTO (Réglages et Messages
  // envoyés en lecture : interrupteurs et textes admin seulement, vérifiés en base). 30/11
  // (étape 2) : les cartes Problèmes, le Journal et les Réponses officielles, qu'il voyait,
  // sont des sections ou onglets de Problèmes, Messages envoyés et Bot (il les voit toujours).
  ...PAGES_AUTO.map((p) => p.to),
  "/admin/calendrier", // Schedule
  "/admin/posters", // Posters
  "/admin/posts-links", // Posts & links (contestations, sorties de Disputes le 31/10)
  "/admin/quality-feedback", // Quality feedback (retours contestés, sortis de Disputes le 31/10)
  "/admin/file-reviews", // Today's queue
  "/admin/parrainages", // Referrals
  "/admin/documents", // Documents, en écriture
  "/admin/comment-masters", // Comment masters : changer qui commente, suivre les bonus
  "/admin/comment-masters/suivi", // Comment Masters · suivi : les Done par Comment Master (0373)
  "/admin/slack", // Slack à relier : les posteurs sans compte Slack connu (0381)
  // Sans ces deux-là, Schedule est un cul-de-sac : elle renvoie vers la fiche
  // d'un créateur, qui renvoie vers le détail d'un post.
  "/admin/createurs/:compteId",
  "/admin/posts/:id",
];

/** Où atterrit un Head of Ops : sa première page, pas le pilotage qui lui est fermé. */
export const ACCUEIL_HO = "/admin/calendrier";

/** Une entrée de menu est-elle visible pour un Head of Ops ? */
export function hoVoitLien(to: string): boolean {
  return ROUTES_HO.includes(to);
}
