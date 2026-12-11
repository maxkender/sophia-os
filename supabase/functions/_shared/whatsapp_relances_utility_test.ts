import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  ANCIEN_DE, choisirVersionEnvoi, CONSIGNE_WARMUP, LANGUES_UTILITY, modeleUtility, NOMS_UTILITY, versionsUtility,
} from "./whatsapp_relances_utility.ts";
import { corpsRempli, LIMITE_CORPS_META, VIDEO_GUIDE_COURT } from "./whatsapp_bienvenue_courte.ts";
import { DASHBOARD_V2, problemesModele, problemesTraduction } from "./whatsapp_modeles_v2.ts";
import { cleModeleLangue, LANGUES_MODELES } from "./whatsapp_traductions.ts";
import { lundiTexte } from "./whatsapp_relances.ts";

Deno.test("utility : les 12 langues des modèles, l'anglais en premier", () => {
  assertEquals(LANGUES_UTILITY[0], "en");
  assertEquals([...LANGUES_UTILITY].slice(1).sort(), [...LANGUES_MODELES].sort());
});

Deno.test("utility : la consigne du warm-up est mot pour mot celle de Max", () => {
  assertEquals(
    CONSIGNE_WARMUP.en,
    "Follow 5 accounts once, then use TikTok for a few minutes a day (watch, like). Don't post anything before Monday.",
  );
  for (const l of LANGUES_UTILITY) {
    for (const nom of ["warmup_start_u", "warmup_reminder_u", "warmup_start_u2", "warmup_reminder_u2"] as const) {
      assert(modeleUtility(nom, l).corps.endsWith(CONSIGNE_WARMUP[l]), `${nom} ${l}`);
    }
  }
});

Deno.test("utility : les règles de Meta et les nôtres, dans chaque langue", () => {
  for (const nom of NOMS_UTILITY) {
    const en = modeleUtility(nom, "en");
    assertEquals(en.nom, nom);
    assertEquals(problemesModele(en), [], nom);
    for (const l of LANGUES_UTILITY) {
      const m = modeleUtility(nom, l);
      assertEquals(problemesTraduction(en, m), [], `${nom} ${l}`);
      assertEquals(m.boutons.map((b) => b.url), [DASHBOARD_V2], `${nom} ${l}`);
      // Strictement transactionnel : ni promesse ni argent ni emoji.
      assert(!/[€$]|earn|money|💰|🎉|🔥/i.test(m.corps), `${nom} ${l}`);
      const rempli = corpsRempli(m.corps, ["Αναστασία-Παναγιώτα", lundiTexte("2026-09-28"), VIDEO_GUIDE_COURT]);
      assert(!/\{\{\d+\}\}/.test(rempli), `${nom} ${l}`);
      assert(rempli.length <= LIMITE_CORPS_META / 2, `${nom} ${l} : ${rempli.length}`);
    }
  }
});

Deno.test("utility : les variables tirées de celles de l'ancien modèle", () => {
  assertEquals(versionsUtility("warmup_start", ["Ana", "Monday 14 December", "fitness", "Sunday 13 December at midnight (Paris time)"]), [
    { nom: "warmup_start_u2", variables: ["Ana", "Monday 14 December"] },
    { nom: "warmup_start_u", variables: ["Ana", "Monday 14 December"] },
    { nom: "warmup_reminder_u2", variables: ["Ana"] },
    { nom: "warmup_reminder_u", variables: ["Ana"] },
  ]);
  assertEquals(versionsUtility("warmup_reminder", ["Ana", DASHBOARD_V2]), [
    { nom: "warmup_reminder_u2", variables: ["Ana"] },
    { nom: "warmup_reminder_u", variables: ["Ana"] },
  ]);
  assertEquals(versionsUtility("start_posting_today", ["Ana", "https://drive.google.com/x"]), [
    { nom: "start_posting_today_u2", variables: ["Ana", VIDEO_GUIDE_COURT] },
    { nom: "start_posting_today_u", variables: ["Ana", VIDEO_GUIDE_COURT] },
  ]);
  assertEquals(versionsUtility("account_ready", ["Ana", DASHBOARD_V2]), []);
  assertEquals(versionsUtility("warmup_start", ["Ana", ""]), [
    { nom: "warmup_reminder_u2", variables: ["Ana"] },
    { nom: "warmup_reminder_u", variables: ["Ana"] },
  ]);
  assertEquals(versionsUtility("warmup_start", ["", "x"]), []);
  for (const nom of NOMS_UTILITY) assert(ANCIEN_DE[nom] && nom.startsWith(ANCIEN_DE[nom]));
});

Deno.test("utility : warmup_start passe par warmup_reminder_u quand warmup_start_u n'est pas UTILITY", () => {
  const m = { nom: "warmup_start", variables: ["Ana", "Monday 14 December", "fitness", "Sunday"] };
  const app = new Set([cleModeleLangue("warmup_reminder_u", "ro"), cleModeleLangue("warmup_start", "ro")]);
  assertEquals(choisirVersionEnvoi(m, "ro", app), { nom: "warmup_reminder_u", langue: "ro", variables: ["Ana"] });
});

Deno.test("utility : _u dans la langue du posteur, sinon l'ancien dans sa langue, sinon _u en anglais, sinon l'ancien", () => {
  const m = { nom: "warmup_start", variables: ["Ana", "Monday 14 December", "fitness", "Sunday"] };
  const app = (...cles: [string, string][]) => new Set(cles.map(([n, l]) => cleModeleLangue(n, l)));
  assertEquals(choisirVersionEnvoi(m, "de", app(["warmup_start_u", "de"], ["warmup_start", "de"])), {
    nom: "warmup_start_u", langue: "de", variables: ["Ana", "Monday 14 December"],
  });
  assertEquals(choisirVersionEnvoi(m, "de", app(["warmup_start_u", "en"], ["warmup_start", "de"]))?.nom, "warmup_start");
  assertEquals(choisirVersionEnvoi(m, "de", app(["warmup_start_u", "en"], ["warmup_start", "de"]))?.langue, "de");
  assertEquals(choisirVersionEnvoi(m, "de", app(["warmup_start_u", "en"]))?.nom, "warmup_start_u");
  assertEquals(choisirVersionEnvoi(m, "de", app(["warmup_start_u", "en"]))?.langue, "en");
  assertEquals(choisirVersionEnvoi(m, "en", app(["warmup_start", "en"])), { nom: "warmup_start", langue: "en", variables: m.variables });
  assertEquals(choisirVersionEnvoi({ nom: "account_ready", variables: ["Ana", "x"] }, "de", app()), null);
});

Deno.test("utility : la _u2 avant la _u, la _u tant que la _u2 n'est pas approuvée, sinon l'ancien", () => {
  const m = { nom: "warmup_start", variables: ["Ana", "Monday 14 December", "fitness", "Sunday"] };
  const app = (...cles: [string, string][]) => new Set(cles.map(([n, l]) => cleModeleLangue(n, l)));
  assertEquals(choisirVersionEnvoi(m, "fr", app(["warmup_start_u2", "fr"], ["warmup_start_u", "fr"]))?.nom, "warmup_start_u2");
  assertEquals(choisirVersionEnvoi(m, "fr", app(["warmup_reminder_u2", "fr"], ["warmup_start", "fr"])), {
    nom: "warmup_reminder_u2", langue: "fr", variables: ["Ana"],
  });
  assertEquals(choisirVersionEnvoi(m, "es", app(["warmup_start_u", "es"]))?.nom, "warmup_start_u");
  assertEquals(choisirVersionEnvoi(m, "fr", app(["warmup_start", "fr"])), { nom: "warmup_start", langue: "fr", variables: m.variables });
  const s = { nom: "start_posting_today", variables: ["Ana", "https://drive.google.com/x"] };
  assertEquals(choisirVersionEnvoi(s, "it", app(["start_posting_today_u2", "it"], ["start_posting_today_u", "it"]))?.nom, "start_posting_today_u2");
  assertEquals(choisirVersionEnvoi(s, "it", app(["start_posting_today_u", "en"]))?.nom, "start_posting_today_u");
});

Deno.test("utility : les _u2 n'emploient pas les mots des _u classées MARKETING (update, reminder, posting)", () => {
  for (const nom of ["warmup_start_u2", "warmup_reminder_u2", "start_posting_today_u2"] as const) {
    const corps = modeleUtility(nom, "en").corps;
    assert(!/update|reminder|start posting|posts of the day/i.test(corps), nom);
    assert(/account/i.test(corps), nom);
  }
});
