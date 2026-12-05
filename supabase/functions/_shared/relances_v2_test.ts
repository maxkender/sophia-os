import { assert, assertEquals } from "jsr:@std/assert@1";

import {
  calendrierDu,
  type FaitsV2,
  fuseauV2,
  lienPost,
  ligneEtape,
  ligneParcours,
  lireReglageV2,
  MODELE_V2,
  plusPrioritaire,
  type PostV2,
  REGLAGE_V2_DEFAUT,
  refusPrioriteSetup,
  refusWhatsAppV2,
  roleParcoursV2,
  texteV2,
  type TypeV2,
  v2Actif,
  variablesV2,
  variableWhatsApp,
} from "./relances_v2.ts";
import { MODELES_RELANCES_V2, MODELES_V2, motsInterdits, problemesModele } from "./whatsapp_modeles_v2.ts";

// Semaine du test : dimanche 6/12/2026, lundi 7/12, mardi 8/12, mercredi 9/12.
const DIM = "2026-12-06";
const LUN = "2026-12-07";
const MAR = "2026-12-08";
const MER = "2026-12-09";
const R = REGLAGE_V2_DEFAUT;

/** Un instant UTC à partir d'une heure locale de Paris (UTC+1 en décembre). */
const paris = (jour: string, h: number, m = 0) => new Date(Date.parse(`${jour}T${String(h - 1).padStart(2, "0")}:${String(m).padStart(2, "0")}:00Z`));

const post = (date: string, o: Partial<PostV2> = {}): PostV2 => ({
  compte_id: "c1", date, publie: false, post_id: `p-${date}`, premier_jour: LUN, ...o,
});

const recrue = (o: Partial<FaitsV2> = {}): FaitsV2 => ({
  poster_id: "x", prenom: "Ana Maria", fuseau: "Europe/Paris", cohorte_lundi: LUN, choix_debut: null, rouge: false,
  posts: [post(LUN), post(LUN, { post_id: "p-2" }), post(MAR)], ...o,
});

// ------------------------------------------------------------------------------------------------------------------
// Le réglage
// ------------------------------------------------------------------------------------------------------------------

Deno.test("lireReglageV2 : absent, illisible ou inconnu → off (rien ne change) ; on / test lus", () => {
  for (const v of [null, undefined, "", "approve", 3, { mode: "ON" }, {}]) assertEquals(lireReglageV2(v).mode, "off");
  assertEquals(lireReglageV2({ mode: "on" }).mode, "on");
  assertEquals(lireReglageV2("test").mode, "test");
  assert(!v2Actif(lireReglageV2({ mode: "test" })));
  assert(v2Actif(lireReglageV2({ mode: "on" })));
});

Deno.test("lireReglageV2 : heures et fenêtre réglables, valeurs absurdes ignorées", () => {
  const r = lireReglageV2({ mode: "on", heures: { veille: 20, quotidien: "x", jour_j: 25 }, fenetre: { debut: 8, fin: 21 }, max_sans_reaction: 2 });
  assertEquals(r.heures, { veille: 20, jour_j: 10, soir_lundi: 21, quotidien: 18 });
  assertEquals(r.fenetre, { debut: 8, fin: 21 });
  assertEquals(r.max_sans_reaction, 2);
  assertEquals(lireReglageV2({ mode: "on", canaux: { whatsapp: false } }).canaux, { whatsapp: false, email: true });
  assertEquals(lireReglageV2({ max_sans_reaction: 0 }).max_sans_reaction, 3);
});

// ------------------------------------------------------------------------------------------------------------------
// Le calendrier
// ------------------------------------------------------------------------------------------------------------------

Deno.test("dimanche soir : « you start tomorrow » à la cohorte de demain, à partir de 19 h chez elle", () => {
  assertEquals(calendrierDu(recrue(), paris(DIM, 18, 59), R), null);
  const c = calendrierDu(recrue(), paris(DIM, 19), R);
  assertEquals(c?.type, "veille");
  assertEquals(c?.periode, DIM);
  assertEquals(calendrierDu(recrue(), paris(DIM, 21, 45), R)?.type, "veille");
  // Fin de la fenêtre (22 h) : plus rien.
  assertEquals(calendrierDu(recrue(), paris(DIM, 22), R), null);
});

Deno.test("dimanche soir : rien à qui ne démarre pas lundi (reporté, Start Tuesday, rouge, autre cohorte)", () => {
  assertEquals(calendrierDu(recrue({ choix_debut: "reporter" }), paris(DIM, 19), R), null);
  assertEquals(calendrierDu(recrue({ choix_debut: "mardi" }), paris(DIM, 19), R), null);
  assertEquals(calendrierDu(recrue({ rouge: true }), paris(DIM, 19), R), null);
  assertEquals(calendrierDu(recrue({ cohorte_lundi: "2026-12-14" }), paris(DIM, 19), R), null);
  assertEquals(calendrierDu(recrue({ choix_debut: "garder" }), paris(DIM, 19), R)?.type, "veille");
});

Deno.test("l'heure est celle du pays du posteur (Kenya : UTC+3)", () => {
  const nairobi = recrue({ fuseau: "Africa/Nairobi" });
  // 17 h 30 à Paris = 19 h 30 à Nairobi.
  assertEquals(calendrierDu(nairobi, paris(DIM, 17, 30), R)?.type, "veille");
  assertEquals(calendrierDu(recrue(), paris(DIM, 17, 30), R), null);
  assertEquals(fuseauV2("KE"), "Africa/Nairobi");
  assertEquals(fuseauV2("hu"), "Europe/Budapest");
  assertEquals(fuseauV2(null), "Europe/Paris");
});

Deno.test("lundi matin : « you start today » avec le lien du premier post, de 10 h à 13 h", () => {
  assertEquals(calendrierDu(recrue(), paris(LUN, 9, 59), R), null);
  const c = calendrierDu(recrue(), paris(LUN, 10), R);
  assertEquals(c?.type, "jour_j");
  assertEquals(c?.post_id, `p-${LUN}`);
  assertEquals(calendrierDu(recrue(), paris(LUN, 13), R), null);
  // Déjà publié : pas de « you start today ».
  const deja = recrue({ posts: [post(LUN, { publie: true }), post(LUN, { post_id: "p-2" })] });
  assertEquals(calendrierDu(deja, paris(LUN, 10), R), null);
  // Pas de post prévu aujourd'hui : rien.
  assertEquals(calendrierDu(recrue({ posts: [post(MAR)] }), paris(LUN, 10), R), null);
});

Deno.test("lundi du démarrage : pas de rappel de 18 h ; à 21 h, rien publié → « you haven't posted today's post yet »", () => {
  assertEquals(calendrierDu(recrue(), paris(LUN, 18), R), null);
  assertEquals(calendrierDu(recrue(), paris(LUN, 20, 59), R), null);
  const c = calendrierDu(recrue(), paris(LUN, 21), R);
  assertEquals(c?.type, "soir_lundi");
  assertEquals(c?.post_id, `p-${LUN}`);
  // Un post publié : pas de rappel du soir.
  const un = recrue({ posts: [post(LUN, { publie: true }), post(LUN, { post_id: "p-2" })] });
  assertEquals(calendrierDu(un, paris(LUN, 21), R), null);
});

Deno.test("premier jour d'un compte un autre jour (2e compte, warm-up fini un mardi) : mêmes rendez-vous", () => {
  const deuxieme = recrue({ cohorte_lundi: "2026-11-23", posts: [post(MER, { premier_jour: MER })] });
  assertEquals(calendrierDu(deuxieme, paris(MER, 10), R)?.type, "jour_j");
  assertEquals(calendrierDu(deuxieme, paris(MER, 18), R), null);
  assertEquals(calendrierDu(deuxieme, paris(MER, 21), R)?.type, "soir_lundi");
});

Deno.test("chaque jour à 18 h : posteur démarré, posts du jour pas tous faits → un rappel, avec ce qui reste", () => {
  const demarre = recrue({ cohorte_lundi: "2026-11-30", posts: [post(MAR, { premier_jour: "2026-11-30" }), post(MAR, { premier_jour: "2026-11-30", post_id: "p-b", publie: true })] });
  assertEquals(calendrierDu(demarre, paris(MAR, 17, 59), R), null);
  const c = calendrierDu(demarre, paris(MAR, 18), R);
  assertEquals(c?.type, "quotidien");
  assertEquals(c?.restants, 1);
  assertEquals(c?.post_id, `p-${MAR}`);
  // Tout est fait : rien.
  const fait = recrue({ cohorte_lundi: "2026-11-30", posts: [post(MAR, { premier_jour: "2026-11-30", publie: true })] });
  assertEquals(calendrierDu(fait, paris(MAR, 18), R), null);
  // Un lundi qui n'est pas son premier jour : le rappel de 18 h, pas celui de 21 h.
  const lundi = recrue({ cohorte_lundi: "2026-11-30", posts: [post(LUN, { premier_jour: "2026-11-30" })] });
  assertEquals(calendrierDu(lundi, paris(LUN, 18), R)?.type, "quotidien");
  assertEquals(calendrierDu(lundi, paris(LUN, 10), R), null);
});

Deno.test("plus de nudge du jeudi : un jeudi n'a que le rappel du jour", () => {
  const jeudi = "2026-12-10";
  const p = recrue({ cohorte_lundi: "2026-11-30", posts: [post(jeudi, { premier_jour: "2026-11-30" })] });
  assertEquals(calendrierDu(p, paris(jeudi, 12), R), null);
  assertEquals(calendrierDu(p, paris(jeudi, 18), R)?.type, "quotidien");
  assertEquals(refusWhatsAppV2("no_posts_week"), "relances v2 : plus de nudge du jeudi");
});

// ------------------------------------------------------------------------------------------------------------------
// Priorités et remplacements
// ------------------------------------------------------------------------------------------------------------------

Deno.test("priorité : le plus important d'abord", () => {
  const c = plusPrioritaire([{ famille: "setup" as const }, { famille: "quotidien" as const }, { famille: "paiement" as const }]);
  assertEquals(c?.famille, "quotidien");
  assertEquals(plusPrioritaire([{ famille: "veille" as const }, { famille: "jour_j" as const }])?.famille, "jour_j");
  assertEquals(plusPrioritaire([]), null);
});

Deno.test("refusPrioriteSetup : pas de relance d'installation le dimanche avant le démarrage ni le lundi du démarrage", () => {
  assert(refusPrioriteSetup(recrue(), paris(DIM, 11)));
  assert(refusPrioriteSetup(recrue(), paris(LUN, 11)));
  assertEquals(refusPrioriteSetup(recrue(), paris("2026-12-05", 11)), null);
  assertEquals(refusPrioriteSetup(recrue({ choix_debut: "reporter" }), paris(DIM, 11)), null);
});

Deno.test("WhatsApp et parcours : ce que le v2 remplace, ce qui suit la règle commune", () => {
  for (const t of ["start_posting_today", "account_ready", "warmup_start"]) assert(refusWhatsAppV2(t));
  for (const t of ["contract_to_sign", "ruul_payment_setup", "welcome_start"]) assertEquals(refusWhatsAppV2(t), null);
  assertEquals(roleParcoursV2("demain"), "remplace");
  for (const t of ["jamais_connecte", "tiktok", "warmup", "slack", "ruul", "mellow", "join_rappel"]) assertEquals(roleParcoursV2(t), "relance");
  for (const t of ["bienvenue", "report", "desactivation", "carte_ruul", "arret", "invite_a"]) assertEquals(roleParcoursV2(t), "hors");
});

// ------------------------------------------------------------------------------------------------------------------
// Textes et modèles WhatsApp
// ------------------------------------------------------------------------------------------------------------------

const TYPES: TypeV2[] = ["veille", "jour_j", "soir_lundi", "quotidien"];

Deno.test("textes : prénom, lien du post, ce qui manque ; jamais bot / IA / automatique", () => {
  for (const t of TYPES) {
    const x = texteV2(t, { prenom: "Ana Maria", post_id: "abc", manque: "click \"Start warmup\" on your dashboard", restants: 2 });
    assert(x.corps.startsWith("Hi Ana,"), x.corps);
    assertEquals(motsInterdits(`${x.objet} ${x.corps} ${x.ligne}`), []);
    assert(!/[\n\t]/.test(x.ligne));
  }
  assert(texteV2("jour_j", { prenom: null, post_id: "abc" }).corps.includes(lienPost("abc")));
  assert(texteV2("jour_j", { prenom: null }).corps.startsWith("Hi there,"));
  assert(texteV2("veille", { prenom: "Ana", manque: "log in to your dashboard" }).corps.includes("still missing: log in to your dashboard"));
  assert(texteV2("veille", { prenom: "Ana" }).corps.includes("Everything is ready"));
  assert(texteV2("quotidien", { prenom: "Ana", restants: 2 }).corps.includes("2 posts for today are"));
  assert(texteV2("quotidien", { prenom: "Ana", restants: 1 }).corps.includes("your post for today is"));
});

Deno.test("modèles WhatsApp des relances v2 : valides pour Meta, sans mot interdit, pas soumis avec MODELES_V2", () => {
  for (const m of MODELES_RELANCES_V2) assertEquals(problemesModele(m), [], m.nom);
  const noms = new Set(MODELES_RELANCES_V2.map((m) => m.nom));
  for (const nom of Object.values(MODELE_V2)) assert(noms.has(nom), nom);
  for (const m of MODELES_V2) assert(!noms.has(m.nom));
});

Deno.test("variables WhatsApp : prénom seul, une ligne propre", () => {
  assertEquals(variablesV2("Ana Maria", "a\nb\t c"), ["Ana", "a b c"]);
  assertEquals(variablesV2(null, "x")[0], "there");
  assertEquals(variableWhatsApp("a      b"), "a b");
  assertEquals(variableWhatsApp("x".repeat(2000)).length, 900);
  assertEquals(ligneEtape("warmup"), "click \"Start warmup\" on your dashboard");
  assertEquals(ligneEtape(undefined), "open your dashboard to see your next step");
  assertEquals(ligneParcours("jamais_connecte"), ligneEtape("connexion"));
  assert(ligneParcours("mellow").includes("Mellow"));
});
