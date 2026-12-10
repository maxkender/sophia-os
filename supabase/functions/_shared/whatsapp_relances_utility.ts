/**
 * 10/12 (Max, cohorte du 14/12, point 1) : les relances WhatsApp du warm-up et du premier jour en UTILITY.
 *
 * Pourquoi : warmup_start est MARKETING dans toutes ses langues, warmup_reminder et start_posting_today sont UTILITY
 * en anglais mais MARKETING dans leurs traductions. Meta limite les messages MARKETING par personne (erreur 131049 :
 * « not delivered to maintain healthy ecosystem engagement ») : ~43 % des envois de warmup_start ont échoué ainsi
 * en 10 jours. Meta ne change pas la catégorie d'un modèle approuvé : d'où de nouveaux noms (suffixe _u), des textes
 * courts et strictement transactionnels (le compte du posteur, l'étape à faire, la date ; aucune promesse), traduits
 * à la main dans les 12 langues des modèles, soumis en UTILITY par l'action soumettre_modeles_utility.
 *
 * La consigne du warm-up est mot pour mot celle de Max : « Follow 5 accounts once, then use TikTok for a few minutes
 * a day (watch, like). Don't post anything before Monday. »
 *
 * À l'envoi (whatsapp_envoi.ts, choisirVersionEnvoi) : un envoi de l'ancien modèle prend la version _u APPROVED (et
 * restée UTILITY chez Meta) dans
 * la langue du posteur ; sinon l'ancien modèle dans sa langue s'il y est APPROVED ; sinon la version _u en anglais si
 * elle est APPROVED ; sinon l'ancien en anglais (comme avant). Les motifs et les clés ne changent pas (une relance
 * déjà partie sous l'ancien nom ne repart pas).
 */
import { DASHBOARD_V2, type ModeleV2 } from "./whatsapp_modeles_v2.ts";
import { VIDEO_GUIDE_COURT } from "./whatsapp_bienvenue_courte.ts";
import { cleModeleLangue } from "./whatsapp_traductions.ts";

export const LANGUES_UTILITY = ["en", "es", "pt_BR", "it", "de", "fr", "pl", "ro", "hu", "cs", "el", "tr"] as const;
export type LangueUtility = (typeof LANGUES_UTILITY)[number];

export const NOMS_UTILITY = ["warmup_start_u", "warmup_reminder_u", "start_posting_today_u"] as const;
export type NomUtility = (typeof NOMS_UTILITY)[number];

/** L'ancien modèle que chaque version UTILITY remplace. */
export const ANCIEN_DE: Record<NomUtility, string> = {
  warmup_start_u: "warmup_start",
  warmup_reminder_u: "warmup_reminder",
  start_posting_today_u: "start_posting_today",
};

/** La consigne de warm-up de Max, mot pour mot en anglais, traduite à la main. */
export const CONSIGNE_WARMUP: Record<LangueUtility, string> = {
  en: "Follow 5 accounts once, then use TikTok for a few minutes a day (watch, like). Don't post anything before Monday.",
  es: "Sigue 5 cuentas una sola vez y luego usa TikTok unos minutos al día (mira vídeos, da me gusta). No publiques nada antes del lunes.",
  pt_BR: "Siga 5 contas uma única vez e depois use o TikTok alguns minutos por dia (assista, curta). Não poste nada antes de segunda-feira.",
  it: "Segui 5 account una sola volta, poi usa TikTok qualche minuto al giorno (guarda, metti like). Non pubblicare nulla prima di lunedì.",
  de: "Folge einmalig 5 Accounts und nutze TikTok dann ein paar Minuten am Tag (anschauen, liken). Poste nichts vor Montag.",
  fr: "Abonne-toi à 5 comptes une seule fois, puis utilise TikTok quelques minutes par jour (regarder, liker). Ne publie rien avant lundi.",
  pl: "Zaobserwuj jednorazowo 5 kont, a potem korzystaj z TikToka kilka minut dziennie (oglądaj, lajkuj). Nie publikuj niczego przed poniedziałkiem.",
  ro: "Urmărește o singură dată 5 conturi, apoi folosește TikTok câteva minute pe zi (privește, dă like). Nu posta nimic înainte de luni.",
  hu: "Kövess be egyszer 5 fiókot, utána használd a TikTokot napi néhány percig (nézz videókat, lájkolj). Hétfő előtt ne posztolj semmit.",
  cs: "Jednou sleduj 5 účtů a pak používej TikTok pár minut denně (dívej se, dávej lajky). Před pondělím nic nepublikuj.",
  el: "Ακολούθησε 5 λογαριασμούς μία φορά και μετά χρησιμοποίησε το TikTok λίγα λεπτά την ημέρα (βλέπε, κάνε like). Μην δημοσιεύσεις τίποτα πριν από τη Δευτέρα.",
  tr: "5 hesabı bir kez takip et, sonra TikTok'u günde birkaç dakika kullan (izle, beğen). Pazartesiden önce hiçbir şey paylaşma.",
};

/** « Open my dashboard » (le même que la bienvenue courte, 25 caractères au plus). */
const BOUTON: Record<LangueUtility, string> = {
  en: "Open my dashboard", es: "Abrir mi panel", pt_BR: "Abrir meu painel", it: "Apri la mia dashboard", de: "Mein Dashboard öffnen",
  fr: "Mon tableau de bord", pl: "Otwórz mój panel", ro: "Deschide dashboard-ul", hu: "Irányítópult megnyitása",
  cs: "Otevřít můj dashboard", el: "Άνοιξε το dashboard", tr: "Panelimi aç",
};

/** warmup_start_u : {{1}} prénom, {{2}} le lundi de début (anglais, comme la bienvenue). */
const WARMUP_START: Record<LangueUtility, string> = {
  en: "Hi {{1}}, update on your account: you start posting on {{2}}.\n\n" +
    "Step to do now: start the warm-up of your TikTok account (\"Start warmup\" button on your dashboard).\n",
  es: "Hola {{1}}, novedad sobre tu cuenta: empiezas a publicar el {{2}}.\n\n" +
    "Paso que hacer ahora: empieza el warm-up de tu cuenta de TikTok (botón \"Start warmup\" en tu panel).\n",
  pt_BR: "Oi {{1}}, atualização da sua conta: você começa a postar em {{2}}.\n\n" +
    "Passo para fazer agora: comece o warm-up da sua conta do TikTok (botão \"Start warmup\" no seu painel).\n",
  it: "Ciao {{1}}, aggiornamento sul tuo account: inizi a pubblicare il {{2}}.\n\n" +
    "Passo da fare ora: avvia il warm-up del tuo account TikTok (pulsante \"Start warmup\" sulla tua dashboard).\n",
  de: "Hi {{1}}, Update zu deinem Konto: Du startest am {{2}}.\n\n" +
    "Jetzt zu tun: Starte das Warm-up deines TikTok-Accounts (Button \"Start warmup\" auf deinem Dashboard).\n",
  fr: "Salut {{1}}, point sur ton compte : tu commences à publier le {{2}}.\n\n" +
    "Étape à faire maintenant : lance le warm-up de ton compte TikTok (bouton \"Start warmup\" sur ton tableau de bord).\n",
  pl: "Cześć {{1}}, informacja o Twoim koncie: start publikowania: {{2}}.\n\n" +
    "Krok do zrobienia teraz: rozpocznij warm-up swojego konta TikTok (przycisk \"Start warmup\" w Twoim panelu).\n",
  ro: "Bună, {{1}}, noutăți despre contul tău: începi să postezi pe {{2}}.\n\n" +
    "Pasul de făcut acum: pornește warm-up-ul contului tău de TikTok (butonul \"Start warmup\" de pe dashboard).\n",
  hu: "Szia {{1}}, frissítés a fiókodról: a posztolás kezdete: {{2}}.\n\n" +
    "Most elvégzendő lépés: indítsd el a TikTok-fiókod warm-upját (\"Start warmup\" gomb az irányítópultodon).\n",
  cs: "Ahoj {{1}}, info k tvému účtu: začátek publikování: {{2}}.\n\n" +
    "Co udělat teď: spusť warm-up svého účtu na TikToku (tlačítko \"Start warmup\" na tvém dashboardu).\n",
  el: "Γεια σου {{1}}, ενημέρωση για τον λογαριασμό σου: ξεκινάς να δημοσιεύεις στις {{2}}.\n\n" +
    "Βήμα για τώρα: ξεκίνα το warm-up του λογαριασμού σου στο TikTok (κουμπί \"Start warmup\" στο dashboard σου).\n",
  tr: "Merhaba {{1}}, hesabınla ilgili güncelleme: paylaşımlara başlama tarihin: {{2}}.\n\n" +
    "Şimdi yapılacak adım: TikTok hesabının warm-up'ını başlat (panelindeki \"Start warmup\" butonu).\n",
};

/** warmup_reminder_u : {{1}} prénom. */
const WARMUP_REMINDER: Record<LangueUtility, string> = {
  en: "Hi {{1}}, reminder about your account: the warm-up of your TikTok account is not started yet.\n\n" +
    "Step to do: tap \"Start warmup\" on your dashboard, then:\n",
  es: "Hola {{1}}, recordatorio sobre tu cuenta: el warm-up de tu cuenta de TikTok aún no ha empezado.\n\n" +
    "Paso que hacer: pulsa \"Start warmup\" en tu panel y después:\n",
  pt_BR: "Oi {{1}}, lembrete sobre sua conta: o warm-up da sua conta do TikTok ainda não começou.\n\n" +
    "Passo para fazer: toque em \"Start warmup\" no seu painel e depois:\n",
  it: "Ciao {{1}}, promemoria sul tuo account: il warm-up del tuo account TikTok non è ancora iniziato.\n\n" +
    "Passo da fare: tocca \"Start warmup\" sulla tua dashboard, poi:\n",
  de: "Hi {{1}}, Erinnerung zu deinem Konto: Das Warm-up deines TikTok-Accounts ist noch nicht gestartet.\n\n" +
    "Zu tun: Tippe auf deinem Dashboard auf \"Start warmup\", dann:\n",
  fr: "Salut {{1}}, rappel sur ton compte : le warm-up de ton compte TikTok n'est pas encore lancé.\n\n" +
    "Étape à faire : appuie sur \"Start warmup\" sur ton tableau de bord, puis :\n",
  pl: "Cześć {{1}}, przypomnienie o Twoim koncie: warm-up Twojego konta TikTok jeszcze się nie rozpoczął.\n\n" +
    "Krok do zrobienia: kliknij \"Start warmup\" w swoim panelu, a potem:\n",
  ro: "Bună, {{1}}, memento despre contul tău: warm-up-ul contului tău de TikTok nu a început încă.\n\n" +
    "Pasul de făcut: apasă \"Start warmup\" pe dashboard, apoi:\n",
  hu: "Szia {{1}}, emlékeztető a fiókodról: a TikTok-fiókod warm-upja még nem indult el.\n\n" +
    "Teendő: nyomd meg a \"Start warmup\" gombot az irányítópultodon, utána:\n",
  cs: "Ahoj {{1}}, připomínka k tvému účtu: warm-up tvého účtu na TikToku ještě nezačal.\n\n" +
    "Co udělat: klepni na \"Start warmup\" na svém dashboardu a pak:\n",
  el: "Γεια σου {{1}}, υπενθύμιση για τον λογαριασμό σου: το warm-up του λογαριασμού σου στο TikTok δεν έχει ξεκινήσει ακόμα.\n\n" +
    "Βήμα: πάτησε \"Start warmup\" στο dashboard σου και μετά:\n",
  tr: "Merhaba {{1}}, hesabınla ilgili hatırlatma: TikTok hesabının warm-up'ı henüz başlamadı.\n\n" +
    "Yapılacak adım: panelinde \"Start warmup\" butonuna dokun, sonra:\n",
};

/** start_posting_today_u : {{1}} prénom, {{2}} la vidéo guide (lien court). */
const START_POSTING: Record<LangueUtility, string> = {
  en: "Hi {{1}}, update on your account: you start posting today.\n\n" +
    "Your posts of the day are on your dashboard (button below). Video guide: {{2}}\n\nAny question? Reply to this message.",
  es: "Hola {{1}}, novedad sobre tu cuenta: hoy empiezas a publicar.\n\n" +
    "Tus publicaciones del día están en tu panel (botón de abajo). Videoguía: {{2}}\n\n¿Alguna pregunta? Responde a este mensaje.",
  pt_BR: "Oi {{1}}, atualização da sua conta: você começa a postar hoje.\n\n" +
    "Seus posts do dia estão no seu painel (botão abaixo). Guia em vídeo: {{2}}\n\nAlguma dúvida? Responda a esta mensagem.",
  it: "Ciao {{1}}, aggiornamento sul tuo account: oggi inizi a pubblicare.\n\n" +
    "I post di oggi sono sulla tua dashboard (pulsante qui sotto). Video guida: {{2}}\n\nDomande? Rispondi a questo messaggio.",
  de: "Hi {{1}}, Update zu deinem Konto: Heute startest du mit dem Posten.\n\n" +
    "Deine Posts für heute liegen auf deinem Dashboard (Button unten). Videoanleitung: {{2}}\n\nFragen? Antworte einfach auf diese Nachricht.",
  fr: "Salut {{1}}, point sur ton compte : tu commences à publier aujourd'hui.\n\n" +
    "Tes posts du jour sont sur ton tableau de bord (bouton ci-dessous). Vidéo guide : {{2}}\n\nUne question ? Réponds à ce message.",
  pl: "Cześć {{1}}, informacja o Twoim koncie: dziś zaczynasz publikować.\n\n" +
    "Twoje posty na dziś są w Twoim panelu (przycisk poniżej). Poradnik wideo: {{2}}\n\nMasz pytania? Odpowiedz na tę wiadomość.",
  ro: "Bună, {{1}}, noutăți despre contul tău: azi începi să postezi.\n\n" +
    "Postările de azi sunt pe dashboard-ul tău (butonul de mai jos). Ghid video: {{2}}\n\nAi întrebări? Răspunde la acest mesaj.",
  hu: "Szia {{1}}, frissítés a fiókodról: ma kezded a posztolást.\n\n" +
    "A mai posztjaid az irányítópultodon vannak (lenti gomb). Videós útmutató: {{2}}\n\nKérdésed van? Válaszolj erre az üzenetre.",
  cs: "Ahoj {{1}}, info k tvému účtu: dnes začínáš publikovat.\n\n" +
    "Dnešní příspěvky máš na svém dashboardu (tlačítko níže). Videonávod: {{2}}\n\nMáš otázku? Odpověz na tuto zprávu.",
  el: "Γεια σου {{1}}, ενημέρωση για τον λογαριασμό σου: ξεκινάς να δημοσιεύεις σήμερα.\n\n" +
    "Οι δημοσιεύσεις της ημέρας είναι στο dashboard σου (κουμπί παρακάτω). Βίντεο-οδηγός: {{2}}\n\nΑπορίες; Απάντησε σε αυτό το μήνυμα.",
  tr: "Merhaba {{1}}, hesabınla ilgili güncelleme: bugün paylaşım yapmaya başlıyorsun.\n\n" +
    "Bugünkü gönderilerin panelinde (aşağıdaki buton). Video rehberi: {{2}}\n\nSoruların mı var? Bu mesajı yanıtla.",
};

/** Une version UTILITY dans une langue Meta (un bouton : le dashboard). */
export function modeleUtility(nom: NomUtility, langue: LangueUtility = "en"): ModeleV2 {
  const bouton = [{ texte: BOUTON[langue], url: DASHBOARD_V2 }];
  if (nom === "warmup_start_u") {
    return {
      nom, variables: ["prénom", "lundi de début"], corps: WARMUP_START[langue] + CONSIGNE_WARMUP[langue],
      exemples: ["Ana", "Monday 14 December"], boutons: bouton,
    };
  }
  if (nom === "warmup_reminder_u") {
    return { nom, variables: ["prénom"], corps: WARMUP_REMINDER[langue] + CONSIGNE_WARMUP[langue], exemples: ["Ana"], boutons: bouton };
  }
  return { nom, variables: ["prénom", "lien vidéo"], corps: START_POSTING[langue], exemples: ["Ana", VIDEO_GUIDE_COURT], boutons: bouton };
}

/**
 * Les versions UTILITY d'un envoi de l'ancien modèle, dans l'ordre de préférence, avec leurs variables tirées de
 * celles de l'ancien ([] : pas de version UTILITY, ou variables manquantes). warmup_start : prénom, lundi, niche,
 * échéance → warmup_start_u (prénom, lundi), puis warmup_reminder_u (prénom) : le 10/12, Meta a classé
 * warmup_start_u en MARKETING dès sa soumission, warmup_reminder_u (même étape à faire) prend le relais.
 * warmup_reminder : prénom, lien → prénom. start_posting_today : prénom, vidéo → prénom, vidéo (lien court).
 */
export function versionsUtility(nom: string, variables: readonly string[]): { nom: NomUtility; variables: string[] }[] {
  const prenom = (variables[0] ?? "").trim();
  if (!prenom) return [];
  if (nom === "warmup_start") {
    const lundi = variables[1]?.trim();
    return [
      ...(lundi ? [{ nom: "warmup_start_u" as const, variables: [prenom, lundi] }] : []),
      { nom: "warmup_reminder_u", variables: [prenom] },
    ];
  }
  if (nom === "warmup_reminder") return [{ nom: "warmup_reminder_u", variables: [prenom] }];
  if (nom === "start_posting_today") return [{ nom: "start_posting_today_u", variables: [prenom, VIDEO_GUIDE_COURT] }];
  return [];
}

/**
 * Le modèle et la langue d'un envoi (règle du haut du fichier). `langue` : la langue Meta du posteur (langueMeta) ;
 * `approuves` : les clés cleModeleLangue APPROVED (pour une version _u : APPROVED et UTILITY). Rend null quand
 * l'ancien modèle n'a pas de version UTILITY (le choix de langue habituel s'applique alors).
 */
export function choisirVersionEnvoi(
  modele: { nom: string; variables: readonly string[] }, langue: string, approuves: ReadonlySet<string>,
): { nom: string; langue: string; variables: string[] } | null {
  const us = versionsUtility(modele.nom, modele.variables);
  if (!us.length) return null;
  const ok = (nom: string, l: string) => approuves.has(cleModeleLangue(nom, l));
  const u = us.find((x) => ok(x.nom, langue));
  if (u) return { nom: u.nom, langue, variables: u.variables };
  if (langue !== "en" && ok(modele.nom, langue)) return { nom: modele.nom, langue, variables: [...modele.variables] };
  const en = us.find((x) => ok(x.nom, "en"));
  if (en) return { nom: en.nom, langue: "en", variables: en.variables };
  return { nom: modele.nom, langue: "en", variables: [...modele.variables] };
}
