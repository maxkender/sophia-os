import { assert, assertEquals } from "jsr:@std/assert@1";

import { estJour, jourEnClair, lireMetriques, lireReglageMetriques, pct, signatureMetriques, texteMetriques, veille } from "./support_metriques.ts";
import { emojiProbleme } from "./whatsapp_max.ts";

const BRUT = {
  jour: "2026-12-04", total: 76, resolues_sans_humain: 19, taux_resolution_bot: 25, bot_seul: 52, taux_bot_seul: 68.4, escaladees: 20,
  encore_ouvertes: 24, sans_reponse: 5, rouvertes: 0, reponses_bot: 112, reponses_repetees: 6, personnes_repetees: 6, captures: 9,
  captures_illisibles: 6, taux_captures_illisibles: 66.7,
};
const AVANT = { ...BRUT, jour: "2026-12-03", total: 72, taux_resolution_bot: 45.8, reponses_repetees: 26 };

Deno.test("réglage : éteint par défaut, allumé seulement avec mode on, 9 h par défaut", () => {
  assertEquals(lireReglageMetriques(null), { actif: false, heure: 9 });
  assertEquals(lireReglageMetriques({ mode: "off" }).actif, false);
  assertEquals(lireReglageMetriques({ mode: true }).actif, false);
  assertEquals(lireReglageMetriques("on").actif, false);
  assertEquals(lireReglageMetriques({ mode: "on" }), { actif: true, heure: 9 });
  assertEquals(lireReglageMetriques({ mode: "on", heure: 8 }).heure, 8);
  assertEquals(lireReglageMetriques({ mode: "on", heure: 25 }).heure, 9);
  assertEquals(lireReglageMetriques({ mode: "on", heure: "x" }).heure, 9);
});

Deno.test("jours : veille (fin de mois, d'année, bissextile), validité, signature", () => {
  assertEquals(veille("2026-12-05"), "2026-12-04");
  assertEquals(veille("2026-12-01"), "2026-11-30");
  assertEquals(veille("2027-01-01"), "2026-12-31");
  assertEquals(veille("2028-03-01"), "2028-02-29");
  assert(estJour("2026-12-04"));
  assert(!estJour("2026-02-30"));
  assert(!estJour("04/12/2026"));
  assert(!estJour(null));
  assertEquals(signatureMetriques("2026-12-04"), "metriques:2026-12-04");
  assertEquals(jourEnClair("2026-12-04"), "vendredi 4 décembre");
  assertEquals(jourEnClair("2026-11-30"), "lundi 30 novembre");
});

Deno.test("lecture : la sortie de support_metriques_jour, prudemment", () => {
  const m = lireMetriques(BRUT)!;
  assertEquals(m.total, 76);
  assertEquals(m.taux_bot_seul, 68.4);
  assertEquals(lireMetriques(null), null);
  assertEquals(lireMetriques([BRUT]), null);
  assertEquals(lireMetriques({ ...BRUT, jour: "hier" }), null);
  assertEquals(lireMetriques({ ...BRUT, total: -1 }), null);
  assertEquals(lireMetriques({ ...BRUT, total: "abc" }), null);
  // Un jour sans demande : les taux sont null.
  const vide = lireMetriques({ jour: "2026-12-06", total: 0, taux_resolution_bot: null })!;
  assertEquals(vide.total, 0);
  assertEquals(vide.taux_resolution_bot, null);
  assertEquals(vide.captures, 0);
});

Deno.test("texte : chiffres, comparaison à la veille, code, longueur", () => {
  const t = texteMetriques("P12", lireMetriques(BRUT)!, lireMetriques(AVANT), "https://exemple.test/support");
  assert(t.startsWith("📊 P12 · Support du vendredi 4 décembre"));
  assert(t.includes("76 demande(s) (veille : 72)"));
  assert(t.includes("Réglées sans humain : 19 (25 %) (veille 45,8 %, −20,8 pts)"));
  assert(t.includes("Bot seul (sans escalade ni équipe) : 52 (68,4 %)"));
  assert(t.includes("Escaladées : 20 · encore ouvertes : 24 · sans réponse : 5"));
  assert(t.includes("Réponses répétées : 6 sur 112 (6 personne(s)) (veille : 26)"));
  assert(t.includes("Captures illisibles : 6 sur 9 (66,7 %)"));
  assert(t.includes("https://exemple.test/support"));
  assert(t.length < 3900);
  // Sans veille ni lien : pas de comparaison.
  const s = texteMetriques("P13", lireMetriques(BRUT)!);
  assert(!s.includes("veille"));
  assert(!s.includes("http"));
  // Un jour vide : pas de « NaN », des tirets.
  const v = texteMetriques("P14", lireMetriques({ jour: "2026-12-06", total: 0 })!);
  assert(v.includes("Réglées sans humain : 0 (—)"));
  assert(v.includes("Captures illisibles : 0 sur 0"));
  assert(!v.includes("NaN"));
  assertEquals(pct(12.5), "12,5 %");
  assertEquals(emojiProbleme("metriques"), "📊");
});
