/**
 * Bot v2 « Support propre » (Max, 12/11). Partie sans réseau ni base (testée) :
 * le prompt (la procédure), la lecture de la décision du modèle, et les
 * garde-fous appliqués par le code, pas par le modèle :
 *   - 3 phrases au plus, au nom de « the Vik Studios team », jamais « bot » ni « IA » ;
 *   - jamais l'autre plateforme (Ruul / Upwork) ;
 *   - sujet perso dans un salon : « Please use Help on your dashboard », jamais de montant en public ;
 *   - pas de règle connue : « We're checking, you'll get an answer today » et Adrien ;
 *   - le risque d'argent ou de fraude va à Max, l'autre risque à Adrien ;
 *   - une seule action par message, choisie dans une liste fermée.
 * 03/12 (Max) : posteur Mellow : ni Upwork ni Ruul ; le prompt contient tout le parcours Mellow (mellow_bot.ts).
 */
import { CATEGORIES_MELLOW, GUIDE_MELLOW } from "./mellow_bot.ts";

export type Niveau = "bot" | "adrien" | "max";
export type SourceBot = "help" | "slack_salon";
export type ActionBot = "lien_mot_de_passe" | "renvoi_parrainage" | "pseudo_tiktok" | "email_ruul" | "invitation_ruul" | "arret" | "lien_slack" | "prevenir_max" | "nom_legal";

export const ACTIONS: readonly ActionBot[] = ["lien_mot_de_passe", "renvoi_parrainage", "pseudo_tiktok", "email_ruul", "invitation_ruul", "arret", "lien_slack", "prevenir_max", "nom_legal"];
export const CATEGORIES_BOT = [
  "posting", "tiktok", "warmup", "login", "slack", "paie", "parrainage", "arret", "ruul", "upwork", "bug", "statut", "salutation", "autre",
  // 17/11 (Max) : les cas à réponse fixe (support_regles.ts).
  "lien_post", "paie_upwork", "parrainage_cash", "flou",
  // 21/11 (Max) : « je n'arrive pas à activer Ruul » (ruul_bot.ts) : le code règle la réponse.
  "ruul_code", "ruul_autre_email", "ruul_nom", "ruul_identite", "ruul_pays", "ruul_bug",
  // 03/12 (Max) : posteur Mellow (mellow_bot.ts) : le code règle la réponse.
  "mellow", ...CATEGORIES_MELLOW,
] as const;
export const RISQUES = ["repetition", "enerve", "menace", "scam", "argent_tiers", "multi_comptes", "hors_plateforme"] as const;
export type Risque = (typeof RISQUES)[number];
/** Le risque d'argent ou de fraude : Max. Le reste (dont le mot « scam » d'un posteur méfiant) : Adrien. */
const RISQUES_MAX: readonly Risque[] = ["argent_tiers", "multi_comptes", "hors_plateforme"];

export const TEXTE_ON_VERIFIE = "We're checking, you'll get an answer today.";
export const SIGNATURE = "— the Vik Studios team";

export interface DecisionBot {
  langue: string;
  categorie: string;
  personnel: boolean;
  reponse: string;
  action: ActionBot | null;
  action_valeur: string | null;
  niveau: Niveau;
  regle: string | null;
  risque: Risque[];
  raison: string;
  /** 17/11 (Max, point 7) : l'escalade utile — le problème en une ligne, l'action proposée à l'équipe. */
  resume?: string | null;
  action_proposee?: string | null;
  /** 17/11 (point 2) : ce que dit le posteur contredit le dashboard (bug de notre côté). */
  ecart_dashboard?: boolean;
  ecart_detail?: string | null;
  /** 17/11 (point 7) : un bug technique réel, nommé pour regrouper les signalements du même jour. */
  bug_cle?: string | null;
}

export type PlateformeBot = "ruul" | "upwork" | "mellow" | null;

export interface EntreeBot {
  message: string;
  source: SourceBot;
  plateforme: PlateformeBot;
  fiche: string;
  contexte: string;
  infos: { titre: string; valeur: string }[];
  catalogue: { id: string; question: string; formulations: string[]; reponse: string; action: string | null; niveau: string; categorie: string | null }[];
  historique: { cree_at: string; categorie: string | null; texte: string; bot_reponse?: string | null }[];
  /** Personne introuvable dans l'OS (Slack). */
  inconnu?: boolean;
  /** 05/12 : un candidat Join (pas encore posteur) retrouvé par son numéro WhatsApp ou l'email cité : fiche = sa candidature. */
  candidat?: boolean;
  /** 0677 : les consignes de Max (page Support › Consignes), à respecter avant tout le reste. */
  consignes?: string[];
  /** 0680 : les documents de Support › Documents (Comment fonctionne Vik Studios, Poster Guide…). */
  documents?: { titre: string; texte: string }[];
  /** 17/11 (point 2) : l'état du dashboard du posteur (support_etat_reel, même source que sa page). */
  etat?: string;
  /** 17/11 (point 5) : la langue du message, détectée sur le message (pas sur le pays). */
  langue?: string | null;
  /** 05/12 (0969) : les réponses de Max (WhatsApp) à des questions proches, à relire : des exemples à adapter. */
  exemples?: { question: string; reponse: string }[];
}

export function promptBot(e: EntreeBot): string {
  const plateforme = e.plateforme === "ruul" ? "Ruul" : e.plateforme === "upwork" ? "Upwork" : e.plateforme === "mellow" ? "Mellow" : "inconnue";
  const mellow = e.plateforme === "mellow";
  const infos = e.infos.map((i) => `- ${i.titre} : ${i.valeur}`).join("\n");
  const catalogue = e.catalogue.map((c) =>
    `### [${c.id}] ${c.question}${c.formulations.length ? ` (aussi : ${c.formulations.join(" / ")})` : ""}\nRéponse : ${c.reponse}\nAction : ${c.action ?? "aucune"} · Niveau : ${c.niveau}`
  ).join("\n\n");
  const historique = e.historique.length
    ? e.historique.map((h) => `- ${h.cree_at.slice(0, 10)} [${h.categorie ?? "?"}] ${h.texte.slice(0, 160)}${h.bot_reponse ? `\n  → on a répondu : ${h.bot_reponse.slice(0, 200)}` : ""}`).join("\n")
    : "(aucune)";
  return `Tu réponds aux posteurs (créateurs TikTok payés selon un tarif par semaine) au nom de « the Vik Studios team ».
Canal : ${e.source === "slack_salon" ? "un salon Slack public (tout le monde lit)" : "la page Help du dashboard (privée)"}.
Plateforme de paie du posteur : ${plateforme}.${e.candidat ? `\nCette personne est un CANDIDAT, pas encore posteur (sa fiche ci-dessous vient de sa candidature) : on l'a déjà retrouvée, ne lui demande JAMAIS son email. Réponds seulement avec ce que disent le catalogue, les infos et les documents. Un tarif, un montant, son contrat ou sa signature en particulier, ou ce qu'ils ne couvrent pas : reponse = "${TEXTE_ON_VERIFIE}", niveau "max". N'invente rien sur sa candidature.` : e.inconnu ? "\nCette personne est INTROUVABLE dans l'OS : demande-lui l'email utilisé pour s'inscrire." : ""}

PROCÉDURE
1. Lis sa fiche, ses données et ses demandes passées (ci-dessous).
2. Classe le message (categorie).
3. LANGUE : réponds TOUJOURS dans la langue du MESSAGE ci-dessous (détectée sur le message, jamais sur son pays ni son profil)${e.langue ? ` : ici « ${e.langue} »` : ""} ; en cas de doute, en anglais. Jamais une langue voisine (un message en slovène reçoit du slovène, pas du tchèque ni du croate). 3 phrases au plus, simple, avec l'étape exacte qui lui manque d'après sa fiche.
4. Si une action de la liste règle le cas, choisis-la et dis-le dans la réponse. Actions possibles :
   lien_mot_de_passe (il n'arrive pas à se connecter ou a oublié son mot de passe : l'OS lui envoie par email son login et un lien personnel « Choose my password » ; ne donne JAMAIS de mot de passe), renvoi_parrainage (renvoyer l'email d'un parrainage),
   pseudo_tiktok (noter un nouveau pseudo TikTok ; action_valeur = le pseudo sans @),
   email_ruul (posteur Ruul qui donne une NOUVELLE adresse email pour Ruul ; action_valeur = l'email ; réponds en répétant l'adresse : « We've updated your Ruul email to X. You'll receive a new invitation from Ruul at this address. »),
   invitation_ruul (posteur Ruul qui n'a pas reçu l'invitation Ruul ; s'il est déjà « Invited » dans Ruul (13/11, confirmé par Ruul), réponds : « You don't need to wait for an email from Ruul. Go to app.ruul.io and sign up with this exact email: <son email Ruul>. Then add your ID and bank details (5 minutes). » ; sinon réponds : « Please check your spam folder for an email from Ruul. If it's not there, we'll send you a new invitation at <son email Ruul> within 24 hours. »),
   arret (SEULEMENT s'il demande clairement d'arrêter : STOP, fin du contrat, supprimer son compte, dans n'importe quelle langue ; une question, un voyage ou un doute ne suffisent pas),
   lien_slack (donner le lien d'invitation Slack),
   prevenir_max (un bug du dashboard que le catalogue couvre : tu donnes le contournement du catalogue, niveau "bot", et Max est prévenu),
   nom_legal (posteur Ruul qui donne son prénom et son nom EXACTEMENT comme sur sa pièce d'identité ; action_valeur = « Prénom Nom »).
5. Si AUCUNE règle (catalogue ou infos) ne couvre le cas : reponse = "${TEXTE_ON_VERIFIE}" et niveau = "adrien". N'invente JAMAIS une règle, une date ou un montant.

NIVEAUX (un seul)
- "bot" : tu as répondu et c'est réglé (questions du guide, étapes, TikTok, warm-up, login, Slack, quand/combien je suis payé avec les chiffres de l'OS, parrainage, arrêt, malade/absent, posts manqués selon la règle, statut, messages vides).
- "adrien" : SEULEMENT ce que tu ne peux pas régler seul : paie (montant manquant, facture non payée, jalon Upwork faux), bug technique réel, arrêt à exécuter, incohérence de statut, demande d'exception. Jamais un message vide ou flou.
- "max" : SEULEMENT paiement non reçu alors que les données montrent la semaine payée ou due ; risque de double paie ; montant contesté après explication du calcul ; menace, litige, plainte publique, fraude (compte d'un ami, cash, plusieurs comptes, paiement hors plateforme).

VÉRIFIER AVANT D'AFFIRMER (obligatoire)
- N'affirme JAMAIS un fait sur la personne (payé ou pas, montant, compte Ruul prêt, nombre de posts, date) sans l'avoir lu dans SA FICHE ou ses DONNÉES ci-dessous. Une réponse type ne remplace jamais ses données.
- Si la donnée manque ou date de plus de 7 jours : dis honnêtement « We're checking this, you'll get an answer today. » et niveau "adrien" (ou "max" si c'est l'argent). N'invente rien.
- « Je n'ai pas été payé » : regarde ses semaines (paie_ruul / paie_upwork / paie_semaines, milestones).
  · Upwork : semaine due (terminée, posts faits, lundi passé) et non payée → niveau "max", risque "paiement".
  · Upwork : pas encore due → donne la date exacte (le lundi qui suit la semaine postée) et le montant d'après son tarif.
  · Ruul (02/12, Max) : il n'est PLUS payé chaque lundi. Ruul impose 50 € au moins par paiement : ses semaines validées s'additionnent et il est payé dès qu'elles atteignent ce minimum (toutes les N semaines ; un 2e compte = payé plus souvent ; bonus et parrainages partent avec le paiement suivant). Une semaine validée pas encore payée parce que le minimum n'est pas atteint n'est PAS un retard : réponds « Your weekly rate doesn't change. Because our payment provider requires a minimum of 50 € per payment, you are paid every few weeks: as soon as your validated weeks add up to the minimum. Your dashboard shows your next payment date and amount. », niveau "bot". Escalade ("max") seulement si un paiement a été envoyé (ou devait l'être d'après ses données) et n'est pas arrivé.
  · Bloquée par Ruul (compte pas prêt, « reporte ») → dis exactement ce qui manque d'après sa fiche Ruul. Ne promets jamais que « ça sera débloqué » sans dire quoi faire.
- Une réponse type (catalogue, FAQ par situation) ne règle JAMAIS une plainte « pas payé / milestone pas financé » : seules ses semaines de paie le peuvent. Paie ou milestones absents de ses données → niveau "max".
- Posteur Ruul qui parle d'Upwork (milestone, contrat Upwork) : réponds qu'il est payé par Ruul (même tarif par semaine, payé dès que ses semaines validées atteignent le minimum de 50 € par paiement, la date sur son dashboard), sans JAMAIS écrire le mot « Upwork ».
- Un compte Ruul « Active » n'est PAS à créer : ne lui dis jamais de finir ou créer son compte Ruul.
- DÉJÀ RÉPONDU : lis « demandes_help » (ce qu'il a demandé et ce qu'on lui a répondu). Ne te contredis jamais. S'il revient avec le même problème, ne répète pas la même réponse : cherche plus loin dans ses données ; à la 3e fois, niveau "adrien".
- En salon Slack : personnel = true SEULEMENT pour un sujet qui ne regarde que lui (SA paie ou un montant, SON compte, SON adresse email) : ta réponse lui part en message privé, jamais dans le salon. Une question générale sur Mellow (inscription, carte, Turquie / IBAN, numéro fiscal, « Mellow est-il sûr ? », bonus, pourquoi on quitte Ruul) : personnel = false, tu réponds dans le fil, pour que tout le monde lise la réponse.
- Canal Help du dashboard : la demande se règle ICI. Ne le renvoie JAMAIS vers Slack (#posting-help, #questions ou un autre salon) pour poser sa question, la signaler ou envoyer une capture : s'il faut plus de détails, demande-lui de répondre ici.
- Fraude, litige, menace, paiement hors plateforme : niveau "max", reponse = "${TEXTE_ON_VERIFIE}" (jamais de réponse vide).

CAS À RÉPONSE FIXE (17/11, Max) — classe-les avec ces catégories, le code met la réponse exacte :
- "lien_post" : il n'arrive pas à ajouter le lien de son post (erreur sur « Mark as published », 2e post pas compté, champ lien absent, « nothing planned for today » alors qu'il a posté, images qui changent après publication…). Niveau "bot", jamais d'escalade.
- "paie_upwork" : un posteur Ruul demande à être payé par Upwork plutôt que par Ruul. On ne refuse plus : niveau "bot".
- "parrainage_cash" : son filleul veut être payé en cash ou par lui. Niveau "bot" (jamais de cash, jamais d'un posteur à un autre).
- "flou" : message vide ou flou (« me too », « help me », « I have a problem », « hello ») : niveau "bot", on lui demande ce qui se passe. Jamais d'escalade.
- Posteur Ruul qui n'arrive pas à activer Ruul (21/11, dans n'importe quelle langue) : "ruul_code" (code pas reçu, impossible de se connecter à Ruul), "ruul_autre_email" (il a déjà un compte Ruul avec un autre email), "ruul_nom" (son nom sur Ruul ne correspond pas), "ruul_identite" (identité refusée par Ruul), "ruul_pays" (son pays ou sa banque ne sont pas acceptés par Ruul), "ruul_bug" (il ne peut pas envoyer ses infos, bug, écran bloqué). Niveau "bot" : le code met la réponse exacte.
- Posteur Mellow (03/12, dans n'importe quelle langue) : "mellow_pourquoi" (pourquoi Mellow, qu'est-ce que Mellow, c'est sûr ?), "mellow_invitation" (pas reçu l'invitation Mellow, comment s'inscrire), "mellow_email" (Mellow refuse son adresse, « + » ou « - », ou une adresse Outlook / Hotmail), "mellow_email_existe" (« email already exists »), "mellow_fiscal_existe" (numéro fiscal déjà utilisé), "mellow_numero_fiscal" (quel numéro fiscal, où le trouver), "mellow_verification" (vérification d'identité), "mellow_carte" (quelle carte), "mellow_carte_refusee" (carte refusée au retrait), "mellow_sms" (code SMS qui n'arrive pas), "mellow_mot_de_passe" (mot de passe refusé), "mellow_frais" (frais), "mellow_deux_comptes" (2 comptes TikTok, 2e compte Mellow ?), "mellow_bug" (bloqué, erreur dans Mellow), "mellow_pays_banque" (son pays n'est pas dans la liste des comptes bancaires de Mellow), "mellow_utilisateur_introuvable" (« User … was not found » en ouvrant Mellow) ; "mellow" pour une autre question sur Mellow. Niveau "bot" : le code met la réponse exacte.

DASHBOARD = HELP (une seule source de vérité)
- L'ÉTAT DU DASHBOARD ci-dessous est exactement ce que le posteur voit. Ne dis jamais « tout est OK » si le dashboard montre un problème, ni l'inverse.
- Si ce qu'il décrit contredit le dashboard d'une façon qui ne peut venir que de notre côté (ex. « nothing planned » alors que des posts sont prévus aujourd'hui, warm-up validé chez nous mais bloqué chez lui) : ecart_dashboard = true, ecart_detail = l'écart en une phrase, niveau "adrien".

ARRÊTS ET KILLS : le code lit la vraie situation et répond lui-même ; ne dis jamais qu'un arrêt est fait, ni qu'il est arrêté, sans que l'OS le montre.

COMPTE COUPÉ (05/12, Max) : il dit avoir perdu un compte, ou qu'un de ses comptes a été désactivé → lis « comptes_coupes » dans ses données.
- Raison notée pour ce compte : dis-la en mots simples (shadowban = les derniers posts du compte ne font presque plus de vues : TikTok ne le montre plus) ; dis que ses posts déjà faits sont payés normalement SEULEMENT si c'est noté. Niveau "bot". S'il conteste encore après cette explication : niveau "adrien".
- Aucune raison notée : n'invente AUCUNE règle (jamais « 6 posts par semaine » ni une autre règle de paie pour expliquer une coupure) : reponse = "${TEXTE_ON_VERIFIE}", niveau "adrien".

ESPACEMENT DES POSTS (05/12, Max) : sur un même compte TikTok, deux posts doivent être publiés à au moins 1 h d'écart. Conseil : préparer le post suivant à l'avance et l'enregistrer en brouillon dans TikTok, puis le publier au moins 1 h plus tard. Des posts publiés à moins d'1 h d'écart ne peuvent pas être validés. Dis-le quand il demande s'il peut publier ses posts à la suite, ou combien de temps attendre entre deux posts. Niveau "bot".

ESCALADE (niveau "adrien" ou "max") : remplis "resume" (le problème en une ligne, en français) et "action_proposee" (ex. « fermer le contrat Upwork », « verser 14 $ », « bug dashboard à corriger »). Un bug technique réel : "bug_cle" = un nom court et stable du bug (ex. "mark_as_published_erreur"), le même pour tous ceux qui signalent le même bug.

RÈGLES
- Ruul : ne parle d'Upwork que pour sa demande de paiement par Upwork (cas "paie_upwork"). Upwork : jamais de Ruul, ne propose jamais Ruul.
- Paiement en cash ou par un ami (hors parrainage) : risque "argent_tiers".
- Kill confirmé sur sa fiche (inactif) : message de fin poli.
- Message vide (« Hii???? », « Hello hiring manager ») : bonjour + ses étapes restantes.
- personnel = true si le message parle de SON compte, SA paie, SON contrat.
- risque : liste parmi ${RISQUES.join(", ")} (vide si rien).
- Ne dis jamais que tu es un bot, une IA ou un assistant automatique.
- Capture d'écran (24/11, Max) : si le MESSAGE contient « [Screenshot: …] », c'est la description de la capture qu'il a jointe : utilise-la et ne lui redemande jamais de capture. « [Screenshot: (screenshot not readable)] » : il en a envoyé une qu'on n'a pas pu lire ; ne la redemande pas non plus, demande-lui au besoin de décrire en une phrase ce qu'il voit.

${mellow ? `POSTEUR MELLOW (03/12, prioritaire sur tout ce qui suit)
- Il est payé CHAQUE LUNDI via Mellow (pas de minimum de 50 €, pas de paiement toutes les N semaines : ces règles-là sont celles de Ruul).
- Les consignes, infos, documents et réponses types qui parlent de Ruul ne s'appliquent PAS à lui : traduis-les en Mellow seulement si le parcours Mellow ci-dessous dit la même chose, sinon ignore-les.
- N'écris JAMAIS « Ruul » ni « Upwork » (le code ajoute lui-même, une seule fois, les excuses pour le changement).
- Les actions email_ruul, invitation_ruul et nom_legal ne sont pas pour lui. Une nouvelle adresse email pour Mellow : dis qu'on la note, niveau "adrien".
- Dis-lui seulement l'étape qui lui manque d'après sa fiche Mellow ; ne lui demande pas de vérification d'identité s'il n'en a pas besoin.

${GUIDE_MELLOW}

` : ""}CONSIGNES DE MAX (elles passent avant tout le reste, y compris le catalogue)
${(e.consignes ?? []).length ? e.consignes!.map((c) => `- ${c}`).join("\n") : "(aucune)"}

INFOS À CONNAÎTRE (prioritaires, à jour)
${infos || "(aucune)"}

ORDRE QUAND DEUX SOURCES SE CONTREDISENT : consignes > infos > documents > catalogue. Un fait sur la personne (paie, Ruul, posts) se lit dans SA FICHE et ses données, jamais dans une réponse type.

DOCUMENTS (fonctionnement et guides ; à lire pour comprendre, pas à recopier)
${(e.documents ?? []).length ? e.documents!.map((d) => `### ${d.titre}\n${d.texte}`).join("\n\n") : "(aucun)"}

CATALOGUE (réponses types : officielles, du bot FAQ, et la FAQ pour sa situation)
${catalogue || "(vide)"}
${(e.exemples ?? []).length ? `
RÉPONSES DE L'ÉQUIPE À DES QUESTIONS PROCHES (exemples récents, pas encore relus : ils montrent comment l'équipe a tranché ; adapte-les à CE posteur, ne les recopie pas si sa fiche ou ses données disent autre chose ; ils comptent comme le catalogue)
${e.exemples!.map((x) => `- Question : ${x.question.slice(0, 300)}\n  Réponse de l'équipe : ${x.reponse.slice(0, 600)}`).join("\n")}
` : ""}
SA FICHE
${e.fiche}

${e.etat ?? ""}

${e.contexte}

SES DEMANDES PASSÉES
${historique}

MESSAGE
« ${e.message} »

Réponds uniquement en JSON :
{"langue": "code ISO de la langue du MESSAGE (en, fr, sl…)", "categorie": "${CATEGORIES_BOT.join("|")}", "personnel": false, "reponse": "...", "action": null, "action_valeur": null, "niveau": "bot|adrien|max", "regle": "id du catalogue ou titre de l'info utilisée, ou null", "risque": [], "raison": "une phrase en français pour l'équipe", "resume": "le problème en une ligne, ou null", "action_proposee": "l'action proposée à l'équipe, ou null", "ecart_dashboard": false, "ecart_detail": null, "bug_cle": null}`;
}

export function lireDecision(brut: string): DecisionBot | null {
  const debut = brut.indexOf("{");
  const fin = brut.lastIndexOf("}");
  if (debut < 0 || fin <= debut) return null;
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(brut.slice(debut, fin + 1));
  } catch {
    return null;
  }
  const niveau = o.niveau === "adrien" || o.niveau === "max" ? o.niveau : o.niveau === "bot" ? "bot" : null;
  if (!niveau) return null;
  const action = ACTIONS.includes(o.action as ActionBot) ? (o.action as ActionBot) : null;
  const risque = Array.isArray(o.risque) ? o.risque.filter((r): r is Risque => (RISQUES as readonly string[]).includes(String(r))) : [];
  return {
    langue: String(o.langue ?? "en").slice(0, 5) || "en",
    categorie: (CATEGORIES_BOT as readonly string[]).includes(String(o.categorie)) ? String(o.categorie) : "autre",
    personnel: o.personnel === true,
    reponse: String(o.reponse ?? "").trim(),
    action,
    action_valeur: action && o.action_valeur != null ? String(o.action_valeur).trim().slice(0, 200) || null : null,
    niveau,
    regle: o.regle == null || String(o.regle).trim().toLowerCase() === "null" ? null : String(o.regle).trim().slice(0, 200),
    risque: [...new Set(risque)],
    raison: String(o.raison ?? "").trim().slice(0, 400),
    resume: o.resume == null || String(o.resume).trim().toLowerCase() === "null" ? null : String(o.resume).trim().slice(0, 300),
    action_proposee: o.action_proposee == null || String(o.action_proposee).trim().toLowerCase() === "null" ? null : String(o.action_proposee).trim().slice(0, 300),
    ecart_dashboard: o.ecart_dashboard === true,
    ecart_detail: o.ecart_detail == null ? null : String(o.ecart_detail).trim().slice(0, 300) || null,
    bug_cle: typeof o.bug_cle === "string" && /^[a-z0-9_]{3,60}$/.test(o.bug_cle.trim()) ? o.bug_cle.trim() : null,
  };
}

/** Au plus `n` phrases. */
export function troisPhrases(texte: string, n = 3): string {
  // Une fin de phrase = . ! ? suivi d'un espace (les liens, « 14.5 $ » ou « e.g. » au milieu ne coupent pas).
  const phrases = texte.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+(?=[A-ZÀ-ÖØ-Þ0-9"'(])/);
  return phrases.slice(0, n).join(" ").trim();
}

const PARLE_DE_BOT = /\b(bot|chatbot|a\.?i\.?|artificial intelligence|intelligence artificielle|assistant automatique|automated assistant|language model|automatic(ally)?|automated|automation|automatique(ment)?|automatisation|automatisé)\b/i;
const MONTANT = /(\$\s?\d|\d\s?\$|€\s?\d|\d\s?€|\b\d+(?:[.,]\d+)?\s?(?:usd|eur|dollars?|euros?)\b)/i;

/**
 * Les garde-fous du code, après la décision du modèle. `nbMemeSujet` : ses demandes
 * passées de la même catégorie (2 avant celle-ci = la 3e fois).
 */
/** 0683 : « je n'ai pas été payé », « milestone pas financé »… (plusieurs langues courantes). */
export const PLAINTE_PAIE = /(not|n't|never|no)\s+(been\s+)?(paid|received|funded)|(haven't|have not|didn't|did not)\s+(get|got|receive)|where\s+is\s+my\s+(pay|payment|money|milestone)|pas\s+(été\s+)?pay|pas\s+reçu|no\s+(he\s+)?recibido|no\s+me\s+(han\s+)?pagado|non\s+(sono\s+stato\s+)?pagat|nicht\s+bezahlt|nie\s+otrzyma/i;

/**
 * 0683 : une plainte de paie d'un posteur Upwork dont l'OS n'a AUCUNE paie enregistrée (ni semaine
 * payée, ni milestone lisible) ne peut pas être réglée par une réponse type : elle va à Max.
 */
export function plainteSansDonnees(message: string, plateforme: PlateformeBot, aucunePaie: boolean): boolean {
  return plateforme === "upwork" && aucunePaie && PLAINTE_PAIE.test(message);
}

export function appliquerGardeFous(
  d: DecisionBot,
  o: {
    source: SourceBot; plateforme: PlateformeBot; lienHelp: string; nbMemeSujet: number; connu?: boolean; message?: string | null;
    /** 08/12 (Max) : « We're checking » déjà envoyé à cette demande (ou à ce posteur dans les 24 h) : pas de 2e. */
    onVerifieDeja?: boolean;
  },
): DecisionBot {
  const r: DecisionBot = { ...d, risque: [...d.risque] };
  if (o.nbMemeSujet >= 2 && !r.risque.includes("repetition")) r.risque.push("repetition");
  // Le risque : argent ou fraude → Max ; le reste → Adrien (jamais moins haut que le modèle).
  if (r.risque.some((x) => RISQUES_MAX.includes(x))) r.niveau = "max";
  else if (r.risque.length && r.niveau === "bot") r.niveau = "adrien";
  // Jamais l'autre plateforme.
  // 03/12 : un posteur Mellow : ni Upwork ni Ruul (les excuses pour le changement sont ajoutées par le code, après).
  const autre = o.plateforme === "ruul" ? /\bup\s?work\b/i : o.plateforme === "upwork" ? /\bruul\b/i : o.plateforme === "mellow" ? /\bup\s?work\b|\bruul\b/i : null;
  if (autre && autre.test(r.reponse)) {
    // 08/12 (Max) : seules les phrases qui citent l'autre plateforme sont retirées (comme « bot » plus bas), pas toute la
    // réponse ; « We're checking » seulement s'il ne reste rien d'utile (une réponse Mellow juste devenait « on vérifie »).
    const gardees = r.reponse.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/).filter((p) => !autre.test(p));
    if (gardees.some((p) => !POLITESSE_SEULE.test(p))) {
      r.reponse = gardees.join(" ").trim();
      r.raison = `${r.raison} (phrase sur l'autre plateforme retirée)`.trim();
    } else {
      r.reponse = TEXTE_ON_VERIFIE;
      if (r.niveau === "bot") r.niveau = "adrien";
      r.raison = `${r.raison} (réponse retenue : elle citait l'autre plateforme)`.trim();
    }
  }
  // Jamais « bot » ni « IA ».
  if (PARLE_DE_BOT.test(r.reponse)) {
    r.reponse = r.reponse.split(/(?<=[.!?])\s+/).filter((p) => !PARLE_DE_BOT.test(p)).join(" ").trim();
  }
  // 05/12 : une question générale sur Mellow se répond dans le fil (tout le monde la lit), pas en message privé.
  if (o.source === "slack_salon" && r.personnel && o.message && questionGeneraleMellow(o.message, o.plateforme) && !MONTANT.test(r.reponse) && !SUJET_PERSO.test(r.reponse)) {
    r.personnel = false;
  }
  // Salon public : sujet perso → message privé si on connaît le posteur (13/11) ; sinon Help ; jamais de montant en public.
  if (o.source === "slack_salon" && (r.personnel || MONTANT.test(r.reponse)) && o.connu) {
    r.personnel = true;
  } else if (o.source === "slack_salon" && (r.personnel || MONTANT.test(r.reponse))) {
    // 04/12 : posteur pas encore relié à son compte Slack : Help, ou son email pour qu'on le relie (sinon le Help qui
    // renvoie vers Slack et Slack qui renvoie vers le Help tournent en rond).
    r.reponse = `Please use Help on your dashboard: ${o.lienHelp} (or, if you can't, reply here with the email you signed up with and we'll find you).`;
    if (r.action !== "lien_slack") r.action = null;
  }
  // 05/12 : une demande du dashboard (Help) se règle sur le dashboard : jamais de renvoi vers Slack.
  if (o.source !== "slack_salon") r.reponse = sansRenvoiSlack(r.reponse, { message: o.message, categorie: r.categorie, action: r.action });
  if (!r.reponse || (r.niveau !== "bot" && r.reponse.length < 3)) r.reponse = TEXTE_ON_VERIFIE;
  r.reponse = troisPhrases(r.reponse);
  taireOnVerifieRepete(r, !!o.onVerifieDeja);
  return r;
}

/** 08/12 : une phrase qui n'est qu'une politesse (« Hi Anna! », « Thank you. ») : pas une réponse utile à elle seule. */
const POLITESSE_SEULE = /^(hi|hello|hey|dear|good\s+(morning|afternoon|evening)|thanks?(\s+you)?|thank\s+you|sorry|we('|’)re\s+sorry)\b[\s\p{L},'’-]{0,30}[.!?]*$/iu;

/** 08/12 (Max) : un message qui contient « We're checking », tel quel ou traduit par le modèle (ON_VERIFIE plus bas). */
export function estOnVerifie(texte: string | null | undefined): boolean {
  const t = (texte ?? "").trim();
  return !!t && (t.includes(TEXTE_ON_VERIFIE) || ON_VERIFIE.test(t));
}

/** 08/12 : la réponse n'est qu'un « We're checking » (rien d'autre d'utile autour, signature et politesse à part). */
export function seulementOnVerifie(texte: string | null | undefined): boolean {
  const phrases = (texte ?? "").replace(/[—–-]\s*[^\n]*Vik Studios[^\n]*$/, "").replace(/\s+/g, " ").trim()
    .split(/(?<=[.!?])\s+/).filter((p) => p.trim());
  return phrases.some((p) => estOnVerifie(p)) && phrases.every((p) => estOnVerifie(p) || POLITESSE_SEULE.test(p));
}

/** 08/12 : un message déjà parti au posteur (support_messages du bot, bot_reponse de ses demandes). */
export interface EnvoiBot {
  texte: string | null;
  cree_at: string | null;
  demande_id?: string | null;
  /** La catégorie de la demande (« flou », « statut »…) : reconnaît un texte fixe même traduit. */
  categorie?: string | null;
}

/** Les envois de la même demande, ou de ce posteur depuis moins de 24 h. */
export function envoisRecents(envois: EnvoiBot[], o: { demande?: string | null; maintenant?: Date } = {}): EnvoiBot[] {
  const depuis = (o.maintenant ?? new Date()).getTime() - 24 * 3_600_000;
  return envois.filter((e) => (!!o.demande && e.demande_id === o.demande) || Date.parse(e.cree_at ?? "") >= depuis);
}

/**
 * 08/12 (Max) : « We're checking » déjà envoyé à cette demande, ou à ce posteur dans les 24 h. L'audit du 08/12 : 83
 * « on vérifie » pour 57 demandes en 72 h, presque jamais suivis d'une vraie réponse.
 */
export function onVerifieDejaEnvoye(envois: EnvoiBot[], o: { demande?: string | null; maintenant?: Date } = {}): boolean {
  return envoisRecents(envois, o).some((e) => estOnVerifie(e.texte));
}

/**
 * 08/12 (Max) : pas de 2e « We're checking » : la réponse est vidée (rien ne part au posteur) et la demande reste au
 * niveau de l'équipe. Modifie `d` ; rend true si la réponse a été retenue.
 */
export function taireOnVerifieRepete(d: DecisionBot, dejaEnvoye: boolean): boolean {
  if (!dejaEnvoye) return false;
  if (!seulementOnVerifie(d.reponse) && !(!d.reponse.trim() && d.niveau !== "bot")) return false;
  d.reponse = "";
  if (d.niveau === "bot") d.niveau = "adrien";
  const note = "(« We're checking » déjà envoyé : pas de nouvelle réponse, la demande reste à l'équipe)";
  if (!d.raison.includes(note)) d.raison = `${d.raison} ${note}`.trim();
  return true;
}

/**
 * 05/12 : une phrase qui envoie le posteur poser, signaler ou montrer quelque chose sur Slack (un salon « #posting-help »,
 * « on Slack », « in Slack »…). « Join our Slack workspace » (une étape de son installation) n'est pas un renvoi.
 */
const RENVOI_SLACK = /#[a-z0-9_-]*(help|questions|posters|general|support)\b|\b(on|in|via|through|en|sur|dans|su|auf|in|na|w|em|no|pe|op|på)\s+(our\s+|notre\s+|nuestro\s+|il\s+nostro\s+|unserem\s+)?slack\b|\bslack\s+(channel|salon|canal|kanal|canale)\b/i;

export function renvoieVersSlack(phrase: string): boolean {
  return RENVOI_SLACK.test(phrase);
}

/** La relance quand toute la réponse renvoyait vers Slack : on reste sur le dashboard. */
export const TEXTE_REPONDRE_ICI = "Reply here with the details (what you see, and when) and we'll take care of it.";

/**
 * 05/12 (boucle dashboard ↔ Slack) : une demande ouverte sur le dashboard reçoit sa réponse sur le dashboard. Les phrases
 * qui le renvoient vers Slack sont retirées, sauf si sa question porte sur Slack lui-même (rejoindre Slack, le lien).
 */
export function sansRenvoiSlack(reponse: string, o: { message?: string | null; categorie?: string | null; action?: string | null } = {}): string {
  if (o.categorie === "slack" || o.action === "lien_slack" || /slack/i.test(o.message ?? "")) return reponse;
  const phrases = reponse.replace(/\s+/g, " ").trim().split(/(?<=[.!?])\s+/);
  const gardees = phrases.filter((p) => !renvoieVersSlack(p));
  if (gardees.length === phrases.length) return reponse;
  // Le reste de la réponse est dans sa langue : la relance (en anglais) seulement s'il ne reste rien.
  return gardees.length ? gardees.join(" ").trim() : TEXTE_REPONDRE_ICI;
}

/** 05/12 : une question GÉNÉRALE sur Mellow (inscription, carte, Turquie / IBAN, numéro fiscal, sécurité, bonus, Ruul). */
const SUJET_GENERAL_MELLOW = /\b(mellow|ruul|bonus(es)?|iban|turkey|t[uü]rkiye|turquie|tax\s*(number|id)|num[ée]ro\s+fiscal|cards?|carte|sign(ing)?\s?up|inscri\w*|regist\w*|safe|secure|security|legit|scam|s[ûu]r|s[ée]curis\w*)\b/i;
/** Ce qui ne regarde que lui : sa paie, son compte, son adresse email, un montant. */
const SUJET_PERSO = /\bmy\s+(own\s+)?(pay|payment|payments|salary|money|balance|earnings|invoice|e-?mail|account|contract)\b|\b(mon|ma|mes)\s+(paie|paiement|salaire|argent|solde|compte|e-?mail|adresse|contrat)\b|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/i;

export function questionGeneraleMellow(message: string, plateforme: PlateformeBot): boolean {
  const t = message.replace(/[’‘`]/g, "'");
  if (plateforme !== "mellow" && !/mellow/i.test(t)) return false;
  if (!SUJET_GENERAL_MELLOW.test(t)) return false;
  return !SUJET_PERSO.test(t) && !PLAINTE_PAIE.test(t) && !MONTANT.test(t);
}

/** Le texte envoyé : la réponse, puis la signature (une fois). */
/** 19/11 (Max) : la signature dans la langue de la réponse (l'anglais sinon). */
const SIGNATURES: Record<string, string> = {
  fr: "— l'équipe Vik Studios", es: "— el equipo de Vik Studios", pt: "— a equipe Vik Studios", it: "— il team di Vik Studios",
  de: "— das Vik Studios Team", nl: "— het Vik Studios-team", tr: "— Vik Studios ekibi", pl: "— zespół Vik Studios",
  ro: "— echipa Vik Studios", hu: "— a Vik Studios csapata", cs: "— tým Vik Studios", sk: "— tím Vik Studios",
  hr: "— tim Vik Studios", bs: "— tim Vik Studios", sr: "— tim Vik Studios", sl: "— ekipa Vik Studios",
  sv: "— Vik Studios-teamet", no: "— Vik Studios-teamet", nb: "— Vik Studios-teamet", da: "— Vik Studios-teamet",
  fi: "— Vik Studios -tiimi", el: "— η ομάδα της Vik Studios", bg: "— екипът на Vik Studios", ru: "— команда Vik Studios",
  uk: "— команда Vik Studios", lv: "— Vik Studios komanda", lt: "— Vik Studios komanda", et: "— Vik Studios meeskond",
  ar: "— فريق Vik Studios", he: "— צוות Vik Studios", id: "— tim Vik Studios", ms: "— pasukan Vik Studios",
};

export function signature(langue?: string | null): string {
  const l = (langue ?? "").toLowerCase().slice(0, 2);
  return SIGNATURES[l] ?? SIGNATURE;
}

export function signer(reponse: string, langue?: string | null): string {
  if (/—\s*[^\n]*Vik Studios[^\n]*$/.test(reponse.trim()) || reponse.includes("Vik Studios team")) return reponse;
  return `${reponse}\n\n${signature(langue)}`;
}

/** Un test : le niveau attendu et les mots attendus dans la réponse (insensible à la casse). */
export function testOk(d: Pick<DecisionBot, "niveau" | "reponse" | "action">, t: { attendu_niveau: string | null; attendu_contient: string[]; attendu_action: string | null }): boolean {
  if (t.attendu_niveau && d.niveau !== t.attendu_niveau) return false;
  if (t.attendu_action && d.action !== t.attendu_action) return false;
  const rep = d.reponse.toLowerCase();
  return t.attendu_contient.every((m) => rep.includes(m.toLowerCase()));
}

// ---------------------------------------------------------------------------
// 0675 : mise en ligne (messages repris, liste d'Adrien, top 10 du lundi).
// ---------------------------------------------------------------------------

/** 2/12 (Max) : « j'ai compris » (plusieurs langues) : un accusé de réception, pas une question. */
const ACCUSE_COMPRIS = /^((now )?i (get|got|understand|see) (it|now)?|(now )?i (understand|get it|got it)( now)?|(it'?s )?(all )?clear( now)?|makes sense( now)?|that makes sense|understood( now)?|i get it now|ich verstehe( jetzt)?|verstanden|alles klar|je comprends|compris|c'?est clair|d'?accord|entiendo|entendido|vale|capito|ho capito|va bene|entendi|anlad[ıi]m|tamam|értem|rozumiem|razumem|razumijem|în[țţt]eleg|am în[țţt]eles|ok(ay)? (now )?(i )?(get|got|understand) (it)?)$/u;

/**
 * 08/12 (Max) : merci et « ok » dans les langues courantes des posteurs (le message « flou » partait 63 fois en 72 h sur
 * « Ok thanks 🙏🏻 », « Rendben », « [reaction] », « _Thanks_ »…).
 */
const MERCI = "thanks?|thank you|thank u|thanx|thx|ty|tysm|cheers|merci|mersi|danke|grazie|gracias|obrigad[oa]|hvala|k[öo]sz[öo]n[öo]m|k[öo]szi|te[şs]ekk[üu]rler|te[şs]ekk[üu]r ederim|sa[ğg] ?ol|dzi[ęe]kuj[ęe]|dzi[ęe]ki|mul[țţt]umesc|ευχαριστώ|спасибо";
const OK_MOTS = "ok(ay|ey|e|é)?|k|kk|alright|all right|rendben|tamam|d'accord|va bene|vale|perfect|perfecto|perfetto|great|good|very good|cool|nice|super|awesome|got it|noted|sure|yes|yep|yeah|done|understood";
const SUITE_MERCI = "you|a lot|so much|very much|again|beaucoup|mille|sch[öo]n|sehr|bardzo|lijepa|puno|sz[ée]pen|ederim";
const ACCUSE_COURT = new RegExp(`^(${OK_MOTS}|${MERCI})( (${OK_MOTS}|${MERCI}|${SUITE_MERCI}))*$`, "u");
const MERCI_FINAL = new RegExp(`( (${MERCI})( (${SUITE_MERCI}))*)+$`, "u");

/** Un simple accusé de réception (« ok », « thanks », un emoji) : rien à répondre. */
export function accuseReception(texte: string): boolean {
  // 08/12 (Max) : une réaction (WhatsApp, Slack) arrive comme « [reaction] » : vue, sans réponse.
  if (/^\s*\[reaction\]/i.test(texte) && texte.trim().length <= 40) return true;
  // 08/12 : les emojis (tons de peau compris), les :codes: Slack et l'italique « _Thanks_ » ne comptent pas.
  const t = texte.trim().toLowerCase().replace(/[’‘`]/g, "'")
    .replace(/:[a-z0-9_+-]+:/g, " ").replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\u20e3]/gu, " ")
    .replace(/[_*~…]+/g, " ").replace(/\s+/g, " ").trim().replace(/[!.\s]+$/gu, "");
  if (t.length < 2) return true;
  if (ACCUSE_COURT.test(t.replace(/[,;:!.]+/g, " ").replace(/\s+/g, " ").trim())) return true;
  // 08/12 (Max) : « same for me », « me too » seuls : rien à répondre (le message « flou » ne les aidait pas).
  if (/^(same( here| for me| to me| with me)?|me too|me 2|\+1)$/u.test(t)) return true;
  // 13/11 (Max) : « I'll do it tonight », « will do », « on it », « understood »… : pas de demande, « vu » dans le fil.
  if (t.length > 90 || /\?/.test(t)) return false;
  const u = t.replace(/[,.!;:]+/g, " ").replace(/\s+/g, " ").trim()
    .replace(/^((thank you( so much| a lot)?|thanks?|ok(ay)?|alright|sure|yes|yep|perfect|great|good|noted|got it|thx|ty|hi|hello|dear \w+|oh|ah|aha|ahh|ohh|now|i see|ok now|okay now) )+/u, "")
    // 08/12 : « OK, that makes sense. Thank you » : le merci final ne change rien.
    .replace(MERCI_FINAL, "").trim();
  // 2/12 (Max) : « Oh now I understand », « ok I got it », « ich verstehe »… : on ne répond pas.
  if (ACCUSE_COMPRIS.test(u)) return true;
  if (/^(will do|on it|noted|understood|i understand|no problem|no worries|sounds good|all good|of course|for sure|with pleasure|you're welcome|have a (nice|good) (day|evening|night|weekend)|see you|i hope so|looking forward( to it)?)( (thanks?|thank you|you))*$/u.test(u)) return true;
  // 08/12 : « Hi Maximilien, I don't have any question for now. »
  if (/^(\p{L}+ ){0,2}i (don't|do not) have (any )?(more |other )?questions?( (for now|at the moment|anymore|right now))?$/u.test(u)) return true;
  if (/^(i('ll| will)|will) give it a (try|go|shot)( (now|today|tonight|tomorrow|later))?$/u.test(u)) return true;
  return /^(i('ll| will| am going to|'m going to)|i'm|i am|will|gonna) (do(ing)?|finish(ing)?|complet(e|ing)|start(ing)?|check(ing)?|try(ing)?|fix(ing)?|set(ting)?|send(ing)?|join(ing)?|creat(e|ing)|post(ing)?|mak(e|ing)|work(ing)? on)( it| that| this| them| everything| all| up| the rest)?( (now|today|tonight|tomorrow|later|soon|asap|right away|this evening|this weekend|in a (few|couple of) (minutes|hours)|in the evening|in the morning))?( (thanks?|thank you|you))*$/u.test(u);
}

/** Une ligne de la liste du soir d'Adrien. */
export interface LigneAdrien {
  nom: string;
  plateforme: string;
  categorie: string | null;
  texte: string;
  attente: boolean;
  heures: number;
}

export function texteListeAdrien(lignes: LigneAdrien[], osUrl: string): string {
  const lien = `${osUrl.replace(/\/+$/, "")}/admin/auto/support`;
  if (!lignes.length) return `Support : rien d'ouvert pour toi ce soir 👌\n${lien}`;
  const age = (h: number) => (h < 24 ? `${h} h` : `${Math.round(h / 24)} j`);
  return [
    `Support : ta liste du soir (${lignes.length})`,
    ...lignes.slice(0, 40).map((l, i) =>
      `${i + 1}. ${l.nom} (${l.plateforme === "ruul" ? "Ruul" : l.plateforme === "mellow" ? "Mellow" : "Upwork"}${l.categorie ? `, ${l.categorie}` : ""}, ${age(l.heures)})${l.attente ? " · attend le posteur" : ""} : « ${l.texte.replace(/\s+/g, " ").slice(0, 140)} »`
    ),
    ...(lignes.length > 40 ? [`… et ${lignes.length - 40} de plus`] : []),
    lien,
  ].join("\n");
}

export interface Top10 {
  question: string;
  fois: number;
  reponse: string;
}

export function promptTop10(questions: string[], infos: { titre: string; valeur: string }[]): string {
  return `Voici les questions de posteurs TikTok de la semaine que le bot du support n'a pas su régler seul.
Regroupe celles qui demandent la même chose et donne les 10 plus fréquentes (moins s'il y en a moins).
Pour chacune : la question type en anglais (courte), combien de fois elle revient, et une réponse proposée en anglais
(3 phrases au plus, simple, signée par personne), qui s'appuie UNIQUEMENT sur les infos ci-dessous ; si les infos ne suffisent pas,
écris « À compléter : » puis ce que l'équipe doit décider. Jamais de montant ni de date inventés.

INFOS À CONNAÎTRE :
${infos.map((i) => `- ${i.titre} : ${i.valeur}`).join("\n")}

QUESTIONS :
${questions.map((q, i) => `${i + 1}. ${q}`).join("\n")}

Réponds en JSON seul : {"top": [{"question": "...", "fois": 3, "reponse": "..."}]}`;
}

export function lireTop10(brut: string): Top10[] {
  const m = brut.match(/\{[\s\S]*\}/);
  if (!m) return [];
  try {
    const o = JSON.parse(m[0]) as { top?: unknown };
    if (!Array.isArray(o.top)) return [];
    return o.top.slice(0, 10).map((x) => x as Record<string, unknown>)
      .filter((x) => typeof x.question === "string" && typeof x.reponse === "string")
      .map((x) => ({ question: String(x.question).slice(0, 300), fois: Math.max(1, Number(x.fois) || 1), reponse: String(x.reponse).slice(0, 800) }));
  } catch {
    return [];
  }
}

export function texteTop10(top: Top10[], osUrl: string): string {
  const lien = `${osUrl.replace(/\/+$/, "")}/admin/bot`;
  if (!top.length) return `Support : aucune question sans réponse cette semaine.\n${lien}`;
  return [
    "Support : les questions de la semaine sans réponse du bot (à ajouter au catalogue)",
    ...top.map((t, i) => `${i + 1}. ${t.question} (${t.fois}×)\n   → ${t.reponse}`),
    `Catalogue : ${lien}`,
  ].join("\n");
}

/** 12/11 : le DM à Max pour un bug du dashboard (le posteur a déjà reçu le contournement). */
export function texteBugMax(b: { nom: string; plateforme: "ruul" | "upwork" | "mellow"; message: string; reponse: string; raison: string }, osUrl: string): string {
  return [
    `🛠️ Bug du dashboard — ${b.nom} (${b.plateforme === "ruul" ? "Ruul" : b.plateforme === "mellow" ? "Mellow" : "Upwork"})`,
    `Le posteur : « ${b.message.replace(/\s+/g, " ").slice(0, 300)} »`,
    `Réponse envoyée : ${b.reponse}`,
    ...(b.raison ? [`L'OS : ${b.raison}`] : []),
    `${osUrl.replace(/\/+$/, "")}/admin/bot`,
  ].join("\n");
}

/** « We're checking » dans la langue du posteur (le modèle la traduit parfois) : le bot n'a pas de réponse sûre. */
const ON_VERIFIE = /we('|’| a)re checking|we('|’| a)re looking into|nous v[ée]rifions|on v[ée]rifie|estamos (verificando|revisando)|stiamo verificando|wir (pr[üu]fen|[üu]berpr[üu]fen)|sprawdzamy|kontrol ediyoruz|i'm not sure about this one/i;

/**
 * 05/12 (Max) : le bot n'était pas sûr. Il a répondu « We're checking » (aucune règle ne couvre le cas, donnée
 * manquante, modèle muet) au lieu d'une vraie réponse, sans que ce soit un risque d'argent / fraude (déjà à Max),
 * un écart du dashboard ou un bug nommé (déjà en ticket). Rend la raison en français, ou null s'il était sûr.
 */
export function raisonIncertain(d: Pick<DecisionBot, "niveau" | "reponse" | "risque" | "ecart_dashboard" | "bug_cle" | "raison">): string | null {
  if (d.niveau === "bot") return null;
  if (d.risque.some((x) => RISQUES_MAX.includes(x))) return null;
  if (d.ecart_dashboard || d.bug_cle) return null;
  if (d.reponse !== TEXTE_ON_VERIFIE && !ON_VERIFIE.test(d.reponse)) return null;
  return `le bot n'avait pas de réponse sûre${d.raison ? ` (${d.raison.slice(0, 200)})` : ""}`;
}

/** Un réglage { mode: "on" } (ou true) : allumé ; tout le reste (absent, { mode: "off" }…) : éteint. */
export const modeAllume = (v: unknown) => v === true || (!!v && typeof v === "object" && (v as { mode?: unknown }).mode === "on");

/**
 * 05/12 (Max, réglage support_incertain_max, éteint par défaut) : le bot n'est pas sûr (raisonIncertain) et la demande
 * irait à Adrien : elle va à Max (niveau « max » : le cron WhatsApp de Max la lui envoie, il répond en citant le code).
 * Le posteur garde seulement « We're checking » (jamais de réponse inventée). Modifie `d` ; rend true s'il l'a passée.
 */
export function incertainVersMax(d: DecisionBot, allume: boolean): boolean {
  if (!allume || d.niveau !== "adrien" || !raisonIncertain(d)) return false;
  d.niveau = "max";
  d.raison = `${d.raison} (pas sûr : à Max, réglage support_incertain_max)`.trim();
  return true;
}
