import { assertEquals, assertStringIncludes } from "jsr:@std/assert@1";

import { lienJoin, premiersEvenements, rendreEmail } from "./parrainage_email.ts";

Deno.test("le lien des emails de parrainage va directement sur Join, avec le code du parrain", () => {
  assertEquals(lienJoin("ionela993"), "https://join.vikstudios.com/?ref=IONELA993");
  assertEquals(lienJoin(" A&B 1 "), "https://join.vikstudios.com/?ref=A%26B%201");
  const e = rendreEmail({
    etape: 0, langue: "it", prenom: "Giulia", referrer: "Sara", tarif: 14, lien: lienJoin("SARA123"),
    lienDesinscription: "https://x/stop",
  });
  assertStringIncludes(e.html, "https://join.vikstudios.com/?ref=SARA123");
  assertStringIncludes(e.texte, "https://join.vikstudios.com/?ref=SARA123");
  assertEquals(e.html.includes("vik-studios-creators.com"), false);
});

Deno.test("ouvertures et clics Brevo : le premier de chaque message et de chaque type", () => {
  const r = premiersEvenements([
    { messageId: "<a>", event: "opened", date: "2026-11-20T10:00:00+01:00" },
    { messageId: "<a>", event: "opened", date: "2026-11-19T10:00:00+01:00" },
    { messageId: "<a>", event: "clicks", date: "2026-11-21T10:00:00+01:00" },
    { messageId: "<b>", event: "delivered", date: "2026-11-21T10:00:00+01:00" },
    { messageId: "<c>", event: "clicks", date: "pas une date" },
    { event: "opened", date: "2026-11-21T10:00:00+01:00" },
  ]);
  assertEquals(r.sort((x, y) => x.type.localeCompare(y.type)), [
    { messageId: "<a>", type: "clique", at: "2026-11-21T09:00:00.000Z" },
    { messageId: "<a>", type: "ouvert", at: "2026-11-19T09:00:00.000Z" },
  ]);
});
