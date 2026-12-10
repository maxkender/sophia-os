/**
 * 09/12 (Max, « oui pour 8 ») : la bienvenue WhatsApp courte, welcome_start_short.
 *
 * Pourquoi : Meta refuse un modèle traduit quand le texte REMPLI (corps + variables) dépasse 1 024 caractères
 * (erreur 132005 « Translated text too long »). welcome_start fait 900 à 925 caractères en de, el, fr (it 890) avant
 * les variables, et ses variables pèsent ~160 caractères (la vidéo guide Drive en fait 82, l'échéance 43) : 12 échecs
 * 132005 du 27 au 30/11 (el 5, fr 3, de 2, it 2), puis, depuis le repli du 30/11 (whatsapp_envoi.ts), ces posteurs
 * reçoivent la bienvenue en anglais au lieu de leur langue.
 *
 * La version courte garde les 5 mêmes variables dans le même ordre (prénom, lundi, échéance, @, vidéo) et les mêmes
 * étapes, sans le paragraphe de paie (il disait « Ruul » à tous, alors que la paie passe par Mellow hors États-Unis ;
 * le détail est sur le dashboard et dans l'email de bienvenue). Le warm-up renvoie aux étapes du dashboard. Le bouton
 * Slack pointe vers SLACK_STABLE (l'ancien lien d'invitation a expiré le 05/12). Traduite à la main dans les 12
 * langues des modèles (LANGUES_MODELES + en), soumise à Meta par l'action soumettre_modele_bienvenue_courte.
 * Les envois passent dessus dès qu'elle est APPROVED en anglais (sinon welcome_start, comme avant).
 */
import { DASHBOARD_V2, type ModeleV2, SLACK_STABLE } from "./whatsapp_modeles_v2.ts";

export const NOM_BIENVENUE_COURTE = "welcome_start_short";

/**
 * La vidéo guide en lien court (vercel.json : /guide-video → la vidéo sur Drive) : 52 caractères au lieu de 82, pour
 * la bienvenue (courte comme ancienne). Les emails gardent le lien Drive.
 */
export const VIDEO_GUIDE_COURT = `${DASHBOARD_V2}/guide-video`;

/** La limite de Meta pour le corps d'un modèle, variables remplies. */
export const LIMITE_CORPS_META = 1024;

export const LANGUES_BIENVENUE_COURTE = ["en", "es", "pt_BR", "it", "de", "fr", "pl", "ro", "hu", "cs", "el", "tr"] as const;
export type LangueBienvenueCourte = (typeof LANGUES_BIENVENUE_COURTE)[number];

interface TexteBienvenue {
  corps: string;
  /** « Open my dashboard », puis « Join Slack » (25 caractères au plus). */
  boutons: [string, string];
}

const TEXTES: Record<LangueBienvenueCourte, TexteBienvenue> = {
  en: {
    corps: "Hi {{1}}, welcome to Vik Studios! 🎉\n\n" +
      "You post 2 slideshows a day on TikTok, all ready for you on your dashboard. You start on {{2}}.\n\n" +
      "Before {{3}}:\n" +
      "1. Log in to your dashboard (button below) and set your password.\n" +
      "2. Create your TikTok account with this exact name: @{{4}} (name, bio and photo are on your dashboard).\n" +
      "3. Do your TikTok warm-up: the steps are on your dashboard.\n" +
      "4. Join our Slack (button below) with your full name.\n\n" +
      "Short video guide: {{5}}\n\n" +
      "Any question? Just reply to this message.",
    boutons: ["Open my dashboard", "Join Slack"],
  },
  es: {
    corps: "Hola {{1}}, ¡te damos la bienvenida a Vik Studios! 🎉\n\n" +
      "Publicas 2 slideshows al día en TikTok, todos listos en tu panel. Empiezas el {{2}}.\n\n" +
      "Antes de {{3}}:\n" +
      "1. Entra en tu panel (botón de abajo) y crea tu contraseña.\n" +
      "2. Crea tu cuenta de TikTok con este nombre exacto: @{{4}} (el nombre, la bio y la foto están en tu panel).\n" +
      "3. Haz el warm-up de TikTok: los pasos están en tu panel.\n" +
      "4. Únete a nuestro Slack (botón de abajo) con tu nombre completo.\n\n" +
      "Videoguía corta: {{5}}\n\n" +
      "¿Alguna pregunta? Responde a este mensaje.",
    boutons: ["Abrir mi panel", "Unirme a Slack"],
  },
  pt_BR: {
    corps: "Oi {{1}}, boas-vindas à Vik Studios! 🎉\n\n" +
      "Você posta 2 slideshows por dia no TikTok, todos prontos no seu painel. Você começa em {{2}}.\n\n" +
      "Antes de {{3}}:\n" +
      "1. Entre no seu painel (botão abaixo) e crie sua senha.\n" +
      "2. Crie sua conta no TikTok com este nome exato: @{{4}} (nome, bio e foto estão no seu painel).\n" +
      "3. Faça o warm-up do TikTok: os passos estão no seu painel.\n" +
      "4. Entre no nosso Slack (botão abaixo) com seu nome completo.\n\n" +
      "Guia rápido em vídeo: {{5}}\n\n" +
      "Alguma dúvida? É só responder a esta mensagem.",
    boutons: ["Abrir meu painel", "Entrar no Slack"],
  },
  it: {
    corps: "Ciao {{1}}, ti diamo il benvenuto in Vik Studios! 🎉\n\n" +
      "Pubblichi 2 slideshow al giorno su TikTok, tutti pronti sulla tua dashboard. Inizi il {{2}}.\n\n" +
      "Prima di {{3}}:\n" +
      "1. Accedi alla tua dashboard (pulsante qui sotto) e imposta la password.\n" +
      "2. Crea il tuo account TikTok con esattamente questo nome: @{{4}} (nome, bio e foto sono sulla tua dashboard).\n" +
      "3. Fai il warm-up di TikTok: i passaggi sono sulla tua dashboard.\n" +
      "4. Entra nel nostro Slack (pulsante qui sotto) con nome e cognome.\n\n" +
      "Breve video guida: {{5}}\n\n" +
      "Domande? Rispondi pure a questo messaggio.",
    boutons: ["Apri la mia dashboard", "Entra su Slack"],
  },
  de: {
    corps: "Hi {{1}}, willkommen bei Vik Studios! 🎉\n\n" +
      "Du postest täglich 2 Slideshows auf TikTok, alles liegt fertig auf deinem Dashboard. Du startest am {{2}}.\n\n" +
      "Vor {{3}}:\n" +
      "1. Melde dich auf deinem Dashboard an (Button unten) und lege dein Passwort fest.\n" +
      "2. Erstelle deinen TikTok-Account genau mit diesem Namen: @{{4}} (Name, Bio und Foto stehen auf deinem Dashboard).\n" +
      "3. Mach dein TikTok-Warm-up: Die Schritte stehen auf deinem Dashboard.\n" +
      "4. Tritt unserem Slack bei (Button unten), mit deinem vollständigen Namen.\n\n" +
      "Kurze Videoanleitung: {{5}}\n\n" +
      "Fragen? Antworte einfach auf diese Nachricht.",
    boutons: ["Mein Dashboard öffnen", "Slack beitreten"],
  },
  fr: {
    corps: "Salut {{1}}, bienvenue chez Vik Studios ! 🎉\n\n" +
      "Tu publies 2 slideshows par jour sur TikTok, tous prêts sur ton tableau de bord. Tu commences le {{2}}.\n\n" +
      "Avant le {{3}} :\n" +
      "1. Connecte-toi à ton tableau de bord (bouton ci-dessous) et choisis ton mot de passe.\n" +
      "2. Crée ton compte TikTok avec exactement ce nom : @{{4}} (le nom, la bio et la photo sont sur ton tableau de bord).\n" +
      "3. Fais ton warm-up TikTok : les étapes sont sur ton tableau de bord.\n" +
      "4. Rejoins notre Slack (bouton ci-dessous) avec ton nom complet.\n\n" +
      "Courte vidéo guide : {{5}}\n\n" +
      "Une question ? Réponds simplement à ce message.",
    boutons: ["Mon tableau de bord", "Rejoindre Slack"],
  },
  pl: {
    corps: "Cześć {{1}}, witamy w Vik Studios! 🎉\n\n" +
      "Publikujesz 2 slideshowy dziennie na TikToku, wszystkie gotowe w Twoim panelu. Zaczynasz: {{2}}.\n\n" +
      "Do zrobienia przed: {{3}}\n" +
      "1. Zaloguj się do panelu (przycisk poniżej) i ustaw hasło.\n" +
      "2. Załóż konto na TikToku dokładnie z tą nazwą: @{{4}} (nazwa, bio i zdjęcie są w Twoim panelu).\n" +
      "3. Zrób warm-up TikToka: kroki są w Twoim panelu.\n" +
      "4. Dołącz do naszego Slacka (przycisk poniżej), podając imię i nazwisko.\n\n" +
      "Krótki poradnik wideo: {{5}}\n\n" +
      "Masz pytania? Po prostu odpowiedz na tę wiadomość.",
    boutons: ["Otwórz mój panel", "Dołącz do Slacka"],
  },
  ro: {
    corps: "Bună, {{1}}, bine ai venit la Vik Studios! 🎉\n\n" +
      "Postezi 2 slideshow-uri pe zi pe TikTok, toate gata pe dashboard-ul tău. Începi pe {{2}}.\n\n" +
      "Înainte de {{3}}:\n" +
      "1. Intră pe dashboard (butonul de mai jos) și setează-ți parola.\n" +
      "2. Creează-ți contul de TikTok cu exact acest nume: @{{4}} (numele, bio-ul și poza sunt pe dashboard).\n" +
      "3. Fă warm-up-ul pe TikTok: pașii sunt pe dashboard.\n" +
      "4. Intră pe Slack-ul nostru (butonul de mai jos) cu numele complet.\n\n" +
      "Ghid video scurt: {{5}}\n\n" +
      "Ai întrebări? Răspunde la acest mesaj.",
    boutons: ["Deschide dashboard-ul", "Intră pe Slack"],
  },
  hu: {
    corps: "Szia {{1}}, üdv a Vik Studiosnál! 🎉\n\n" +
      "Napi 2 slideshow-t posztolsz TikTokon, mind készen vár az irányítópultodon. Kezdés: {{2}}.\n\n" +
      "Teendőid eddig: {{3}}\n" +
      "1. Lépj be az irányítópultra (lenti gomb), és állítsd be a jelszavad.\n" +
      "2. Hozd létre a TikTok-fiókod pontosan ezzel a névvel: @{{4}} (a név, a bio és a fotó az irányítópultodon van).\n" +
      "3. Csináld meg a TikTok warm-upot: a lépések az irányítópultodon vannak.\n" +
      "4. Csatlakozz a Slackünkhöz (lenti gomb) a teljes neveddel.\n\n" +
      "Rövid videós útmutató: {{5}}\n\n" +
      "Kérdésed van? Csak válaszolj erre az üzenetre.",
    boutons: ["Irányítópult megnyitása", "Csatlakozás a Slackhez"],
  },
  cs: {
    corps: "Ahoj {{1}}, vítej ve Vik Studios! 🎉\n\n" +
      "Každý den publikuješ 2 slideshow na TikToku, všechny máš připravené na svém dashboardu. Začínáš: {{2}}.\n\n" +
      "Co udělat do {{3}}:\n" +
      "1. Přihlas se na svůj dashboard (tlačítko níže) a nastav si heslo.\n" +
      "2. Vytvoř si účet na TikToku přesně s tímto jménem: @{{4}} (jméno, bio a fotka jsou na dashboardu).\n" +
      "3. Udělej si warm-up TikToku: kroky najdeš na dashboardu.\n" +
      "4. Připoj se na náš Slack (tlačítko níže) se svým celým jménem.\n\n" +
      "Krátký videonávod: {{5}}\n\n" +
      "Máš otázku? Stačí odpovědět na tuto zprávu.",
    boutons: ["Otevřít můj dashboard", "Připojit se na Slack"],
  },
  el: {
    corps: "Γεια σου {{1}}, καλωσόρισες στη Vik Studios! 🎉\n\n" +
      "Δημοσιεύεις 2 slideshows την ημέρα στο TikTok, όλα έτοιμα στο dashboard σου. Ξεκινάς στις {{2}}.\n\n" +
      "Πριν από {{3}}:\n" +
      "1. Συνδέσου στο dashboard σου (κουμπί παρακάτω) και όρισε τον κωδικό σου.\n" +
      "2. Φτιάξε τον λογαριασμό σου στο TikTok με ακριβώς αυτό το όνομα: @{{4}} (όνομα, bio και φωτογραφία είναι στο dashboard σου).\n" +
      "3. Κάνε το warm-up στο TikTok: τα βήματα είναι στο dashboard σου.\n" +
      "4. Μπες στο Slack μας (κουμπί παρακάτω) με το ονοματεπώνυμό σου.\n\n" +
      "Σύντομος βίντεο-οδηγός: {{5}}\n\n" +
      "Απορίες; Απλώς απάντησε σε αυτό το μήνυμα.",
    boutons: ["Άνοιξε το dashboard", "Μπες στο Slack"],
  },
  tr: {
    corps: "Merhaba {{1}}, Vik Studios'a hoş geldin! 🎉\n\n" +
      "TikTok'ta günde 2 slideshow paylaşıyorsun, hepsi panelinde hazır. Başlangıç: {{2}}.\n\n" +
      "Son tarih: {{3}}\n" +
      "1. Paneline giriş yap (aşağıdaki buton) ve şifreni belirle.\n" +
      "2. TikTok hesabını tam olarak bu adla oluştur: @{{4}} (ad, bio ve fotoğraf panelinde).\n" +
      "3. TikTok warm-up'ını yap: adımlar panelinde.\n" +
      "4. Slack'imize katıl (aşağıdaki buton), tam adınla.\n\n" +
      "Kısa video rehberi: {{5}}\n\n" +
      "Soruların mı var? Bu mesajı yanıtlaman yeterli.",
    boutons: ["Panelimi aç", "Slack'e katıl"],
  },
};

/** welcome_start_short dans une langue Meta (UTILITY ; boutons : le dashboard, puis Slack par SLACK_STABLE). */
export function modeleBienvenueCourte(langue: LangueBienvenueCourte = "en"): ModeleV2 {
  const t = TEXTES[langue];
  return {
    nom: NOM_BIENVENUE_COURTE,
    variables: ["prénom", "lundi de début", "échéance", "handle TikTok", "lien vidéo"],
    corps: t.corps,
    exemples: ["Ana", "Monday 14 December", "Sunday 13 December at midnight (Paris time)", "ana.study", VIDEO_GUIDE_COURT],
    boutons: [{ texte: t.boutons[0], url: DASHBOARD_V2 }, { texte: t.boutons[1], url: SLACK_STABLE }],
  };
}

/** Le corps rempli avec ses variables (ce que Meta mesure pour l'erreur 132005). */
export function corpsRempli(corps: string, variables: readonly string[]): string {
  return corps.replace(/\{\{(\d+)\}\}/g, (m, n) => variables[Number(n) - 1] ?? m);
}

/**
 * Le nom du modèle de bienvenue à envoyer : la version courte si elle est APPROVED en anglais, sinon welcome_start
 * s'il l'est, sinon null (le repli account_ready). `approuves` absent : tout est supposé approuvé.
 */
export function nomBienvenue(approuves?: ReadonlySet<string>): string | null {
  if (!approuves || approuves.has(NOM_BIENVENUE_COURTE)) return NOM_BIENVENUE_COURTE;
  return approuves.has("welcome_start") ? "welcome_start" : null;
}
