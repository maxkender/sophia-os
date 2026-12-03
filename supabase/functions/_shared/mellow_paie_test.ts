import { assertEquals } from "jsr:@std/assert@1";
import { corpsTache } from "./mellow_paie.ts";

Deno.test("corpsTache : 3 attributs, prix, devise, échéance à 7 jours", () => {
  const c = corpsTache(
    { id: "x", poster_id: "p", cle: "semaine:2026-11-30", montant: 30, devise: "USD", tache_uuid: null, statut: "a_creer" },
    42, 3086, new Date("2026-12-07T08:00:00Z"));
  assertEquals(c.attributes.length, 3);
  assertEquals(c.price, 30);
  assertEquals(c.workerCurrency, "USD");
  assertEquals(c.workerId, 42);
  assertEquals(c.deadline, "2026-12-14 08:00:00");
});
