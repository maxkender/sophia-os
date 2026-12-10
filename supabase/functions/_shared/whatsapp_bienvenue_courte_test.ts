import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  corpsRempli, LANGUES_BIENVENUE_COURTE, LIMITE_CORPS_META, modeleBienvenueCourte, NOM_BIENVENUE_COURTE, nomBienvenue, VIDEO_GUIDE_COURT,
} from "./whatsapp_bienvenue_courte.ts";
import { DASHBOARD_V2, problemesModele, problemesTraduction, SLACK_STABLE } from "./whatsapp_modeles_v2.ts";
import { LANGUES_MODELES } from "./whatsapp_traductions.ts";
import { echeanceTexte, lundiTexte, VIDEO_GUIDE_WA } from "./whatsapp_relances.ts";

/** Les variables les plus longues qu'on envoie : prénom long, le mois le plus long, un @ de 30 caractères. */
const PIRE = [
  "Αναστασία-Παναγιώτα",
  lundiTexte("2026-09-28"),
  echeanceTexte("2026-09-28"),
  "apostolos.symperifora.123456789",
  VIDEO_GUIDE_COURT,
];

Deno.test("bienvenue courte : les 12 langues des modèles, en premier", () => {
  assertEquals(LANGUES_BIENVENUE_COURTE[0], "en");
  assertEquals([...LANGUES_BIENVENUE_COURTE].slice(1).sort(), [...LANGUES_MODELES].sort());
});

Deno.test("bienvenue courte : les règles de Meta et les nôtres, dans chaque langue", () => {
  const en = modeleBienvenueCourte("en");
  assertEquals(en.nom, NOM_BIENVENUE_COURTE);
  assertEquals(problemesModele(en), []);
  for (const l of LANGUES_BIENVENUE_COURTE) {
    const m = modeleBienvenueCourte(l);
    assertEquals(problemesTraduction(en, m), [], l);
    assertEquals(m.boutons.map((b) => b.url), [DASHBOARD_V2, SLACK_STABLE], l);
    // Le paragraphe de paie est retiré (il disait Ruul à tous, la paie passe par Mellow hors États-Unis).
    assert(!/ruul|mellow/i.test(m.corps), l);
  }
});

Deno.test("bienvenue courte : le texte rempli reste loin de la limite de 1 024 caractères (erreur 132005)", () => {
  for (const l of LANGUES_BIENVENUE_COURTE) {
    const rempli = corpsRempli(modeleBienvenueCourte(l).corps, PIRE);
    assert(!/\{\{\d+\}\}/.test(rempli), l);
    assert(rempli.length <= LIMITE_CORPS_META - 100, `${l} : ${rempli.length} caractères remplis`);
  }
});

Deno.test("bienvenue courte : le lien de la vidéo est plus court que celui de Drive", () => {
  assertEquals(VIDEO_GUIDE_COURT, "https://sophia-marketing-orga.vercel.app/guide-video");
  assert(VIDEO_GUIDE_COURT.length + 25 < VIDEO_GUIDE_WA.length);
});

Deno.test("bienvenue courte : envoyée dès qu'elle est APPROVED, sinon welcome_start, sinon rien", () => {
  assertEquals(nomBienvenue(), NOM_BIENVENUE_COURTE);
  assertEquals(nomBienvenue(new Set([NOM_BIENVENUE_COURTE, "welcome_start"])), NOM_BIENVENUE_COURTE);
  assertEquals(nomBienvenue(new Set(["welcome_start"])), "welcome_start");
  assertEquals(nomBienvenue(new Set(["account_ready"])), null);
});

Deno.test("corpsRempli : chaque {{n}} par sa variable", () => {
  assertEquals(corpsRempli("Hi {{1}}, @{{2}} {{3}}", ["Ana", "ana.study"]), "Hi Ana, @ana.study {{3}}");
});
