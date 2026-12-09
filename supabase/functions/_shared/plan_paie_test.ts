import { assertEquals } from "jsr:@std/assert@1";

import { ciblePlan, echeancePassee, jalonPaye, ORDRE_GROUPES } from "./plan_paie.ts";
import type { JalonUpwork } from "./paiement.ts";

const j = (id: string, nom: string, etat: string, depot: number | null = 14, paye: number | null = null) =>
  ({ id, nom, etat, depot, paye, sequence: 1 }) as unknown as JalonUpwork;

Deno.test("plan : par numéro de jalon, jamais par son nom", () => {
  const js = [j("1", "Week 47", "Active"), j("2", "Week 46", "Active")];
  const r = ciblePlan({ groupe: "liberer", jalon_id: "2" }, js);
  assertEquals(r.ok && r.jalon.id, "2");
  assertEquals(ciblePlan({ groupe: "liberer", jalon_id: "9" }, js).ok, false);
});

Deno.test("plan : jamais un jalon payé ni non financé ; bloqué : rien", () => {
  const paye = ciblePlan({ groupe: "liberer", jalon_id: "1" }, [j("1", "Week 47", "Paid", 14, 14)]);
  assertEquals(!paye.ok && paye.etat, "deja_paye");
  const nf = ciblePlan({ groupe: "liberer_fermer", jalon_id: "1" }, [j("1", "Week 46", "NotFunded")]);
  assertEquals(!nf.ok && nf.etat, "pas_finance");
  const b = ciblePlan({ groupe: "bloque", jalon_id: "1" }, [j("1", "Week 47", "Active", 28)]);
  assertEquals(!b.ok && b.etat, "bloque");
});

Deno.test("plan Grok : le seul jalon financé ; aucun ou deux : rien ne part", () => {
  const un = ciblePlan({ groupe: "grok", jalon_id: null }, [j("1", "Week 46", "Paid", 14, 14), j("2", "Week 47", "Active", 10)]);
  assertEquals(un.ok && un.jalon.id, "2");
  const aucun = ciblePlan({ groupe: "grok", jalon_id: null }, [j("1", "Week 46", "Paid", 14, 14)]);
  assertEquals(!aucun.ok && aucun.etat, "pas_finance");
  const deux = ciblePlan({ groupe: "grok", jalon_id: null }, [j("1", "Week 47", "Active"), j("2", "Week 48", "Active")]);
  assertEquals(!deux.ok && deux.etat, "a_voir");
});

Deno.test("plan : relecture et ordre (libérer avant fermer/killer)", () => {
  assertEquals(jalonPaye([j("1", "W", "Paid", 14, 14)], "1"), true);
  assertEquals(jalonPaye([j("1", "W", "Active")], "1"), false);
  assertEquals(ORDRE_GROUPES.indexOf("grok") < ORDRE_GROUPES.indexOf("kill"), true);
});

Deno.test("echeancePassee : libéré seulement le lendemain de l'échéance", () => {
  const j = { id: "1", echeance: "2026-12-09T00:00:00.000Z" };
  assertEquals(echeancePassee(j, new Date("2026-12-09T20:00:00Z")).ok, false);
  assertEquals(echeancePassee(j, new Date("2026-12-10T00:30:00Z")).ok, true);
  assertEquals(echeancePassee({ id: "2", echeance: null }, new Date("2026-12-10T00:00:00Z")).ok, false);
  assertEquals(echeancePassee({ id: "3", echeance: "pas une date" }, new Date("2026-12-10T00:00:00Z")).ok, false);
});

Deno.test("09/12 : un « Days » sans échéance se libère le lendemain de la fin lue dans son nom", () => {
  const j = { id: "4", echeance: null, nom: "Days 04–13/12" };
  assertEquals(echeancePassee(j, new Date("2026-12-13T20:00:00Z")).ok, false);
  assertEquals(echeancePassee(j, new Date("2026-12-14T00:30:00Z")).ok, true);
  assertEquals(echeancePassee({ id: "5", echeance: null, nom: "Monthly 3" }, new Date("2026-12-14T00:30:00Z")).ok, false);
});
