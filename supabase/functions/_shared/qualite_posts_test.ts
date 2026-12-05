import { assert, assertEquals } from "jsr:@std/assert@1";

import {
  construireEtats,
  decider,
  type EtatPosteur,
  jugerQualite,
  lireReglageQualite,
  parserVerification,
  promptVerification,
  RAISON_AUTRE_POPUP,
  RAISON_DEJA_SERIE,
  RAISON_PAS_FRAIS,
  RAISON_SEMAINE,
  RAISON_UN_PAR_PASSAGE,
  RAISON_UN_SEUL_CAS,
  SAUTE_NB_SLIDES,
  serieMusique,
  slidesATexte,
  statutMusique,
  textePopup,
  TEXTES_POPUP,
} from "./qualite_posts.ts";

const MAINTENANT = new Date("2026-12-04T10:00:00Z");
const ilYa = (jours: number) => new Date(MAINTENANT.getTime() - jours * 86_400_000).toISOString();

function etat(partiel: Partial<EtatPosteur> = {}): EtatPosteur {
  return { poster_id: "p1", cas: [], musique: { serie: 0, debut: null, dernier_passage: null }, annonces: [], ...partiel };
}

// ---------------------------------------------------------------------------
// Réglage
// ---------------------------------------------------------------------------

Deno.test("réglage : éteint par défaut, et sur toute valeur inconnue", () => {
  assertEquals(lireReglageQualite(null).mode, "off");
  assertEquals(lireReglageQualite({}).mode, "off");
  assertEquals(lireReglageQualite({ mode: "oui" }).mode, "off");
  assertEquals(lireReglageQualite({ mode: "observer" }).mode, "observer");
  const r = lireReglageQualite({ mode: "on", musique: false });
  assertEquals(r.mode, "on");
  assertEquals(r.types, { texte_absent: true, incoherent: true, musique: false });
});

// ---------------------------------------------------------------------------
// Texte incrusté : jamais vérifié
// ---------------------------------------------------------------------------

Deno.test("texte incrusté : un contenu livré (podz, slides finies) n'a aucune slide à vérifier", () => {
  const slides = [
    { position: 1, texte_overlay: "hook", media_id: "m1" },
    { position: 2, texte_overlay: "corps", media_id: "m2" },
  ];
  assertEquals(slidesATexte(slides, true), []);
});

Deno.test("texte incrusté : une slide à image livrée ou sans texte n'est pas vérifiée", () => {
  const slides = [
    { position: 1, texte_overlay: "hook" },
    { position: 2, texte_overlay: "déjà sur l'image", media_id: "m2" },
    { position: 3, texte_overlay: "   " },
    { position: 4, texte_overlay: null },
    { position: 5, texte_overlay: "Sophia", position_sophia: true },
  ];
  assertEquals(slidesATexte(slides, false).map((s) => s.position), [1, 5]);
});

Deno.test("toutes les slides à texte sont vérifiées, pas seulement 3", () => {
  const slides = Array.from({ length: 8 }, (_, i) => ({ position: 8 - i, texte_overlay: `texte ${8 - i}` }));
  assertEquals(slidesATexte(slides, false).map((s) => s.position), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert(promptVerification(slidesATexte(slides, false)).includes("slide 8 : « texte 8 »"));
});

// ---------------------------------------------------------------------------
// Lecture de Gemini et jugement
// ---------------------------------------------------------------------------

Deno.test("parserVerification : JSON noyé, positions non demandées ignorées, sens inconnu = incertain", () => {
  const v = parserVerification(
    'Voici : ```json\n{"slides":[{"position":2,"texte_present":false,"sens":"incertain"},{"position":9,"texte_present":true,"sens":"ok"},{"position":1,"texte_present":"true","sens":"bof"}]}\n```',
    [1, 2],
  );
  assertEquals(v, [
    { position: 1, textePresent: true, sens: "incertain" },
    { position: 2, textePresent: false, sens: "incertain" },
  ]);
  assertEquals(parserVerification("pas de json", [1]), null);
});

Deno.test("jugerQualite : une slide sans texte fait un cas texte_absent", () => {
  const j = jugerQualite([
    { position: 1, textePresent: true, sens: "ok" },
    { position: 2, textePresent: false, sens: "incertain" },
  ], 4, 4);
  assertEquals(j.cas, ["texte_absent"]);
  assertEquals(j.sans_texte, [2]);
});

Deno.test("jugerQualite : une seule slide « different » sur plusieurs ne fait pas un post incohérent", () => {
  const j = jugerQualite([
    { position: 1, textePresent: true, sens: "different" },
    { position: 2, textePresent: true, sens: "ok" },
    { position: 3, textePresent: true, sens: "ok" },
  ], 3, 3);
  assertEquals(j.cas, []);
  const k = jugerQualite([
    { position: 1, textePresent: true, sens: "different" },
    { position: 2, textePresent: true, sens: "different" },
    { position: 3, textePresent: true, sens: "ok" },
  ], 3, 3);
  assertEquals(k.cas, ["incoherent"]);
});

Deno.test("jugerQualite : slides décalées (nombre différent) → rien jugé", () => {
  const j = jugerQualite([{ position: 1, textePresent: false, sens: "incertain" }], 5, 1);
  assertEquals(j.cas, []);
  assertEquals(j.saute, SAUTE_NB_SLIDES);
});

// ---------------------------------------------------------------------------
// Règle des 2 cas, plafond hebdomadaire, posts qui marchent
// ---------------------------------------------------------------------------

Deno.test("2 cas : un seul cas ne déclenche rien", () => {
  const { envoyer, sauter } = decider([etat({ cas: [{ type: "texte_absent", passage_id: "a", publie_at: ilYa(1), vues: 100 }] })], MAINTENANT);
  assertEquals(envoyer, []);
  assertEquals(sauter[0].raison, RAISON_UN_SEUL_CAS);
});

Deno.test("2 cas : deux cas confirmés du même défaut → un pop-up, clé du dernier cas", () => {
  const { envoyer } = decider([etat({
    cas: [
      { type: "texte_absent", passage_id: "a", publie_at: ilYa(2), vues: 100 },
      { type: "texte_absent", passage_id: "b", publie_at: ilYa(1), vues: 100 },
    ],
  })], MAINTENANT);
  assertEquals(envoyer.length, 1);
  assertEquals(envoyer[0].cle, "qualite_texte_absent:b");
  assertEquals(envoyer[0].passages, ["b", "a"]);
});

Deno.test("2 cas : deux défauts DIFFÉRENTS ne font pas 2 cas", () => {
  const { envoyer } = decider([etat({
    cas: [
      { type: "texte_absent", passage_id: "a", publie_at: ilYa(2), vues: 100 },
      { type: "incoherent", passage_id: "b", publie_at: ilYa(1), vues: 100 },
    ],
  })], MAINTENANT);
  assertEquals(envoyer, []);
});

Deno.test("2 cas : le même post compté deux fois ne fait qu'un cas", () => {
  const { envoyer } = decider([etat({
    cas: [
      { type: "incoherent", passage_id: "a", publie_at: ilYa(1), vues: 100 },
      { type: "incoherent", passage_id: "a", publie_at: ilYa(1), vues: 100 },
    ],
  })], MAINTENANT);
  assertEquals(envoyer, []);
});

Deno.test("post qui marche (≥ 5000 vues) : ne compte pas comme cas", () => {
  const { envoyer } = decider([etat({
    cas: [
      { type: "texte_absent", passage_id: "a", publie_at: ilYa(2), vues: 100 },
      { type: "texte_absent", passage_id: "b", publie_at: ilYa(1), vues: 12000 },
    ],
  })], MAINTENANT);
  assertEquals(envoyer, []);
});

Deno.test("plafond hebdomadaire : pas de 2e pop-up du même type avant 7 jours", () => {
  const cas = [
    { type: "texte_absent" as const, passage_id: "c", publie_at: ilYa(1.5), vues: 10 },
    { type: "texte_absent" as const, passage_id: "d", publie_at: ilYa(0.5), vues: 10 },
  ];
  const r = decider([etat({ cas, annonces: [{ cle: "qualite_texte_absent:b", cree_at: ilYa(4) }] })], MAINTENANT);
  assertEquals(r.envoyer, []);
  assertEquals(r.sauter[0].raison, RAISON_SEMAINE);
  // Après 7 jours, et avec 2 cas NOUVEAUX (postérieurs au pop-up), il repart.
  const s = decider([etat({ cas, annonces: [{ cle: "qualite_texte_absent:b", cree_at: ilYa(8) }] })], MAINTENANT);
  assertEquals(s.envoyer.length, 1);
});

Deno.test("plafond hebdomadaire : les cas d'avant le dernier pop-up ne comptent plus", () => {
  const r = decider([etat({
    cas: [
      { type: "incoherent", passage_id: "a", publie_at: ilYa(10), vues: 10 },
      { type: "incoherent", passage_id: "b", publie_at: ilYa(1), vues: 10 },
    ],
    annonces: [{ cle: "qualite_incoherent:x", cree_at: ilYa(9) }],
  })], MAINTENANT);
  assertEquals(r.envoyer, []);
  assertEquals(r.sauter[0].raison, RAISON_UN_SEUL_CAS);
});

Deno.test("le dernier cas doit être frais", () => {
  const r = decider([etat({
    cas: [
      { type: "incoherent", passage_id: "a", publie_at: ilYa(6), vues: 10 },
      { type: "incoherent", passage_id: "b", publie_at: ilYa(5), vues: 10 },
    ],
  })], MAINTENANT);
  assertEquals(r.envoyer, []);
  assertEquals(r.sauter[0].raison, RAISON_PAS_FRAIS);
});

Deno.test("pas de pop-up qualité dans les 48 h d'un autre pop-up de contrôle, et un seul par passage", () => {
  const cas = [
    { type: "texte_absent" as const, passage_id: "a", publie_at: ilYa(2), vues: 10 },
    { type: "texte_absent" as const, passage_id: "b", publie_at: ilYa(1), vues: 10 },
    { type: "incoherent" as const, passage_id: "c", publie_at: ilYa(2), vues: 10 },
    { type: "incoherent" as const, passage_id: "d", publie_at: ilYa(1), vues: 10 },
  ];
  const r = decider([etat({ cas, annonces: [{ cle: "alerte_video:zz", cree_at: ilYa(1) }] })], MAINTENANT);
  assertEquals(r.envoyer, []);
  assert(r.sauter.every((s) => s.raison === RAISON_AUTRE_POPUP));
  const s = decider([etat({ cas })], MAINTENANT);
  assertEquals(s.envoyer.map((d) => d.type), ["texte_absent"]);
  assertEquals(s.sauter.map((x) => x.raison), [RAISON_UN_PAR_PASSAGE]);
});

Deno.test("un type coupé dans le réglage ne part jamais", () => {
  const cas = [
    { type: "texte_absent" as const, passage_id: "a", publie_at: ilYa(2), vues: 10 },
    { type: "texte_absent" as const, passage_id: "b", publie_at: ilYa(1), vues: 10 },
  ];
  assertEquals(decider([etat({ cas })], MAINTENANT, { texte_absent: false, incoherent: true, musique: true }).envoyer, []);
});

// ---------------------------------------------------------------------------
// Son : règle du pays
// ---------------------------------------------------------------------------

Deno.test("son : même son = ok ; son différent compté seulement s'il est connu disponible dans le pays", () => {
  assertEquals(statutMusique("123", "123", null), "ok");
  assertEquals(statutMusique("123", "456", true), "rate");
  assertEquals(statutMusique("123", "456", false), "inconnu"); // indisponible dans le pays
  assertEquals(statutMusique("123", "456", null), "inconnu"); // disponibilité inconnue
  assertEquals(statutMusique(null, "456", true), "inconnu");
  assertEquals(statutMusique("123", "456", true, 8000), "inconnu"); // post qui marche
});

Deno.test("son : série de ratés, un inconnu ne casse pas la série, un ok l'arrête", () => {
  const s = serieMusique([
    { statut: "rate", publie_at: ilYa(1) },
    { statut: "inconnu", publie_at: ilYa(2) },
    { statut: "rate", publie_at: ilYa(3) },
    { statut: "rate", publie_at: ilYa(4) },
    { statut: "ok", publie_at: ilYa(5) },
    { statut: "rate", publie_at: ilYa(6) },
  ]);
  assertEquals(s.serie, 3);
  assertEquals(s.debut, ilYa(4));
});

Deno.test("son : 3 ratés connus → un rappel ; des sons indisponibles dans le pays → rien", () => {
  const m = (id: string, jours: number, dispo: boolean | null) => ({
    poster_id: "p1", passage_id: id, publie_at: ilYa(jours), attendu: "111", publie: "999", vues: 50, dispo,
  });
  const ok = construireEtats({ musique: [m("a", 3, true), m("b", 2, true), m("c", 1, true)] });
  assertEquals(ok.series[0].serie, 3);
  assertEquals(ok.series[0].a_signaler, false);
  const r = decider(ok.etats, MAINTENANT);
  assertEquals(r.envoyer.map((d) => d.cle), ["qualite_musique:c"]);

  const pays = construireEtats({ musique: [m("a", 3, false), m("b", 2, null), m("c", 1, true)] });
  assertEquals(pays.series[0].serie, 1);
  assertEquals(decider(pays.etats, MAINTENANT).envoyer, []);
});

Deno.test("son : un seul rappel par série, et 5 ratés de suite → signalé pour le vendredi", () => {
  const m = (id: string, jours: number) => ({
    poster_id: "p1", passage_id: id, publie_at: ilYa(jours), attendu: "111", publie: "999", vues: 50, dispo: true,
  });
  const { etats, series } = construireEtats({
    musique: [m("a", 9, ), m("b", 8), m("c", 7), m("d", 2), m("e", 1)],
    annonces: [{ poster_id: "p1", cle: "qualite_musique:c", cree_at: ilYa(6.5) }],
  });
  assertEquals(series[0].serie, 5);
  assertEquals(series[0].a_signaler, true);
  assertEquals(series[0].passages, ["e", "d", "c", "b", "a"]);
  const r = decider(etats, MAINTENANT);
  assertEquals(r.envoyer, []);
  assertEquals(r.sauter[0].raison, RAISON_DEJA_SERIE);
});

// ---------------------------------------------------------------------------
// Textes
// ---------------------------------------------------------------------------

Deno.test("textes des pop-ups : anglais, prénom, jamais de bot / IA / automatisation", () => {
  assert(textePopup("musique", "Ana Maria").startsWith("Hi Ana,\n\n"));
  assert(textePopup("texte_absent", null).startsWith("Hi there,"));
  for (const t of Object.values(TEXTES_POPUP)) {
    assert(!/\b(bot|ai|a\.i\.|automat\w*|robot|algorithm|gemini)\b/i.test(t), t);
  }
});
