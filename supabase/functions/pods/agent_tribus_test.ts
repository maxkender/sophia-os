import { assert, assertEquals } from "jsr:@std/assert@1";

import { estJetonAgentTribus, languesHorsCommandes, refusDepotAgent } from "./agent_tribus.ts";
import { sha256Hex } from "../_shared/pods.ts";

/** Faux client : `reglages` et `bleo_commandes_tribu`, filtres eq / gt seulement. */
function faux(tables: Record<string, Array<Record<string, unknown>>>) {
  return {
    from(table: string) {
      const filtres: Array<(l: Record<string, unknown>) => boolean> = [];
      const q = {
        select: () => q,
        eq: (c: string, v: unknown) => (filtres.push((l) => l[c] === v), q),
        gt: (c: string, v: string) => (filtres.push((l) => String(l[c]) > v), q),
        maybeSingle: () => Promise.resolve({ data: lignes()[0] ?? null, error: null }),
        then: (ok: (r: unknown) => unknown) => Promise.resolve({ data: lignes(), error: null }).then(ok),
      };
      const lignes = () => (tables[table] ?? []).filter((l) => filtres.every((f) => f(l)));
      return q;
    },
    // deno-lint-ignore no-explicit-any
  } as any;
}

const DEMAIN = new Date(Date.now() + 86_400_000).toISOString();
const HIER = new Date(Date.now() - 86_400_000).toISOString();

Deno.test("agent des tribus : son jeton n'ouvre rien sans empreinte posée, et seulement le sien", async () => {
  assertEquals(await estJetonAgentTribus(faux({}), "secret"), false);
  const empreinte = await sha256Hex("secret");
  const base = faux({ reglages: [{ cle: "agent_tribus", valeur: { jeton_hash: empreinte } }] });
  assertEquals(await estJetonAgentTribus(base, "secret"), true);
  assertEquals(await estJetonAgentTribus(base, "autre"), false);
  assertEquals(await estJetonAgentTribus(base, ""), false);
});

Deno.test("agent des tribus : les langues hors commandes, casse ignorée", () => {
  assertEquals(languesHorsCommandes(["it", "DE", "pt-BR"], ["de", "pt-br"]), ["it"]);
  assertEquals(languesHorsCommandes([], ["de"]), []);
});

Deno.test("agent des tribus : il ne livre que les langues commandées, en complément d'un post validé", async () => {
  const base = faux({
    bleo_commandes_tribu: [
      { pod: "remakes_pagine", contenu_id: "c1", langue: "it", statut: "a_faire", echeance: DEMAIN },
      { pod: "remakes_pagine", contenu_id: "c1", langue: "de", statut: "livree", echeance: DEMAIN },
      { pod: "remakes_pagine", contenu_id: "c1", langue: "pl", statut: "a_faire", echeance: HIER },
      { pod: "remakes_victoire", contenu_id: "c1", langue: "es", statut: "a_faire", echeance: DEMAIN },
    ],
  });
  const valide = { statut: "validee", contenu_id: "c1" };
  assertEquals(await refusDepotAgent(base, "remakes_pagine", valide, ["it"]), null);
  // Une langue déjà livrée, une commande échue, la commande d'un autre podz : refusées.
  for (const lg of ["de", "pl", "es"]) {
    const refus = await refusDepotAgent(base, "remakes_pagine", valide, ["it", lg]);
    assert(refus?.includes(lg), `${lg} acceptée`);
  }
  // Jamais un nouveau post, ni un post en attente de validation.
  assert(await refusDepotAgent(base, "remakes_pagine", null, ["it"]));
  assert(await refusDepotAgent(base, "remakes_pagine", { statut: "a_valider", contenu_id: "c1" }, ["it"]));
  assert(await refusDepotAgent(base, "remakes_pagine", valide, []));
});
