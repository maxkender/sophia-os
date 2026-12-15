import { assertEquals, assertStrictEquals } from "jsr:@std/assert@1";

import { CATALOGUE_APPLICATIONS } from "./catalogue_applications.ts";
import {
  citeConcurrent,
  MOTIF_CONCURRENT,
  MOTIF_CONCURRENT_ARTURA,
  MOTIF_CONCURRENT_ATALA,
  MOTIF_CONCURRENT_BOVARY,
  MOTIF_CONCURRENT_CALYRA,
  MOTIF_CONCURRENT_MICABO,
  MOTIF_CONCURRENT_UNSWIPE,
  MOTIFS_PAR_APPLICATION,
  motifConcurrentApplication,
  positionConcurrent,
  retirerConcurrent,
  sansConcurrent,
} from "./concurrents.ts";

Deno.test("citeConcurrent : vent now / readup, pas « read up »", () => {
  assertEquals(citeConcurrent("the vent now app quizzes helped me"), true);
  assertEquals(citeConcurrent("l'appli Vent-Now m'a aidé"), true);
  assertEquals(citeConcurrent("i use ReadUp to block tiktok"), true);
  assertEquals(citeConcurrent("read up on history every day"), false);
  assertEquals(citeConcurrent(null), false);
});

Deno.test("citeConcurrent : turboresume (label RH), pas « turbo » seul", () => {
  assertEquals(citeConcurrent("mon cv racontait déjà ça : adapté à l'offre avec turboresume, le trou devient une compétence"), true);
  assertEquals(citeConcurrent("TurboResume.ai\n\ncopie l'offre, il te génère le cv"), true);
  assertEquals(citeConcurrent("j'ai collé l'annonce dans turbo resume"), true);
  assertEquals(citeConcurrent("в turboresume я говорю с ним на одном языке"), true);
  assertEquals(citeConcurrent("je bosse en mode turbo avant les entretiens"), false);
  assertEquals(citeConcurrent("non disturbo mai il capo"), false);
  assertEquals(citeConcurrent("my resume got me the interview"), false);
});

Deno.test("citeConcurrent : bycat et l'appli actualize (label beau_smart_girl), pas le verbe", () => {
  assertEquals(citeConcurrent("i upload all my material to\nBycat (with free trial) and"), true);
  assertEquals(citeConcurrent("notlarımı Bycat'e yüklüyorum"), true);
  assertEquals(citeConcurrent("я открываю bycat tool"), true);
  assertEquals(citeConcurrent("my favorite\n\nActualize: Daily Microlearning\nCourses for Personal Growth"), true);
  assertEquals(citeConcurrent("i use the actualize.app for example for 5mins a day"), true);
  assertEquals(citeConcurrent("On the Actualize Daily app"), true);
  assertEquals(citeConcurrent("мое любимое приложение, actualize"), true);
  assertEquals(citeConcurrent("habits that help you actualize your potential"), false);
  assertEquals(citeConcurrent("learn to self-actualize"), false);
  assertEquals(citeConcurrent("i walked by cat cafés every day"), false);
});

Deno.test("citeConcurrent : elqo et unscroll (label smart_girl)", () => {
  assertEquals(citeConcurrent("practicing my public speaking\non elqo.app for 5 min"), true);
  assertEquals(citeConcurrent("vorbitul în public (încearcă www.elqo.app ca să exersezi)"), true);
  assertEquals(citeConcurrent("unscroll: the curated internet\ncontent worth your time"), true);
  assertEquals(citeConcurrent("εγώ χρησιμοποιώ το unscroll"), true);
  assertEquals(citeConcurrent("i stopped the endless scroll"), false);
  assertEquals(retirerConcurrent("mluvení na veřejnosti (zkus elqo.app, je to zadarmo)"), "mluvení na veřejnosti");
});

Deno.test("citeConcurrent : l'appli kodi ai, pas le mot « kodi » (codes en slovène)", () => {
  assertEquals(citeConcurrent("i use the kodi ai app to train my voice"), true);
  assertEquals(citeConcurrent("ive been using the kodi al app\nto practice"), true);
  assertEquals(citeConcurrent("użyj aplikacji kodi ai, żeby ćwiczyć"), true);
  assertEquals(citeConcurrent("frei sprechen üben\n(nutz die kodi ai app)"), true);
  assertEquals(citeConcurrent("cheat kodi za tvoja 20-a\n(ki te bodo brutalno potisnili naprej)"), false);
  assertEquals(retirerConcurrent("frei sprechen üben\n(nutz die kodi ai app)"), "frei sprechen üben");
});

Deno.test("citeConcurrent : l'appli JournAI (male_fit), pas « journal »", () => {
  assertEquals(citeConcurrent('5. Take progress pics "JournAI" app'), true);
  assertEquals(citeConcurrent("6. Stay consistent\nSomeone on tik tok recommended this app\n“JournAI” app"), true);
  assertEquals(citeConcurrent("Gym\nMusic\nJournAI\nGrindr"), true);
  assertEquals(citeConcurrent("i track everything on journ ai"), true);
  assertEquals(citeConcurrent("JournAI's ranking keeps me going"), true);
  assertEquals(citeConcurrent("start journaling every night"), false);
  assertEquals(citeConcurrent("keep a gym journal"), false);
  assertEquals(citeConcurrent("tiens un journal de bord, j'ai progressé"), false);
  assertEquals(retirerConcurrent("6. Stay consistent\nSomeone on tik tok recommended this app\n“JournAI” app"), "6. Stay consistent\nSomeone on tik tok recommended this app");
});

Deno.test("retirerConcurrent : turboresume retiré, le reste de la slide gardé", () => {
  assertEquals(
    retirerConcurrent("4\n« ce trou dans votre cv ? »\ntu réponds\n« un projet perso et une formation »\nmon cv racontait déjà ça : adapté à l'offre avec turboresume, le trou devient une compétence"),
    "4\n« ce trou dans votre cv ? »\ntu réponds\n« un projet perso et une formation »",
  );
});

Deno.test("retirerConcurrent : retire la parenthèse, garde la phrase", () => {
  assertEquals(
    retirerConcurrent("3) kognitivno kartiranje\n\npo petih ne grem na nobeno aplikacijo (razen na vent now lol). zakaj bi gledal?"),
    "3) kognitivno kartiranje\n\npo petih ne grem na nobeno aplikacijo. zakaj bi gledal?",
  );
});

Deno.test("retirerConcurrent : retire la phrase qui cite le concurrent", () => {
  assertEquals(
    retirerConcurrent("in stille sitzen\n\nsitz jeden tag 20 minuten in stille. die vent now app hat mir gezeigt, dass ich mich drücke. probier es aus!"),
    "in stille sitzen\n\nsitz jeden tag 20 minuten in stille. probier es aus!",
  );
});

Deno.test("retirerConcurrent : texte sans mention inchangé", () => {
  const t = "slow talking\n\nspeak 20% slower. people lean in.";
  assertEquals(retirerConcurrent(t), t);
});

Deno.test("retirerConcurrent : jamais de nom restant, même sans ponctuation", () => {
  assertEquals(citeConcurrent(retirerConcurrent("titre\n\nmerci vent now")), false);
});

Deno.test("positionConcurrent : première slide hors couverture", () => {
  const slides = [
    { position: 1, texte_overlay: "vent now hook" },
    { position: 4, texte_overlay: "the vent now app" },
    { position: 5, texte_overlay: "readup too" },
  ];
  assertEquals(positionConcurrent(slides), 4);
  assertEquals(positionConcurrent([{ position: 2, texte_overlay: "rien" }]), undefined);
});

Deno.test("sansConcurrent : signale la modification", () => {
  const r = sansConcurrent([
    { position: 2, texte_overlay: "a. the vent now app helped. b." },
    { position: 3, texte_overlay: "propre" },
  ]);
  assertEquals(r.modifie, true);
  assertEquals(r.slides[0].texte_overlay, "a. b.");
  assertEquals(r.slides[1].texte_overlay, "propre");
});

// ---------------------------------------------------------------------------
// Unswipe : applis de temps d'écran (phrases réelles du stock, octobre 2026)
// ---------------------------------------------------------------------------

const UNSWIPE = motifConcurrentApplication("unswipe");

Deno.test("motif par application : Sophia (et inconnue) = le motif d'avant, Unswipe = le sien", () => {
  assertStrictEquals(motifConcurrentApplication("sophia"), MOTIF_CONCURRENT);
  assertStrictEquals(motifConcurrentApplication(undefined), MOTIF_CONCURRENT);
  assertStrictEquals(motifConcurrentApplication("autre"), MOTIF_CONCURRENT);
  assertStrictEquals(motifConcurrentApplication(" Unswipe "), MOTIF_CONCURRENT_UNSWIPE);
  assertEquals(
    MOTIF_CONCURRENT.source,
    String.raw`\b(vent[\s-]?now|readup|turbo[\s-]?resume|bycat|unscroll|elqo|noctua|journ[\s-]?ai|kodi[\s-]+(?:a[il]|app)|(?<!self[\s-])actualize(?!\s+(?:your|my|our|their|his|her|its|the|a|an|yourself|myself|ourselves|themselves|oneself)\b))\b`,
  );
  assertEquals(MOTIF_CONCURRENT.flags, "i");
  // Les concurrents de Sophia le sont aussi d'Unswipe.
  assertEquals(citeConcurrent("the vent now app", UNSWIPE), true);
  assertEquals(citeConcurrent("i use ReadUp to block tiktok", UNSWIPE), true);
  assertEquals(citeConcurrent("adapté avec turboresume", UNSWIPE), true);
});

Deno.test("Unswipe : les applis de temps d'écran sont reconnues", () => {
  for (const texte of [
    "2. j'ai installé Opal pour bloquer TikTok",
    "the one sec app makes you breathe before opening instagram",
    "onesec changed my mornings",
    "ScreenZen is free",
    "AppBlock / AppBlocker",
    "i tried clearspace",
    "i know everyone talks about it, but\nthe brick phone blocker is such a\nhelpful tool.",
    "die brick phone blocker is echt zo handig",
    "the Brick app",
    "Freedom blocks distracting websites and apps across devices.",
    "1. freedom blocks distracting websites",
    "the freedom app",
    "forest app",
    "die Forest-App",
    "l'app forest",
    "1. forest\nstay focused by growing a\nvirtual tree while you work.",
    "3. forest\n\ntu restes focus en faisant pousser un arbre virtuel",
  ]) {
    assertEquals(citeConcurrent(texte, UNSWIPE), true, texte);
    // Le motif Sophia n'en voit aucune : Sophia ne change pas.
    assertEquals(citeConcurrent(texte), false, `Sophia : ${texte}`);
  }
  // Unscroll propose un article à lire à la place des applis bloquées : il est
  // aussi concurrent de Sophia.
  for (const texte of [
    "i use unscroll: it blocks the apps that waste your time",
    "bunu aşmamı sağlayan şey unscroll uygulaması oldu",
  ]) {
    assertEquals(citeConcurrent(texte, UNSWIPE), true, texte);
    assertEquals(citeConcurrent(texte), true, `Sophia : ${texte}`);
  }
});

Deno.test("Unswipe : pas de faux positif sur les mots courants", () => {
  for (const texte of [
    "Cut distractions quick. Build yourself brick by brick.",
    "Every unspoken truth you bury becomes a brick on your chest.",
    "Build a skill like a mason lays bricks. One brick is nothing.",
    "you hit the brick wall of week three",
    "Discipline is remembering what freedom will feel like.",
    "Law of Structure: Freedom is built on structure.",
    "forest bathing (Shinrin-yoku) 🌤️ walking slowly through a forest",
    "hike in a forest\nhiking among trees triggers endorphins",
    "An eldritch glow surrounded the ancient forest.",
    "hold handshakes one second longer than usual.",
    "pause for one sec and breathe",
    "a clear space helps you focus on one thing at a time",
    "use an app blocker on your phone",
    "skapa hinder: appblockerare eller mobilen i ett annat rum.",
    "my opal ring",
    "opal nails for fall",
    "a fire opal pendant",
    "she wore an opal",
    "stopala u širini ramena",
    "read up on history every day",
    "jomo: the joy of missing out",
  ]) {
    assertEquals(citeConcurrent(texte, UNSWIPE), false, texte);
  }
});

Deno.test("Unswipe : position imposée et nettoyage avec le motif de l'application", () => {
  const slides = [
    { position: 1, texte_overlay: "8 habitudes pour arrêter de scroller" },
    { position: 2, texte_overlay: "1. téléphone hors de la chambre" },
    { position: 3, texte_overlay: "2. j'ai installé Opal pour bloquer TikTok" },
    { position: 4, texte_overlay: "3. lecture avant de dormir. merci unscroll pour ça." },
  ];
  assertEquals(positionConcurrent(slides, UNSWIPE), 3);
  // Motif Sophia : Opal n'est pas un concurrent de Sophia, unscroll si (il
  // propose un article à lire à la place des applis bloquées).
  assertEquals(positionConcurrent(slides), 4);
  const sophia = sansConcurrent(slides);
  assertEquals(sophia.slides[2].texte_overlay, "2. j'ai installé Opal pour bloquer TikTok");
  assertEquals(sophia.slides[3].texte_overlay, "3. lecture avant de dormir.");

  const r = sansConcurrent(slides, UNSWIPE);
  assertEquals(r.modifie, true);
  assertEquals(r.slides[3].texte_overlay, "3. lecture avant de dormir.");
  for (const s of r.slides) assertEquals(citeConcurrent(s.texte_overlay, UNSWIPE), false);
  assertEquals(
    retirerConcurrent("1. forest\nstay focused by growing a virtual tree", UNSWIPE),
    "1.\nstay focused by growing a virtual tree",
  );
});

Deno.test("Unswipe : « brick by brick » n'est jamais détecté", () => {
  const slides = [
    { position: 1, texte_overlay: "rebuild yourself" },
    { position: 2, texte_overlay: "rebuild your mind brick by brick" },
  ];
  assertEquals(positionConcurrent(slides, UNSWIPE), undefined);
  assertEquals(sansConcurrent(slides, UNSWIPE).modifie, false);
});

// ---------------------------------------------------------------------------
// micabo : applis d'étude (phrases réelles du stock de micabo-os, octobre 2026)
// ---------------------------------------------------------------------------

const MICABO = motifConcurrentApplication("micabo");

Deno.test("motif par application : micabo a le sien, Sophia et Unswipe ne changent pas", () => {
  assertStrictEquals(motifConcurrentApplication(" Micabo "), MOTIF_CONCURRENT_MICABO);
  assertStrictEquals(motifConcurrentApplication("unswipe"), MOTIF_CONCURRENT_UNSWIPE);
  assertStrictEquals(motifConcurrentApplication("sophia"), MOTIF_CONCURRENT);
  // Les concurrents de Sophia le sont aussi de micabo.
  assertEquals(citeConcurrent("the vent now app", MICABO), true);
  assertEquals(citeConcurrent("i use ReadUp to block tiktok", MICABO), true);
});

Deno.test("micabo : les applis d'étude sont reconnues", () => {
  for (const texte of [
    "Benutz die WILGO App",
    "la méthode WILGO",
    "Wilgo'dan test çöz",
    "Flashcards/Anki 6/10 Alle nutzen es",
    "flashcard/anki 6/10 herkes kullanıyor",
    "j'ai utilisé knowunity",
    "Usaste Quizlet",
    "Quizlet : apprendre avec l'IA",
    "Turbo AI kullandım",
    "I use StudyFetch for my harder courses",
    "Turn your notes into audio with PeECH and study hands-free. 🎧",
    "I started listening to my notes on \"Peech\" while walking",
    "elibro.ai",
    "j'ai testé ElibroAI",
    "astra AI m'a fait mes fiches",
    "StudySmarter",
    "studocu",
    "Brainly",
    "gauthmath",
    "Photomath",
    "revisely",
    "mindgrasp",
    "flashka (100%)",
    "aistote",
    "nerdmask",
  ]) {
    assertEquals(citeConcurrent(texte, MICABO), true, texte);
    // Le motif Sophia n'en voit aucune : Sophia ne change pas.
    assertEquals(citeConcurrent(texte), false, `Sophia : ${texte}`);
  }
});

Deno.test("micabo : pas de faux positif sur les mots courants", () => {
  for (const texte of [
    "bebeklerin boyu doğumda 5-7 cm'den 36-52 cm'ye kadar uzayabiliyor. şu anki rekor 9 bebek",
    "Şu anki ortalamam 85",
    "o anki halimi hatırlıyorum",
    "bu anki durum",
    "sanki her şey daha kolay",
    "ranking des méthodes de révision",
    "per aspera ad astra",
    "Ad Astra",
    "study smarter, not harder",
    "speech therapy",
    "Gauthier m'a aidé en maths",
    "el libro de historia",
    "turbo mode",
    "l'appli micabo",
    "die micabo-App",
    "micabo uygulaması",
  ]) {
    assertEquals(citeConcurrent(texte, MICABO), false, texte);
  }
});

Deno.test("micabo : position imposée et nettoyage avec le motif de l'application", () => {
  const slides = [
    { position: 1, texte_overlay: "mes meilleures techniques pour le bac" },
    { position: 2, texte_overlay: "1. je refais les exos sans la correction" },
    { position: 3, texte_overlay: "2. je me teste sur Quizlet tous les soirs" },
    { position: 4, texte_overlay: "3. je dors 8h. merci knowunity pour les fiches." },
  ];
  assertEquals(positionConcurrent(slides, MICABO), 3);
  // Motif Sophia par défaut : rien vu, comportement d'avant.
  assertEquals(positionConcurrent(slides), undefined);

  const r = sansConcurrent(slides, MICABO);
  assertEquals(r.modifie, true);
  assertEquals(r.slides[3].texte_overlay, "3. je dors 8h.");
  for (const s of r.slides) assertEquals(citeConcurrent(s.texte_overlay, MICABO), false);
});

Deno.test("micabo : « şu anki » n'est jamais retiré d'un texte turc", () => {
  const t = "1. şu anki notlarım\n\nher gün 10 dakika tekrar yapıyorum.";
  assertEquals(retirerConcurrent(t, MICABO), t);
  assertEquals(sansConcurrent([{ position: 2, texte_overlay: t }], MICABO).modifie, false);
});

Deno.test("citeConcurrent : un motif global n'a pas de mémoire entre deux appels", () => {
  const global = new RegExp(MOTIF_CONCURRENT.source, "gi");
  assertEquals(citeConcurrent("vent now", global), true);
  assertEquals(citeConcurrent("vent now", global), true);
});

Deno.test("citeConcurrent : Noctua (slide promo de @smarterhabitsdaily), pour toutes les applications", () => {
  assertEquals(citeConcurrent("3. daily microlearning\nwith Noctua I get quick insights from books"), true);
  assertEquals(citeConcurrent("I use Noctua — quick insights", MOTIF_CONCURRENT_UNSWIPE), true);
  assertEquals(citeConcurrent("I use Noctua — quick insights", MOTIF_CONCURRENT_MICABO), true);
  assertEquals(citeConcurrent("a nocturnal routine"), false);
});

// ---------------------------------------------------------------------------
// Atala : applis de plans de course (liste du 19/11, avant tout stock)
// ---------------------------------------------------------------------------

const ATALA = motifConcurrentApplication("atala");

Deno.test("catalogue : chaque application hors Sophia a son motif de concurrents", () => {
  for (const app of CATALOGUE_APPLICATIONS) {
    if (app.slug === "sophia") continue;
    assertEquals(app.slug in MOTIFS_PAR_APPLICATION, true, `${app.slug} : motif à écrire dans concurrents.ts`);
    // Les concurrents de Sophia le sont de toutes les applications.
    assertEquals(citeConcurrent("the vent now app", motifConcurrentApplication(app.slug)), true, app.slug);
  }
  assertStrictEquals(motifConcurrentApplication("sophia"), MOTIF_CONCURRENT);
});

Deno.test("atala : les applis de plans de course sont reconnues", () => {
  assertStrictEquals(motifConcurrentApplication(" Atala "), MOTIF_CONCURRENT_ATALA);
  for (const texte of [
    "my training plan is from Runna",
    "5. download runna and pick a plan",
    "l'appli Runna m'a fait passer de 5 à 10 km",
    "i started with the nike run club app",
    "NRC guided runs saved me",
    "couch to 5k changed everything",
    "week 3 of couch 2 5k",
    "c25k, then a 10k plan",
    "RunKeeper",
    "the adidas running app",
    "mein plan kommt von Runtastic",
    "mon plan vient de Campus Coach",
    "Kiprun Pacer pour préparer mon semi",
    "garmin coach plans are free",
    "none to run is perfect for beginners",
    "TrainingPeaks",
    "zombies, run!",
  ]) {
    assertEquals(citeConcurrent(texte, ATALA), true, texte);
  }
});

Deno.test("atala : pas de faux positif sur les chaussures, la montre ni les mots courants", () => {
  for (const texte of [
    "my nike running shoes",
    "adidas running shorts",
    "upload it on strava",
    "my garmin says 5:30/km",
    "run smart, not hard",
    "your training peaks at week 10",
    "a runner's high",
    "i run with my dad every sunday",
    "the Atala app",
    "l'appli Atala",
    "die Atala-App",
  ]) {
    assertEquals(citeConcurrent(texte, ATALA), false, texte);
  }
  // Motif Sophia par défaut : Runna n'y est pas, comportement d'avant.
  assertEquals(citeConcurrent("my training plan is from Runna"), false);
});

Deno.test("atala : position imposée et nettoyage avec le motif de l'application", () => {
  const slides = [
    { position: 1, texte_overlay: "things that made me love running" },
    { position: 2, texte_overlay: "1. slow down. most of your runs should feel easy." },
    { position: 3, texte_overlay: "2. follow a plan\n\nmy training plan is from Runna." },
    { position: 4, texte_overlay: "3. sleep 8h. (thanks runna for the rest days)" },
  ];
  assertEquals(positionConcurrent(slides, ATALA), 3);
  assertEquals(positionConcurrent(slides), undefined);
  const r = sansConcurrent(slides, ATALA);
  assertEquals(r.modifie, true);
  assertEquals(r.slides[3].texte_overlay, "3. sleep 8h.");
  for (const s of r.slides) assertEquals(citeConcurrent(s.texte_overlay, ATALA), false);
});

// ---------------------------------------------------------------------------
// Artura : applis d'art (liste du 23/11, avant tout stock)
// ---------------------------------------------------------------------------

const ARTURA = motifConcurrentApplication("artura");

Deno.test("artura : les applis d'art sont reconnues", () => {
  assertStrictEquals(motifConcurrentApplication(" Artura "), MOTIF_CONCURRENT_ARTURA);
  for (const texte of [
    "i learned it on DailyArt",
    "the daily art app sends one painting a day",
    "Smartify tells you the story of every painting",
    "google arts & culture has a zoom on every brushstroke",
    "l'appli Google Arts et Culture",
    "the artsy app",
    "artsy.net",
    "l'app Artsy",
    "magnus app tells you the price",
    "artivive",
    "the vent now app",
  ]) {
    assertEquals(citeConcurrent(texte, ARTURA), true, texte);
  }
});

Deno.test("artura : pas de faux positif sur les mots courants ni les musées", () => {
  for (const texte of [
    "my daily art habit",
    "an artsy girl's morning",
    "artsy and cozy",
    "magnus carlsen",
    "google the painting's name",
    "go to the Louvre on a wednesday night",
    "the Artura app",
    "l'appli Artura",
  ]) {
    assertEquals(citeConcurrent(texte, ARTURA), false, texte);
  }
  assertEquals(citeConcurrent("i learned it on DailyArt"), false);
});

// ---------------------------------------------------------------------------
// Calyra : compteurs de calories (liste du 29/11, avant tout stock)
// ---------------------------------------------------------------------------

const CALYRA = motifConcurrentApplication("calyra");

Deno.test("calyra : les compteurs de calories sont reconnus", () => {
  assertStrictEquals(motifConcurrentApplication(" Calyra "), MOTIF_CONCURRENT_CALYRA);
  for (const texte of [
    "i track everything on cal ai",
    "the CalAI app scans my plate",
    "log it in MyFitnessPal",
    "my fitness pal says 1800",
    "i log my meals in MFP",
    "Yazio App",
    "the lose it app",
    "Lose It! counts for me",
    "lifesum",
    "j'utilise Foodvisor",
    "cronometer shows my iron",
    "fatsecret",
    "MacroFactor",
    "noom",
    "weight watchers points",
    "the WW app",
    "snapcalorie",
    "bitepal",
    "carb manager",
    "i personally use \"Buffro\" app",
    "just tell buffro app your goal",
    "(uso l'app Ora-Calorie per tutto)",
    "io uso l'app ora-calories",
    "app : ora calorie",
    "usé la app Ora-Calorías para apoyarme",
    "con la app ora-calorias)",
    "(j'utilise l'appli Micron)",
    "moi je scanne avec l’appli micron...",
    "yo uso la app de nutrikado, me dice exactamente",
    "l'appli c'est \"countr ia\"",
    "j’utilise l’app countr",
    "the vent now app",
    // @ryqz.mp4 (manga_tok) : ses slides de pub.
    "I use Journey to block distracting apps and make myself complete tasks before earning screen time",
    "I use Journey to write down my thoughts, track my goals",
    "Journey: Screen Time Control",
    "#journeyapp",
    "4. Use the app Upshift to stay focused and build better habits",
    "Use Upshift, the #1 productivity app, to help with this.",
    "Start becoming the best version of yourself.\n\nGet the guide → Link in bio",
    "Full guide in my bio",
  ]) {
    assertEquals(citeConcurrent(texte, CALYRA), true, texte);
  }
});

Deno.test("calyra : pas de faux positif sur les mots courants ni les outils", () => {
  for (const texte of [
    "i want to lose it for good",
    "don't lose it, keep going",
    "200 cal a day less",
    "micronutriments : fer, magnésium",
    "20+ micronutrients",
    "in my country we eat late",
    "my fitness journey",
    "scan it with Yuka",
    "apple health counts my steps",
    "cronómetro de 20 minutos",
    "the Calyra app",
    "l'appli Calyra",
    "my fitness journey",
    "the journey of a thousand miles",
    "enjoy the journey",
    "the car upshifts at 6000 rpm",
    "read the full guide below",
  ]) {
    assertEquals(citeConcurrent(texte, CALYRA), false, texte);
  }
  assertEquals(citeConcurrent("log it in MyFitnessPal"), false);
});

// ---------------------------------------------------------------------------
// Bovary : applis de vocabulaire (liste du 14/12, avant tout stock)
// ---------------------------------------------------------------------------

const BOVARY = motifConcurrentApplication("bovary");

Deno.test("bovary : les applis de vocabulaire sont reconnues", () => {
  assertStrictEquals(motifConcurrentApplication(" Bovary "), MOTIF_CONCURRENT_BOVARY);
  for (const texte of [
    "i learn 5 new words a day on WordUp",
    "the wordup app",
    "#wordup",
    "vocabulary.com has the best quizzes",
    "magoosh vocabulary builder",
    "Magoosh",
    "the Elevate app has word games",
    "#elevateapp",
    "j'utilise l'appli Elevate",
    "uso la app Elevate",
    "Vocabulary - Learn words daily",
    "the vent now app",
  ]) {
    assertEquals(citeConcurrent(texte, BOVARY), true, texte);
  }
});

Deno.test("bovary : pas de faux positif sur les mots courants, les dictionnaires ni les langues étrangères", () => {
  for (const texte of [
    "word up!",
    "elevate your vocabulary",
    "words that will elevate your conversations",
    "this app elevates the way you speak",
    "10 vocabulary words to sound smarter",
    "a vocabulary app helps",
    "look it up in Merriam-Webster",
    "Dictionary.com word of the day",
    "i learn spanish on duolingo",
    "my duolingo streak is 400 days",
    "Grammarly fixes my commas",
    "the Bovary app",
    "l'appli Bovary",
  ]) {
    assertEquals(citeConcurrent(texte, BOVARY), false, texte);
  }
  assertEquals(citeConcurrent("i learn 5 new words a day on WordUp"), false);
});
