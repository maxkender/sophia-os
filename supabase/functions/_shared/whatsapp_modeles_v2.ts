/**
 * 23/11 (Max) : les modèles WhatsApp v2, développés comme les emails de l'OS (étapes, Slack, Ruul, niche du warm-up,
 * vidéo). Textes validés par Max ; soumis à Meta par l'action soumettre_modeles_v2. Ils ne remplacent les anciens
 * dans les envois qu'avec l'OK de Max.
 * 02/12 (Max) : plus « paid every Monday » (Ruul : minimum de 50 € par paiement) : modèles à soumettre de nouveau à Meta.
 */

export const DASHBOARD_V2 = "https://sophia-marketing-orga.vercel.app";
/** 05/12 : le lien d'invitation Slack en dur, seulement en secours (l'ancien a expiré le 05/12). La source est le
 * réglage slack_lien_invitation ; ce qu'on envoie aux posteurs est SLACK_STABLE, qui y redirige. */
export const SLACK_V2 = "https://join.slack.com/t/vik-studio-system/shared_invite/zt-4jucnrfg0-hvctCQZdKD3rRNYLS~h4Ng";
/** 05/12 : une adresse à nous, stable (vercel.json → join?slack=1 → 302 vers reglages.slack_lien_invitation). Un lien
 * Slack expiré se répare en changeant le réglage, sans toucher aux emails ni aux modèles WhatsApp. */
export const SLACK_STABLE = `https://sophia-marketing-orga.vercel.app/slack`;
const VIDEO_EXEMPLE = "https://drive.google.com/file/d/vikstudios-guide/view";

export interface BoutonUrl {
  texte: string;
  url: string;
}

export interface ModeleV2 {
  nom: string;
  /** Ce que remplit l'OS, dans l'ordre des {{n}}. */
  variables: string[];
  corps: string;
  exemples: string[];
  boutons: BoutonUrl[];
}

const DASH: BoutonUrl = { texte: "Open my dashboard", url: DASHBOARD_V2 };
/** Le lien des modèles déjà APPROVED chez Meta (expiré) : MODELES_V2 le garde, pour rester identique à ce qui est approuvé. */
const SLACK_V2_ANCIEN = "https://join.slack.com/t/sophia-system/shared_invite/zt-4hweboq01-NKLzgvGLbJMHBtoB7N0iBQ";
const SLACK: BoutonUrl = { texte: "Join Slack", url: SLACK_V2_ANCIEN };

export const MODELES_V2: ModeleV2[] = [
  {
    nom: "welcome_start",
    variables: ["prénom", "lundi de début", "échéance", "handle TikTok", "lien vidéo"],
    corps: "Hi {{1}}, welcome to Vik Studios! 🎉\n\n" +
      "Your job: post 2 slideshows a day on TikTok. Everything you post is ready for you on your dashboard. You start on {{2}}.\n\n" +
      "Before {{3}}:\n" +
      "1. Log in to your dashboard (button below) and set your password.\n" +
      "2. Create your TikTok account with this exact name: @{{4}}. The name, bio and photo are on your dashboard.\n" +
      "3. Click \"Start warmup\", follow at least 5 accounts and use TikTok normally for a few minutes a day.\n" +
      "4. Join our Slack (button below) with your personal email and your full name. That's where you get news, tips and help.\n\n" +
      "Watch our short video guide: {{5}}\n\n" +
      "Payment: through Ruul. Your weekly rate doesn't change, but our payment provider requires a minimum of 50 € per payment, " +
      "so you're paid as soon as your validated weeks add up to it (your dashboard shows the date). " +
      "Finish your Ruul setup (ID + bank) so we can pay you.\n\n" +
      "Any question? Just reply to this message.",
    exemples: ["Ana", "Monday, December 1", "Sunday, November 30 at midnight (Paris time)", "ana.study", VIDEO_EXEMPLE],
    boutons: [DASH, SLACK],
  },
  {
    nom: "warmup_start",
    variables: ["prénom", "lundi de début", "niche", "échéance"],
    corps: "Hi {{1}}, you start posting on {{2}}, but your TikTok warm-up isn't started yet.\n\n" +
      "Why it matters: a new account that posts straight away gets almost no views. The warm-up shows TikTok you're a real user.\n\n" +
      "What to do (5 min a day until Monday):\n" +
      "1. Open your dashboard and click \"Start warmup\".\n" +
      "2. Follow at least 5 accounts about {{3}}: that's what you'll post about.\n" +
      "3. Scroll, like and watch videos like a normal user. Don't post anything yet.\n\n" +
      "Do it before {{4}}, or your start moves one week later.\n\n" +
      "Stuck? Reply here or ask in Slack.",
    exemples: ["Ana", "Monday, December 1", "studying and self-improvement", "Sunday, November 30 at midnight (Paris time)"],
    boutons: [DASH, SLACK],
  },
  {
    nom: "ruul_payment_setup",
    variables: ["prénom"],
    corps: "Hi {{1}}, to get paid you need a Ruul account. It takes about 10 minutes:\n" +
      "1. Tap the button below to open your Ruul setup.\n" +
      "2. Create your account using your real name, as on your ID.\n" +
      "3. Verify your identity (ID + selfie).\n" +
      "4. Add your bank account.\n\n" +
      "Your weekly rate doesn't change. Because our payment provider requires a minimum of 50 € per payment, you're paid every few weeks: " +
      "as soon as your validated weeks add up to the minimum. Your dashboard shows your next payment date and amount. " +
      "Until Ruul is ready, your payment waits, but you keep earning.\n\n" +
      "Ruul technical issue? Contact Ruul support in their app. Other question? Reply here.",
    exemples: ["Ana"],
    boutons: [{ texte: "Finish my Ruul setup", url: `${DASHBOARD_V2}/ruul` }],
  },
  {
    nom: "no_posts_week",
    variables: ["prénom"],
    corps: "Hi {{1}}, we haven't seen any posts from you this week.\n\n" +
      "Your 2 slideshows a day are ready on your dashboard: open it, download the slides, post them on TikTok with the caption shown, then paste the link of each post on your dashboard.\n\n" +
      "You're only paid for the posts you publish. If something is blocking you (TikTok issue, no time, account problem), reply here and we'll help.",
    exemples: ["Ana"],
    boutons: [DASH, SLACK],
  },
  {
    nom: "start_posting_today",
    variables: ["prénom", "lien vidéo"],
    corps: "Hi {{1}}, great news: your account is ready and you start posting today! 🚀\n\n" +
      "Every day, 2 slideshows are waiting for you on your dashboard:\n" +
      "1. Open your dashboard (button below).\n" +
      "2. Download the slides of each post.\n" +
      "3. Post them on TikTok as a photo carousel, with the caption and music shown.\n" +
      "4. Paste the link of each TikTok post on your dashboard.\n\n" +
      "Watch the short video to see how it works: {{2}}\n\n" +
      "You're paid for the posts you publish, so post every day. Your dashboard shows your next payment date.\n\n" +
      "Any question? Reply here or ask in Slack.",
    exemples: ["Ana", VIDEO_EXEMPLE],
    boutons: [DASH, SLACK],
  },
  {
    // 2/12 (Max) : l'annonce du rythme de paiement Ruul (minimum 50 € par paiement), avec la date et le montant du
    // prochain paiement du posteur. Envoyée seulement à qui a donné son accord WhatsApp.
    nom: "ruul_payment_schedule",
    variables: ["prénom", "semaines", "date du prochain paiement", "montant"],
    corps: "Hi {{1}}, a change to how you are paid.\n\n" +
      "Our payment provider (Ruul) requires a minimum of 50 € per payment. Your weekly rate does not change, but from now on you are paid every {{2}} weeks, once your validated weeks add up to the minimum.\n\n" +
      "Your next payment: {{3}}, about ${{4}} (if all your weeks until then are validated).\n\n" +
      "Weeks that are not validated are not paid, as before. With a 2nd account, you are paid more often. Your dashboard shows each week and your next payment.",
    exemples: ["Ana", "6", "Monday, January 11", "60"],
    boutons: [DASH],
  },
];

/**
 * 03/12 (Max) : Mellow remplace Ruul (sauf aux États-Unis, qui restent sur Ruul). Le modèle de mise en place du compte
 * Mellow, à part de MODELES_V2 : soumettre_modeles_v2 ne le soumet pas. Il ne part à Meta qu'avec l'annonce, sur
 * l'OK de Max. Jamais Ruul ni Upwork dedans (le posteur Mellow n'a plus à y penser).
 */
export const MODELE_MELLOW_SETUP: ModeleV2 = {
  nom: "mellow_payment_setup",
  variables: ["prénom", "email de l'invitation Mellow", "prochaine étape (anglais)"],
  corps: "Hi {{1}}, we're moving our payments to Mellow. Sorry for the extra step: it works the same way, and you're still paid every Monday.\n\n" +
    "You got an invitation from Mellow at {{2}} (check your spam). Your next step: {{3}}\n\n" +
    "The whole setup takes about 10 minutes:\n" +
    "1. Open the Mellow invitation and create your account with the email already filled in.\n" +
    "2. Tasks tab, \"Complete Sign Up\": your details, phone (SMS code), tax residence and tax number, address.\n" +
    "3. Only if Mellow asks: verify your identity.\n" +
    "4. Finances: add a Visa or Mastercard debit card in EUR or USD (not Maestro, UnionPay or Payoneer).\n\n" +
    "Weeks you've already validated are kept. Any question? Just reply to this message.",
  exemples: ["Ana", "ana@example.com", "in Mellow, add your Visa or Mastercard debit card."],
  boutons: [DASH],
};

/**
 * 04/12 (Max, « relances cohérentes ») : les modèles des relances v2 (relances_v2.ts, MODELE_V2), à part de
 * MODELES_V2 : soumettre_modeles_v2 ne les soumet pas ; l'action soumettre_modeles_relances_v2 le fait, sur l'OK de
 * Max. Tant qu'un modèle n'est pas APPROVED, la relance part sans WhatsApp (email et canal habituel seulement).
 * Variables : le prénom, puis une ligne (le texte complet part par email).
 */
export const MODELES_RELANCES_V2: ModeleV2[] = [
  {
    nom: "start_tomorrow",
    variables: ["prénom", "ligne (anglais)"],
    corps: "Hi {{1}}, a quick note from the Vik Studios team: {{2}}.\n\n" +
      "Tomorrow morning, your first posts will be waiting for you on your dashboard (button below). Any question? Reply here.",
    exemples: ["Ana", "you start posting tomorrow. Still missing: click \"Start warmup\" on your dashboard"],
    boutons: [DASH],
  },
  {
    nom: "start_today_first_post",
    variables: ["prénom", "ligne (anglais)"],
    corps: "Hi {{1}}, {{2}}\n\n" +
      "Download the slides, post them on TikTok with the caption shown, then paste the link of your post on your dashboard. Any question? Reply here.",
    exemples: ["Ana", `today is your first posting day, your first post is ready: ${DASHBOARD_V2}/posts/0000`],
    boutons: [DASH],
  },
  {
    nom: "post_not_done_today",
    variables: ["prénom", "ligne (anglais)"],
    corps: "Hi {{1}}, {{2}}\n\n" +
      "Post it on TikTok, then paste the link on your dashboard. You're paid for the posts you publish. Something blocking you? Reply here.",
    exemples: ["Ana", `you haven't posted today's post yet, it's still time: ${DASHBOARD_V2}/posts/0000`],
    boutons: [DASH],
  },
  {
    nom: "next_step_reminder",
    variables: ["prénom", "prochaine étape (anglais)"],
    corps: "Hi {{1}}, a quick reminder from the Vik Studios team. Your next step: {{2}}.\n\n" +
      "Everything you need is on your dashboard (button below). Something blocking you? Reply here.",
    exemples: ["Ana", "click \"Start warmup\" on your dashboard"],
    boutons: [DASH],
  },
];

/**
 * 25/11 (Max) : jamais les mots bot / IA / automatique, ni leurs équivalents dans les langues des modèles traduits
 * (es, pt_BR, it, de, fr, pl, ro, hu, cs, el, tr). Regex Unicode : \b de JavaScript ne connaît que l'ASCII, les
 * bornes de mot sont donc des lettres ou chiffres Unicode. Les sigles (AI, IA, KI…) sont lus en majuscules
 * seulement : « ai » (italien, roumain, « j'ai ») n'est pas un mot interdit.
 */
const HORS_MOT = "(?<![\\p{L}\\p{N}])";
const FIN_MOT = "(?![\\p{L}\\p{N}])";
const INTERDITS: RegExp[] = [
  // bot, robot et leurs formes (bots, boty, botok, botlar…), mais pas botón / botão (bouton).
  new RegExp(`${HORS_MOT}(?:ro)?bot(?:s|y|a|u|ok|ot|lar|ler|ů|ów|em)?${FIN_MOT}`, "iu"),
  new RegExp(`${HORS_MOT}(?:ρο)?μπ[οό]τ${FIN_MOT}|ρομπ[οό]τ`, "iu"),
  // Les sigles de l'intelligence artificielle (AI, IA, KI, SI, MI, UI, YZ, ΤΝ), en majuscules.
  new RegExp(`${HORS_MOT}(?:A\\.?I\\.?|I\\.?A\\.?|K\\.?I\\.?|SI|MI|UI|YZ|ΤΝ)${FIN_MOT}`, "u"),
  // « intelligence artificielle » dans chaque langue.
  new RegExp(`(?:artificial|künstlich\\p{L}*|sztuczn\\p{L}*|mesterséges|uměl\\p{L}*|τεχνητ\\p{L}*|yapay)\\s+(?:intel\\p{L}*|νοημοσ\\p{L}*|zek\\p{L}*)`, "iu"),
  new RegExp(`intel\\p{L}*\\s+artific\\p{L}*`, "iu"),
  // automatique : automatic, automatisch, automático, automazione, automação, automatyczny, otomatik, αυτόματα…
  new RegExp(`${HORS_MOT}(?:autom[aá][tçz]|αυτ[οό]ματ|otomat)\\p{L}*`, "iu"),
];

/** Les mots interdits trouvés dans un texte (vide : rien à redire). */
export function motsInterdits(texte: string): string[] {
  const trouves: string[] = [];
  for (const re of INTERDITS) {
    const m = texte.match(re);
    if (m) trouves.push(m[0]);
  }
  return trouves;
}

/** L'ordre des variables du corps ({{1}}, {{2}}…), tel qu'il apparaît. */
export const ordreVariables = (corps: string) => [...corps.matchAll(/\{\{(\d+)\}\}/g)].map((x) => Number(x[1]));

/** Les règles de Meta (et les nôtres) qu'un modèle doit respecter avant d'être soumis. */
export function problemesModele(m: ModeleV2): string[] {
  const p: string[] = [];
  if (!/^[a-z0-9_]{1,512}$/.test(m.nom)) p.push("nom invalide");
  if (!m.corps.trim()) p.push("corps vide");
  if (m.corps.length > 1024) p.push(`corps trop long (${m.corps.length})`);
  const nums = ordreVariables(m.corps);
  const attendus = m.exemples.map((_, i) => i + 1);
  if ([...new Set(nums)].sort((a, b) => a - b).join() !== attendus.join()) p.push("variables pas dans l'ordre ou exemples manquants");
  if (m.variables.length !== m.exemples.length) p.push("variables et exemples ne correspondent pas");
  if (/^\s*\{\{/.test(m.corps) || /\{\{\d+\}\}\s*$/.test(m.corps)) p.push("commence ou finit par une variable");
  if (/\{\{\d+\}\}\s*\{\{\d+\}\}/.test(m.corps)) p.push("deux variables collées");
  const interdits = [m.corps, ...m.boutons.map((b) => b.texte)].flatMap(motsInterdits);
  if (interdits.length) p.push(`mot interdit (bot / AI / automatique) : ${[...new Set(interdits)].join(", ")}`);
  if (m.boutons.length > 2) p.push("plus de 2 boutons lien");
  for (const b of m.boutons) {
    if (!b.texte.trim()) p.push("bouton sans texte");
    if (b.texte.length > 25) p.push(`bouton trop long (${b.texte.length}) : ${b.texte}`);
    if (!/^https:\/\//.test(b.url)) p.push(`lien invalide : ${b.url}`);
  }
  return p;
}

/**
 * 25/11 : une traduction d'un modèle anglais. Ses règles (problemesModele), plus : les mêmes {{n}} dans le même
 * ordre et le même nombre de fois, les mêmes boutons et les mêmes liens, dans le même ordre.
 */
export function problemesTraduction(source: ModeleV2, t: ModeleV2): string[] {
  const p = problemesModele(t);
  if (t.nom !== source.nom) p.push("nom différent de l'anglais");
  if (ordreVariables(t.corps).join() !== ordreVariables(source.corps).join()) p.push("variables {{n}} pas dans le même nombre ou le même ordre que l'anglais");
  if (t.exemples.length !== source.exemples.length) p.push("exemples différents de l'anglais");
  if (t.boutons.length !== source.boutons.length) p.push("boutons différents de l'anglais");
  t.boutons.forEach((b, i) => {
    if (source.boutons[i] && b.url !== source.boutons[i].url) p.push(`lien du bouton ${i + 1} changé`);
  });
  return p;
}

/** Le corps de la requête POST {waba}/message_templates (langue Meta, catégorie du modèle anglais). */
export function requeteModele(m: ModeleV2, langue = "en", categorie = "UTILITY") {
  return {
    name: m.nom,
    language: langue,
    category: categorie,
    components: [
      { type: "BODY", text: m.corps, ...(m.exemples.length ? { example: { body_text: [m.exemples] } } : {}) },
      ...(m.boutons.length ? [{ type: "BUTTONS", buttons: m.boutons.map((b) => ({ type: "URL", text: b.texte, url: b.url })) }] : []),
    ],
  };
}

/**
 * 05/12 : les modèles anglais de MODELES_V2 qui ont le bouton « Join Slack » (lien d'invitation écrit en dur chez Meta,
 * expiré le 05/12), en copie « _v3 » dont le bouton pointe vers SLACK_STABLE. À soumettre à Meta seulement avec l'OK de
 * Max (action soumettre_modeles_slack_v3) ; les envois ne passent sur _v3 qu'une fois APPROVED (changement de code).
 */
export const MODELES_SLACK_V3: ModeleV2[] = MODELES_V2
  .filter((m) => m.boutons.some((b) => b.url === SLACK_V2_ANCIEN || b.url === SLACK_V2))
  .map((m) => ({ ...m, nom: `${m.nom}_v3`, boutons: m.boutons.map((b) => (b.texte === "Join Slack" ? { ...b, url: SLACK_STABLE } : b)) }));
