/**
 * Prompt 22 : la section « Recruitment Automation » du menu admin. SOURCE
 * UNIQUE des 22 pages (lue par le menu, le routeur et les tests) et des
 * anciennes adresses, qui redirigent : aucun lien cassé.
 */

/**
 * Les clés des pages (titre et phrase : `auto.pages.<clé>.titre`, `auto.phrases.<clé>`).
 * 30/11 (nettoyage, étape 2) : les cartes Problèmes, le Journal, les Réponses officielles et
 * les Règles des bots ne sont plus des pages (onglets ou sections d'une autre page, adresses redirigées).
 */
export type PageAuto = "aujourdhui" | "reglages" | "overview" | "recruits" | "cohorts" | "decisions" | "sent" | "received" | "needs" | "problems" | "disputes" | "payroll" | "rapport_kills" | "bonus" | "candidats_ruul" | "ruul_suivi" | "upwork_ajouter" | "faq" | "support" | "parrainage" | "slack" | "qualite"
  // 03/12 (Max) : Mellow, admin seulement : hors de PAGES_AUTO (donc hors de ROUTES_HO), au menu après Ruul.
  | "mellow";

export const PAGES_AUTO: readonly { cle: PageAuto; to: string }[] = [
  // 12/11 (OS clair) : ce que Max doit faire maintenant, et toutes les anciennes pages rangées.
  { cle: "aujourdhui", to: "/admin/auto/aujourdhui" },
  { cle: "reglages", to: "/admin/auto/reglages" },
  { cle: "overview", to: "/admin/auto" },
  { cle: "recruits", to: "/admin/auto/recruits" },
  // Les tableaux de bord des cohortes (lecture seule) : la prochaine sera-t-elle prête, comment ont fait les passées.
  { cle: "cohorts", to: "/admin/auto/cohorts" },
  { cle: "decisions", to: "/admin/auto/decisions" },
  { cle: "sent", to: "/admin/auto/sent" },
  { cle: "received", to: "/admin/auto/received" },
  // Bloc C (2/11) : « Problèmes » remplace Needs you (un problème par posteur et par catégorie).
  // Les anciennes adresses (needs-you, needs-you-ancien, problemes-v2, problemes-cartes) redirigent ici ;
  // 30/11 (étape 2) : l'autonomie des bots, leurs actions à annuler, leurs stats, les problèmes fermés
  // et « Relire maintenant » (l'ancienne vue des cartes) sont des sections de cette page.
  { cle: "needs", to: "/admin/auto/problemes" },
  // « Alertes système » : seulement les alertes graves (messages bloqués, trop d'appels à l'API, panne), avec une piste de débogage.
  { cle: "problems", to: "/admin/auto/problems" },
  // Prompt 21, R : quand un posteur dit que l'OS s'est trompé (entre Messages received et Payroll).
  { cle: "disputes", to: "/admin/auto/disputes" },
  // Le bloc Ruul (lot de la semaine) est dans Paie ; l'ancienne page Paie Ruul y redirige.
  { cle: "payroll", to: "/admin/auto/payroll" },
  // 18/11 (Max) : le rapport des kills du samedi et le contrôle de toute la base.
  { cle: "rapport_kills", to: "/admin/auto/rapport-kills" },
  // 8/11 : les bonus (Comment Masters, parrainage, manuels), à valider puis envoyés au clic.
  { cle: "bonus", to: "/admin/auto/bonus" },
  // 9/11 (0577) : les posteurs du site payés par Ruul, de la candidature à la 1re paie.
  { cle: "candidats_ruul", to: "/admin/auto/candidats-ruul" },
  // 10/11 : Ruul, les posteurs à ajouter dans Ruul (puis le suivi complet, partie 6).
  { cle: "ruul_suivi", to: "/admin/auto/ruul" },
  // 17/11 (Max) : les posteurs qui demandent à être payés par Upwork (exception), lien de profil vérifié par le support.
  { cle: "upwork_ajouter", to: "/admin/auto/upwork-a-ajouter" },
  // 30/11 (étape 2) : « Bot », ce que le bot sait, en onglets : FAQ, Réponses officielles, Règles des bots (admin).
  { cle: "faq", to: "/admin/auto/faq" },
  // 11/11 (0671) : ce que demandent les posteurs (Help, Slack) : Problems et Questions, réponse en un clic.
  { cle: "support", to: "/admin/auto/support" },
  { cle: "parrainage", to: "/admin/auto/parrainage" },
  // 8/11 : les personnes désactivées dans l'OS encore membres actifs de Slack.
  { cle: "slack", to: "/admin/auto/retirer-slack" },
  // 21/11 (Max, point 10) : le rapport qualité du support ; hors du menu (Réglages › anciennes pages).
  { cle: "qualite", to: "/admin/auto/qualite" },
];

/** 03/12 : la page Mellow (admin seulement, route sous la porte admin du routeur). */
export const CHEMIN_MELLOW = "/admin/auto/mellow";

export const cheminAuto = (cle: PageAuto): string => PAGES_AUTO.find((p) => p.cle === cle)!.to;

/**
 * 5/11 : Weekly decisions est LA page où Max décide (jeudi, samedi, dimanche,
 * « À décider maintenant ») ; Problèmes est le quotidien. Alertes système et
 * Disputes restent hors du menu ; leurs adresses restent ouvertes (rien n'est supprimé).
 */
export const HORS_MENU: readonly PageAuto[] = ["problems", "disputes"];

/**
 * 12/11 (OS clair) : le menu de la section, 10 entrées. Les autres pages restent
 * ouvertes (même adresse) et rangées dans Réglages › Anciennes pages.
 * Posteurs, Ruul, Décisions et Paie pointent vers les pages actuelles jusqu'à leur refonte.
 */
export type EntreeMenuAuto = "aujourdhui" | "problemes" | "posteurs" | "ruul" | "mellow" | "upwork" | "decisions" | "rapport_kills" | "paie" | "support" | "reglages";
export const MENU_AUTO: readonly { cle: EntreeMenuAuto; to: string; page: PageAuto }[] = [
  { cle: "aujourdhui", to: "/admin/auto/aujourdhui", page: "aujourdhui" },
  // 13/11 (Max) : UNE page « Problèmes » dans le menu (🔴 urgent, 🤖 chez les bots, 📅 samedi).
  { cle: "problemes", to: "/admin/auto/problemes", page: "needs" },
  { cle: "posteurs", to: "/admin/auto/recruits", page: "recruits" },
  { cle: "ruul", to: "/admin/auto/ruul", page: "ruul_suivi" },
  // 03/12 (Max) : la paie Mellow (remplace Ruul hors US). Admin seulement : le menu la cache au Head of Ops.
  { cle: "mellow", to: CHEMIN_MELLOW, page: "mellow" },
  { cle: "upwork", to: "/admin/auto/upwork-a-ajouter", page: "upwork_ajouter" },
  { cle: "decisions", to: "/admin/auto/decisions", page: "decisions" },
  { cle: "rapport_kills", to: "/admin/auto/rapport-kills", page: "rapport_kills" },
  { cle: "paie", to: "/admin/auto/payroll", page: "payroll" },
  { cle: "support", to: "/admin/auto/support", page: "support" },
  { cle: "reglages", to: "/admin/auto/reglages", page: "reglages" },
];

/** Les pages hors du menu, rangées dans Réglages (dans cet ordre). */
export const ANCIENNES_PAGES: readonly PageAuto[] = PAGES_AUTO
  .map((p) => p.cle)
  .filter((c) => !MENU_AUTO.some((m) => m.page === c));

/** 12/11 (OS clair) : l'arrivée de l'admin, « Aujourd'hui ». */
export const ACCUEIL_ADMIN = "/admin/auto/aujourdhui";

/**
 * Les anciennes adresses → les nouvelles (les pages retirées du menu et du
 * code). Reviews renvoie vers Disputed feedback : la table des retours reste.
 */
export const ANCIENNES_ADRESSES: Readonly<Record<string, string>> = {
  "/admin/pipeline": "/admin/auto/recruits",
  "/admin/cohortes": "/admin/auto/recruits",
  "/admin/recrutements": "/admin/auto/recruits",
  "/admin/recrutements/:pays": "/admin/auto/recruits",
  "/admin/check-kill-double": "/admin/auto/decisions",
  "/admin/inactifs": "/admin/auto/decisions",
  "/admin/nudges": "/admin/auto/sent",
  "/admin/reponses": "/admin/auto/received",
  "/admin/paie": "/admin/auto/payroll",
  "/admin/assistant": "/admin/auto/faq",
  // Prompt 21, R : Disputed feedback devient l'onglet « Feedback » de Disputes.
  // 31/10 : le feedback a sa page dans Tracking.
  "/admin/reviews": "/admin/quality-feedback",
  "/admin/retours-contestes": "/admin/quality-feedback",
  "/admin/surveillance": "/admin/auto",
  // Bloc C (2/11) : Needs you devient Problèmes.
  "/admin/auto/needs-you": "/admin/auto/problemes",
  // 30/11 (nettoyage, étape 1) : les pages en double ou d'avant redirigent vers la page actuelle.
  "/admin/auto/needs-you-ancien": "/admin/auto/problemes",
  "/admin/auto/problemes-v2": "/admin/auto/problemes",
  "/admin/auto/paie-ruul": "/admin/auto/payroll",
  "/admin/auto/cohortes-ruul": "/admin/auto/ruul",
  // 30/11 (nettoyage, étape 2) : les regroupements. L'onglet voulu est déjà ouvert.
  "/admin/auto/problemes-cartes": "/admin/auto/problemes",
  "/admin/auto/logs": "/admin/auto/sent?onglet=automatisation",
  "/admin/auto/reponses-officielles": "/admin/auto/faq?onglet=officielles",
  "/admin/auto/regles-bots": "/admin/auto/faq?onglet=regles",
};
