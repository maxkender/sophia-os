import { assertEquals } from "jsr:@std/assert@1";
import {
  bonusPayableAuto, controleSolde, corpsTache, dateMellow, filtrerAuto, texteMellow, deviseSolde, deviseSoldeLue, type LigneTache, lectureTache, lirePosteurs, payerLignes,
  type PosteurMellow, rapprocher, SOURCE_DEJA_PAYEE, sourceDejaPayee, trierLignes,
} from "./mellow_paie.ts";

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

Deno.test("corpsTache : que des signes acceptés par Mellow (08/12, HTTP 422 sur « — »)", () => {
  const permis = /^[\p{L}\p{N}\s\-,.:;()_"№%#@^«»]*$/u;
  const c = corpsTache(
    { id: "x", poster_id: "p", cle: "semaine:2026-11-30:104b31f3-25d7-4b9b", montant: 10, devise: "USD", tache_uuid: null, statut: "a_creer" },
    42, 3086, new Date("2026-12-07T08:00:00Z"));
  assertEquals(c.title, "Vik Studios - semaine:2026-11-30:104b31f3-25d7-4b9b");
  for (const v of [c.title, c.description, ...c.attributes.map((a) => a.value)]) assertEquals(permis.test(v), true, v);
  const b = corpsTache(
    { id: "y", poster_id: "p", cle: "bonus:1", montant: 5, devise: "USD", tache_uuid: null, statut: "a_creer", libelle: "Week 30/11 – 06/12 ($14) & bonus!" },
    42, 3086);
  assertEquals(permis.test(b.title), true, b.title);
  assertEquals(texteMellow("Week 30/11 – 06/12 ($14) & bonus!"), "Week 30-11 - 06-12 (14) reward");
});

Deno.test("corpsTache : jamais le mot « bonus », refusé par Mellow (08/12, HTTP 422 sur les parrainages)", () => {
  const c = corpsTache(
    { id: "z", poster_id: "p", cle: "bonus:236efd11-3cab-4151-ab24-773123d4b014", montant: 3, devise: "USD", tache_uuid: null, statut: "a_creer" },
    42, 3086, new Date("2026-12-08T18:00:00Z"));
  for (const v of [c.title, c.description, ...c.attributes.map((a) => a.value)]) assertEquals(/bonus/i.test(v), false, v);
  assertEquals(c.title, "Vik Studios - reward:236efd11-3cab-4151-ab24-773123d4b014");
  assertEquals(texteMellow("Referral BONUSES"), "Referral reward");
});

// ---- 03/12 : la source relue juste avant de payer (jamais deux paiements) ----

type Rangee = Record<string, unknown>;
/** Un faux client Supabase en mémoire : select / eq / in, maybeSingle, et update(...).eq("id") noté. */
function fauxClient(tables: Record<string, Rangee[]>) {
  const maj: { table: string; valeurs: Rangee; id: unknown; si?: string }[] = [];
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
          const entree: { table: string; valeurs: Rangee; id: unknown; si?: string } = { table, valeurs, id };
          maj.push(entree);
          const fait = Promise.resolve({ error: null });
          return {
            then: fait.then.bind(fait),
            is: (c: string) => {
              entree.si = `${c} is null`;
              return fait;
            },
          };
        },
      }),
    };
    return q;
  };
  return { client: { from }, maj };
}

const coffreVide = { lire: () => Promise.resolve(null), ecrire: () => Promise.resolve() };

/** Un posteur prêt chez Mellow (inscrit, profil complet, moyen de paiement, sans blocage). */
const pret = (poster_id: string, x: Partial<PosteurMellow> = {}): PosteurMellow & Rangee => ({
  poster_id, freelancer_id: 9, freelancer_uuid: `u-${poster_id}`, inscrit: true, profil_complet: true, moyen_paiement: true,
  blocages: null, pret: true, pret_at: "2026-12-01T00:00:00Z", ...x,
});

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
    ruul_paiements: [{ id: "r1", poster_id: "p2", semaine: "2026-11-09", statut: "paye", paye_at: "x", montant: 10 }],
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

Deno.test("sourceDejaPayee : une ligne Ruul « bonus seul » ne paie pas la semaine (08/12)", async () => {
  // Cas réel : bonus manuel de 6,50 $ rangé dans une ligne Ruul de la semaine (part semaine 0 $), repris et payé sur Mellow.
  const { client } = fauxClient({
    ruul_paiements: [{ id: "rb", poster_id: "p5", semaine: "2026-11-30", statut: "paye", paye_at: "x", montant: 0 }],
    mellow_taches: [{ id: "reste", poster_id: "p5", semaine: "2026-11-30", source: "reste_ruul", statut: "payee", ruul_paiement_id: "rb" }],
  });
  assertEquals(await sourceDejaPayee(client, ligne({ poster_id: "p5", semaine: "2026-11-30" })), null);
});

Deno.test("payerLignes : source payée ailleurs → annulée et sautée, sans appel à Mellow", async () => {
  const { client, maj } = fauxClient({
    mellow_posteurs: [pret("p1")],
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

// ---- 04/12 : seuls les posteurs prêts sont payés ; le solde sur ces lignes-là, même devise ----

Deno.test("deviseSoldeLue : null quand Mellow ne renvoie pas de devise", () => {
  assertEquals(deviseSoldeLue({ balanceAmount: 10 }, { id: 1 }), null);
  assertEquals(deviseSoldeLue({ balanceAmount: 10, currency: "usd" }, null), "USD");
});

Deno.test("trierLignes : pas sur Mellow, pas inscrit, moyen → en attente (09/12 : plus le profil) ; prêts d'abord, bloqués ensuite", () => {
  const posteurs = new Map<string, PosteurMellow>([
    ["a", pret("a", { freelancer_uuid: null })],
    ["b", pret("b", { inscrit: false, profil_complet: false, moyen_paiement: false, pret: false })],
    ["c", pret("c", { moyen_paiement: false, pret: false })],
    ["d", pret("d", { blocages: [{ type: "nda" }], pret: false })],
    ["e", pret("e")],
  ]);
  const ls = ["a", "b", "c", "d", "e", "z"].map((p) => ligne({ id: p, poster_id: p, cle: `k:${p}` }));
  const { pretes, attente } = trierLignes(ls, posteurs);
  assertEquals(pretes.map((p) => [p.ligne.poster_id, p.bloque]), [["e", false], ["d", true]]);
  assertEquals(attente.map((x) => [x.ligne.poster_id, x.manque]), [
    ["a", ["pas_sur_mellow"]],
    ["b", ["pas_inscrit", "moyen_paiement"]],
    ["c", ["moyen_paiement"]],
    ["z", ["pas_sur_mellow"]],
  ]);
});

Deno.test("payerLignes : les lignes des posteurs pas prêts ne sont ni créées ni touchées (aperçu et paiement)", async () => {
  const { client, maj } = fauxClient({
    mellow_posteurs: [pret("p1"), pret("p2", { inscrit: false, pret: false }), pret("p3", { freelancer_id: null, freelancer_uuid: null })],
    paie_semaines: [],
  });
  const ls = [ligne({ id: "t1", poster_id: "p1" }), ligne({ id: "t2", poster_id: "p2", montant: 30 }), ligne({ id: "t3", poster_id: "p3", montant: 15 })];
  const apercu = await payerLignes(client, coffreVide, ls, { serviceId: 1, executer: false });
  assertEquals([apercu.total, apercu.pas_prets, apercu.montant_pas_prets], [20, 2, 45]);
  assertEquals(apercu.details.map((d) => d.etat), ["pas_pret", "pas_sur_mellow", "apercu"]);
  assertEquals(maj.length, 0);
  // Paiement des seuls pas prêts : aucun appel à Mellow (le coffre vide le ferait échouer), rien d'écrit.
  const res = await payerLignes(client, coffreVide, ls.slice(1), { serviceId: 1, executer: true });
  assertEquals([res.payees, res.erreurs, res.pas_prets], [0, 0, 2]);
  assertEquals(maj.length, 0);
});

Deno.test("payerLignes : une ligne que le solde ne couvre plus reste en attente, sans rien créer", async () => {
  const { client, maj } = fauxClient({ mellow_posteurs: [pret("p1")], paie_semaines: [] });
  const res = await payerLignes(client, coffreVide, [ligne()], { serviceId: 1, executer: true, budget: 10 });
  assertEquals([res.payees, res.en_attente, res.erreurs, res.details[0]?.etat], [0, 1, 0, "solde_insuffisant"]);
  assertEquals(maj.length, 0);
});

Deno.test("controleSolde : seules les lignes données comptent, même devise", () => {
  const lignes = [{ montant: 20, devise: "USD" }, { montant: 30.5, devise: "USD" }];
  // Devise renvoyée = devise des lignes.
  const a = controleSolde({ solde: { balanceAmount: 60, currency: "USD" }, lignes });
  assertEquals(a.ok && [a.total, a.budget, a.taux, a.source_devise], [50.5, 60, 1, "api"]);
  assertEquals(controleSolde({ solde: { balanceAmount: 50, currency: "USD" }, lignes }).ok, false);
  // Solde en EUR : 1 € compté 1 $ par défaut (prudent), ou le taux du réglage.
  const b = controleSolde({ solde: { balanceAmount: 51, currency: "EUR" }, lignes });
  assertEquals(b.ok && [b.devise_solde, b.taux, b.budget], ["EUR", 1, 51]);
  assertEquals(controleSolde({ solde: { balanceAmount: 45, currency: "EUR" }, lignes }).ok, false);
  const c = controleSolde({ solde: { balanceAmount: 45 }, societe: { currency: { code: "EUR" } }, reglage: { taux_usd_par_eur: 1.15 }, lignes });
  assertEquals(c.ok && [c.taux, c.budget], [1.15, 51.75]);
  // Taux hors bornes : ignoré (1).
  assertEquals(controleSolde({ solde: { balanceAmount: 45, currency: "EUR" }, reglage: { taux_usd_par_eur: 40 }, lignes }).ok, false);
  // Devise non renvoyée : celle du réglage, sinon au pair.
  const d = controleSolde({ solde: { balanceAmount: 51 }, lignes });
  assertEquals(d.ok && [d.source_devise, d.devise_solde, d.taux], ["inconnue", null, 1]);
  const e = controleSolde({ solde: { balanceAmount: 51 }, reglage: { devise_solde: "eur" }, lignes });
  assertEquals(e.ok && [e.source_devise, e.devise_solde], ["reglage", "EUR"]);
  // Autre devise, plusieurs devises, solde illisible : refus.
  const f = controleSolde({ solde: { balanceAmount: 1e6, currency: "GBP" }, lignes });
  assertEquals(f.ok, false);
  assertEquals(!f.ok && /GBP/.test(f.error), true);
  assertEquals(controleSolde({ solde: { balanceAmount: 1e6 }, lignes: [...lignes, { montant: 1, devise: "EUR" }] }).ok, false);
  assertEquals(controleSolde({ solde: {}, lignes }).ok, false);
  // Rien à payer : passe.
  assertEquals(controleSolde({ solde: { balanceAmount: 0 }, lignes: [] }).ok, true);
});

/**
 * Mellow simulé (fetch) : renouvellement du jeton, création de tâche, lecture d'une tâche déjà créée (08/12 : ouverte
 * par défaut), contrôle des blocages, quick-pay.
 */
function fauxMellow(blocages: unknown[], tache: unknown = { state: 2, datePaid: null, dateAccepted: null }, statutLecture = 200) {
  const appels: string[] = [];
  const avant = globalThis.fetch;
  globalThis.fetch = ((url: string | URL, init?: RequestInit) => {
    const chemin = String(url).replace(/^https:\/\/my\.mellow\.io\/api/, "");
    const methode = init?.method ?? "GET";
    appels.push(`${methode} ${chemin.split("?")[0]}`);
    let corps: unknown = {};
    if (chemin.startsWith("/token/refresh")) corps = { token: "jeton", refreshToken: "r2" };
    else if (chemin === "/customer/tasks") corps = { uuid: "tache-1" };
    else if (chemin.startsWith("/customer/freelancers/check-task-requirements")) corps = blocages;
    else if (methode === "GET" && chemin.startsWith("/customer/tasks/")) {
      return Promise.resolve(new Response(JSON.stringify(statutLecture === 200 ? tache : { message: "erreur" }), { status: statutLecture }));
    }
    return Promise.resolve(new Response(JSON.stringify(corps), { status: 200 }));
  }) as typeof fetch;
  return { appels, retablir: () => (globalThis.fetch = avant) };
}
const coffrePlein = { lire: () => Promise.resolve("r1"), ecrire: () => Promise.resolve() };

Deno.test("payerLignes : payé → blocages effacés même si pret_at est déjà posé (prêt une fois puis bloqué)", async () => {
  const mellow = fauxMellow([]);
  try {
    const { client, maj } = fauxClient({
      mellow_posteurs: [pret("p1", { blocages: [{ type: "contract" }], pret: false, pret_at: "2026-11-20T00:00:00Z" })],
      paie_semaines: [],
    });
    const res = await payerLignes(client, coffrePlein, [ligne()], { serviceId: 1, executer: true, budget: 100 });
    assertEquals([res.payees, res.erreurs, res.total], [1, 0, 20]);
    assertEquals(mellow.appels.filter((a) => a.startsWith("POST /customer/tasks") || a.includes("check-task")), [
      "POST /customer/tasks", "GET /customer/freelancers/check-task-requirements", "POST /customer/tasks/quick-pay",
    ]);
    const posteurs = maj.filter((m) => m.table === "mellow_posteurs");
    // Effacés sans condition sur pret_at ; pret_at n'est posé que s'il est vide.
    const sansCondition = posteurs.filter((m) => !m.si);
    assertEquals(sansCondition.length >= 1, true);
    assertEquals(sansCondition.every((m) => m.valeurs.blocages === null && m.valeurs.pret === true), true);
    assertEquals(posteurs.filter((m) => m.si).map((m) => [Object.keys(m.valeurs), m.si]), [[["pret_at"], "pret_at is null"]]);
    assertEquals(maj.some((m) => m.table === "mellow_taches" && m.valeurs.statut === "payee"), true);
  } finally {
    mellow.retablir();
  }
});

Deno.test("payerLignes : blocages toujours là chez Mellow → pas payé, ligne en attente", async () => {
  const mellow = fauxMellow([{ type: "nda" }]);
  try {
    const { client, maj } = fauxClient({ mellow_posteurs: [pret("p1", { blocages: [{ type: "nda" }], pret: false })], paie_semaines: [] });
    const res = await payerLignes(client, coffrePlein, [ligne({ tache_uuid: "tache-0", statut: "creee" })], { serviceId: 1, executer: true, budget: 100 });
    assertEquals([res.payees, res.en_attente, res.details[0]?.etat], [0, 1, "bloque"]);
    assertEquals(mellow.appels.includes("POST /customer/tasks/quick-pay"), false);
    assertEquals(maj.some((m) => m.table === "mellow_taches" && m.valeurs.statut === "payee"), false);
  } finally {
    mellow.retablir();
  }
});

Deno.test("payerLignes : quick-pay déjà demandé → jamais redemandé (08/12, pas de doublon)", async () => {
  const mellow = fauxMellow([]);
  try {
    const { client, maj } = fauxClient({ mellow_posteurs: [pret("p1")], paie_semaines: [] });
    const res = await payerLignes(client, coffrePlein,
      [ligne({ tache_uuid: "tache-0", statut: "creee", quick_pay_at: "2026-12-08T13:20:00Z" })], { serviceId: 1, executer: true, budget: 100 });
    assertEquals([res.payees, res.en_attente, res.details[0]?.etat], [0, 1, "a_verifier_chez_mellow"]);
    assertEquals(mellow.appels.includes("POST /customer/tasks/quick-pay"), false);
    assertEquals(maj.some((m) => m.table === "mellow_taches" && m.valeurs.statut === "payee"), false);
  } finally {
    mellow.retablir();
  }
});

Deno.test("payerLignes : quick_pay_at posé avant le quick-pay ; temps écoulé → lignes restantes, rien d'appelé", async () => {
  const mellow = fauxMellow([]);
  try {
    const { client, maj } = fauxClient({ mellow_posteurs: [pret("p1")], paie_semaines: [] });
    const res = await payerLignes(client, coffrePlein, [ligne()], { serviceId: 1, executer: true, budget: 100 });
    const ordre = maj.filter((m) => m.table === "mellow_taches").map((m) => Object.keys(m.valeurs).sort().join(","));
    const iQp = ordre.indexOf("quick_pay_at");
    assertEquals(iQp >= 0 && iQp < ordre.findIndex((o) => o.includes("statut") && o.includes("payee_at")), true);
    assertEquals(res.vues, [ligne().cle]);
    mellow.appels.length = 0;
    const r2 = await payerLignes(client, coffrePlein, [ligne()], { serviceId: 1, executer: true, budget: 100, limiteMs: -1 });
    assertEquals([r2.restantes, r2.vues.length, mellow.appels.length], [1, 0, 0]);
  } finally {
    mellow.retablir();
  }
});

// ---- 05/12 : deux profils de la même personne payés sur un seul compte Mellow (mellow_paie_regroupee) ----

Deno.test("lirePosteurs : un 2e profil regroupé lit le compte Mellow du profil qui le paie", async () => {
  const { client } = fauxClient({
    mellow_paie_regroupee: [{ poster_id: "p2", payeur_id: "p1" }],
    mellow_posteurs: [pret("p1", { freelancer_id: 11 }), pret("p2", { freelancer_id: 22, inscrit: false, pret: false }), pret("p3", { freelancer_id: 33 })],
  });
  const m = await lirePosteurs(client, ["p1", "p2", "p3", "p2"]);
  assertEquals([m.get("p1")?.freelancer_id, m.get("p2")?.freelancer_id, m.get("p3")?.freelancer_id], [11, 11, 33]);
  // Le compte lu pour p2 est celui de p1 (c'est lui qu'on met à jour).
  assertEquals(m.get("p2")?.poster_id, "p1");
  // Payeur sans compte Mellow : le 2e profil n'a pas de compte (jamais celui du 2e profil à la place).
  const { client: c2 } = fauxClient({ mellow_paie_regroupee: [{ poster_id: "p2", payeur_id: "p9" }], mellow_posteurs: [pret("p2")] });
  assertEquals((await lirePosteurs(c2, ["p2"])).has("p2"), false);
});

Deno.test("payerLignes : 2e profil regroupé → une tâche à son nom, payée au freelance du payeur", async () => {
  const mellow = fauxMellow([]);
  const corps: Record<string, unknown>[] = [];
  const avant = globalThis.fetch;
  globalThis.fetch = ((url: string | URL, init?: RequestInit) => {
    if (String(url).endsWith("/customer/tasks") && init?.method === "POST") corps.push(JSON.parse(String(init.body)));
    return avant(url, init);
  }) as typeof fetch;
  try {
    const { client, maj } = fauxClient({
      mellow_paie_regroupee: [{ poster_id: "p2", payeur_id: "p1" }],
      mellow_posteurs: [pret("p1", { freelancer_id: 11 }), pret("p2", { freelancer_id: 22, inscrit: false, pret: false })],
      paie_semaines: [],
    });
    const l2 = ligne({ id: "t2", poster_id: "p2", cle: "semaine:2026-11-30:p2", semaine: "2026-11-30" });
    const apercu = await payerLignes(client, coffrePlein, [l2], { serviceId: 1, executer: false });
    assertEquals([apercu.details[0]?.etat, apercu.details[0]?.compte_mellow_de, apercu.total], ["apercu", "p1", 20]);
    const res = await payerLignes(client, coffrePlein, [l2], { serviceId: 1, executer: true, budget: 100 });
    assertEquals([res.payees, res.erreurs], [1, 0]);
    assertEquals(corps.map((c) => c.workerId), [11]);
    // La ligne payée reste celle du 2e profil ; le suivi Mellow mis à jour est celui du payeur.
    assertEquals(maj.filter((m) => m.table === "mellow_taches" && m.valeurs.statut === "payee").map((m) => m.id), ["t2"]);
    assertEquals([...new Set(maj.filter((m) => m.table === "mellow_posteurs").map((m) => m.id))], ["p1"]);
  } finally {
    globalThis.fetch = avant;
    mellow.retablir();
  }
});

// ---- 08/12 : le statut d'une tâche déjà créée est relu chez Mellow avant tout paiement (jamais deux fois) ----

Deno.test("lectureTache / dateMellow : payée, ouverte, à vérifier ; heure UTC de Mellow", () => {
  assertEquals(lectureTache({ state: 5, datePaid: "2026-12-08 13:23:02", dateAccepted: "2026-12-08 13:23:02" }), "payee");
  assertEquals(lectureTache({ state: 1 }), "ouverte");
  assertEquals(lectureTache({ state: 3, datePaid: null, dateAccepted: null }), "ouverte");
  // Acceptée sans date de paiement, état inconnu, réponse vide : rien ne part.
  assertEquals(lectureTache({ state: 4, dateAccepted: "2026-12-08 13:23:02" }), "a_verifier");
  assertEquals(lectureTache({ state: 9 }), "a_verifier");
  assertEquals(lectureTache({}), "a_verifier");
  assertEquals(lectureTache(null), "a_verifier");
  assertEquals(dateMellow("2026-12-08 13:23:02"), "2026-12-08T13:23:02.000Z");
  assertEquals(dateMellow("2026-12-08T13:23:02+01:00"), "2026-12-08T12:23:02.000Z");
  assertEquals([dateMellow(null), dateMellow("n'importe quoi")], [null, null]);
});

Deno.test("payerLignes : tâche déjà payée chez Mellow → écrite payée, ni contrôle ni quick-pay", async () => {
  const mellow = fauxMellow([], { state: 5, datePaid: "2026-12-08 13:23:02", dateAccepted: "2026-12-08 13:23:02" });
  try {
    const { client, maj } = fauxClient({ mellow_posteurs: [pret("p1")], paie_semaines: [] });
    const res = await payerLignes(client, coffrePlein, [ligne({ tache_uuid: "tache-0", statut: "creee" })], { serviceId: 1, executer: true, budget: 100 });
    assertEquals([res.payees, res.deja_payees, res.total, res.details[0]?.etat], [0, 1, 0, "deja_payee_chez_mellow"]);
    assertEquals(mellow.appels.filter((a) => !a.startsWith("POST /token")), ["GET /customer/tasks/tache-0"]);
    const t = maj.filter((m) => m.table === "mellow_taches");
    assertEquals(t.map((m) => [m.valeurs.statut, m.valeurs.payee_at]), [["payee", "2026-12-08T13:23:02.000Z"]]);
  } finally {
    mellow.retablir();
  }
});

Deno.test("payerLignes : quick-pay déjà demandé et Mellow l'a payée → écrite payée (plus à vérifier)", async () => {
  const mellow = fauxMellow([], { state: 5, datePaid: "2026-12-08 13:23:02" });
  try {
    const { client } = fauxClient({ mellow_posteurs: [pret("p1")], paie_semaines: [] });
    const res = await payerLignes(client, coffrePlein,
      [ligne({ tache_uuid: "tache-0", statut: "creee", quick_pay_at: "2026-12-08T13:20:00Z" })], { serviceId: 1, executer: true, budget: 100 });
    assertEquals([res.deja_payees, res.en_attente], [1, 0]);
    assertEquals(mellow.appels.includes("POST /customer/tasks/quick-pay"), false);
  } finally {
    mellow.retablir();
  }
});

Deno.test("payerLignes : tâche acceptée sans paiement (état inconnu) → rien ne part, à vérifier", async () => {
  const mellow = fauxMellow([], { state: 4, dateAccepted: "2026-12-08 13:23:02", datePaid: null });
  try {
    const { client, maj } = fauxClient({ mellow_posteurs: [pret("p1")], paie_semaines: [] });
    const res = await payerLignes(client, coffrePlein, [ligne({ tache_uuid: "tache-0", statut: "creee" })], { serviceId: 1, executer: true, budget: 100 });
    assertEquals([res.payees, res.en_attente, res.details[0]?.etat, res.details[0]?.state], [0, 1, "a_verifier_chez_mellow", 4]);
    assertEquals(mellow.appels.some((a) => a.includes("quick-pay") || a.includes("check-task")), false);
    assertEquals(maj.filter((m) => m.table === "mellow_taches").length, 0);
  } finally {
    mellow.retablir();
  }
});

Deno.test("payerLignes : statut illisible chez Mellow → erreur, rien ne part", async () => {
  const mellow = fauxMellow([], null, 500);
  try {
    const { client, maj } = fauxClient({ mellow_posteurs: [pret("p1")], paie_semaines: [] });
    const res = await payerLignes(client, coffrePlein, [ligne({ tache_uuid: "tache-0", statut: "creee" })], { serviceId: 1, executer: true, budget: 100 });
    assertEquals([res.payees, res.erreurs], [0, 1]);
    assertEquals(mellow.appels.some((a) => a.includes("quick-pay")), false);
    // quick_pay_at n'est jamais touché ; seule l'erreur est notée.
    assertEquals(maj.filter((m) => m.table === "mellow_taches").map((m) => Object.keys(m.valeurs)), [["erreur"]]);
  } finally {
    mellow.retablir();
  }
});

Deno.test("payerLignes : tâche déjà créée et ouverte chez Mellow → payée (lecture, contrôle, quick-pay)", async () => {
  const mellow = fauxMellow([], { state: 3, datePaid: null, dateAccepted: null });
  try {
    const { client } = fauxClient({ mellow_posteurs: [pret("p1")], paie_semaines: [] });
    const res = await payerLignes(client, coffrePlein, [ligne({ tache_uuid: "tache-0", statut: "creee" })], { serviceId: 1, executer: true, budget: 100 });
    assertEquals([res.payees, res.deja_payees, res.total], [1, 0, 20]);
    assertEquals(mellow.appels.filter((a) => !a.startsWith("POST /token")), [
      "GET /customer/tasks/tache-0", "GET /customer/freelancers/check-task-requirements", "POST /customer/tasks/quick-pay",
    ]);
  } finally {
    mellow.retablir();
  }
});

Deno.test("payerLignes : aperçu → aucune lecture chez Mellow", async () => {
  const mellow = fauxMellow([]);
  try {
    const { client } = fauxClient({ mellow_posteurs: [pret("p1")], paie_semaines: [] });
    await payerLignes(client, coffrePlein, [ligne({ tache_uuid: "tache-0", statut: "creee" })], { serviceId: 1, executer: false });
    assertEquals(mellow.appels.length, 0);
  } finally {
    mellow.retablir();
  }
});

Deno.test("rapprocher : payées des deux côtés, inconnues, absentes ; bloquants", () => {
  const taches = [
    { uuid: "a", state: 5, datePaid: "2026-12-08 13:23:02", priceInWorkerCurrency: 10 },
    { uuid: "b", state: 2 },
    { uuid: "c", state: 5, datePaid: "2026-12-08 13:24:00", priceInWorkerCurrency: 7 },
    { uuid: "x", state: 5, datePaid: "2026-12-08 13:25:00", priceInWorkerCurrency: 9 },
    { uuid: "d", state: 4, dateAccepted: "2026-12-08 13:26:00" },
  ];
  const nos = [
    { id: "1", cle: "k1", statut: "payee", tache_uuid: "a", montant: 10 },
    { id: "2", cle: "k2", statut: "creee", tache_uuid: "b", montant: 5 },
    { id: "3", cle: "k3", statut: "creee", tache_uuid: "c", montant: 7 },
    { id: "4", cle: "k4", statut: "creee", tache_uuid: "z", montant: 3 },
    { id: "5", cle: "k5", statut: "creee", tache_uuid: "d", montant: 4 },
  ];
  const r = rapprocher(taches, nos);
  assertEquals(r.mellow, { total: 5, payees: 3, ouvertes: 1, a_verifier: 1, montant_paye: 26 });
  assertEquals(r.nous, { avec_tache: 5, payees: 1, montant_paye: 10 });
  assertEquals(r.payees_chez_mellow_pas_chez_nous.map((x) => x.cle), ["k3"]);
  assertEquals(r.inconnues_chez_nous.map((x) => [x.tache_uuid, x.payee]), [["x", true]]);
  assertEquals(r.absentes_chez_mellow.map((x) => x.cle), ["k4"]);
  assertEquals(r.a_verifier.map((x) => x.cle), ["k5"]);
  assertEquals(r.bloquants, 1);
  // Payée chez nous, pas chez Mellow : bloquant aussi.
  assertEquals(rapprocher([{ uuid: "a", state: 2 }], [nos[0]]).bloquants, 1);
  assertEquals(rapprocher([{ uuid: "a", state: 5, datePaid: "x" }], [nos[0]]).bloquants, 0);
});

Deno.test("filtrerAuto : seules les lignes lancées par Max ; un bonus pas validé attend le clic", () => {
  const lignes = [
    { cle: "semaine:a", bonus_ids: null },
    { cle: "semaine:b", bonus_ids: null },
    { cle: "bonus:1", bonus_ids: ["1"] },
    { cle: "bonus:2", bonus_ids: ["2"] },
    { cle: "bonus:3", bonus_ids: ["3", "4"] },
  ];
  const lancees = new Set(["semaine:a", "bonus:1", "bonus:2", "bonus:3"]);
  assertEquals(filtrerAuto(lignes, lancees, new Set(["1", "3"])).map((l) => l.cle), ["semaine:a", "bonus:1"]);
  assertEquals(filtrerAuto(lignes, new Set(), new Set(["1", "2", "3", "4"])), []);
});

Deno.test("bonusPayableAuto : un bonus lancé par Max part même « a_valider » (plus de Valider depuis le 07/12), jamais payé ni retiré", () => {
  assertEquals(bonusPayableAuto({ statut: "a_valider", paye_at: null }), true);
  assertEquals(bonusPayableAuto({ statut: "a_payer", paye_at: null }), true);
  assertEquals(bonusPayableAuto({ statut: "paye", paye_at: "2026-12-08T10:00:00Z" }), false);
  assertEquals(bonusPayableAuto({ statut: "a_payer", paye_at: "2026-12-08T10:00:00Z" }), false);
  assertEquals(bonusPayableAuto({ statut: "retire", paye_at: null }), false);
  assertEquals(bonusPayableAuto({ statut: null, paye_at: null }), false);
});

Deno.test("09/12 : profil fiscal absent chez nous mais inscrit avec un moyen de paiement : la ligne part (Mellow décide)", () => {
  const posteurs = new Map<string, PosteurMellow>([["s", pret("s", { profil_complet: false, pret: false })]]);
  const { pretes, attente } = trierLignes([ligne({ id: "s", poster_id: "s", cle: "k:s" })], posteurs);
  assertEquals(pretes.map((p) => p.ligne.poster_id), ["s"]);
  assertEquals(attente.length, 0);
});
