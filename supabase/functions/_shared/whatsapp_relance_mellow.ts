/**
 * 08/12 (Max) : la relance « étape bloquante » des posteurs Mellow (la partie sans réseau ni base, testée dans
 * whatsapp_relance_mellow_test.ts). PRÉPARÉE, PAS ALLUMÉE : derrière le réglage whatsapp_relance_mellow (absent ou
 * autre chose que { "mode": "on" } : simulation seulement), et le modèle mellow_next_step n'est soumis à Meta
 * qu'avec l'OK de Max (il n'est dans aucune liste de soumission).
 *
 * Pour qui : un posteur Mellow (ligne dans mellow_posteurs), dont la cohorte a commencé il y a 1 à 14 jours (heure du
 * pays du posteur : jamais le lundi même, à partir du mardi J+1), qui n'a jamais posté. Le message dit UNE étape, la
 * sienne, dans sa langue (« tout doit être bien clair ») :
 *
 *   connexion       jamais connecté au dashboard
 *   tiktok_warmup   connecté, warm-up pas lancé : créer le compte TikTok au nom exact @handle, puis « Start warmup »
 *   premier_post    warm-up fini, des posts prévus : poster le premier slideshow
 *
 * Rien : warm-up en cours (pas bloqué), ou warm-up fini sans aucun post prévu cette semaine (rien_a_poster : c'est
 * notre problème, listé à part dans le bilan). Une seule fois par étape et par posteur (motif
 * relance:mellow_etape:<étape>, clé relance:mellow_etape:<étape>:<poster>).
 *
 * Jamais les mots bot / IA / automatique (motsInterdits, vérifié dans les tests pour chaque langue).
 */
import { type FaitsRelance, dateLocale, joursEntre, paysRelance, refusGardes } from "./whatsapp_relances.ts";
import { heureOk as heureOkPays, refusRelance } from "./whatsapp.ts";
import { DASHBOARD_V2, type ModeleV2 } from "./whatsapp_modeles_v2.ts";
import { variableWhatsApp } from "./relances_v2.ts";

export const ETAPES_MELLOW = ["connexion", "tiktok_warmup", "premier_post"] as const;
export type EtapeMellow = (typeof ETAPES_MELLOW)[number];

/** Les faits d'une relance (whatsapp_relances_faits + completerComptes), plus : le posteur est-il chez Mellow ? */
export type FaitsMellow = FaitsRelance & { mellow?: boolean };

/** Le nom du modèle chez Meta. */
export const NOM_MODELE_MELLOW_ETAPE = "mellow_next_step";

/** La fenêtre : à partir du lendemain du lundi de la cohorte (J+1), jusqu'à J+14. */
export const JOUR_MIN_MELLOW = 1;
export const JOUR_MAX_MELLOW = 14;

export const motifMellow = (etape: EtapeMellow) => `relance:mellow_etape:${etape}`;
export const cleMellow = (etape: EtapeMellow, posterId: string) => `relance:mellow_etape:${etape}:${posterId}`;

/** Jamais posté, warm-up fini, aucun post prévu cette semaine : rien à poster, c'est notre problème (pas une relance). */
export function rienAPoster(f: FaitsMellow): boolean {
  return !f.premier_post_at && !!f.premiere_connexion_at && !!f.warmup_started_at && f.warmup_fini === true &&
    (f.prevus_a_date ?? 0) <= 0;
}

/**
 * L'étape qui bloque un posteur qui n'a jamais posté. null : déjà posté, warm-up en cours (pas bloqué), ou rien à
 * poster (rienAPoster).
 */
export function etapeMellow(f: FaitsMellow): EtapeMellow | null {
  if (f.premier_post_at) return null;
  if (!f.premiere_connexion_at) return "connexion";
  if (!f.warmup_started_at) return "tiktok_warmup";
  if (f.warmup_fini !== true) return null;
  if ((f.prevus_a_date ?? 0) <= 0) return null;
  return "premier_post";
}

/** Le jour de la cohorte (0 = le lundi même), heure du pays du posteur ; null sans cohorte. */
export function jourCohorte(f: Pick<FaitsMellow, "cohorte_lundi" | "pays" | "e164">, maintenant = new Date()): number | null {
  if (!f.cohorte_lundi) return null;
  return joursEntre(f.cohorte_lundi, dateLocale(paysRelance(f), maintenant));
}

/** Posteur Mellow, cohorte commencée depuis 1 à 14 jours, dans la fenêtre et jamais posté (étape ou rien à poster). */
export function dansLaFenetreMellow(f: FaitsMellow, maintenant = new Date()): boolean {
  if (!f.poster_id || f.mellow !== true || f.premier_post_at) return false;
  const j = jourCohorte(f, maintenant);
  return j !== null && j >= JOUR_MIN_MELLOW && j <= JOUR_MAX_MELLOW;
}

/** La relance est-elle due (avant les garde-fous) : dans la fenêtre, une étape, pas déjà partie pour cette étape. */
export function relanceMellowDue(f: FaitsMellow, maintenant = new Date()): boolean {
  if (!dansLaFenetreMellow(f, maintenant)) return false;
  const etape = etapeMellow(f);
  return !!etape && !(f.deja ?? []).includes(motifMellow(etape));
}

// ------------------------------------------------------------------------------------------------------------------
// Les textes (anglais + traductions faites à la main, relues ; « tu » quand c'est naturel)
// ------------------------------------------------------------------------------------------------------------------

/** Les langues du modèle, en codes Meta. */
export const LANGUES_MELLOW = [
  "en", "hu", "sr", "fi", "hr", "lt", "pl", "es", "it", "sk", "pt_BR", "ro", "lv", "tr", "fr", "cs", "el", "bg", "de", "nb",
  "ru", "nl", "da", "sv",
] as const;
export type LangueMellow = (typeof LANGUES_MELLOW)[number];

export interface TexteMellow {
  /** Le corps du modèle : {{1}} = prénom, {{2}} = la ligne de l'étape. */
  corps: string;
  /** Le bouton lien vers le dashboard (25 caractères au plus). */
  bouton: string;
  /** La ligne de chaque étape, sur une seule ligne ; {handle} = le @ TikTok sans @. */
  lignes: Record<EtapeMellow, string>;
}

export const TEXTES_MELLOW: Record<LangueMellow, TexteMellow> = {
  en: {
    corps: "Hi {{1}}, you haven't posted yet. Your next step to start earning: {{2}}.\n\n" +
      "Open your dashboard with the button below. Something blocking you? Reply here.",
    bouton: "Open my dashboard",
    lignes: {
      connexion: "log in to your dashboard with the email we sent you (vik-studios-creators.com)",
      tiktok_warmup: "create your TikTok account with the exact name @{handle}, then click \"Start warmup\" on your dashboard",
      premier_post: "post your first slideshow: download it from your dashboard, post it on TikTok, then paste the link on your dashboard",
    },
  },
  hu: {
    corps: "Szia {{1}}, még nem posztoltál. A következő lépésed, hogy elkezdj pénzt keresni: {{2}}.\n\n" +
      "Nyisd meg az irányítópultodat az alábbi gombbal. Elakadtál valamiben? Válaszolj itt.",
    bouton: "Irányítópult megnyitása",
    lignes: {
      connexion: "lépj be az irányítópultodba azzal az e-maillel, amit küldtünk neked (vik-studios-creators.com)",
      tiktok_warmup: "hozd létre a TikTok-fiókodat pontosan ezzel a névvel: @{handle}, majd kattints a \"Start warmup\" gombra az irányítópultodon",
      premier_post: "posztold az első slideshow-dat: töltsd le az irányítópultodról, tedd ki TikTokra, majd illeszd be a linket az irányítópultodon",
    },
  },
  sr: {
    corps: "Zdravo {{1}}, još ne vidimo tvoju prvu objavu. Tvoj sledeći korak do prve zarade: {{2}}.\n\n" +
      "Otvori svoj dashboard dugmetom ispod. Nešto te koči? Odgovori ovde.",
    bouton: "Otvori moj dashboard",
    lignes: {
      connexion: "prijavi se na svoj dashboard preko mejla koji smo ti poslali (vik-studios-creators.com)",
      tiktok_warmup: "napravi TikTok nalog sa tačno ovim imenom: @{handle}, pa klikni na \"Start warmup\" na svom dashboardu",
      premier_post: "objavi svoj prvi slideshow: preuzmi ga sa dashboarda, objavi ga na TikToku, pa nalepi link na svoj dashboard",
    },
  },
  fi: {
    corps: "Hei {{1}}, et ole vielä julkaissut mitään. Seuraava askeleesi, jotta voit alkaa ansaita: {{2}}.\n\n" +
      "Avaa hallintapaneelisi alla olevasta painikkeesta. Onko jokin jumissa? Vastaa tähän.",
    bouton: "Avaa hallintapaneeli",
    lignes: {
      connexion: "kirjaudu hallintapaneeliisi sähköpostilla, jonka lähetimme sinulle (vik-studios-creators.com)",
      tiktok_warmup: "luo TikTok-tili täsmälleen nimellä @{handle} ja klikkaa sitten \"Start warmup\" hallintapaneelissasi",
      premier_post: "julkaise ensimmäinen diaesityksesi: lataa se hallintapaneelista, julkaise se TikTokissa ja liitä sitten linkki hallintapaneeliisi",
    },
  },
  hr: {
    corps: "Pozdrav {{1}}, još ne vidimo tvoju prvu objavu. Tvoj sljedeći korak do prve zarade: {{2}}.\n\n" +
      "Otvori svoj dashboard gumbom ispod. Nešto te koči? Odgovori ovdje.",
    bouton: "Otvori moj dashboard",
    lignes: {
      connexion: "prijavi se na svoj dashboard putem e-maila koji smo ti poslali (vik-studios-creators.com)",
      tiktok_warmup: "napravi TikTok račun s točno ovim imenom: @{handle}, zatim klikni na \"Start warmup\" na svom dashboardu",
      premier_post: "objavi svoj prvi slideshow: preuzmi ga s dashboarda, objavi ga na TikToku, zatim zalijepi link na svoj dashboard",
    },
  },
  lt: {
    corps: "Labas {{1}}, dar nematome tavo pirmojo įrašo. Tavo kitas žingsnis, kad pradėtum uždirbti: {{2}}.\n\n" +
      "Atidaryk savo skydelį mygtuku apačioje. Kažkas trukdo? Atsakyk čia.",
    bouton: "Atidaryti skydelį",
    lignes: {
      connexion: "prisijunk prie savo skydelio per el. laišką, kurį tau atsiuntėme (vik-studios-creators.com)",
      tiktok_warmup: "susikurk TikTok paskyrą tiksliai tokiu vardu: @{handle}, tada savo skydelyje spustelėk \"Start warmup\"",
      premier_post: "paskelbk savo pirmąjį skaidrių įrašą: atsisiųsk jį iš skydelio, paskelbk jį TikTok, tada įklijuok nuorodą savo skydelyje",
    },
  },
  pl: {
    corps: "Cześć {{1}}, nie widzimy jeszcze Twojego pierwszego posta. Twój kolejny krok, żeby zacząć zarabiać: {{2}}.\n\n" +
      "Otwórz swój panel przyciskiem poniżej. Coś Cię blokuje? Odpisz tutaj.",
    bouton: "Otwórz mój panel",
    lignes: {
      connexion: "zaloguj się do swojego panelu, korzystając z e-maila, który Ci wysłaliśmy (vik-studios-creators.com)",
      tiktok_warmup: "załóż konto na TikToku dokładnie o nazwie @{handle}, a potem kliknij \"Start warmup\" w swoim panelu",
      premier_post: "opublikuj swój pierwszy slideshow: pobierz go z panelu, wrzuć na TikToka, a potem wklej link w swoim panelu",
    },
  },
  es: {
    corps: "Hola {{1}}, todavía no has publicado. Tu siguiente paso para empezar a ganar dinero: {{2}}.\n\n" +
      "Abre tu panel con el botón de abajo. ¿Algo te bloquea? Responde aquí.",
    bouton: "Abrir mi panel",
    lignes: {
      connexion: "inicia sesión en tu panel con el correo que te enviamos (vik-studios-creators.com)",
      tiktok_warmup: "crea tu cuenta de TikTok con el nombre exacto @{handle} y luego haz clic en \"Start warmup\" en tu panel",
      premier_post: "publica tu primer slideshow: descárgalo desde tu panel, publícalo en TikTok y luego pega el enlace en tu panel",
    },
  },
  it: {
    corps: "Ciao {{1}}, non hai ancora pubblicato. Il tuo prossimo passo per iniziare a guadagnare: {{2}}.\n\n" +
      "Apri la tua dashboard con il pulsante qui sotto. Qualcosa ti blocca? Rispondi qui.",
    bouton: "Apri la mia dashboard",
    lignes: {
      connexion: "accedi alla tua dashboard con l'email che ti abbiamo inviato (vik-studios-creators.com)",
      tiktok_warmup: "crea il tuo account TikTok con esattamente il nome @{handle}, poi clicca su \"Start warmup\" nella tua dashboard",
      premier_post: "pubblica il tuo primo slideshow: scaricalo dalla tua dashboard, pubblicalo su TikTok, poi incolla il link nella tua dashboard",
    },
  },
  sk: {
    corps: "Ahoj {{1}}, zatiaľ nevidíme tvoj prvý príspevok. Tvoj ďalší krok k prvému zárobku: {{2}}.\n\n" +
      "Otvor si dashboard tlačidlom nižšie. Niečo ťa blokuje? Odpíš sem.",
    bouton: "Otvoriť môj dashboard",
    lignes: {
      connexion: "prihlás sa do svojho dashboardu cez e-mail, ktorý sme ti poslali (vik-studios-creators.com)",
      tiktok_warmup: "vytvor si účet na TikToku presne s menom @{handle} a potom klikni na \"Start warmup\" vo svojom dashboarde",
      premier_post: "zverejni svoj prvý slideshow: stiahni si ho z dashboardu, zverejni ho na TikToku a potom vlož odkaz do svojho dashboardu",
    },
  },
  pt_BR: {
    corps: "Oi {{1}}, você ainda não postou. Seu próximo passo para começar a ganhar: {{2}}.\n\n" +
      "Abra seu painel no botão abaixo. Algo te travando? Responda aqui.",
    bouton: "Abrir meu painel",
    lignes: {
      connexion: "entre no seu painel com o e-mail que te enviamos (vik-studios-creators.com)",
      tiktok_warmup: "crie sua conta no TikTok com o nome exato @{handle} e depois clique em \"Start warmup\" no seu painel",
      premier_post: "poste seu primeiro slideshow: baixe no seu painel, poste no TikTok e depois cole o link no seu painel",
    },
  },
  ro: {
    corps: "Salut {{1}}, încă nu ai postat. Următorul tău pas ca să începi să câștigi: {{2}}.\n\n" +
      "Deschide-ți dashboardul cu butonul de mai jos. Te blochează ceva? Răspunde aici.",
    bouton: "Deschide dashboardul",
    lignes: {
      connexion: "conectează-te la dashboardul tău cu emailul pe care ți l-am trimis (vik-studios-creators.com)",
      tiktok_warmup: "creează-ți contul de TikTok exact cu numele @{handle}, apoi apasă pe \"Start warmup\" în dashboardul tău",
      premier_post: "postează primul tău slideshow: descarcă-l din dashboard, postează-l pe TikTok, apoi lipește linkul în dashboardul tău",
    },
  },
  lv: {
    corps: "Čau {{1}}, mēs vēl neredzam tavu pirmo ierakstu. Tavs nākamais solis, lai sāktu pelnīt: {{2}}.\n\n" +
      "Atver savu paneli ar pogu zemāk. Kaut kas traucē? Atbildi šeit.",
    bouton: "Atvērt manu paneli",
    lignes: {
      connexion: "pieslēdzies savam panelim ar e-pastu, ko mēs tev nosūtījām (vik-studios-creators.com)",
      tiktok_warmup: "izveido TikTok kontu tieši ar nosaukumu @{handle}, tad savā panelī noklikšķini uz \"Start warmup\"",
      premier_post: "publicē savu pirmo slaidrādi: lejupielādē to no paneļa, publicē to TikTok, tad ielīmē saiti savā panelī",
    },
  },
  tr: {
    corps: "Merhaba {{1}}, henüz paylaşım yapmadın. Kazanmaya başlamak için bir sonraki adımın: {{2}}.\n\n" +
      "Aşağıdaki butonla panelini aç. Seni engelleyen bir şey mi var? Buradan yanıtla.",
    bouton: "Panelimi aç",
    lignes: {
      connexion: "sana gönderdiğimiz e-postayla panelinde oturum aç (vik-studios-creators.com)",
      tiktok_warmup: "tam olarak @{handle} adıyla TikTok hesabını oluştur, sonra panelinde \"Start warmup\" butonuna tıkla",
      premier_post: "ilk slayt gösterini paylaş: panelinden indir, TikTok'ta paylaş, sonra linki paneline yapıştır",
    },
  },
  fr: {
    corps: "Salut {{1}}, tu n'as pas encore posté. Ta prochaine étape pour commencer à gagner de l'argent : {{2}}.\n\n" +
      "Ouvre ton dashboard avec le bouton ci-dessous. Quelque chose te bloque ? Réponds ici.",
    bouton: "Ouvrir mon dashboard",
    lignes: {
      connexion: "connecte-toi à ton dashboard avec l'email qu'on t'a envoyé (vik-studios-creators.com)",
      tiktok_warmup: "crée ton compte TikTok avec exactement le nom @{handle}, puis clique sur \"Start warmup\" sur ton dashboard",
      premier_post: "poste ton premier slideshow : télécharge-le depuis ton dashboard, publie-le sur TikTok, puis colle le lien sur ton dashboard",
    },
  },
  cs: {
    corps: "Ahoj {{1}}, zatím nevidíme tvůj první příspěvek. Tvůj další krok k prvnímu výdělku: {{2}}.\n\n" +
      "Otevři si dashboard tlačítkem níže. Něco tě blokuje? Odpověz sem.",
    bouton: "Otevřít můj dashboard",
    lignes: {
      connexion: "přihlas se do svého dashboardu přes e-mail, který jsme ti poslali (vik-studios-creators.com)",
      tiktok_warmup: "vytvoř si účet na TikToku přesně se jménem @{handle} a pak klikni na \"Start warmup\" ve svém dashboardu",
      premier_post: "zveřejni svůj první slideshow: stáhni si ho z dashboardu, zveřejni ho na TikToku a pak vlož odkaz do svého dashboardu",
    },
  },
  el: {
    corps: "Γεια σου {{1}}, δεν έχεις ανεβάσει ακόμα τίποτα. Το επόμενο βήμα σου για να αρχίσεις να κερδίζεις: {{2}}.\n\n" +
      "Άνοιξε το dashboard σου με το κουμπί παρακάτω. Κάτι σε δυσκολεύει; Απάντησε εδώ.",
    bouton: "Άνοιξε το dashboard μου",
    lignes: {
      connexion: "συνδέσου στο dashboard σου με το email που σου στείλαμε (vik-studios-creators.com)",
      tiktok_warmup: "φτιάξε τον λογαριασμό σου στο TikTok με ακριβώς το όνομα @{handle} και μετά πάτα \"Start warmup\" στο dashboard σου",
      premier_post: "ανέβασε το πρώτο σου slideshow: κατέβασέ το από το dashboard σου, ανέβασέ το στο TikTok και μετά επικόλλησε το link στο dashboard σου",
    },
  },
  bg: {
    corps: "Здравей, {{1}}! Все още не виждаме първата ти публикация. Следващата ти стъпка, за да започнеш да печелиш: {{2}}.\n\n" +
      "Отвори таблото си с бутона по-долу. Нещо те спира? Отговори тук.",
    bouton: "Отвори таблото си",
    lignes: {
      connexion: "влез в таблото си с имейла, който ти изпратихме (vik-studios-creators.com)",
      tiktok_warmup: "създай профила си в TikTok точно с името @{handle}, след това натисни \"Start warmup\" в таблото си",
      premier_post: "публикувай първото си слайдшоу: изтегли го от таблото си, публикувай го в TikTok, след това постави линка в таблото си",
    },
  },
  de: {
    corps: "Hallo {{1}}, du hast noch nichts gepostet. Dein nächster Schritt, um Geld zu verdienen: {{2}}.\n\n" +
      "Öffne dein Dashboard über den Button unten. Hängst du irgendwo fest? Antworte einfach hier.",
    bouton: "Mein Dashboard öffnen",
    lignes: {
      connexion: "melde dich in deinem Dashboard mit der E-Mail an, die wir dir geschickt haben (vik-studios-creators.com)",
      tiktok_warmup: "erstelle dein TikTok-Konto mit genau dem Namen @{handle} und klicke dann in deinem Dashboard auf \"Start warmup\"",
      premier_post: "poste deine erste Slideshow: lade sie in deinem Dashboard herunter, poste sie auf TikTok und füge dann den Link in deinem Dashboard ein",
    },
  },
  nb: {
    corps: "Hei {{1}}, du har ikke postet noe ennå. Ditt neste steg for å begynne å tjene penger: {{2}}.\n\n" +
      "Åpne dashbordet ditt med knappen under. Er det noe som stopper deg? Svar her.",
    bouton: "Åpne dashbordet mitt",
    lignes: {
      connexion: "logg inn på dashbordet ditt med e-posten vi sendte deg (vik-studios-creators.com)",
      tiktok_warmup: "lag TikTok-kontoen din med nøyaktig navnet @{handle}, og klikk deretter på \"Start warmup\" på dashbordet ditt",
      premier_post: "post din første lysbildeserie: last den ned fra dashbordet ditt, post den på TikTok, og lim deretter inn lenken på dashbordet ditt",
    },
  },
  ru: {
    corps: "Привет, {{1}}! Мы пока не видим твоей первой публикации. Твой следующий шаг, чтобы начать зарабатывать: {{2}}.\n\n" +
      "Открой личный кабинет кнопкой ниже. Что-то мешает? Ответь здесь.",
    bouton: "Открыть мой кабинет",
    lignes: {
      connexion: "войди в личный кабинет через письмо, которое мы тебе отправили (vik-studios-creators.com)",
      tiktok_warmup: "создай аккаунт в TikTok точно с именем @{handle}, затем нажми \"Start warmup\" в личном кабинете",
      premier_post: "опубликуй своё первое слайд-шоу: скачай его в личном кабинете, опубликуй в TikTok, затем вставь ссылку в личном кабинете",
    },
  },
  nl: {
    corps: "Hoi {{1}}, je hebt nog niets gepost. Je volgende stap om te beginnen met verdienen: {{2}}.\n\n" +
      "Open je dashboard met de knop hieronder. Loop je ergens tegenaan? Antwoord hier.",
    bouton: "Open mijn dashboard",
    lignes: {
      connexion: "log in op je dashboard met de e-mail die we je hebben gestuurd (vik-studios-creators.com)",
      tiktok_warmup: "maak je TikTok-account aan met precies de naam @{handle} en klik daarna op \"Start warmup\" in je dashboard",
      premier_post: "post je eerste slideshow: download hem van je dashboard, post hem op TikTok en plak daarna de link in je dashboard",
    },
  },
  da: {
    corps: "Hej {{1}}, du har ikke postet noget endnu. Dit næste skridt for at begynde at tjene penge: {{2}}.\n\n" +
      "Åbn dit dashboard med knappen nedenfor. Er der noget, der driller? Svar her.",
    bouton: "Åbn mit dashboard",
    lignes: {
      connexion: "log ind på dit dashboard med den e-mail, vi har sendt dig (vik-studios-creators.com)",
      tiktok_warmup: "opret din TikTok-konto med præcis navnet @{handle}, og klik derefter på \"Start warmup\" på dit dashboard",
      premier_post: "post dit første slideshow: download det fra dit dashboard, post det på TikTok, og indsæt derefter linket på dit dashboard",
    },
  },
  sv: {
    corps: "Hej {{1}}, du har inte postat något än. Ditt nästa steg för att börja tjäna pengar: {{2}}.\n\n" +
      "Öppna din dashboard med knappen nedan. Är det något som stoppar dig? Svara här.",
    bouton: "Öppna min dashboard",
    lignes: {
      connexion: "logga in på din dashboard med mejlet vi skickade till dig (vik-studios-creators.com)",
      tiktok_warmup: "skapa ditt TikTok-konto med exakt namnet @{handle} och klicka sedan på \"Start warmup\" på din dashboard",
      premier_post: "posta ditt första bildspel: ladda ner det från din dashboard, posta det på TikTok och klistra sedan in länken på din dashboard",
    },
  },
};

/**
 * La langue du modèle pour un code de l'OS (email_langue_poster : hu, sr, es-419, pt-BR, bs, no…) : la traduction si
 * elle existe, sinon l'anglais. pt-* → pt_BR, es-* → es, bs → hr, no / nn → nb, sr-Latn → sr.
 */
export function langueMellow(code: string | null | undefined): LangueMellow {
  const base = String(code ?? "").trim().toLowerCase().replace(/_/g, "-").split("-")[0];
  const alias: Record<string, LangueMellow> = { pt: "pt_BR", bs: "hr", no: "nb", nn: "nb" };
  const l = alias[base] ?? base;
  return (LANGUES_MELLOW as readonly string[]).includes(l) ? l as LangueMellow : "en";
}

/** Le modèle mellow_next_step dans une langue (UTILITY, bouton vers le dashboard). Soumis à Meta seulement sur l'OK de Max. */
export function modeleMellowEtape(langue: LangueMellow = "en"): ModeleV2 {
  const t = TEXTES_MELLOW[langue];
  return {
    nom: NOM_MODELE_MELLOW_ETAPE,
    variables: ["prénom", "ligne de l'étape (langue du posteur)"],
    corps: t.corps,
    exemples: ["Ana", t.lignes.tiktok_warmup.replace("{handle}", "ana.study")],
    boutons: [{ texte: t.bouton, url: DASHBOARD_V2 }],
  };
}

/** Le modèle anglais : dans AUCUNE liste de soumission (soumettre_modeles_v2 & co.). */
export const MODELE_MELLOW_ETAPE: ModeleV2 = modeleMellowEtape("en");

/** La ligne de l'étape dans la langue, sur une seule ligne ; null si l'étape TikTok n'a pas de @ à donner. */
export function ligneMellow(etape: EtapeMellow, langue: LangueMellow, handle?: string | null): string | null {
  const h = String(handle ?? "").trim().replace(/^@+/, "");
  if (etape === "tiktok_warmup" && !h) return null;
  return variableWhatsApp(TEXTES_MELLOW[langue].lignes[etape].replace("{handle}", h));
}

/** Le texte tel que le posteur le lira (corps du modèle, {{n}} remplis). */
export function rendreCorps(corps: string, variables: readonly string[]): string {
  return corps.replace(/\{\{(\d+)\}\}/g, (m, n) => variables[Number(n) - 1] ?? m);
}

const prenomDe = (p: string | null | undefined) => (p ?? "").trim().split(/\s+/)[0] || "there";

export interface MessageMellow {
  etape: EtapeMellow;
  langue: LangueMellow;
  variables: string[];
  texte: string;
  variables_en: string[];
  texte_en: string;
}

/** Le message d'un posteur pour son étape, dans sa langue (et en anglais) ; null : pas d'étape, ou pas de @ TikTok. */
export function messageMellow(f: FaitsMellow, codeLangue: string | null | undefined): MessageMellow | null {
  const etape = etapeMellow(f);
  if (!etape) return null;
  const langue = langueMellow(codeLangue);
  const prenom = variableWhatsApp(prenomDe(f.prenom));
  const ligne = ligneMellow(etape, langue, f.handle);
  const ligneEn = ligneMellow(etape, "en", f.handle);
  if (!ligne || !ligneEn) return null;
  const variables = [prenom, ligne];
  const variables_en = [prenom, ligneEn];
  return {
    etape, langue, variables, variables_en,
    texte: rendreCorps(TEXTES_MELLOW[langue].corps, variables),
    texte_en: rendreCorps(TEXTES_MELLOW.en.corps, variables_en),
  };
}

export interface DecisionMellow {
  etape: EtapeMellow;
  motif: string;
  cle: string;
  /** Pourquoi elle ne part pas (garde-fous communs, @ TikTok manquant) ; null : elle partirait. */
  refus: string | null;
  message: MessageMellow | null;
}

/**
 * La relance Mellow de ce posteur aujourd'hui, garde-fous compris (mode test, accord, arrêt, absence, panne, 1/jour,
 * 4/semaine, 9 h – 21 h, profil désactivé, relances bloquées, numéro injoignable). null : rien n'est dû.
 * L'approbation du modèle chez Meta est vérifiée par l'appelant (dans la langue choisie).
 */
export function deciderRelanceMellow(
  f: FaitsMellow, o: { modeAutorise: boolean; maintenant?: Date; langue?: string | null },
): DecisionMellow | null {
  const maintenant = o.maintenant ?? new Date();
  if (!relanceMellowDue(f, maintenant)) return null;
  const etape = etapeMellow(f)!;
  const message = messageMellow(f, o.langue);
  const refus = refusRelance({
    modeAutorise: o.modeAutorise,
    optin: !!f.optin_at,
    optout: !!f.optout_at,
    arrete: !!f.arrete,
    absent: !!f.absent,
    panne: !!f.panne,
    envoisJour: f.envois_jour ?? 0,
    envoisSemaine: f.envois_semaine ?? 0,
    heureOk: heureOkPays(paysRelance(f), maintenant),
  }) ?? refusGardes(f) ?? (message ? null : "pas de @ TikTok sur le compte perso");
  return { etape, motif: motifMellow(etape), cle: cleMellow(etape, f.poster_id!), refus, message };
}

/** Le réglage whatsapp_relance_mellow : seul { "mode": "on" } permet un vrai envoi. */
export function relanceMellowAllumee(valeur: unknown): boolean {
  return typeof valeur === "object" && valeur !== null && (valeur as { mode?: unknown }).mode === "on";
}
