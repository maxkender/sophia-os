import { assertEquals } from "jsr:@std/assert@1";
import { corpsTache, deviseSolde, type LigneTache, payerLignes, SOURCE_DEJA_PAYEE, sourceDejaPayee } from "./mellow_paie.ts";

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

// ---- 03/12 : la source relue juste avant de payer (jamais deux paiements) ----

type Rangee = Record<string, unknown>;
/** Un faux client Supabase en mémoire : select / eq / in, maybeSingle, et update(...).eq("id") noté. */
function fauxClient(tables: Record<string, Rangee[]>) {
  const maj: { table: string; valeurs: Rangee; id: unknown }[] = [];
  const from = (table: string) => {
    const filtres: ((r: Rangee) => boolean)[] = [];
    const rangees = () => (tables[table] ?? []).filter((r) => filtres.every((f) => f(r)));
    const q = {
      select: () => q,
      eq: (c: string, v: unknown) => {
        filtres.push((r) => r[c] === v);
        return q;
      },
      in: (c: string, v: unknown[]) => {
        filtres.push((r) => v.includes(r[c]));
        return q;
      },
      is: () => q,
      maybeSingle: () => Promise.resolve({ data: rangees()[0] ?? null, error: null }),
      then: (ok: (x: { data: Rangee[]; error: null }) => unknown) => Promise.resolve({ data: rangees(), error: null }).then(ok),
      update: (valeurs: Rangee) => ({
        eq: (_c: string, id: unknown) => {
          maj.push({ table, valeurs, id });
          return Promise.resolve({ error: null });
        },
      }),
    };
    return q;
  };
  return { client: { from }, maj };
}

const coffreVide = { lire: () => Promise.resolve(null), ecrire: () => Promise.resolve() };

const ligne = (x: Partial<LigneTache> = {}): LigneTache => ({
  id: "t1", poster_id: "p1", cle: "semaine:2026-11-23:p1", montant: 20, devise: "USD", tache_uuid: null, statut: "a_creer",
  semaine: "2026-11-23", source: "semaine", bonus_ids: null, ruul_paiement_id: null, ...x,
});

Deno.test("sourceDejaPayee : rien de payé ailleurs → null", async () => {
  const { client } = fauxClient({ paie_semaines: [{ poster_id: "p1", semaine: "2026-11-23", paye_at: null }] });
  assertEquals(await sourceDejaPayee(client, ligne()), null);
});

Deno.test("sourceDejaPayee : bonus, Ruul, Upwork, autre ligne Mellow", async () => {
  const { client } = fauxClient({
    bonus: [{ id: "b1", statut: "paye", paye_at: "x" }, { id: "b2", statut: "a_payer", paye_at: null }],
    ruul_paiements: [{ id: "r1", poster_id: "p2", semaine: "2026-11-09", statut: "paye", paye_at: "x" }],
    paie_semaines: [{ poster_id: "p3", semaine: "2026-11-23", paye_at: "x" }],
    mellow_taches: [{ id: "autre", poster_id: "p4", semaine: "2026-11-23", source: "reste_ruul", statut: "payee" }],
  });
  assertEquals(await sourceDejaPayee(client, ligne({ source: "bonus", bonus_ids: ["b1"] })), "bonus déjà payé");
  assertEquals(await sourceDejaPayee(client, ligne({ source: "bonus", bonus_ids: ["b2"] })), null);
  assertEquals(
    await sourceDejaPayee(client, ligne({ source: "reste_ruul", ruul_paiement_id: "r1", poster_id: "p2", semaine: "2026-11-09" })),
    "déjà payé via Ruul",
  );
  assertEquals(await sourceDejaPayee(client, ligne({ poster_id: "p2", semaine: "2026-11-09" })), "semaine déjà payée via Ruul");
  assertEquals(await sourceDejaPayee(client, ligne({ poster_id: "p3" })), "semaine déjà payée sur Upwork");
  assertEquals(await sourceDejaPayee(client, ligne({ poster_id: "p4" })), "semaine déjà payée via Mellow");
  // La ligne elle-même ne compte pas.
  assertEquals(await sourceDejaPayee(client, ligne({ id: "autre", poster_id: "p4" })), null);
});

Deno.test("payerLignes : source payée ailleurs → annulée et sautée, sans appel à Mellow", async () => {
  const { client, maj } = fauxClient({
    mellow_posteurs: [{ poster_id: "p1", freelancer_id: 9, freelancer_uuid: "u" }],
    paie_semaines: [{ poster_id: "p1", semaine: "2026-11-23", paye_at: "x" }],
  });
  // Aperçu : signalée, rien n'est écrit.
  const apercu = await payerLignes(client, coffreVide, [ligne()], { serviceId: 1, executer: false });
  assertEquals(apercu.details[0]?.etat, "source_deja_payee");
  assertEquals(apercu.total, 0);
  assertEquals(maj.length, 0);
  // Paiement : annulée avant toute création chez Mellow (avec un coffre vide, un appel réel échouerait en erreur).
  const res = await payerLignes(client, coffreVide, [ligne()], { serviceId: 1, executer: true });
  assertEquals([res.payees, res.erreurs, res.details[0]?.etat], [0, 0, "source_deja_payee"]);
  assertEquals(maj, [{ table: "mellow_taches", valeurs: { statut: "annulee", erreur: SOURCE_DEJA_PAYEE }, id: "t1" }]);
});

Deno.test("deviseSolde : la devise de la réponse, EUR par défaut", () => {
  assertEquals(deviseSolde({ balanceAmount: 10, currency: "eur" }, null), "EUR");
  assertEquals(deviseSolde({ balanceAmount: 10 }, { id: 1, currency: { code: "EUR" } }), "EUR");
  assertEquals(deviseSolde({ balanceAmount: 10, currencyCode: "USD" }, null), "USD");
  assertEquals(deviseSolde({ balanceAmount: 10 }, { id: 1 }), "EUR");
  assertEquals(deviseSolde(null, null), "EUR");
});
