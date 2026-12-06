import { assertEquals } from "jsr:@std/assert@1";
import { capturesValides, nettoyerReponses, nomPaie, phraseBonusMax, texteCourt } from "./questionnaire.ts";
import { dictionnaireAnglais, montantDollars } from "./questionnaire_questions.ts";

Deno.test("questionnaire : réponses nettoyées (clés simples, textes, listes)", () => {
  const r = nettoyerReponses({ genre: "Woman", warmup_actions: ["Like", "", 3, "Follow"], "bad key": "x", vide: "  ", obj: { a: 1 } });
  assertEquals(r, { genre: "Woman", warmup_actions: ["Like", "Follow"] });
  assertEquals(nettoyerReponses(["x"]), {});
  assertEquals(texteCourt("  Ana   T. ", 120), "Ana T.");
  assertEquals(texteCourt(42, 10), null);
});

Deno.test("questionnaire : captures seulement sous le dossier du jeton, 3 au plus, questions connues", () => {
  const p = "top-posters/abc-123-xyz-000000000000/";
  const c = capturesValides({
    capture_temps: [`${p}capture_temps-1.png`, `${p}capture_temps-2.png`, `${p}x.png`, `${p}y.png`],
    capture_audience: ["autre/dossier/a.png", `${p}../b.png`],
    inconnue: [`${p}z.png`],
  }, p);
  assertEquals(c, { capture_temps: [`${p}capture_temps-1.png`, `${p}capture_temps-2.png`, `${p}x.png`] });
});

Deno.test("questionnaire 05/12 : le montant du bonus affiché (celui du pop-up, 5 $ par défaut)", () => {
  assertEquals(montantDollars(3), "$3");
  assertEquals(montantDollars("3"), "$3");
  assertEquals(montantDollars(2.5), "$2.50");
  assertEquals(montantDollars(null), "$5");
  assertEquals(montantDollars(0), "$5");
  assertEquals(montantDollars("NaN"), "$5");
  const d = dictionnaireAnglais();
  assertEquals(d["ui.popup_titre"], "Would you like to answer a short questionnaire? You'll get {montant} when you finish it.");
  // Aucun montant écrit en dur dans les textes à traduire : toujours la variable.
  assertEquals(Object.values(d).filter((t) => /\$\s?\d/.test(t)), []);
  assertEquals(/\bbot\b|\bai\b|automat/i.test(JSON.stringify(d)), false);
});

Deno.test("questionnaire 05/12 : message à Max, vrai montant et vraie plateforme (Mellow, Ruul, Upwork)", () => {
  assertEquals(nomPaie("mellow"), "Mellow");
  assertEquals(nomPaie("ruul"), "Ruul");
  assertEquals(nomPaie(null), "Upwork");
  assertEquals(phraseBonusMax({ ok: true, lundi: "2026-12-07", montant: 3, canal: "mellow" }, "p1", "mellow"),
    "Bonus 3 $ ajouté à sa paie du lundi 07/12 (Mellow).");
  assertEquals(phraseBonusMax({ ok: true, lundi: "2026-11-23", montant: 5 }, "p1", "ruul"), "Bonus 5 $ ajouté à sa paie du lundi 23/11 (Ruul).");
  assertEquals(phraseBonusMax({ ok: false, raison: "plafond de 90 $ atteint" }, "p1", "upwork"), "Pas de bonus (plafond de 90 $ atteint).");
  assertEquals(phraseBonusMax({ ok: false }, null, null), "Réponse non reliée à un posteur : pas de bonus.");
});
