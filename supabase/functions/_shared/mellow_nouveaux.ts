/**
 * 10/12 (Max, cohorte du 14/12, point 5) : la mise en place de Mellow pour les NOUVEAUX posteurs (cohorte Join, jamais
 * payés par Ruul ni par Upwork). Partie sans réseau ni base (testée dans mellow_nouveaux_test.ts).
 *
 * Ce qu'ils lisent : jamais « we're moving our payments », ni « sorry for the extra step », ni « the weeks you've
 * already done are kept » (ils n'ont jamais été payés ailleurs). Une seule consigne de contact : Help sur le dashboard.
 * Ce que Mellow demande, en clair : le numéro fiscal (le numéro d'identité nationale dans la plupart des pays), pas
 * besoin d'être indépendant ni d'avoir une entreprise, une carte Visa ou Mastercard.
 *
 * Hongrie (vérifié le 10/12) : Mellow demande l'adóazonosító jel (10 chiffres, API Mellow tax-document-types, HU :
 * « ANUM », obligatoire), et son aide (help.mellow.io, « Freelance and taxes: Hungary ») écrit qu'en Hongrie un
 * freelance doit s'enregistrer comme entrepreneur individuel (egyéni vállalkozás) : la phrase « pas besoin d'être
 * indépendant » n'est donc JAMAIS écrite à un posteur de Hongrie (ni dans la version hongroise du modèle WhatsApp).
 *
 * Les anciens posteurs (payés par Ruul ou Upwork) gardent leurs textes (parcours_mellow.ts, mellow_payment_setup).
 */
import { ligneFiscale } from "./mellow_setup.ts";
import { DASHBOARD_V2, type ModeleV2 } from "./whatsapp_modeles_v2.ts";
import { LANGUES_MELLOW, type LangueMellow, langueMellow, TEXTES_MELLOW } from "./whatsapp_relance_mellow.ts";

/** Les pays où l'on n'écrit pas « pas besoin d'être indépendant » (Mellow ne le confirme pas, voir l'en-tête). */
export const PAYS_SANS_PHRASE_INDEPENDANT: readonly string[] = ["HU"];

export function phraseIndependantPermise(pays: string | null | undefined): boolean {
  return !PAYS_SANS_PHRASE_INDEPENDANT.includes(String(pays ?? "").trim().toUpperCase());
}

/** Le libellé du bouton du dashboard (le même partout, gardé en anglais comme « Start warmup »). */
export const BOUTON_RENVOI_MELLOW = "Resend my Mellow invitation";
/** La seule consigne de contact (aideDejaDite la reconnaît : pas de 2e pied « Help » ajouté au rendu). */
export const CONTACT_HELP = "Any question? Click Help on your dashboard.";
export const LIGNE_RENVOI = `No invitation email from Mellow? Click « ${BOUTON_RENVOI_MELLOW} » on your dashboard.`;

/** Ce que Mellow demande, selon le pays (anglais, traduit à l'envoi). */
export function ceQueMellowDemande(pays: string | null | undefined): string {
  const p = String(pays ?? "").trim().toUpperCase();
  if (p === "HU") {
    return "What Mellow asks for: your tax ID (adóazonosító jel: the 10 digits on your tax card, « adókártya ») and a Visa or Mastercard debit card to receive your pay.";
  }
  const ligne = ligneFiscale(p);
  return [
    "What Mellow asks for: your tax number (in most countries, it's simply your national ID number) and a Visa or Mastercard debit card to receive your pay.",
    "You don't need to be self-employed or to have a company.",
    ...(ligne ? [`Your tax number — ${ligne}.`] : []),
  ].join(" ");
}

/** Les étapes, pour un nouveau (l'email de l'invitation, s'il est connu). */
export function etapesMiseEnPlace(email: string | null | undefined): string {
  return [
    "How to set it up (once, about 10 minutes):",
    `1. Open the invitation email from Mellow${email ? ` (sent to ${email})` : ""} — check your spam folder too — and create your account with that same email. Don't change it.`,
    "2. Complete your profile (« Complete Sign Up » in Tasks).",
    "3. Add your Visa or Mastercard debit card (Finances).",
  ].join("\n");
}

/** Le paragraphe Mellow de la bienvenue de Join (après la signature : toujours un nouveau). */
export function paragrapheBienvenueMellow(v: { email?: string | null; pays?: string | null; checklist: string }): string {
  return [
    "Mellow (our payment platform) — you can set it up later, before your first pay: it's not required to start. The most important now is to log in to your dashboard and get everything ready (TikTok, warm-up, Slack).",
    `Your invitation arrives in a separate email from Mellow${v.email ? `, sent to ${v.email}` : ""}: open it, create your account with that same email (don't change it), complete your profile and add your card. About 10 minutes.`,
    ceQueMellowDemande(v.pays),
    `${LIGNE_RENVOI} The steps are on your checklist: ${v.checklist}`,
  ].join(" ");
}

/** La ligne « paie » d'un rappel de Join (posteur Mellow). */
export function ligneRappelMellow(v: { email?: string | null; pays?: string | null }): string {
  return [
    `Set up Mellow to get paid (about 10 minutes): open the invitation email from Mellow and create your account with ${v.email ?? "the same email"}, complete your profile, then add your Visa or Mastercard.`,
    ceQueMellowDemande(v.pays),
    LIGNE_RENVOI,
  ].join(" ");
}

const OBJETS_NOUVEAU: Record<string, string> = {
  invitation: "Create your Mellow account to get paid every Monday",
  profil: "One step left on Mellow: complete your profile",
  verification: "Mellow: verify your identity to get paid",
  accord: "Mellow: accept the user agreement to get paid",
  carte: "Mellow: add your card to get paid",
};

/**
 * La relance Mellow d'un nouveau (à la place de emailRelanceMellow) : `prochaine` = l'étape qui lui manque (texte
 * de mellow_bot, sauf l'invitation, réécrite ici sans « tell us »).
 */
export function emailMellowNouveau(v: {
  prenom: string | null; pays: string | null; email: string | null; etape: string; prochaine: string;
}): { objet: string; corps: string } {
  const prenom = (v.prenom ?? "").trim();
  const prochaine = v.etape === "invitation"
    ? `open the invitation email from Mellow${v.email ? ` (sent to ${v.email})` : ""} and create your account with that same email (don't change it).`
    : v.prochaine;
  return {
    objet: OBJETS_NOUVEAU[v.etape] ?? "Set up Mellow to get paid every Monday",
    corps: [
      prenom ? `Hi ${prenom},` : "Hi,",
      "You're paid every Monday through Mellow, our payment platform. You set it up once, in about 10 minutes. You don't need it to start posting: it's only to get paid.",
      `Your next step: ${prochaine}`,
      etapesMiseEnPlace(v.email),
      ceQueMellowDemande(v.pays),
      LIGNE_RENVOI,
      CONTACT_HELP,
    ].join("\n\n"),
  };
}

/** L'email du bouton « Resend my Mellow invitation » : le lien personnel de l'invitation, renvoyé par nous. */
export function emailRenvoiInvitation(v: { prenom: string | null; pays: string | null; email: string; lien: string }): { objet: string; corps: string } {
  const prenom = (v.prenom ?? "").trim();
  return {
    objet: "Your Mellow invitation link",
    corps: [
      prenom ? `Hi ${prenom},` : "Hi,",
      `Here is your personal Mellow invitation link again: ${v.lien}`,
      `Open it and create your account with this exact email: ${v.email} (don't change it). Mellow's own invitation email was sent to this address too: check your spam folder.`,
      "Then complete your profile and add your card. About 10 minutes.",
      ceQueMellowDemande(v.pays),
      CONTACT_HELP,
    ].join("\n\n"),
  };
}

// ------------------------------------------------------------------------------------------------------------------
// Le modèle WhatsApp (UTILITY) : mellow_setup_new_poster, traduit à la main dans les 24 langues de mellow_next_step.
// {{1}} = prénom. Le bouton : celui de mellow_next_step (vers le dashboard).
// ------------------------------------------------------------------------------------------------------------------

export const NOM_MODELE_MELLOW_NOUVEAU = "mellow_setup_new_poster";

export const CORPS_MELLOW_NOUVEAU: Record<LangueMellow, string> = {
  en: "Hi {{1}}, to get paid every Monday, set up your Mellow account (once, about 10 minutes):\n\n" +
    "1. Open the invitation email from Mellow (check your spam) and create your account with that same email.\n" +
    "2. Complete your profile. Mellow asks for your tax number: in most countries, it's simply your national ID number. You don't need to be self-employed or to have a company.\n" +
    "3. Add a Visa or Mastercard debit card.\n\n" +
    "No invitation email? Click \"Resend my Mellow invitation\" on your dashboard. Any question? Click Help on your dashboard.",
  // Hongrie : pas de phrase « pas besoin d'être indépendant » (voir l'en-tête) ; le numéro exact que Mellow demande.
  hu: "Szia {{1}}, ahhoz, hogy minden hétfőn megkapd a fizetésed, hozd létre a Mellow-fiókodat (egyszer kell, kb. 10 perc):\n\n" +
    "1. Nyisd meg a Mellow meghívó e-mailjét (nézd meg a spam mappát is), és hozd létre a fiókodat ugyanazzal az e-mail-címmel.\n" +
    "2. Töltsd ki a profilodat. A Mellow az adóazonosító jeledet kéri (a 10 jegyű szám az adókártyádon).\n" +
    "3. Adj hozzá egy Visa vagy Mastercard bankkártyát.\n\n" +
    "Nem jött meghívó? Kattints a \"Resend my Mellow invitation\" gombra az irányítópultodon. Kérdésed van? Kattints a Help gombra az irányítópultodon.",
  sr: "Zdravo {{1}}, da bi ti isplata stizala svakog ponedeljka, podesi svoj Mellow nalog (samo jednom, oko 10 minuta):\n\n" +
    "1. Otvori mejl sa pozivnicom od Mellow-a (proveri i spam) i napravi nalog sa tim istim mejlom.\n" +
    "2. Popuni svoj profil. Mellow traži tvoj poreski broj: u većini zemalja to je jednostavno tvoj matični broj sa lične karte. Ne moraš da budeš preduzetnik niti da imaš firmu.\n" +
    "3. Dodaj Visa ili Mastercard debitnu karticu.\n\n" +
    "Nema mejla sa pozivnicom? Klikni na \"Resend my Mellow invitation\" na svom dashboardu. Imaš pitanje? Klikni na Help na svom dashboardu.",
  fi: "Hei {{1}}, jotta saat palkkasi joka maanantai, ota Mellow-tilisi käyttöön (vain kerran, noin 10 minuuttia):\n\n" +
    "1. Avaa Mellow'n kutsusähköposti (katso myös roskaposti) ja luo tilisi samalla sähköpostiosoitteella.\n" +
    "2. Täydennä profiilisi. Mellow pyytää verotunnistettasi: useimmissa maissa se on yksinkertaisesti henkilötunnuksesi. Sinun ei tarvitse olla yrittäjä eikä sinulla tarvitse olla yritystä.\n" +
    "3. Lisää Visa- tai Mastercard-pankkikortti.\n\n" +
    "Eikö kutsua tullut? Klikkaa \"Resend my Mellow invitation\" hallintapaneelissasi. Kysyttävää? Klikkaa Help hallintapaneelissasi.",
  hr: "Bok {{1}}, da bi ti isplata stizala svakog ponedjeljka, postavi svoj Mellow račun (samo jednom, oko 10 minuta):\n\n" +
    "1. Otvori e-mail s pozivnicom od Mellowa (provjeri i spam) i otvori račun s tom istom e-mail adresom.\n" +
    "2. Ispuni svoj profil. Mellow traži tvoj porezni broj: u većini zemalja to je jednostavno tvoj osobni identifikacijski broj. Ne moraš biti obrtnik niti imati tvrtku.\n" +
    "3. Dodaj Visa ili Mastercard debitnu karticu.\n\n" +
    "Nema pozivnice? Klikni na \"Resend my Mellow invitation\" na svom dashboardu. Imaš pitanje? Klikni na Help na svom dashboardu.",
  lt: "Sveiki, {{1}}, kad atlyginimą gautumėte kiekvieną pirmadienį, susikurkite Mellow paskyrą (tik vieną kartą, apie 10 minučių):\n\n" +
    "1. Atidarykite Mellow kvietimo laišką (patikrinkite ir šlamšto aplanką) ir susikurkite paskyrą tuo pačiu el. pašto adresu.\n" +
    "2. Užpildykite profilį. Mellow prašo jūsų mokesčių mokėtojo numerio: daugumoje šalių tai tiesiog jūsų asmens kodas. Jums nereikia būti savarankiškai dirbančiam ar turėti įmonės.\n" +
    "3. Pridėkite Visa arba Mastercard debetinę kortelę.\n\n" +
    "Negavote kvietimo? Savo skydelyje spustelėkite \"Resend my Mellow invitation\". Turite klausimų? Savo skydelyje spustelėkite Help.",
  pl: "Cześć {{1}}, żeby dostawać wypłatę w każdy poniedziałek, załóż konto w Mellow (tylko raz, około 10 minut):\n\n" +
    "1. Otwórz e-mail z zaproszeniem od Mellow (sprawdź też spam) i załóż konto na ten sam adres e-mail.\n" +
    "2. Uzupełnij profil. Mellow prosi o Twój numer podatkowy: w większości krajów to po prostu Twój krajowy numer identyfikacyjny (w Polsce PESEL). Nie musisz prowadzić działalności gospodarczej ani mieć firmy.\n" +
    "3. Dodaj kartę debetową Visa lub Mastercard.\n\n" +
    "Nie dostałeś zaproszenia? Kliknij \"Resend my Mellow invitation\" w swoim panelu. Masz pytanie? Kliknij Help w swoim panelu.",
  es: "Hola {{1}}, para cobrar cada lunes, configura tu cuenta de Mellow (una sola vez, unos 10 minutos):\n\n" +
    "1. Abre el correo de invitación de Mellow (revisa también el spam) y crea tu cuenta con ese mismo correo.\n" +
    "2. Completa tu perfil. Mellow te pide tu número fiscal: en la mayoría de los países es simplemente tu número de documento nacional de identidad. No necesitas ser autónomo ni tener una empresa.\n" +
    "3. Añade una tarjeta de débito Visa o Mastercard.\n\n" +
    "¿No te llegó la invitación? Haz clic en \"Resend my Mellow invitation\" en tu panel. ¿Alguna pregunta? Haz clic en Help en tu panel.",
  it: "Ciao {{1}}, per essere pagato ogni lunedì, configura il tuo account Mellow (una sola volta, circa 10 minuti):\n\n" +
    "1. Apri l'email di invito di Mellow (controlla anche lo spam) e crea il tuo account con la stessa email.\n" +
    "2. Completa il tuo profilo. Mellow ti chiede il tuo numero fiscale: nella maggior parte dei paesi è semplicemente il tuo numero di identità nazionale (in Italia, il codice fiscale). Non serve essere lavoratore autonomo né avere un'azienda.\n" +
    "3. Aggiungi una carta di debito Visa o Mastercard.\n\n" +
    "Non hai ricevuto l'invito? Clicca \"Resend my Mellow invitation\" nella tua dashboard. Domande? Clicca Help nella tua dashboard.",
  sk: "Ahoj {{1}}, aby si dostával výplatu každý pondelok, nastav si účet Mellow (iba raz, asi 10 minút):\n\n" +
    "1. Otvor e-mail s pozvánkou od Mellow (pozri aj spam) a vytvor si účet s tým istým e-mailom.\n" +
    "2. Vyplň svoj profil. Mellow žiada tvoje daňové číslo: vo väčšine krajín je to jednoducho tvoje rodné číslo. Nemusíš byť živnostník ani mať firmu.\n" +
    "3. Pridaj debetnú kartu Visa alebo Mastercard.\n\n" +
    "Neprišla ti pozvánka? Klikni na \"Resend my Mellow invitation\" na svojom dashboarde. Máš otázku? Klikni na Help na svojom dashboarde.",
  pt_BR: "Oi {{1}}, para receber toda segunda-feira, configure sua conta Mellow (uma vez só, cerca de 10 minutos):\n\n" +
    "1. Abra o e-mail de convite da Mellow (veja também o spam) e crie sua conta com esse mesmo e-mail.\n" +
    "2. Complete seu perfil. A Mellow pede seu número fiscal: na maioria dos países, é simplesmente o seu número de identidade nacional (no Brasil, o CPF). Você não precisa ser autônomo nem ter uma empresa.\n" +
    "3. Adicione um cartão de débito Visa ou Mastercard.\n\n" +
    "Não recebeu o convite? Clique em \"Resend my Mellow invitation\" no seu painel. Alguma dúvida? Clique em Help no seu painel.",
  ro: "Salut {{1}}, ca să fii plătit în fiecare luni, configurează-ți contul Mellow (o singură dată, cam 10 minute):\n\n" +
    "1. Deschide emailul de invitație de la Mellow (verifică și spamul) și creează-ți contul cu același email.\n" +
    "2. Completează-ți profilul. Mellow îți cere numărul fiscal: în majoritatea țărilor este pur și simplu numărul tău de identificare național (în România, CNP-ul). Nu trebuie să fii PFA și nici să ai o firmă.\n" +
    "3. Adaugă un card de debit Visa sau Mastercard.\n\n" +
    "Nu ai primit invitația? Apasă pe \"Resend my Mellow invitation\" în dashboardul tău. Ai o întrebare? Apasă pe Help în dashboardul tău.",
  lv: "Sveiki, {{1}}! Lai algu saņemtu katru pirmdienu, izveido savu Mellow kontu (tikai vienreiz, apmēram 10 minūtes):\n\n" +
    "1. Atver Mellow ielūguma e-pastu (pārbaudi arī surogātpastu) un izveido kontu ar to pašu e-pasta adresi.\n" +
    "2. Aizpildi savu profilu. Mellow prasa tavu nodokļu maksātāja numuru: lielākajā daļā valstu tas ir vienkārši tavs personas kods. Tev nav jābūt pašnodarbinātajam vai jābūt uzņēmumam.\n" +
    "3. Pievieno Visa vai Mastercard debetkarti.\n\n" +
    "Nesaņēmi ielūgumu? Savā panelī noklikšķini uz \"Resend my Mellow invitation\". Ir jautājums? Savā panelī noklikšķini uz Help.",
  tr: "Merhaba {{1}}, her pazartesi ödemeni alabilmen için Mellow hesabını kur (yalnızca bir kez, yaklaşık 10 dakika):\n\n" +
    "1. Mellow'dan gelen davet e-postasını aç (spam klasörüne de bak) ve hesabını aynı e-posta adresiyle oluştur.\n" +
    "2. Profilini tamamla. Mellow vergi numaranı istiyor: çoğu ülkede bu, doğrudan ulusal kimlik numarandır. Serbest meslek sahibi olman ya da bir şirketinin olması gerekmez.\n" +
    "3. Bir Visa veya Mastercard banka kartı ekle.\n\n" +
    "Davet gelmedi mi? Panelinde \"Resend my Mellow invitation\" düğmesine tıkla. Sorun mu var? Panelinde Help'e tıkla.",
  fr: "Salut {{1}}, pour être payé chaque lundi, crée ton compte Mellow (une seule fois, environ 10 minutes) :\n\n" +
    "1. Ouvre l'email d'invitation de Mellow (regarde aussi dans tes spams) et crée ton compte avec ce même email.\n" +
    "2. Complète ton profil. Mellow demande ton numéro fiscal : dans la plupart des pays, c'est simplement ton numéro d'identité nationale. Pas besoin d'être auto-entrepreneur ni d'avoir une entreprise.\n" +
    "3. Ajoute une carte de débit Visa ou Mastercard.\n\n" +
    "Pas reçu l'invitation ? Clique sur \"Resend my Mellow invitation\" sur ton dashboard. Une question ? Clique sur Help sur ton dashboard.",
  cs: "Ahoj {{1}}, abys dostával výplatu každé pondělí, nastav si účet Mellow (jen jednou, asi 10 minut):\n\n" +
    "1. Otevři e-mail s pozvánkou od Mellow (podívej se i do spamu) a vytvoř si účet se stejným e-mailem.\n" +
    "2. Vyplň svůj profil. Mellow chce tvoje daňové číslo: ve většině zemí je to prostě tvoje rodné číslo. Nemusíš být OSVČ ani mít firmu.\n" +
    "3. Přidej debetní kartu Visa nebo Mastercard.\n\n" +
    "Nepřišla ti pozvánka? Klikni na \"Resend my Mellow invitation\" na svém dashboardu. Máš otázku? Klikni na Help na svém dashboardu.",
  el: "Γεια σου {{1}}, για να πληρώνεσαι κάθε Δευτέρα, φτιάξε τον λογαριασμό σου στο Mellow (μόνο μία φορά, περίπου 10 λεπτά):\n\n" +
    "1. Άνοιξε το email πρόσκλησης από το Mellow (κοίτα και στα ανεπιθύμητα) και φτιάξε τον λογαριασμό σου με το ίδιο email.\n" +
    "2. Συμπλήρωσε το προφίλ σου. Το Mellow ζητά τον αριθμό φορολογικού μητρώου σου (στην Ελλάδα, το ΑΦΜ). Δεν χρειάζεται να είσαι ελεύθερος επαγγελματίας ούτε να έχεις εταιρεία.\n" +
    "3. Πρόσθεσε μια χρεωστική κάρτα Visa ή Mastercard.\n\n" +
    "Δεν ήρθε η πρόσκληση; Πάτα \"Resend my Mellow invitation\" στο dashboard σου. Έχεις ερώτηση; Πάτα Help στο dashboard σου.",
  bg: "Здравей, {{1}}, за да получаваш плащането си всеки понеделник, създай своя акаунт в Mellow (само веднъж, около 10 минути):\n\n" +
    "1. Отвори имейла с поканата от Mellow (провери и в спам) и създай акаунта си със същия имейл.\n" +
    "2. Попълни профила си. Mellow иска данъчния ти номер: в повечето държави това е просто твоят личен идентификационен номер (в България — ЕГН). Не е нужно да си самоосигуряващ се, нито да имаш фирма.\n" +
    "3. Добави дебитна карта Visa или Mastercard.\n\n" +
    "Не си получил покана? Натисни \"Resend my Mellow invitation\" в таблото си. Имаш въпрос? Натисни Help в таблото си.",
  de: "Hallo {{1}}, damit du jeden Montag bezahlt wirst, richte dein Mellow-Konto ein (nur einmal, etwa 10 Minuten):\n\n" +
    "1. Öffne die Einladungs-E-Mail von Mellow (schau auch im Spam nach) und erstelle dein Konto mit genau dieser E-Mail-Adresse.\n" +
    "2. Vervollständige dein Profil. Mellow fragt nach deiner Steuernummer: in den meisten Ländern ist das einfach deine nationale Identifikationsnummer (in Deutschland die Steuer-ID). Du musst weder selbstständig sein noch eine Firma haben.\n" +
    "3. Füge eine Visa- oder Mastercard-Debitkarte hinzu.\n\n" +
    "Keine Einladung bekommen? Klicke auf deinem Dashboard auf \"Resend my Mellow invitation\". Fragen? Klicke auf deinem Dashboard auf Help.",
  nb: "Hei {{1}}, for å få betalt hver mandag, sett opp Mellow-kontoen din (bare én gang, cirka 10 minutter):\n\n" +
    "1. Åpne invitasjons-e-posten fra Mellow (sjekk søppelposten også) og opprett kontoen din med den samme e-postadressen.\n" +
    "2. Fyll ut profilen din. Mellow ber om skattenummeret ditt: i de fleste land er det rett og slett ditt nasjonale ID-nummer (i Norge fødselsnummeret). Du trenger ikke å være selvstendig næringsdrivende eller ha et firma.\n" +
    "3. Legg til et Visa- eller Mastercard-debetkort.\n\n" +
    "Fikk du ingen invitasjon? Klikk på \"Resend my Mellow invitation\" på dashbordet ditt. Spørsmål? Klikk på Help på dashbordet ditt.",
  ru: "Привет, {{1}}! Чтобы получать оплату каждый понедельник, настрой свой аккаунт Mellow (один раз, около 10 минут):\n\n" +
    "1. Открой письмо-приглашение от Mellow (проверь и папку «Спам») и создай аккаунт с этим же адресом почты.\n" +
    "2. Заполни профиль. Mellow запрашивает твой налоговый номер: в большинстве стран это просто твой национальный идентификационный номер. Не нужно быть ИП или иметь компанию.\n" +
    "3. Добавь дебетовую карту Visa или Mastercard.\n\n" +
    "Не пришло приглашение? Нажми \"Resend my Mellow invitation\" в своём кабинете. Есть вопрос? Нажми Help в своём кабинете.",
  nl: "Hoi {{1}}, om elke maandag betaald te worden, stel je je Mellow-account in (één keer, ongeveer 10 minuten):\n\n" +
    "1. Open de uitnodigingsmail van Mellow (kijk ook in je spam) en maak je account aan met datzelfde e-mailadres.\n" +
    "2. Vul je profiel aan. Mellow vraagt om je fiscaal nummer: in de meeste landen is dat gewoon je nationale identificatienummer (in Nederland je BSN). Je hoeft geen zzp'er te zijn en geen bedrijf te hebben.\n" +
    "3. Voeg een Visa- of Mastercard-debitcard toe.\n\n" +
    "Geen uitnodiging gekregen? Klik op \"Resend my Mellow invitation\" op je dashboard. Een vraag? Klik op Help op je dashboard.",
  da: "Hej {{1}}, for at få løn hver mandag skal du oprette din Mellow-konto (kun én gang, cirka 10 minutter):\n\n" +
    "1. Åbn invitationsmailen fra Mellow (tjek også spam) og opret din konto med den samme e-mailadresse.\n" +
    "2. Udfyld din profil. Mellow beder om dit skattenummer: i de fleste lande er det ganske enkelt dit nationale ID-nummer (i Danmark dit CPR-nummer). Du behøver ikke at være selvstændig eller have et firma.\n" +
    "3. Tilføj et Visa- eller Mastercard-debetkort.\n\n" +
    "Ingen invitation? Klik på \"Resend my Mellow invitation\" på dit dashboard. Spørgsmål? Klik på Help på dit dashboard.",
  sv: "Hej {{1}}, för att få betalt varje måndag, skapa ditt Mellow-konto (bara en gång, cirka 10 minuter):\n\n" +
    "1. Öppna inbjudningsmejlet från Mellow (kolla även skräpposten) och skapa ditt konto med samma e-postadress.\n" +
    "2. Fyll i din profil. Mellow ber om ditt skattenummer: i de flesta länder är det helt enkelt ditt nationella id-nummer (i Sverige ditt personnummer). Du behöver inte vara egenföretagare eller ha ett företag.\n" +
    "3. Lägg till ett Visa- eller Mastercard-betalkort.\n\n" +
    "Ingen inbjudan? Klicka på \"Resend my Mellow invitation\" på din dashboard. Frågor? Klicka på Help på din dashboard.",
};

/** Le modèle dans une langue (UTILITY, bouton vers le dashboard). */
export function modeleMellowNouveau(langue: LangueMellow = "en"): ModeleV2 {
  return {
    nom: NOM_MODELE_MELLOW_NOUVEAU,
    variables: ["prénom"],
    corps: CORPS_MELLOW_NOUVEAU[langue],
    exemples: ["Ana"],
    boutons: [{ texte: TEXTES_MELLOW[langue].bouton, url: DASHBOARD_V2 }],
  };
}

export const LANGUES_MELLOW_NOUVEAU = LANGUES_MELLOW;

/**
 * La langue d'envoi du modèle pour un posteur : la sienne si elle est APPROVED, sinon l'anglais ; null : ne rien
 * envoyer. Un posteur de Hongrie ne reçoit que la version hongroise (l'anglaise dit « pas besoin d'être
 * indépendant ») : sans hongrois approuvé, rien ne part (l'email part toujours).
 */
export function langueEnvoiMellowNouveau(
  o: { pays: string | null | undefined; langue: string | null | undefined; approuvees: ReadonlySet<string> },
): LangueMellow | null {
  const ok = (l: LangueMellow) => o.approuvees.has(l);
  if (!phraseIndependantPermise(o.pays)) return ok("hu") ? "hu" : null;
  const l = langueMellow(o.langue);
  // Une version qui ne dit pas « pas besoin d'être indépendant » n'existe qu'en hongrois : un posteur hors de Hongrie
  // qui parle hongrois la reçoit aussi (c'est le texte le plus prudent).
  if (ok(l)) return l;
  return ok("en") ? "en" : null;
}
