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

/**
 * 10/12 (soir) : Meta a classé MARKETING warmup_start_u (en, pt_BR), warmup_reminder_u (de, fr) et
 * start_posting_today_u (el, it, ro, tr) dès leur soumission ; un nom classé hors UTILITY dans une langue ne peut plus
 * être soumis en UTILITY dans les autres (erreur 2388026) et Meta ne rebascule pas une catégorie. D'où les noms _u2,
 * aux textes d'état de compte (configuration en cours, étape en attente, statut actif), dans les 12 langues. Les _u
 * restent (déjà soumis, certains APPROVED en UTILITY) : à l'envoi, la _u2 passe avant la _u, qui passe avant l'ancien.
 */
export const NOMS_UTILITY = [
  "warmup_start_u2", "warmup_reminder_u2", "start_posting_today_u2",
  "warmup_start_u", "warmup_reminder_u", "start_posting_today_u",
] as const;
export type NomUtility = (typeof NOMS_UTILITY)[number];

/** L'ancien modèle que chaque version UTILITY remplace. */
export const ANCIEN_DE: Record<NomUtility, string> = {
  warmup_start_u2: "warmup_start",
  warmup_reminder_u2: "warmup_reminder",
  start_posting_today_u2: "start_posting_today",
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

/** warmup_start_u2 : {{1}} prénom, {{2}} le lundi de début ; l'état du compte et l'étape en attente. */
const WARMUP_START_2: Record<LangueUtility, string> = {
  en: "Hi {{1}}, your account setup is in progress. Your start date: {{2}}.\n\n" +
    "Pending step on your account: the TikTok warm-up (\"Start warmup\" button on your dashboard). Instructions:\n",
  es: "Hola {{1}}, la configuración de tu cuenta está en curso. Tu fecha de inicio: {{2}}.\n\n" +
    "Paso pendiente en tu cuenta: el warm-up de TikTok (botón \"Start warmup\" en tu panel). Instrucciones:\n",
  pt_BR: "Oi {{1}}, a configuração da sua conta está em andamento. Sua data de início: {{2}}.\n\n" +
    "Etapa pendente na sua conta: o warm-up do TikTok (botão \"Start warmup\" no seu painel). Instruções:\n",
  it: "Ciao {{1}}, la configurazione del tuo account è in corso. La tua data di inizio: {{2}}.\n\n" +
    "Passo in sospeso sul tuo account: il warm-up di TikTok (pulsante \"Start warmup\" sulla tua dashboard). Istruzioni:\n",
  de: "Hi {{1}}, die Einrichtung deines Kontos läuft. Dein Startdatum: {{2}}.\n\n" +
    "Offener Schritt in deinem Konto: das TikTok-Warm-up (Button \"Start warmup\" auf deinem Dashboard). Anleitung:\n",
  fr: "Salut {{1}}, la configuration de ton compte est en cours. Ta date de début : {{2}}.\n\n" +
    "Étape en attente sur ton compte : le warm-up TikTok (bouton \"Start warmup\" sur ton tableau de bord). Consigne :\n",
  pl: "Cześć {{1}}, konfiguracja Twojego konta jest w toku. Data rozpoczęcia: {{2}}.\n\n" +
    "Oczekujący krok na Twoim koncie: warm-up TikToka (przycisk \"Start warmup\" w Twoim panelu). Instrukcja:\n",
  ro: "Bună, {{1}}, configurarea contului tău este în curs. Data ta de început: {{2}}.\n\n" +
    "Pas în așteptare în contul tău: warm-up-ul TikTok (butonul \"Start warmup\" de pe dashboard). Instrucțiuni:\n",
  hu: "Szia {{1}}, a fiókod beállítása folyamatban van. Kezdési dátumod: {{2}}.\n\n" +
    "Függőben lévő lépés a fiókodban: a TikTok warm-up (\"Start warmup\" gomb az irányítópultodon). Teendők:\n",
  cs: "Ahoj {{1}}, nastavení tvého účtu probíhá. Tvé datum zahájení: {{2}}.\n\n" +
    "Čekající krok ve tvém účtu: warm-up TikToku (tlačítko \"Start warmup\" na tvém dashboardu). Pokyny:\n",
  el: "Γεια σου {{1}}, η ρύθμιση του λογαριασμού σου είναι σε εξέλιξη. Ημερομηνία έναρξης: {{2}}.\n\n" +
    "Εκκρεμές βήμα στον λογαριασμό σου: το warm-up του TikTok (κουμπί \"Start warmup\" στο dashboard σου). Οδηγίες:\n",
  tr: "Merhaba {{1}}, hesap kurulumun devam ediyor. Başlangıç tarihin: {{2}}.\n\n" +
    "Hesabında bekleyen adım: TikTok warm-up'ı (panelindeki \"Start warmup\" butonu). Talimatlar:\n",
};

/** warmup_reminder_u2 : {{1}} prénom ; la configuration du compte n'est pas terminée. */
const WARMUP_REMINDER_2: Record<LangueUtility, string> = {
  en: "Hi {{1}}, your account setup is not complete: the TikTok warm-up step is still pending.\n\n" +
    "To complete it, tap \"Start warmup\" on your dashboard, then:\n",
  es: "Hola {{1}}, la configuración de tu cuenta no está completa: el paso de warm-up de TikTok sigue pendiente.\n\n" +
    "Para completarlo, pulsa \"Start warmup\" en tu panel y después:\n",
  pt_BR: "Oi {{1}}, a configuração da sua conta não está completa: a etapa de warm-up do TikTok ainda está pendente.\n\n" +
    "Para concluí-la, toque em \"Start warmup\" no seu painel e depois:\n",
  it: "Ciao {{1}}, la configurazione del tuo account non è completa: il passo di warm-up di TikTok è ancora in sospeso.\n\n" +
    "Per completarlo, tocca \"Start warmup\" sulla tua dashboard, poi:\n",
  de: "Hi {{1}}, die Einrichtung deines Kontos ist nicht abgeschlossen: Der Schritt TikTok-Warm-up ist noch offen.\n\n" +
    "Um ihn abzuschließen, tippe auf deinem Dashboard auf \"Start warmup\", dann:\n",
  fr: "Salut {{1}}, la configuration de ton compte n'est pas terminée : l'étape de warm-up TikTok est toujours en attente.\n\n" +
    "Pour la terminer, appuie sur \"Start warmup\" sur ton tableau de bord, puis :\n",
  pl: "Cześć {{1}}, konfiguracja Twojego konta nie jest ukończona: krok warm-up TikToka nadal czeka.\n\n" +
    "Aby go ukończyć, kliknij \"Start warmup\" w swoim panelu, a potem:\n",
  ro: "Bună, {{1}}, configurarea contului tău nu este finalizată: pasul de warm-up TikTok este încă în așteptare.\n\n" +
    "Pentru a-l finaliza, apasă \"Start warmup\" pe dashboard, apoi:\n",
  hu: "Szia {{1}}, a fiókod beállítása nem teljes: a TikTok warm-up lépés még függőben van.\n\n" +
    "A befejezéshez nyomd meg a \"Start warmup\" gombot az irányítópultodon, utána:\n",
  cs: "Ahoj {{1}}, nastavení tvého účtu není dokončené: krok warm-up TikToku stále čeká.\n\n" +
    "Pro dokončení klepni na \"Start warmup\" na svém dashboardu a pak:\n",
  el: "Γεια σου {{1}}, η ρύθμιση του λογαριασμού σου δεν έχει ολοκληρωθεί: το βήμα warm-up του TikTok εκκρεμεί ακόμα.\n\n" +
    "Για να το ολοκληρώσεις, πάτησε \"Start warmup\" στο dashboard σου και μετά:\n",
  tr: "Merhaba {{1}}, hesap kurulumun tamamlanmadı: TikTok warm-up adımı hâlâ bekliyor.\n\n" +
    "Tamamlamak için panelinde \"Start warmup\" butonuna dokun, sonra:\n",
};

/** start_posting_today_u2 : {{1}} prénom, {{2}} la vidéo guide (lien court) ; le compte passe actif. */
const START_POSTING_2: Record<LangueUtility, string> = {
  en: "Hi {{1}}, your account status changed to active today.\n\n" +
    "Today's tasks are on your dashboard (button below). Video guide: {{2}}\n\nQuestion about your account? Reply to this message.",
  es: "Hola {{1}}, el estado de tu cuenta cambió hoy a activo.\n\n" +
    "Las tareas de hoy están en tu panel (botón de abajo). Videoguía: {{2}}\n\n¿Alguna pregunta sobre tu cuenta? Responde a este mensaje.",
  pt_BR: "Oi {{1}}, o status da sua conta mudou para ativo hoje.\n\n" +
    "As tarefas de hoje estão no seu painel (botão abaixo). Guia em vídeo: {{2}}\n\nDúvidas sobre sua conta? Responda a esta mensagem.",
  it: "Ciao {{1}}, lo stato del tuo account è diventato attivo oggi.\n\n" +
    "Le attività di oggi sono sulla tua dashboard (pulsante qui sotto). Video guida: {{2}}\n\nDomande sul tuo account? Rispondi a questo messaggio.",
  de: "Hi {{1}}, dein Kontostatus ist seit heute aktiv.\n\n" +
    "Deine Aufgaben für heute liegen auf deinem Dashboard (Button unten). Videoanleitung: {{2}}\n\nFragen zu deinem Konto? Antworte auf diese Nachricht.",
  fr: "Salut {{1}}, le statut de ton compte est passé à actif aujourd'hui.\n\n" +
    "Tes tâches du jour sont sur ton tableau de bord (bouton ci-dessous). Vidéo guide : {{2}}\n\nUne question sur ton compte ? Réponds à ce message.",
  pl: "Cześć {{1}}, status Twojego konta zmienił się dziś na aktywny.\n\n" +
    "Twoje zadania na dziś są w Twoim panelu (przycisk poniżej). Poradnik wideo: {{2}}\n\nPytania o konto? Odpowiedz na tę wiadomość.",
  ro: "Bună, {{1}}, starea contului tău a devenit activă azi.\n\n" +
    "Sarcinile de azi sunt pe dashboard-ul tău (butonul de mai jos). Ghid video: {{2}}\n\nÎntrebări despre cont? Răspunde la acest mesaj.",
  hu: "Szia {{1}}, a fiókod állapota ma aktívra változott.\n\n" +
    "A mai feladataid az irányítópultodon vannak (lenti gomb). Videós útmutató: {{2}}\n\nKérdésed van a fiókoddal kapcsolatban? Válaszolj erre az üzenetre.",
  cs: "Ahoj {{1}}, stav tvého účtu se dnes změnil na aktivní.\n\n" +
    "Dnešní úkoly máš na svém dashboardu (tlačítko níže). Videonávod: {{2}}\n\nMáš otázku k účtu? Odpověz na tuto zprávu.",
  el: "Γεια σου {{1}}, η κατάσταση του λογαριασμού σου άλλαξε σε ενεργή σήμερα.\n\n" +
    "Οι εργασίες της ημέρας είναι στο dashboard σου (κουμπί παρακάτω). Βίντεο-οδηγός: {{2}}\n\nΑπορίες για τον λογαριασμό σου; Απάντησε σε αυτό το μήνυμα.",
  tr: "Merhaba {{1}}, hesap durumun bugün aktif olarak değişti.\n\n" +
    "Bugünkü görevlerin panelinde (aşağıdaki buton). Video rehberi: {{2}}\n\nHesabınla ilgili soruların mı var? Bu mesajı yanıtla.",
};

/** Une version UTILITY dans une langue Meta (un bouton : le dashboard). */
export function modeleUtility(nom: NomUtility, langue: LangueUtility = "en"): ModeleV2 {
  const bouton = [{ texte: BOUTON[langue], url: DASHBOARD_V2 }];
  const v2 = nom.endsWith("_u2");
  if (ANCIEN_DE[nom] === "warmup_start") {
    return {
      nom, variables: ["prénom", "lundi de début"],
      corps: (v2 ? WARMUP_START_2 : WARMUP_START)[langue] + CONSIGNE_WARMUP[langue],
      exemples: ["Ana", "Monday 14 December"], boutons: bouton,
    };
  }
  if (ANCIEN_DE[nom] === "warmup_reminder") {
    return {
      nom, variables: ["prénom"], corps: (v2 ? WARMUP_REMINDER_2 : WARMUP_REMINDER)[langue] + CONSIGNE_WARMUP[langue],
      exemples: ["Ana"], boutons: bouton,
    };
  }
  return {
    nom, variables: ["prénom", "lien vidéo"], corps: (v2 ? START_POSTING_2 : START_POSTING)[langue],
    exemples: ["Ana", VIDEO_GUIDE_COURT], boutons: bouton,
  };
}

/**
 * Les versions UTILITY d'un envoi de l'ancien modèle, dans l'ordre de préférence, avec leurs variables tirées de
 * celles de l'ancien ([] : pas de version UTILITY, ou variables manquantes). warmup_start : prénom, lundi, niche,
 * échéance → warmup_start_u (prénom, lundi), puis warmup_reminder_u (prénom) : le 10/12, Meta a classé
 * warmup_start_u en MARKETING dès sa soumission, warmup_reminder_u (même étape à faire) prend le relais.
 * warmup_reminder : prénom, lien → prénom. start_posting_today : prénom, vidéo → prénom, vidéo (lien court).
 * Chaque fois la _u2 avant la _u (voir NOMS_UTILITY).
 */
export function versionsUtility(nom: string, variables: readonly string[]): { nom: NomUtility; variables: string[] }[] {
  const prenom = (variables[0] ?? "").trim();
  if (!prenom) return [];
  if (nom === "warmup_start") {
    const lundi = variables[1]?.trim();
    return [
      ...(lundi
        ? [
          { nom: "warmup_start_u2" as const, variables: [prenom, lundi] },
          { nom: "warmup_start_u" as const, variables: [prenom, lundi] },
        ]
        : []),
      { nom: "warmup_reminder_u2", variables: [prenom] },
      { nom: "warmup_reminder_u", variables: [prenom] },
    ];
  }
  if (nom === "warmup_reminder") {
    return [{ nom: "warmup_reminder_u2", variables: [prenom] }, { nom: "warmup_reminder_u", variables: [prenom] }];
  }
  if (nom === "start_posting_today") {
    return [
      { nom: "start_posting_today_u2", variables: [prenom, VIDEO_GUIDE_COURT] },
      { nom: "start_posting_today_u", variables: [prenom, VIDEO_GUIDE_COURT] },
    ];
  }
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
