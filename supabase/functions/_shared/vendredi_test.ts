import { assert, assertEquals } from "jsr:@std/assert@1";

import {
  attendMax,
  besoinApify,
  estAmericain,
  chuteRecente,
  classerCompte,
  classerReponse,
  classerReponseMots,
  dejaRecree,
  type EntreeVendredi,
  estSamedi18h,
  lireRentabilite,
  lireSeuils,
  partVentreMou,
  lundiDe,
  pasRentable,
  preuveDepuisApify,
  postsDansSemaine,
  texteResume,
} from "./vendredi.ts";

// Semaine du lundi 30/11 au vendredi 4/12 (2026). Aucun appel réseau, aucune écriture.
const LUNDI = "2026-11-30";

function entree(x: Partial<EntreeVendredi> = {}): EntreeVendredi {
  return {
    compte_id: "c1", poster_id: "p1", handle: "ana.studies", nom: "Ana", pays: "FR", langue: "fr", canal: "upwork",
    contrat: "123", hm_id: null, cohorte_lundi: "2026-11-02", j0: "2026-11-03",
    prevus_semaine: 5, echus_semaine: 4, faits_semaine: 4, credites_semaine: 0,
    derniers: [], med28: 800, n28: 12, max28: 3000, med_ref: 900,
    semaines_postees: 4, semaines_payees: 4, recreations: 0, contestations: 0, contestations_ouvertes: 0,
    support_ouvert: false, jours_excuses: 0, pause_en_cours: false, jours_credites: 0, autres_comptes: 0, regle_ckd: null,
    ...x,
  };
}

const posts = (jours: string[], vues: number[]) => jours.map((jour, i) => ({ jour, vues: vues[i]! }));

Deno.test("shadowban : 4 derniers posts tous sous 100 vues → Kill & pay (il a posté)", () => {
  const e = entree({ derniers: posts(["2026-11-24", "2026-11-23", "2026-11-22", "2026-11-21"], [40, 99, 12, 60]), semaines_postees: 0, semaines_payees: 0, med28: 50, max28: 120 });
  const r = classerCompte(e, null, { lundi: LUNDI });
  assertEquals([r.categorie, r.decision], ["shadowban", "kill_pay"]);
});

Deno.test("shadowban : seuil 100 strict (un post à 100 vues : pas de shadowban), seuil réglable", () => {
  const e = entree({ derniers: posts(["2026-11-24", "2026-11-23", "2026-11-22", "2026-11-21"], [40, 100, 12, 60]) });
  assertEquals(classerCompte(e, null, { lundi: LUNDI }).categorie, "ok");
  assertEquals(classerCompte(e, null, { lundi: LUNDI, seuils: lireSeuils({ shadowban_vues: 150 }) }).categorie, "shadowban");
  // Moins de 4 posts relevés : jamais shadowban.
  assertEquals(classerCompte(entree({ derniers: posts(["2026-11-24"], [3]) }), null, { lundi: LUNDI }).categorie, "ok");
});

Deno.test("shadowban : fidèle avec une chute récente → Recréer ; déjà recréé → Kill", () => {
  const derniers = posts(
    ["2026-12-04", "2026-12-03", "2026-12-03", "2026-12-02", "2026-12-02", "2026-12-01", "2026-11-27", "2026-11-26"],
    [20, 30, 15, 50, 40, 25, 400, 350],
  );
  assert(chuteRecente({ derniers }, 100, LUNDI));
  const fidele = entree({ derniers, semaines_postees: 3, med28: 200, max28: 600 });
  assertEquals(classerCompte(fidele, null, { lundi: LUNDI }).decision, "recreate");
  const recree = classerCompte({ ...fidele, recreations: 1 }, null, { lundi: LUNDI });
  assertEquals([recree.categorie, recree.decision], ["shadowban", "kill_pay"]);
  assert(recree.drapeaux.includes("deja_recree"));
  // Pas fidèle (1 semaine) : Kill, même récent.
  assertEquals(classerCompte({ ...fidele, semaines_postees: 1, semaines_payees: 1 }, null, { lundi: LUNDI }).decision, "kill_pay");
  // Payé 2 semaines compte comme fidèle.
  assertEquals(classerCompte({ ...fidele, semaines_postees: 0, semaines_payees: 2 }, null, { lundi: LUNDI }).decision, "recreate");
  // Chute ancienne (plus de 7 jours) : Kill.
  const ancienne = posts(
    ["2026-11-20", "2026-11-19", "2026-11-19", "2026-11-18", "2026-11-18", "2026-11-17", "2026-11-14", "2026-11-13"],
    [20, 30, 15, 50, 40, 25, 400, 350],
  );
  assertEquals(classerCompte(entree({ derniers: ancienne, semaines_postees: 5, med28: 60 }), null, { lundi: LUNDI }).decision, "kill_pay");
  // Toujours bas (jamais de vues normales) : Kill.
  const toujours = posts(["2026-12-03", "2026-12-02", "2026-12-01", "2026-11-30", "2026-11-27"], [20, 30, 15, 50, 40]);
  assertEquals(classerCompte(entree({ derniers: toujours, semaines_postees: 5, med28: 30 }), null, { lundi: LUNDI }).decision, "kill_pay");
});

Deno.test("shadowban ponctuel (05/12, Max) : moyenne haute, viral récent ou série courte → on garde", () => {
  const jours = ["2026-12-02", "2026-12-02", "2026-12-01", "2026-12-01", "2026-11-30", "2026-11-30", "2026-11-29", "2026-11-29"];
  // Le cas qui a lancé la règle : 7 posts bas, mais médiane 28 j de 824 et des virales jusqu'à 83 600.
  const haute = classerCompte(entree({ derniers: posts(jours, [43, 24, 34, 60, 70, 53, 85, 3013]), med28: 824, max28: 83600 }), null, { lundi: LUNDI });
  assertEquals([haute.categorie, haute.decision], ["shadowban", "keep"]);
  assert(haute.drapeaux.includes("shadowban_ponctuel"));
  assert(haute.raison.includes("médiane 28 j haute"));
  // Médiane basse mais un viral parmi les derniers relevés.
  const viral = classerCompte(entree({ derniers: posts(jours, [43, 24, 34, 60, 70, 53, 85, 3013]), med28: 120 }), null, { lundi: LUNDI });
  assertEquals(viral.decision, "keep");
  assert(viral.raison.includes("post viral récent (3013 vues"));
  // Série courte (4 posts bas, puis des vues normales).
  const courte = classerCompte(entree({ derniers: posts(jours, [43, 24, 34, 60, 400, 350, 300, 500]), med28: 120 }), null, { lundi: LUNDI });
  assertEquals(courte.decision, "keep");
  assert(courte.raison.includes("seulement 4 posts bas"));
  // Vrai shadowban : 8 posts bas, médiane basse, pas de viral → Kill.
  const vrai = classerCompte(entree({ derniers: posts(jours, [13, 31, 32, 15, 31, 50, 46, 60]), med28: 40, max28: 300, semaines_postees: 0, semaines_payees: 0 }), null, { lundi: LUNDI });
  assertEquals(vrai.decision, "kill_pay");
  // Seuils réglables.
  assertEquals(lireSeuils({ moyenne_haute: 1000 }).moyenne_haute, 1000);
});

const zero = { echus_semaine: 4, faits_semaine: 0 };

Deno.test("zéro post : Apify en échec ou pas encore fait → pas sûr (jamais don't pay sans preuve)", () => {
  const echec = preuveDepuisApify({ ok: false, erreur: "Apify 502" }, LUNDI, new Date("2026-12-05T14:00:00Z"));
  for (const p of [echec, null]) {
    const r = classerCompte(entree(zero), p, { lundi: LUNDI });
    assertEquals([r.categorie, r.decision], ["pas_sur", "keep"]);
  }
  // Apify ne rend aucun post : un échec, pas une preuve.
  const vide = preuveDepuisApify({ ok: true, createTimes: [] }, LUNDI, new Date("2026-12-05T14:00:00Z"));
  assertEquals(vide.statut, "echec");
  assertEquals(classerCompte(entree(zero), vide, { lundi: LUNDI }).decision, "keep");
});

Deno.test("zéro post : posté sur TikTok sans lien collé → jamais don't pay", () => {
  const mardi = Date.parse("2026-12-01T10:00:00Z") / 1000;
  const p = preuveDepuisApify({ ok: true, createTimes: [mardi, mardi - 10 * 86400] }, LUNDI, new Date("2026-12-05T14:00:00Z"));
  assertEquals([p.statut, p.posts_semaine, p.definitive], ["poste", 1, true]);
  const r = classerCompte(entree(zero), p, { lundi: LUNDI });
  assertEquals([r.categorie, r.decision], ["poste_sans_lien", "keep"]);
  // Avec une règle de performance du samedi (anciens) : kill & pay, jamais don't pay.
  const k = classerCompte(entree({ ...zero, regle_ckd: { regle: "anciens", action: "ne_pas_renouveler" } }), p, { lundi: LUNDI });
  assertEquals(k.decision, "kill_pay");
  // Règle « absent » (jours sans lien) : pas de Kill, il a posté.
  assertEquals(classerCompte(entree({ ...zero, regle_ckd: { regle: "absent", action: "ne_pas_renouveler" } }), p, { lundi: LUNDI }).decision, "keep");
  // Shadowban + posté sur TikTok : kill & pay.
  const sb = entree({ ...zero, derniers: posts(["2026-11-24", "2026-11-23", "2026-11-22", "2026-11-21"], [1, 2, 3, 4]), semaines_postees: 0, med28: 5 });
  assertEquals(classerCompte(sb, p, { lundi: LUNDI }).decision, "kill_pay");
});

Deno.test("zéro post prouvé → kill & don't pay ; provisoire le vendredi ; jamais avec support ouvert, absence, sans contrat", () => {
  const ancien = Date.parse("2026-11-20T10:00:00Z") / 1000;
  const samedi = preuveDepuisApify({ ok: true, createTimes: [ancien] }, LUNDI, new Date("2026-12-05T14:00:00Z"));
  assertEquals([samedi.statut, samedi.definitive], ["rien", true]);
  assertEquals(classerCompte(entree(zero), samedi, { lundi: LUNDI }).decision, "kill_np");
  const vendredi = preuveDepuisApify({ ok: true, createTimes: [ancien] }, LUNDI, new Date("2026-12-04T07:00:00Z"));
  assertEquals(vendredi.definitive, false);
  const r = classerCompte(entree(zero), vendredi, { lundi: LUNDI });
  assertEquals(r.decision, "kill_np");
  assert(r.drapeaux.includes("preuve_provisoire"));
  assertEquals(classerCompte(entree({ ...zero, support_ouvert: true }), samedi, { lundi: LUNDI }).categorie, "pas_sur");
  assertEquals(classerCompte(entree({ ...zero, jours_excuses: 4 }), samedi, { lundi: LUNDI }).decision, "keep");
  assertEquals(classerCompte(entree({ ...zero, pause_en_cours: true }), samedi, { lundi: LUNDI }).categorie, "absence");
  assertEquals(classerCompte(entree({ ...zero, contrat: null }), samedi, { lundi: LUNDI }).decision, "keep");
  // Ruul / Mellow : pas de contrat Upwork, le Kill reste.
  assertEquals(classerCompte(entree({ ...zero, contrat: null, canal: "mellow" }), samedi, { lundi: LUNDI }).decision, "kill_np");
  // Compte parti en cours de semaine : pas un zéro post.
  assertEquals(classerCompte(entree({ ...zero, j0: "2026-12-02" }), samedi, { lundi: LUNDI }).categorie, "ok");
  // Shadowban sans post de la semaine, preuve : don't pay.
  const sb = entree({ ...zero, derniers: posts(["2026-11-24", "2026-11-23", "2026-11-22", "2026-11-21"], [1, 2, 3, 4]), semaines_postees: 0, med28: 5 });
  assertEquals(classerCompte(sb, samedi, { lundi: LUNDI }).decision, "kill_np");
  assertEquals(classerCompte(sb, null, { lundi: LUNDI }).decision, "kill_pay");
});

Deno.test("pas sûr (ventre mou) : signalé, gardé par défaut, même avec des posts au-dessus de 400", () => {
  const r = classerCompte(entree({ med28: 300, med_ref: 900, max28: 1500 }), null, { lundi: LUNDI });
  assertEquals([r.categorie, r.decision], ["pas_sur", "keep"]);
  assert(r.drapeaux.includes("ventre_mou"));
  // Trop peu de posts relevés : rien.
  assertEquals(classerCompte(entree({ med28: 300, med_ref: 900, n28: 3 }), null, { lundi: LUNDI }).categorie, "ok");
});

Deno.test("règle du samedi (anciens, absent) : kill & pay ; support ouvert → pas sûr", () => {
  const e = entree({ regle_ckd: { regle: "anciens", action: "ne_pas_renouveler" } });
  assertEquals(classerCompte(e, null, { lundi: LUNDI }).decision, "kill_pay");
  assertEquals(classerCompte({ ...e, support_ouvert: true }, null, { lundi: LUNDI }).decision, "keep");
});

Deno.test("règle « absent » : relevé TikTok d'abord ; posts sans lien collé ou échec → pas sûr, jamais Kill sur les seuls liens", () => {
  const absent = entree({ faits_semaine: 1, echus_semaine: 4, regle_ckd: { regle: "absent", action: "ne_pas_renouveler" } });
  assert(besoinApify(absent, LUNDI));
  assert(!besoinApify({ ...absent, pause_en_cours: true }, LUNDI));
  assert(!besoinApify(entree({ regle_ckd: { regle: "anciens", action: "ne_pas_renouveler" } }), LUNDI));
  const mardi = Date.parse("2026-12-01T10:00:00Z") / 1000;
  const maintenant = new Date("2026-12-05T14:00:00Z");
  // Pas encore relevé, ou en échec : pas sûr.
  assertEquals(classerCompte(absent, null, { lundi: LUNDI }).categorie, "pas_sur");
  assertEquals(classerCompte(absent, preuveDepuisApify({ ok: false, erreur: "x" }, LUNDI, maintenant), { lundi: LUNDI }).decision, "keep");
  // 4 posts sur TikTok pour 1 lien : liens non collés → pas sûr.
  const quatre = preuveDepuisApify({ ok: true, createTimes: [mardi, mardi + 86400, mardi + 2 * 86400, mardi + 3 * 86400] }, LUNDI, maintenant);
  const r = classerCompte(absent, quatre, { lundi: LUNDI });
  assertEquals([r.categorie, r.decision], ["pas_sur", "keep"]);
  assert(r.drapeaux.includes("liens_non_colles"));
  // Autant de posts TikTok que de liens : les jours sont bien manqués → kill & pay.
  const un = preuveDepuisApify({ ok: true, createTimes: [mardi, mardi - 20 * 86400] }, LUNDI, maintenant);
  assertEquals(classerCompte(absent, un, { lundi: LUNDI }).decision, "kill_pay");
  // Zéro lien, posts sur TikTok, règle « absent » : pas sûr (jamais Kill).
  const zeroAbsent = entree({ faits_semaine: 0, echus_semaine: 4, regle_ckd: { regle: "absent", action: "ne_pas_renouveler" } });
  assertEquals(classerCompte(zeroAbsent, quatre, { lundi: LUNDI }).decision, "keep");
  // Excusé : gardé.
  assertEquals(classerCompte({ ...absent, jours_excuses: 4 }, un, { lundi: LUNDI }).categorie, "absence");
});

Deno.test("posts Apify dans la semaine : heure de Paris (dimanche 23:30 Paris ≠ semaine)", () => {
  const lundi = Date.parse("2026-11-29T23:30:00Z") / 1000; // lundi 30/11 00:30 à Paris : dans la semaine
  const dimanche = Date.parse("2026-11-29T22:30:00Z") / 1000; // dimanche 29/11 23:30 à Paris : avant
  const samedi = Date.parse("2026-12-05T00:30:00Z") / 1000; // samedi 5/12 01:30 à Paris : après
  assertEquals(postsDansSemaine([lundi, dimanche, samedi, null], LUNDI), 1);
});

Deno.test("réponse au pop-up : mots-clés, puis le LLM pour « autre »", async () => {
  assertEquals(classerReponseMots("I was sick all week"), "absent");
  assertEquals(classerReponseMots("I posted every day but forgot to paste the links"), "poste_sans_lien");
  assertEquals(classerReponseMots("My account got banned"), "erreur");
  assertEquals(classerReponseMots("hello"), "autre");
  assertEquals(await classerReponse("hello", () => Promise.resolve("absent")), { classe: "absent", par: "llm" });
  assertEquals(await classerReponse("hello", () => Promise.resolve("n'importe quoi")), { classe: "autre", par: "mots" });
  assertEquals(await classerReponse("hello", () => Promise.reject(new Error("hors ligne"))), { classe: "autre", par: "mots" });
});

Deno.test("résumé, samedi 18 h, lundi de la semaine", () => {
  const t = texteResume([
    { handle: "a", categorie: "zero_post", decision_finale: "kill_np", executable: true, drapeaux: ["preuve_provisoire"] },
    { handle: "b", categorie: "shadowban", decision_finale: "kill_pay", executable: true },
    { handle: "c", categorie: "pas_sur", decision_finale: "keep", executable: true },
    { handle: "d", categorie: "inactif", decision_finale: "kill_np", executable: false },
  ], LUNDI, "https://x");
  assert(t.includes("Kill & don't pay : 1 (@a) · 1 à revérifier samedi"));
  assert(t.includes("Kill & pay : 1 (@b)"));
  assert(t.includes("Pas sûr (gardés si tu ne décides rien) : 1"));
  assert(t.includes("Inactifs (arrêtés par les inactifs automatiques) : 1"));
  assert(t.endsWith("https://x"));
  assert(estSamedi18h({ isoJour: 6, heure: 18 }));
  assert(!estSamedi18h({ isoJour: 6, heure: 17 }));
  assertEquals(lundiDe("2026-12-05"), LUNDI);
  assertEquals(lundiDe("2026-12-06"), LUNDI);
  assertEquals(lundiDe(LUNDI), LUNDI);
});

Deno.test("américains : drapeau us, jamais exécutés sans la décision de Max (05/12)", () => {
  assert(estAmericain({ pays: "US" }) && estAmericain({ pays: " us " }) && !estAmericain({ pays: "FR" }) && !estAmericain({ pays: null }));
  const fr = classerCompte(entree(), null, { lundi: LUNDI });
  assert(!fr.drapeaux.includes("us"));
  const us = classerCompte(entree({ pays: "US" }), null, { lundi: LUNDI });
  assert(us.drapeaux.includes("us"));
  assertEquals(us.decision, fr.decision); // la proposition reste la même, seule l'exécution attend Max
  assert(attendMax({ drapeaux: ["us"], decision_max: null }));
  assert(!attendMax({ drapeaux: ["us"], decision_max: "kill_pay" }));
  assert(!attendMax({ drapeaux: [], decision_max: null }));
  const t = texteResume([
    { handle: "us.one", categorie: "shadowban", decision_finale: "kill_pay", executable: true, drapeaux: ["us"], decision_max: null },
    { handle: "us.two", categorie: "ok", decision_finale: "keep", executable: true, drapeaux: ["us"], decision_max: null },
    { handle: "fr.one", categorie: "ok", decision_finale: "keep", executable: true, drapeaux: [] },
  ], LUNDI);
  assert(t.includes("Américains : 2 comptes, 2 sans ta décision (dont 1 proposés au kill ou à recréer : @us.one kill_pay)"), t);
});

// 08/12 (Max) : rentabilité. Sophia en TR : 7 $/sem, 0,875 $ pour 1 000 vues → seuil 8 000 vues/sem.
const SOPHIA = "00000000-0000-4000-8000-000000000001";
const RENTAB = lireRentabilite({ actif: true, application_id: SOPHIA, rpm: { tr: 0.875 }, rpm_defaut: 0.96, part: 1, age_min_jours: 21, posts_min: 8 });
const cher = (x: Partial<EntreeVendredi> = {}) => entree({
  pays: "TR", langue: "tr", application_id: SOPHIA, debut: "2026-10-20", tarif: 7, seuil_viral: 9500,
  metriques: { vues: 24_000, posts: 20, max: 2100 }, med28: 120, max28: 2100, med_ref: 150, ...x,
});

Deno.test("rentabilité : sous le seuil, sans viral, 3 semaines ou plus → recréer (1er compte) ou kill (déjà recréé), jamais sans Max", () => {
  const premier = classerCompte(cher(), null, { lundi: LUNDI, rentabilite: RENTAB });
  assertEquals([premier.categorie, premier.decision], ["rentabilite", "recreate"]);
  assert(attendMax({ drapeaux: premier.drapeaux, decision_max: null }));
  const r = classerCompte(cher({ recreations: 1 }), null, { lundi: LUNDI, rentabilite: RENTAB });
  assertEquals([r.categorie, r.decision], ["rentabilite", "kill_pay"]);
  assert(r.raison.endsWith("déjà recréé une fois : kill"), r.raison);
  assert(r.drapeaux.includes("rentabilite"));
  assert(r.raison.includes("6 000 vues/sem (20 posts") && r.raison.includes("8 000") && r.raison.includes("75 %"), r.raison);
  assert(attendMax({ drapeaux: r.drapeaux, decision_max: null }));
  assert(!attendMax({ drapeaux: r.drapeaux, decision_max: "kill_pay" }));
  // Le résumé dit qu'ils attendent Max.
  const t = texteResume([{ handle: "x", categorie: r.categorie, decision_finale: r.decision, executable: true, drapeaux: r.drapeaux, decision_max: null }], LUNDI);
  assert(t.includes("💸 Pas rentables : 1 (0 à recréer, 1 au kill), 1 sans ta décision"), t);
});

Deno.test("doubles (08/12) : une recréation par compte, pas par posteur", () => {
  const opts = { lundi: LUNDI, rentabilite: RENTAB };
  // Le posteur a déjà eu une recréation sur son autre compte : celui-ci n'est pas recréé, il a droit à la sienne.
  const autre = classerCompte(cher({ recreations: 1, compte_recree: false }), null, opts);
  assertEquals([autre.categorie, autre.decision], ["rentabilite", "recreate"]);
  // Ce compte est lui-même né d'une recréation : kill.
  const recree = classerCompte(cher({ recreations: 1, compte_recree: true }), null, opts);
  assertEquals([recree.categorie, recree.decision], ["rentabilite", "kill_pay"]);
  assert(recree.drapeaux.includes("deja_recree"));
  // Ancien cache sans le champ : la règle d'avant (le posteur a déjà eu une recréation).
  assertEquals(classerCompte(cher({ recreations: 1 }), null, opts).decision, "kill_pay");
  assertEquals(dejaRecree({ recreations: 0, compte_recree: true }), true);
  // Pareil pour le shadowban récent d'un posteur fidèle.
  const derniers = posts(
    ["2026-12-04", "2026-12-03", "2026-12-03", "2026-12-02", "2026-12-02", "2026-12-01", "2026-11-27", "2026-11-26"],
    [20, 30, 15, 50, 40, 25, 400, 350],
  );
  const sb = entree({ derniers, semaines_postees: 3, med28: 200, max28: 600, recreations: 1, compte_recree: false });
  assertEquals(classerCompte(sb, null, { lundi: LUNDI }).decision, "recreate");
  assertEquals(classerCompte({ ...sb, compte_recree: true }, null, { lundi: LUNDI }).decision !== "recreate", true);
});

Deno.test("rentabilité : on garde si rentable, viral, trop jeune, autre appli, chiffre manquant ou règle éteinte", () => {
  const garde = (x: Partial<EntreeVendredi>, r = RENTAB) => classerCompte(cher(x), null, { lundi: LUNDI, rentabilite: r }).categorie;
  assertEquals(garde({ metriques: { vues: 32_000, posts: 20, max: 2100 } }), "ok"); // 8 000 vues/sem : au seuil
  assertEquals(garde({ max28: 9500 }), "ok"); // un post relevé au seuil viral du pays
  assertEquals(garde({ metriques: { vues: 24_000, posts: 20, max: 9600 } }), "ok"); // un post de la fenêtre au-dessus
  assertEquals(garde({ debut: "2026-11-20" }), "ok"); // 14 jours : trop jeune
  assertEquals(garde({ application_id: "autre" }), "ok");
  assertEquals(garde({ tarif: null }), "ok");
  assertEquals(garde({ metriques: { vues: 100, posts: 7, max: 30 } }), "ok"); // moins de 8 posts avec lien
  assertEquals(garde({ metriques: null }), "ok");
  assertEquals(garde({}, lireRentabilite({ ...RENTAB, actif: false })), "ok");
  assertEquals(garde({}, lireRentabilite(null)), "ok"); // pas de réglage : règle éteinte
  // Langue sans RPM : le RPM par défaut (0,96 $ → seuil 7 292) : 6 000 vues/sem, sous le seuil.
  assertEquals(garde({ langue: "xx" }), "rentabilite");
  // Part réglable : à 50 %, 6 000 vues/sem (75 %) passe.
  assertEquals(garde({}, lireRentabilite({ ...RENTAB, part: 0.5 })), "ok");
});

Deno.test("rentabilité : le shadowban et le zéro post passent avant ; Upwork sans contrat reste « pas sûr »", () => {
  const sb = cher({ derniers: posts(["2026-12-03", "2026-12-02", "2026-12-01", "2026-11-30"], [10, 20, 30, 40]), semaines_postees: 0, semaines_payees: 0, med28: 25, max28: 40 });
  assertEquals(classerCompte(sb, null, { lundi: LUNDI, rentabilite: RENTAB }).categorie, "shadowban");
  // Sans contrat relié : jamais de Kill (pas sûr) ; une recréation ne ferme rien, elle reste proposée.
  const sansContrat = classerCompte(cher({ contrat: null, recreations: 1 }), null, { lundi: LUNDI, rentabilite: RENTAB });
  assertEquals([sansContrat.categorie, sansContrat.decision], ["pas_sur", "keep"]);
  assertEquals(classerCompte(cher({ contrat: null }), null, { lundi: LUNDI, rentabilite: RENTAB }).decision, "recreate");
  // Un compte US pas rentable porte les deux drapeaux.
  const us = classerCompte(cher({ pays: "US" }), null, { lundi: LUNDI, rentabilite: RENTAB });
  assert(us.drapeaux.includes("us") && us.drapeaux.includes("rentabilite"));
  assertEquals(pasRentable(cher(), RENTAB, LUNDI)?.startsWith("Pas rentable"), true);
});

Deno.test("partVentreMou : le seuil isole les 35 % les plus faibles des comptes qui postent", () => {
  const s = lireSeuils({ ventre_mou_quantile: 0.35 });
  const entrees = Array.from({ length: 20 }, (_, i) => ({ n28: 10, med28: (i + 1) * 10, med_ref: 100 }));
  entrees.push({ n28: 1, med28: 1, med_ref: 100 }); // trop peu de posts : hors population
  const part = partVentreMou(entrees, s);
  const sous = entrees.filter((e) => e.n28 >= 5 && e.med28 < part * e.med_ref).length;
  assertEquals(sous, 7);
  // Trop peu de comptes : le ratio fixe reste.
  assertEquals(partVentreMou(entrees.slice(0, 5), s), s.ventre_mou_part);
});

Deno.test("absent : kill seulement sous 4 posts depuis le lundi (Max 11/12)", () => {
  const base = {
    faits_semaine: 4, echus_semaine: 8, prevus_semaine: 8, regle_ckd: { regle: "absent", action: "ne_pas_renouveler" },
  };
  const apify = { statut: "poste" as const, verifie_at: "2026-12-11T10:00:00Z", definitive: false, posts_semaine: 4, posts_lus: 10, dernier_post: "2026-12-10" };
  const quatre = classerCompte(entree(base), apify, { lundi: "2026-12-07" });
  assert(quatre.categorie !== "regle_ckd", quatre.raison);
  const trois = classerCompte(entree({ ...base, faits_semaine: 3 }), { ...apify, posts_semaine: 3 }, { lundi: "2026-12-07" });
  assertEquals(trois.decision, "kill_pay");
});

Deno.test("paie (11/12) : postsDansSemaine sur 7 jours compte le week-end, pas le lundi suivant", () => {
  const t = (iso: string) => Date.parse(iso) / 1000;
  const temps = [t("2026-12-07T09:00:00Z"), t("2026-12-12T10:00:00Z"), t("2026-12-13T20:00:00Z"), t("2026-12-14T08:00:00Z")];
  assertEquals(postsDansSemaine(temps, "2026-12-07"), 1);
  assertEquals(postsDansSemaine(temps, "2026-12-07", 7), 3);
});
