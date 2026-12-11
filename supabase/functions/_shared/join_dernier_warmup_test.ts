import { assert } from "jsr:@std/assert@1";
import { CONSIGNE_WARMUP_JOIN, texteMessage } from "./join.ts";
import { CONSIGNE_WARMUP } from "./whatsapp_relances_utility.ts";

Deno.test("dernier rappel du warm-up : la consigne de Max mot pour mot, le lundi, jamais bot / IA / automatique", () => {
  const m = texteMessage("dernier_warmup", { prenom: "Ana", lien: "https://exemple.test", lundi: "Monday 14 December" });
  assert(m.corps.includes(CONSIGNE_WARMUP_JOIN));
  assert(CONSIGNE_WARMUP_JOIN === CONSIGNE_WARMUP.en);
  assert(m.corps.includes("Monday 14 December"));
  assert(m.corps.includes("Start warmup"));
  assert(m.bouton === "Open my dashboard");
  assert(!/\b(bot|ai|automatic|automated|automatique)\b/i.test(`${m.objet} ${m.corps}`));
});
