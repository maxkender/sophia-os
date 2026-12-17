/**
 * Bot support v2 (05/12, Max) : le cerveau, sans réseau ni base (testé dans support_v2_cerveau_test.ts).
 *
 *   - promptV2 : une CONVERSATION (pas un message), la fiche du posteur, les faits validés (seule source des chiffres),
 *     les procédures, les actions possibles ; réponse en JSON ;
 *   - lireDecisionV2 : la décision du modèle, lue prudemment ;
 *   - avantModele : ce que le code décide seul (accusé → rien ; capture seule → attendre la question ; déclencheurs
 *     d'escalade immédiate : demande un humain, « que des bots », menace, données sensibles, même question 2 fois) ;
 *   - finaliserV2 : la décision finale (contrôles après génération, action à faire, escalade, texte au posteur dans sa langue).
 *
 * Jamais l'annonce Mellow en réponse à une question précise ; 2 à 4 phrases dans la langue du posteur ; jamais « bot »,
 * « IA », « automatique », ni « humain » ; un fait chiffré absent des faits validés ou de la fiche bloque la réponse.
 */
import {
  type CanalV2,
  controlerReponse,
  type ControleV2,
  dejaDit,
  demandeHumain,
  demandeRemboursement,
  type DonneeSensible,
  donneesSensibles,
  type Interlocuteur,
  menace,
  parleAUnBot,
  questionRepetee,
  sansSignature,
  typeMessage,
} from "./support_v2_regles.ts";

export interface MessageConv {
  de: "posteur" | "bot" | "equipe";
  at: string;
  texte: string;
  /** Les captures jointes à ce message, lues (texte et description). */
  captures?: string[];
}

export interface FaitV2 {
  id: string;
  texte: string;
  statut: "valide" | "a_valider";
  sujet?: string | null;
  /** Le détail interne du fait (fait_fr : précisions pour l'équipe, à ne pas recopier tel quel). */
  detail?: string | null;
  /** Ce que le fait laisse ouvert (« à décider par Max », « se contredisent ») : une question là-dessus va à l'équipe. */
  ouvert?: string | null;
}

/** Le texte d'un fait pour vérifier les chiffres d'une réponse (le fait et son détail). */
export const texteFait = (f: FaitV2) => [f.texte, f.detail ?? ""].join("\n");

export interface ActionDispo {
  type: string;
  description: string;
  /** Les paramètres attendus (texte libre pour le modèle). */
  params?: string;
}

export interface EntreeV2 {
  canal: CanalV2;
  /** Slack : un salon public (tout le monde lit). */
  public: boolean;
  /** La langue du posteur (ses messages, sinon sa fiche), code ISO. */
  langue: string;
  /** Une fiche posteur a été trouvée. */
  connu: boolean;
  interlocuteur: Interlocuteur;
  fiche: string;
  conversation: MessageConv[];
  faits: FaitV2[];
  /** Évaluation seulement : les faits « à valider » sont lus comme des faits (et marqués). */
  faitsAValiderPermis?: boolean;
  procedures: string;
  consignes: string[];
  exemples: { question: string; reponse: string }[];
  actions: ActionDispo[];
  /** Toutes nos réponses déjà données à cette personne (bot et équipe, toutes conversations). */
  precedentes: string[];
  appareil: "ios" | "android" | null;
  maintenant: string;
}

export type DecisionType = "repondre" | "escalader" | "attendre";

export interface DecisionModeleV2 {
  langue: string;
  interlocuteur: Interlocuteur;
  categorie: string;
  comprend: string;
  decision: DecisionType;
  reponse: string;
  prive: boolean;
  action: { type: string; params: Record<string, unknown> } | null;
  faits_utilises: string[];
  confiance: number;
  escalade_vers: "max" | "adrien" | null;
  raison: string;
  resume: string;
  question_repetee: boolean;
}

export const CATEGORIES_V2 = ["mellow", "paie", "warmup", "posts", "tiktok", "login", "compte", "parrainage", "arret", "join", "client_app", "salutation", "autre"] as const;

// ---------------------------------------------------------------------------------------------------------------
// Textes fixes : la passation à l'équipe et la consigne de sécurité, dans la langue du posteur
// ---------------------------------------------------------------------------------------------------------------

export const TEXTES_PASSATION: Record<string, string> = {
  en: "A member of our team is taking over your request and will reply to you here shortly.",
  fr: "Un membre de notre équipe reprend votre demande et vous répond ici très vite.",
  es: "Un miembro de nuestro equipo se encarga de tu solicitud y te responderá aquí muy pronto.",
  pt: "Um membro da nossa equipe vai assumir o seu pedido e responderá aqui em breve.",
  it: "Un membro del nostro team prende in carico la tua richiesta e ti risponderà qui a breve.",
  de: "Ein Mitglied unseres Teams übernimmt deine Anfrage und antwortet dir hier in Kürze.",
  nl: "Een lid van ons team neemt je verzoek over en antwoordt je hier snel.",
  hu: "Csapatunk egyik tagja átveszi a kérését, és hamarosan itt válaszol Önnek.",
  pl: "Członek naszego zespołu przejmuje Twoją sprawę i wkrótce odpowie Ci tutaj.",
  ro: "Un membru al echipei noastre preia solicitarea ta și îți va răspunde aici în curând.",
  cs: "Člen našeho týmu převezme váš požadavek a brzy vám zde odpoví.",
  sk: "Člen nášho tímu preberá vašu požiadavku a čoskoro vám tu odpovie.",
  tr: "Ekibimizden biri talebinizle ilgileniyor ve kısa süre içinde size buradan yanıt verecek.",
  hr: "Član našeg tima preuzima vaš zahtjev i uskoro će vam odgovoriti ovdje.",
  bs: "Član našeg tima preuzima vaš zahtjev i uskoro će vam odgovoriti ovdje.",
  sr: "Član našeg tima preuzima vaš zahtev i uskoro će vam odgovoriti ovde.",
  sl: "Član naše ekipe prevzema vašo zahtevo in vam bo kmalu odgovoril tukaj.",
  el: "Ένα μέλος της ομάδας μας αναλαμβάνει το αίτημά σας και θα σας απαντήσει εδώ σύντομα.",
  bg: "Член на нашия екип поема вашето запитване и скоро ще ви отговори тук.",
  ru: "Сотрудник нашей команды берёт ваш запрос и скоро ответит вам здесь.",
  uk: "Член нашої команди бере ваш запит і незабаром відповість вам тут.",
  ar: "سيتولى أحد أعضاء فريقنا طلبك وسيرد عليك هنا قريبًا.",
  lv: "Mūsu komandas loceklis pārņem jūsu pieprasījumu un drīz jums šeit atbildēs.",
  lt: "Mūsų komandos narys perima jūsų užklausą ir netrukus jums čia atsakys.",
  sv: "En medlem i vårt team tar över ditt ärende och svarar dig här inom kort.",
  id: "Salah satu anggota tim kami akan menangani permintaan Anda dan segera membalas di sini.",
};

/** La 2e phrase d'une passation seule : rien à renvoyer. */
export const TEXTES_PASSATION_SUITE: Record<string, string> = {
  en: "You don't need to write again: we have all your messages.",
  fr: "Inutile de réécrire : nous avons tous vos messages.",
  es: "No hace falta que vuelvas a escribir: tenemos todos tus mensajes.",
  pt: "Não precisa escrever de novo: temos todas as suas mensagens.",
  it: "Non serve riscrivere: abbiamo tutti i tuoi messaggi.",
  de: "Du musst nicht erneut schreiben: Wir haben alle deine Nachrichten.",
  nl: "Je hoeft niet opnieuw te schrijven: we hebben al je berichten.",
  hu: "Nem kell újra írnia: minden üzenetét megkaptuk.",
  pl: "Nie musisz pisać ponownie: mamy wszystkie Twoje wiadomości.",
  ro: "Nu trebuie să scrii din nou: avem toate mesajele tale.",
  cs: "Nemusíte psát znovu: máme všechny vaše zprávy.",
  sk: "Nemusíte písať znova: máme všetky vaše správy.",
  tr: "Tekrar yazmanıza gerek yok: tüm mesajlarınız elimizde.",
  hr: "Ne morate ponovno pisati: imamo sve vaše poruke.",
  bs: "Ne morate ponovo pisati: imamo sve vaše poruke.",
  sr: "Ne morate ponovo da pišete: imamo sve vaše poruke.",
  sl: "Ni vam treba znova pisati: imamo vsa vaša sporočila.",
  el: "Δεν χρειάζεται να ξαναγράψετε: έχουμε όλα τα μηνύματά σας.",
  bg: "Не е нужно да пишете отново: имаме всички ваши съобщения.",
  ru: "Писать повторно не нужно: у нас есть все ваши сообщения.",
  uk: "Писати повторно не потрібно: у нас є всі ваші повідомлення.",
  ar: "لا داعي للكتابة مرة أخرى: لدينا جميع رسائلك.",
  lv: "Jums nav jāraksta vēlreiz: mums ir visas jūsu ziņas.",
  lt: "Jums nereikia rašyti dar kartą: turime visas jūsų žinutes.",
  sv: "Du behöver inte skriva igen: vi har alla dina meddelanden.",
  id: "Anda tidak perlu menulis lagi: kami sudah menerima semua pesan Anda.",
};

export const TEXTES_SECURITE: Record<string, string> = {
  en: "For your security, please never send card numbers, bank details or ID documents in a message.",
  fr: "Pour votre sécurité, n'envoyez jamais de numéro de carte, de coordonnées bancaires ni de pièce d'identité par message.",
  es: "Por tu seguridad, nunca envíes números de tarjeta, datos bancarios ni documentos de identidad por mensaje.",
  pt: "Para sua segurança, nunca envie números de cartão, dados bancários ou documentos de identidade por mensagem.",
  it: "Per la tua sicurezza, non inviare mai numeri di carta, dati bancari o documenti d'identità in un messaggio.",
  de: "Zu deiner Sicherheit: Sende niemals Kartennummern, Bankdaten oder Ausweisdokumente in einer Nachricht.",
  nl: "Stuur voor je veiligheid nooit kaartnummers, bankgegevens of identiteitsbewijzen in een bericht.",
  hu: "Biztonsága érdekében kérjük, soha ne küldjön üzenetben kártyaszámot, bankszámla-adatokat vagy személyi okmányt.",
  pl: "Dla Twojego bezpieczeństwa nigdy nie wysyłaj w wiadomości numeru karty, danych bankowych ani dokumentu tożsamości.",
  ro: "Pentru siguranța ta, nu trimite niciodată prin mesaj numere de card, date bancare sau acte de identitate.",
  cs: "Kvůli vaší bezpečnosti nikdy neposílejte ve zprávě číslo karty, bankovní údaje ani doklady totožnosti.",
  sk: "Kvôli vašej bezpečnosti nikdy neposielajte v správe číslo karty, bankové údaje ani doklady totožnosti.",
  tr: "Güvenliğiniz için kart numarası, banka bilgileri veya kimlik belgelerini asla mesajla göndermeyin.",
  hr: "Radi vaše sigurnosti nikada ne šaljite broj kartice, bankovne podatke ni osobne dokumente porukom.",
  bs: "Radi vaše sigurnosti nikada ne šaljite broj kartice, bankovne podatke ni lične dokumente porukom.",
  sr: "Radi vaše bezbednosti nikada ne šaljite broj kartice, bankovne podatke ni lična dokumenta porukom.",
  sl: "Zaradi vaše varnosti nikoli ne pošiljajte številke kartice, bančnih podatkov ali osebnih dokumentov v sporočilu.",
  el: "Για την ασφάλειά σας, μην στέλνετε ποτέ αριθμούς καρτών, τραπεζικά στοιχεία ή έγγραφα ταυτότητας σε μήνυμα.",
  bg: "За ваша сигурност никога не изпращайте номера на карти, банкови данни или документи за самоличност в съобщение.",
  ru: "В целях безопасности никогда не отправляйте в сообщениях номера карт, банковские реквизиты или документы, удостоверяющие личность.",
  uk: "З міркувань безпеки ніколи не надсилайте в повідомленнях номери карток, банківські реквізити чи документи, що посвідчують особу.",
  ar: "حفاظًا على أمانك، لا ترسل أبدًا أرقام البطاقات أو البيانات المصرفية أو وثائق الهوية في رسالة.",
  lv: "Jūsu drošības labad nekad nesūtiet ziņojumā kartes numuru, bankas datus vai personu apliecinošus dokumentus.",
  lt: "Dėl jūsų saugumo niekada nesiųskite žinutėje kortelės numerio, banko duomenų ar asmens dokumentų.",
  sv: "För din säkerhet: skicka aldrig kortnummer, bankuppgifter eller id-handlingar i ett meddelande.",
  id: "Demi keamanan Anda, jangan pernah mengirim nomor kartu, data bank, atau dokumen identitas melalui pesan.",
};

const texteLangue = (t: Record<string, string>, langue: string | null | undefined) => t[String(langue ?? "en").toLowerCase().slice(0, 2)] ?? t.en!;
export const textePassation = (langue: string | null | undefined) => texteLangue(TEXTES_PASSATION, langue);
export const texteSecurite = (langue: string | null | undefined) => texteLangue(TEXTES_SECURITE, langue);

/** Une passation déjà envoyée dans cette conversation (toutes langues) : on ne la répète pas. */
export function passationDejaEnvoyee(conversation: readonly MessageConv[]): boolean {
  const passations = Object.values(TEXTES_PASSATION);
  let derniere = -1;
  let equipeApres = false;
  conversation.forEach((m, i) => {
    if (m.de === "bot" && passations.some((p) => m.texte.includes(p))) {
      derniere = i;
      equipeApres = false;
    } else if (m.de === "equipe" && derniere >= 0) equipeApres = true;
  });
  return derniere >= 0 && !equipeApres;
}

// ---------------------------------------------------------------------------------------------------------------
// Procédures (sans chiffres : les chiffres viennent des faits validés et de la fiche)
// ---------------------------------------------------------------------------------------------------------------

export const PROCEDURES_V2 = `PROCÉDURES (comment ça marche ; aucun chiffre ici : les chiffres viennent des FAITS VALIDÉS ou de SA FICHE)
- Le posteur publie sur SON compte TikTok les diaporamas que son dashboard lui prépare, avec le son indiqué, puis colle le lien TikTok du post dans « Mark as published ». Un post manqué n'est pas rattrapable ; un son indisponible : il peut poster avec un autre son tendance ou sans ; un lien oublié se colle après coup.
- Warm-up : sur le dashboard, bouton « Start warmup », puis suivre sur TikTok le nombre de comptes indiqué par son dashboard. Nous relevons ses abonnements sur TikTok ; si le relevé dit 0 alors qu'il a suivi des comptes, un recomptage est possible (action).
- Il ne peut pas se CONNECTER au dashboard (mot de passe refusé ou oublié, il ne sait pas comment se connecter) : nous lui envoyons par email son identifiant et un lien personnel pour choisir son mot de passe (action lien_mot_de_passe). Jamais de mot de passe dans un message. Un dashboard qui s'affiche mal ou a changé n'est pas un problème de mot de passe (voir règle 14).
- Mellow (posteur payé par Mellow) : 1) ouvrir l'email d'invitation de Mellow et créer son compte avec l'adresse DÉJÀ remplie, sans la changer ; 2) confirmer son email (code reçu par email) ; 3) onglet Tasks, « Complete Sign Up » : date de naissance, nationalité, téléphone + code SMS, pays de résidence fiscale + numéro fiscal (le plus souvent son numéro d'identité national), adresse ; 4) vérification d'identité SEULEMENT si sa fiche ou Mellow la demande ; 5) onglet Finances : ajouter une carte de débit Visa ou Mastercard ; c'est tout. Il ne doit jamais s'inscrire seul sur my.mellow.io sans le lien de l'invitation.
- Ce que NOUS réglons pour Mellow : invitation pas reçue ou perdue (renvoi), adresse refusée par Mellow ou à changer (par exemple Hotmail / Outlook refusée → nouvelle invitation à une autre adresse), compte Mellow existant à relier, synchronisation de son statut. Ce que le SUPPORT MELLOW règle (chat dans l'appli Mellow ou support@mellow.io) : leurs écrans, la vérification d'identité, la carte refusée par Mellow, le code SMS, un retrait.
- Le numéro fiscal demandé par Mellow : celui de son pays de résidence fiscale, même s'il ne paie pas d'impôt. France : le numéro fiscal à 13 chiffres (sur l'avis d'impôt et dans l'espace impots.gouv.fr), qu'on a dès qu'on a déclaré ses revenus une fois ; Slovaquie et Tchéquie : le champ « RC » = rodné číslo (sur la carte d'identité) ; Hongrie : adóazonosító jel (adókártya) ; Pologne : PESEL ; Roumanie : CNP ; Italie : codice fiscale ; Espagne : NIF / NIE ; Portugal : NIF ; Brésil : CPF ; Turquie : T.C. Kimlik No ; Croatie : OIB. S'il n'en a pas ou doute du format, le chat du support Mellow tranche. On ne lui demande jamais de nous l'envoyer.
- Client d'une de nos applis (Sophia, Atala, Artura…) qui parle d'abonnement, de prélèvement ou de remboursement : les abonnements sont facturés par Apple ou Google, pas par nous. iPhone : Réglages → son nom → Abonnements pour annuler ; remboursement sur reportaproblem.apple.com. Android : appli Google Play → profil → Paiements et abonnements → Abonnements pour annuler ; remboursement depuis Google Play (historique des achats → demander un remboursement). Appareil inconnu : donne les deux, en deux phrases.
- Candidat (pas encore posteur : contrat à signer, tarif avant de signer, candidature) : c'est la personne qui s'occupe des candidatures qui répond ; on lui transmet sa question avec ce qu'il a déjà donné (email, pays), sans le lui redemander.`;

// ---------------------------------------------------------------------------------------------------------------
// Prompt
// ---------------------------------------------------------------------------------------------------------------

function ligneMessage(m: MessageConv): string {
  const qui = m.de === "posteur" ? "LUI" : m.de === "bot" ? "NOUS" : "ÉQUIPE";
  const caps = (m.captures ?? []).filter(Boolean).map((c, i) => `\n    [capture ${i + 1} lue : ${c.replace(/\s+/g, " ").slice(0, 900)}]`).join("");
  return `- ${m.at.slice(0, 16).replace("T", " ")} ${qui} : ${m.texte.replace(/\s+/g, " ").slice(0, 1500)}${caps}`;
}

export function promptV2(e: EntreeV2): string {
  const canal = e.canal === "whatsapp" ? "WhatsApp (privé)"
    : e.canal === "slack" ? (e.public ? "un salon Slack PUBLIC (tout le monde lit le fil)" : "Slack, message privé")
    : e.canal === "email" ? "email (privé)" : "la page Help de son dashboard (privée)";
  const valides = e.faits.filter((f) => f.statut === "valide");
  const aValider = e.faitsAValiderPermis ? e.faits.filter((f) => f.statut === "a_valider") : [];
  const ligneFait = (f: FaitV2, marque: string) =>
    `- [${f.id}] ${marque}${f.sujet ? `(${f.sujet}) ` : ""}${f.texte}` +
    (f.detail ? `\n    détail interne (pour toi, ne pas recopier tel quel) : ${f.detail.replace(/\s+/g, " ").slice(0, 500)}` : "") +
    (f.ouvert ? `\n    POINT OUVERT (une question là-dessus → dis ce qui est sûr, puis decision = "escalader") : ${f.ouvert}` : "");
  const faits = [...valides.map((f) => ligneFait(f, "")), ...aValider.map((f) => ligneFait(f, "(À VALIDER, évaluation) "))];
  const actions = e.actions.length
    ? e.actions.map((a) => `- ${a.type} : ${a.description}${a.params ? ` ; params : ${a.params}` : ""}`).join("\n")
    : "(aucune action disponible)";
  const precedentes = e.precedentes.slice(0, 12).map((p) => `- « ${sansSignature(p).replace(/\s+/g, " ").slice(0, 300)} »`).join("\n");
  return `Tu es l'équipe support de Vik Studios (des posteurs TikTok payés chaque semaine pour publier nos diaporamas). Tu réponds à UNE CONVERSATION, pas à un message isolé.
Canal : ${canal}. Maintenant : ${e.maintenant.slice(0, 16).replace("T", " ")} (UTC).
Langue de la réponse : « ${e.langue} » (celle de SES messages ; si ses messages sont trop courts, celle de sa fiche).
Interlocuteur : ${e.connu ? "un posteur connu (fiche ci-dessous)" : "personne INTROUVABLE dans l'OS (pas de fiche)"}${e.interlocuteur !== "posteur" && e.interlocuteur !== "inconnu" ? ` ; indice du code : ${e.interlocuteur}` : ""}.${e.appareil ? ` Appareil mentionné : ${e.appareil}.` : ""}

COMMENT RÉPONDRE
1. Lis TOUTE la conversation (ses messages, nos réponses, celles de l'équipe, les captures lues) et réponds à ce qu'il demande MAINTENANT en tenant compte de tout. Un message court (« Nincsen », « no », « igen », une adresse email) répond à notre dernière question : lis-le avec elle. Une capture : utilise ce qu'elle montre, ne la redemande jamais.
2. Réponds à SA situation avec SES données (fiche) : l'adresse où son invitation est partie, l'étape exacte qui lui manque, ses posts, son warm-up, son prochain paiement. Jamais une annonce générale, jamais un texte type, jamais l'histoire du changement de prestataire de paiement.
3. 2 à 4 phrases courtes, simples, dans sa langue, qui répondent à SA question. Pas de salutation longue, pas de signature, pas de « We're checking ».
4. FAITS : un fait général (frais, pourcentages, bonus, jour ou date de paie, tarifs, pays acceptés ou fermés, délais, montants) ne peut venir QUE des FAITS VALIDÉS ci-dessous ou de SA FICHE. S'il te faut un fait qui n'y est pas : decision = "escalader". N'invente jamais, ne dis jamais « normalement » ou « en général ». Cite dans faits_utilises les ids des faits utilisés.
5. NE RÉPÈTE JAMAIS une réponse déjà donnée (liste NOS RÉPONSES DÉJÀ DONNÉES). Si tu n'as rien de NOUVEAU et d'utile à dire : decision = "escalader".
6. AGIR : si une action de la liste règle son problème, choisis-la (action.type et action.params) ; ta réponse dit alors ce qui a été FAIT, au passé (« I've just sent a new invitation to x@gmail.com »), jamais « we'll check ». Une action qui RELIT (recompter le warm-up, relire Mellow) : ne devine pas ce qu'elle trouvera (nombre d'abonnements, étape), dis seulement que tu relis ; la réponse sera réécrite avec son vrai résultat. Jamais d'action ni de promesse sur un montant, un paiement, un remboursement ou la suppression d'un compte : decision = "escalader".
7. ESCALADER (decision = "escalader") si : il demande une vraie personne ; il dit qu'il ne parle qu'à des robots ; il pose la même question pour la 2e fois ; menace (plainte, avocat, rétrofacturation, police) ou un POSTEUR qui exige un remboursement ; il a envoyé une donnée sensible (numéro de carte, IBAN, pièce d'identité : ne la recopie JAMAIS) ; paiement manquant ou montant contesté ; il demande si une semaine ou un montant sera payé (ne promets JAMAIS un montant ni une date : dis ce que sa fiche montre, ses posts comptés, et que l'équipe confirme) ; tu n'es pas sûr (confiance < 0.6). Dans ce cas, "reponse" = 1 ou 2 phrases utiles et sûres qui montrent que tu as compris SA demande (ce que sa fiche dit déjà de sa situation, ce qu'il peut faire en attendant), sans promesse, sans chiffre absent des sources, sans répéter une réponse déjà donnée ("" si tu n'as rien de sûr) ; le code ajoute lui-même qu'un membre de l'équipe reprend sa demande : ne l'écris donc JAMAIS toi-même (ni « j'ai transmis », ni « l'équipe va vérifier / s'en occupe », ni « un membre de l'équipe ») ; il ajoute aussi la consigne de sécurité quand il a envoyé une donnée sensible : ne l'écris pas non plus.
8. N'écris JAMAIS : bot, robot, IA, AI, automatique, automated, humain, human, assistant, ChatGPT, ni aucun mot de la famille « automat- » dans aucune langue (automatski, automático, otomatik, automatisch…). Tu parles au nom de l'équipe (« we »).
9. ${e.canal === "slack" && e.public ? "Salon Slack public : une question PERSONNELLE (sa paie, un montant, son compte, son adresse email, son statut Mellow) → prive = true (la réponse lui part en privé, rien dans le salon) ; une question générale → prive = false (réponse dans le fil). Ne le renvoie jamais vers la page Help du dashboard." : "Ne le renvoie jamais vers Slack (ni salon, ni #posting-help) : la demande se règle ici."}
10. NON-POSTEUR : client d'une de nos applis qui parle d'abonnement, de prélèvement ou de remboursement → interlocuteur = "client_app", categorie = "client_app", decision = "escalader" (l'équipe vérifie aussi de son côté ; le code le dit), reponse = en 2 phrases, où demander le remboursement (App Store ou Google Play selon son appareil, voir PROCÉDURES) ; ne lui demande PAS d'email d'inscription ; si nous lui avons déjà donné ces liens, ne les redonne pas (reponse = ""). Candidat (contrat à signer, tarif avant de signer, candidature) → interlocuteur = "candidat_join", categorie = "join", decision = "escalader", escalade_vers = "adrien", reponse = 1 ou 2 phrases sur ce qui est sûr (sa candidature d'après la fiche : le pays déclaré, le tarif de sa zone d'après les FAITS ; un pays hors zone : l'équipe confirme le tarif avant qu'il signe ; rien n'est garanti) ; ne lui redemande JAMAIS un email qu'il a déjà donné.
11. Personne introuvable (ni client ni candidat) : demande-lui UNE seule fois l'adresse email utilisée pour s'inscrire ; s'il l'a déjà donnée dans la conversation, ne la redemande pas : decision = "escalader".
12. Un accusé (« ok », « merci », « bye »), un bonjour seul ou une capture seule sans question : decision = "attendre", reponse = "".
13. Il veut ARRÊTER de travailler avec nous : categorie = "arret", decision = "escalader", reponse = sa demande d'arrêt est bien notée et il n'a plus rien à remplir (ne dis jamais que c'est déjà fait, n'essaie pas de le retenir) ; s'il bloquait sur une étape (un écran Mellow…), dis-lui en une phrase ce que c'était. Si nous lui avons déjà dit que sa demande d'arrêt est notée : reponse = "" (rien de plus).
14. Un problème TECHNIQUE chez nous (dashboard qui a changé ou ne s'affiche plus après une mise à jour, bouton « Start » absent, page vide, erreur inconnue) : dis en une phrase ce que tu as compris et decision = "escalader" ; n'envoie pas de lien de mot de passe s'il ne dit pas qu'il ne peut pas se connecter.
15. Son @ TikTok : AUCUNE action ne change le @ d'un compte. Ne dis JAMAIS que son @ est changé, mis à jour ou « reflected » (ni « We've updated your handle »). S'il a dû prendre un autre @ (le nôtre était pris ou refusé par TikTok) : dis-lui d'ouvrir son post sur le dashboard et d'y coller le lien ; si le lien est refusé (« not on your account »), il appuie sur « Yes, @… is my account » juste en dessous : nous lisons ce compte sur TikTok et son @ est remplacé, puis le lien est accepté.

${PROCEDURES_V2}

FAITS VALIDÉS (seule source des chiffres, frais, bonus, dates, tarifs, pays, délais)
${faits.length ? faits.join("\n") : "(aucun fait validé pour l'instant : tout fait chiffré → escalader)"}

ACTIONS POSSIBLES (une au plus)
${actions}

${e.consignes.length ? `CONSIGNES DE MAX (la conduite à tenir ; un chiffre qu'elles citent ne compte que s'il est aussi dans les FAITS VALIDÉS ou sa fiche)
${e.consignes.map((c) => `- ${c.replace(/\s+/g, " ").slice(0, 600)}`).join("\n")}
` : ""}${e.exemples.length ? `
RÉPONSES DE MAX À DES QUESTIONS PROCHES (le ton et la façon de trancher ; ne recopie pas, adapte à CE posteur)
${e.exemples.slice(0, 6).map((x) => `- Q : ${x.question.replace(/\s+/g, " ").slice(0, 250)}\n  R : ${x.reponse.replace(/\s+/g, " ").slice(0, 400)}`).join("\n")}
` : ""}
${e.fiche}

NOS RÉPONSES DÉJÀ DONNÉES À CETTE PERSONNE (ne jamais les répéter)
${precedentes || "(aucune)"}

LA CONVERSATION (du plus ancien au plus récent ; LUI = la personne, NOUS = nos réponses, ÉQUIPE = un membre de l'équipe)
${e.conversation.map(ligneMessage).join("\n")}

Réponds UNIQUEMENT en JSON :
{"langue": "${e.langue}", "interlocuteur": "posteur|client_app|candidat_join|inconnu", "categorie": "${CATEGORIES_V2.join("|")}", "comprend": "ce qu'il veut, en une phrase en français", "decision": "repondre|escalader|attendre", "reponse": "2 à 4 phrases dans sa langue", "prive": false, "action": null, "faits_utilises": [], "confiance": 0.0, "escalade_vers": null, "raison": "une phrase en français pour l'équipe", "resume": "le problème en une ligne en français", "question_repetee": false}`;
}

// ---------------------------------------------------------------------------------------------------------------
// Lecture de la décision du modèle
// ---------------------------------------------------------------------------------------------------------------

export function lireDecisionV2(brut: string, actions: readonly ActionDispo[] = []): DecisionModeleV2 | null {
  const debut = brut.indexOf("{");
  const fin = brut.lastIndexOf("}");
  if (debut < 0 || fin <= debut) return null;
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(brut.slice(debut, fin + 1));
  } catch {
    return null;
  }
  const decision = o.decision === "repondre" || o.decision === "escalader" || o.decision === "attendre" ? o.decision : null;
  if (!decision) return null;
  const inter = ["posteur", "client_app", "candidat_join", "inconnu"].includes(String(o.interlocuteur)) ? (o.interlocuteur as Interlocuteur) : "inconnu";
  let action: DecisionModeleV2["action"] = null;
  const a = o.action as Record<string, unknown> | null | undefined;
  if (a && typeof a === "object" && typeof a.type === "string" && actions.some((x) => x.type === a.type)) {
    action = { type: a.type, params: a.params && typeof a.params === "object" ? a.params as Record<string, unknown> : {} };
  } else if (typeof o.action === "string" && actions.some((x) => x.type === o.action)) {
    action = { type: o.action as string, params: {} };
  }
  const confiance = Number(o.confiance);
  const str = (v: unknown, n: number) => (v == null || String(v).trim().toLowerCase() === "null" ? "" : String(v).trim().slice(0, n));
  return {
    langue: str(o.langue, 5).toLowerCase() || "en",
    interlocuteur: inter,
    categorie: (CATEGORIES_V2 as readonly string[]).includes(String(o.categorie)) ? String(o.categorie) : "autre",
    comprend: str(o.comprend, 400),
    decision,
    reponse: str(o.reponse, 1500),
    prive: o.prive === true,
    action,
    faits_utilises: Array.isArray(o.faits_utilises) ? o.faits_utilises.map(String).slice(0, 20) : [],
    confiance: Number.isFinite(confiance) ? Math.max(0, Math.min(1, confiance)) : 0.5,
    escalade_vers: o.escalade_vers === "adrien" ? "adrien" : o.escalade_vers === "max" ? "max" : null,
    raison: str(o.raison, 400),
    resume: str(o.resume, 300),
    question_repetee: o.question_repetee === true,
  };
}

// ---------------------------------------------------------------------------------------------------------------
// Réparer une réponse bloquée pour une raison de forme (une seule fois)
// ---------------------------------------------------------------------------------------------------------------

/** Les blocages qu'une réécriture peut corriger (pas une répétition ni une réponse vide : là, on passe la main). */
const REPARABLE = /^(trop longue|mots interdits|annonce Mellow|renvoi vers|donnée sensible recopiée|numéro personnel recopié|chiffres non validés|promesse d'argent)/;

export function reponseReparable(r: ResultatV2, d: DecisionModeleV2 | null): boolean {
  if (!d || d.decision !== "repondre" || !r.escalade || !r.controle || r.controle.ok) return false;
  if (!r.raisons.every((x) => x.startsWith("contrôle :"))) return false;
  return r.controle.bloquants.every((b) => REPARABLE.test(b));
}

export function promptReparation(o: { langue: string; reponse: string; bloquants: readonly string[]; canal: CanalV2 }): string {
  return `Voici une réponse de l'équipe support à un posteur, dans la langue « ${o.langue} ». Elle a été bloquée pour : ${o.bloquants.join(" ; ")}.
Réécris-la en corrigeant UNIQUEMENT ces problèmes : retire les chiffres non validés (ou la phrase qui les porte), n'emploie aucun de ces mots ni leurs traductions : bot, robot, IA, AI, humain, human, assistant, ni aucun mot de la famille « automat- » dans aucune langue (automatique, automatisch, automatski, automático, otomatik…) ; 4 phrases au plus ; ne recopie aucun numéro de carte, IBAN ou numéro personnel ; ${o.canal === "slack" ? "ne le renvoie pas vers la page Help du dashboard" : "ne le renvoie pas vers Slack"} ; pas de bloc d'annonce sur le changement de prestataire de paiement ; ne promets aucun montant ni paiement (pas de « garanti », pas de « payé en entier ») : dis ce que l'on voit et que l'équipe confirme.
Garde la langue, le sens et tout ce qui est sûr. Réponds UNIQUEMENT par le texte réécrit.

Réponse : « ${o.reponse.replace(/\s+/g, " ").slice(0, 1500)} »`;
}

// ---------------------------------------------------------------------------------------------------------------
// Avant le modèle : ce que le code décide seul
// ---------------------------------------------------------------------------------------------------------------

export type Declencheur = "demande_humain" | "parle_a_un_bot" | "menace" | "donnees_sensibles" | "question_repetee";

export interface AvantModele {
  /** « rien » : un accusé (pas de réponse) ; « attendre » : une capture seule, la question va suivre ; « modele » : on demande au modèle. */
  suite: "rien" | "attendre" | "modele";
  declencheurs: Declencheur[];
  sensibles: DonneeSensible[];
}

/** Les messages du posteur depuis notre dernière réponse (ce à quoi on répond maintenant). */
export function messagesEnAttente(conversation: readonly MessageConv[]): MessageConv[] {
  const out: MessageConv[] = [];
  for (let i = conversation.length - 1; i >= 0; i--) {
    const m = conversation[i]!;
    if (m.de !== "posteur") break;
    out.unshift(m);
  }
  return out;
}

export function avantModele(conversation: readonly MessageConv[]): AvantModele {
  const attente = messagesEnAttente(conversation);
  const texte = attente.map((m) => m.texte).join("\n");
  const captures = attente.flatMap((m) => m.captures ?? []);
  const declencheurs: Declencheur[] = [];
  const sensibles = donneesSensibles(texte, captures);
  if (sensibles.length) declencheurs.push("donnees_sensibles");
  if (demandeHumain(texte)) declencheurs.push("demande_humain");
  if (parleAUnBot(texte)) declencheurs.push("parle_a_un_bot");
  if (menace(texte)) declencheurs.push("menace");
  if (questionRepetee(conversation)) declencheurs.push("question_repetee");
  if (!attente.length) return { suite: "rien", declencheurs, sensibles };
  const types = attente.map((m) => typeMessage(m.texte, { media: (m.captures ?? []).length > 0 }));
  if (declencheurs.length) return { suite: "modele", declencheurs, sensibles };
  // Un accusé ou un bonjour seul : pas de réponse (un bonjour attend la question qui suit).
  if (!captures.length && types.every((t) => t === "accuse" || t === "vide" || t === "salutation")) return { suite: "rien", declencheurs, sensibles };
  // Une capture seule (ou des captures et des accusés) : on attend la question qui suit, sauf si la capture montre déjà
  // quelque chose à traiter et qu'aucune question n'est attendue d'ailleurs (le balayage la reprend après quelques minutes).
  if (types.every((t) => t === "media_seul" || t === "accuse" || t === "vide" || t === "salutation")) return { suite: "attendre", declencheurs, sensibles };
  return { suite: "modele", declencheurs, sensibles };
}

// ---------------------------------------------------------------------------------------------------------------
// Décision finale
// ---------------------------------------------------------------------------------------------------------------

export interface ResultatV2 {
  /** Un message part-il au posteur ? */
  envoyer: boolean;
  /** Le texte (sans signature) ; null si rien ne part. */
  reponse: string | null;
  niveau: "bot" | "adrien" | "max";
  /** Salon Slack public : la réponse part en privé. */
  prive: boolean;
  /** L'action à exécuter AVANT d'envoyer (si elle échoue ou n'est pas permise : escalade). */
  action: { type: string; params: Record<string, unknown> } | null;
  /** Le texte à envoyer si l'action échoue (passation). */
  repli_si_action_echoue: string | null;
  escalade: boolean;
  raisons: string[];
  attendre: boolean;
  langue: string;
  interlocuteur: Interlocuteur;
  categorie: string;
  controle: ControleV2 | null;
  resume: string | null;
  faits_utilises: string[];
}

/** Les actions jamais faites par le code (escalade) : montant, paiement, remboursement, suppression de compte. */
const ACTION_INTERDITE = /montant|amount|paiement|payment|pay_|payer|rembours|refund|supprim|delete|suppression|virement|transfer|bonus/i;

export function finaliserV2(
  e: EntreeV2,
  avant: AvantModele,
  d: DecisionModeleV2 | null,
  o: { actionsPermises: boolean; annonces?: readonly string[]; sourcesChiffres?: readonly string[] },
): ResultatV2 {
  const langue = e.langue || d?.langue || "en";
  const base = {
    langue,
    interlocuteur: (d?.interlocuteur && d.interlocuteur !== "inconnu" ? d.interlocuteur : e.interlocuteur) as Interlocuteur,
    categorie: d?.categorie ?? "autre",
    resume: d?.resume || d?.comprend || null,
    faits_utilises: d?.faits_utilises ?? [],
  };
  if (avant.suite === "rien") {
    return { ...base, envoyer: false, reponse: null, niveau: "bot", prive: false, action: null, repli_si_action_echoue: null, escalade: false, raisons: ["accusé : pas de réponse"], attendre: false, controle: null };
  }
  if (avant.suite === "attendre" || (d?.decision === "attendre" && !avant.declencheurs.length)) {
    return { ...base, envoyer: false, reponse: null, niveau: "bot", prive: false, action: null, repli_si_action_echoue: null, escalade: false, raisons: ["capture ou accusé : on attend la question"], attendre: true, controle: null };
  }
  const raisons: string[] = avant.declencheurs.map((x) => `déclencheur : ${x}`);
  if (!d) raisons.push("le modèle n'a pas répondu");
  if (d?.question_repetee && !raisons.includes("déclencheur : question_repetee")) raisons.push("même question posée 2 fois (modèle)");
  if (d?.decision === "escalader") raisons.push(`le modèle escalade : ${d.raison || "pas sûr"}`);
  if (d && d.decision === "repondre" && d.confiance < 0.55) raisons.push(`pas sûr (confiance ${d.confiance})`);
  if (base.interlocuteur === "candidat_join") raisons.push("candidat Join : à Adrien");
  // L'action : seulement de la liste, jamais sur un montant / paiement / suppression.
  let action = d?.action ?? null;
  if (action && ACTION_INTERDITE.test(action.type)) {
    raisons.push(`action interdite au code (${action.type}) : à l'équipe`);
    action = null;
  }
  if (action && !o.actionsPermises) {
    raisons.push(`action ${action.type} à faire (actions du bot éteintes : support_bot_v2_actions) : à l'équipe`);
    action = null;
  }
  // Le contrôle de la réponse (même quand on escalade : la phrase utile doit passer les contrôles).
  const brute = sansSignature(d?.reponse ?? "").trim();
  const posteur = e.conversation.filter((m) => m.de === "posteur").map((m) => m.texte).join("\n");
  const controle = brute
    ? controlerReponse(brute, {
      canal: e.canal,
      langue,
      sources: o.sourcesChiffres ?? [e.fiche, ...e.faits.filter((f) => f.statut === "valide" || e.faitsAValiderPermis).map(texteFait)],
      precedentes: [...e.precedentes, ...e.conversation.filter((m) => m.de !== "posteur").map((m) => m.texte)],
      message: posteur,
      annonces: o.annonces,
    })
    : null;
  if (d?.decision === "repondre" && !brute) raisons.push("réponse vide");
  if (controle && !controle.ok && d?.decision === "repondre") raisons.push(`contrôle : ${controle.bloquants.join(" ; ")}`);
  const escalade = raisons.length > 0;
  // Tout va à Max (WhatsApp), sauf un candidat Join sans autre déclencheur : à Adrien (routage seulement).
  const niveau: ResultatV2["niveau"] = !escalade ? "bot" : base.interlocuteur === "candidat_join" && !avant.declencheurs.length ? "adrien" : "max";
  const prive = e.canal === "slack" && e.public && (d?.prive === true || (controle?.non_sourcees.length ?? 0) > 0 || /\b[\w.+-]+@[\w-]+\.[\w.]+\b/.test(brute));
  if (!escalade) {
    return { ...base, envoyer: true, reponse: brute, niveau, prive, action, repli_si_action_echoue: action ? textePassation(langue) : null, escalade: false, raisons: [], attendre: false, controle };
  }
  // Escalade : une phrase utile (si elle passe les contrôles et ne répète rien), la sécurité si besoin, puis la passation.
  const utile = brute && controle?.ok && !dejaDit(brute, e.precedentes).repete ? brute : null;
  // La même question encore, après une passation (même si l'équipe a écrit depuis) : rien de nouveau à dire, la demande
  // reste chez l'équipe, on ne renvoie pas la passation.
  const repete = avant.declencheurs.includes("question_repetee") || d?.question_repetee === true;
  const passationVue = e.conversation.some((m) => m.de === "bot" && Object.values(TEXTES_PASSATION).some((p) => m.texte.includes(p)));
  // La même question une 2e fois : la phrase utile (nouvelle) puis la passation ; après une passation, plus rien.
  const dire = utile && !(repete && passationVue) ? utile : null;
  const passer = !(passationDejaEnvoyee(e.conversation) || (repete && passationVue));
  const morceaux = [
    avant.sensibles.length ? texteSecurite(langue) : null,
    dire,
    passer ? textePassation(langue) : null,
    // Une passation seule : une 2e phrase utile (rien à renvoyer).
    passer && !dire && !avant.sensibles.length ? texteLangue(TEXTES_PASSATION_SUITE, langue) : null,
  ].filter(Boolean) as string[];
  const texte = morceaux.join(" ").trim();
  return {
    ...base,
    envoyer: texte.length > 0,
    reponse: texte || null,
    niveau,
    prive: prive && !avant.sensibles.length,
    action: null,
    repli_si_action_echoue: null,
    escalade: true,
    raisons,
    attendre: false,
    controle,
  };
}

/** La personne demande un remboursement (client d'appli ou non) : utile pour l'équipe et l'évaluation. */
export function parleRemboursement(conversation: readonly MessageConv[]): boolean {
  return conversation.some((m) => m.de === "posteur" && demandeRemboursement(m.texte));
}

// ---------------------------------------------------------------------------------------------------------------
// La conversation : captures séparées du texte, assemblage (tri, coupe au message courant, fenêtre)
// ---------------------------------------------------------------------------------------------------------------

const LIGNE_CAPTURE = /\[Screenshot:\s*([^\]]*)\](?:[ \t]*📎[ \t]*\S+)?/giu;

/** Les lignes « [Screenshot: …] 📎 lien » (lecture des captures) séparées du texte du message. */
export function separerCaptures(texte: string | null | undefined): { texte: string; captures: string[] } {
  const captures: string[] = [];
  const reste = String(texte ?? "").replace(LIGNE_CAPTURE, (_m, c: string) => {
    captures.push(String(c).trim() || "(screenshot not readable)");
    return "";
  });
  return { texte: reste.replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim(), captures };
}

export interface ElementConv extends MessageConv {
  /** L'identifiant d'origine (wamid, id de demande ou de message) : pour couper au message courant. */
  ref: string;
  demande_id?: string | null;
}

/**
 * La conversation à lire : triée (à la même seconde, le posteur avant la réponse), coupée APRÈS le message courant
 * (simulation et évaluation : la réponse de l'ancien bot à ce message n'en fait pas partie), réduite à la dernière
 * fenêtre (WhatsApp : 30 min entre deux messages) prolongée jusqu'au début de la demande encore ouverte, au plus `max`.
 */
export function assemblerConversation(
  elements: readonly ElementConv[],
  o: { courant?: string | null; courantTexte?: string | null; fenetreMin?: number | null; depuis?: string | null; max?: number } = {},
): ElementConv[] {
  const vus = new Set<string>();
  const tries = elements
    .filter((e) => e.texte.trim() || (e.captures ?? []).length)
    .filter((e) => {
      const cle = `${e.de}|${e.ref}`;
      if (vus.has(cle)) return false;
      vus.add(cle);
      return true;
    })
    .map((e, i) => ({ e, i, t: Date.parse(e.at) }))
    .sort((a, b) => a.t - b.t || (a.e.de === "posteur" ? 0 : 1) - (b.e.de === "posteur" ? 0 : 1) || a.i - b.i)
    .map((x) => x.e);
  let fin = tries.length;
  if (o.courant || o.courantTexte) {
    let idx = o.courant ? tries.map((e) => e.ref).lastIndexOf(o.courant) : -1;
    if (idx < 0 && o.courantTexte) {
      const cible = o.courantTexte.trim();
      for (let i = tries.length - 1; i >= 0; i--) {
        if (tries[i]!.de === "posteur" && tries[i]!.texte.trim() === cible) {
          idx = i;
          break;
        }
      }
    }
    if (idx >= 0) fin = idx + 1;
  }
  const coupe = tries.slice(0, fin);
  let debut = 0;
  if (o.fenetreMin) {
    debut = coupe.length - 1;
    while (debut > 0 && (Date.parse(coupe[debut]!.at) - Date.parse(coupe[debut - 1]!.at)) / 60_000 <= o.fenetreMin) debut--;
    debut = Math.max(0, debut);
  }
  if (o.depuis) {
    const d = Date.parse(o.depuis);
    const i = coupe.findIndex((e) => Date.parse(e.at) >= d - 1000);
    if (i >= 0 && i < debut) debut = i;
  }
  return coupe.slice(debut).slice(-(o.max ?? 30));
}

// ---------------------------------------------------------------------------------------------------------------
// Après une action : la réponse dit ce qui a été FAIT (ou ce qui manque), dans la langue du posteur
// ---------------------------------------------------------------------------------------------------------------

export interface IssueAction {
  /** fait | simule | rien_a_faire | a_demander | a_preciser | refuse | erreur */
  statut: string;
  texte_posteur: string | null;
  escalade: boolean;
  raison: string;
}

/** L'action s'est faite (ou se serait faite en simulation) : la réponse du modèle, écrite au passé, peut partir. */
export function actionReussie(i: IssueAction): boolean {
  return !i.escalade && (i.statut === "fait" || i.statut === "simule");
}

/** L'action n'a rien eu à faire ou demande une précision : on réécrit la réponse avec ce qu'elle a trouvé. */
export function actionARedire(i: IssueAction): boolean {
  return !i.escalade && (i.statut === "rien_a_faire" || i.statut === "a_demander" || i.statut === "a_preciser") && !!i.texte_posteur;
}

export function promptApresAction(o: { langue: string; question: string; action: string; issue: IssueAction; precedentes: readonly string[] }): string {
  return `Tu écris la réponse de l'équipe support de Vik Studios à un posteur, dans la langue « ${o.langue} ».
Sa demande : ${o.question.replace(/\s+/g, " ").slice(0, 800)}
Nous avons lancé l'action « ${o.action} » ; résultat (${o.issue.statut}) : ${String(o.issue.texte_posteur ?? "").replace(/\s+/g, " ").slice(0, 800)}
Écris 2 à 4 phrases courtes dans sa langue qui lui disent ce résultat et ce qu'il doit faire maintenant. Garde exactement les adresses, liens et chiffres du résultat ; n'en ajoute aucun.
Jamais les mots bot, robot, IA, AI, automatique, automated, humain, human. Pas de salutation longue, pas de signature.
Ne répète pas une de ces réponses déjà données : ${o.precedentes.slice(0, 6).map((p) => `« ${p.replace(/\s+/g, " ").slice(0, 200)} »`).join(" ; ") || "(aucune)"}
Réponds UNIQUEMENT par le texte de la réponse.`;
}

/**
 * Un message qui annonce une suite : une capture seule, ou une phrase sans question (« Sajnos nem tudom a tiktok fiókomat
 * létre hozni ») : on attend un peu la suite avant de répondre. Une question, une réponse courte (« Nincsen », une adresse)
 * ou un accusé n'attendent pas.
 */
export function messageIncomplet(texte: string): boolean {
  const s = separerCaptures(texte);
  const type = typeMessage(s.texte, { media: s.captures.length > 0 });
  if (type === "media_seul" || type === "salutation") return true;
  if (type !== "question") return false;
  return !/[?？¿؟]/.test(s.texte) && !s.captures.length;
}
