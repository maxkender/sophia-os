import { assertEquals } from "jsr:@std/assert@1";
import { changement, type Dependances, type Evenement, lireEvenement, sha256Hex, signatureMellowValide, traiter } from "./traiter.ts";

const SECRET = "bb940556f36a5ae58063f151e51f5318";
const URL_SANS = new URL("https://x.supabase.co/functions/v1/mellow-webhook");
const FUUID = "25e26903-0809-4b54-9989-416d96321dd1";
const T = new Date("2026-12-03T10:00:00Z");

function deps(deja_traite = false) {
  const notes: string[] = [];
  const d: Dependances = {
    enregistrer: (empreinte, _c, e) => {
      notes.push(`enr:${e.nom}:${empreinte.length}`);
      return Promise.resolve({ id: "evt-1", deja_traite });
    },
    appliquer: (id, e) => {
      notes.push(`app:${id}:${e.action}`);
      return Promise.resolve("maj");
    },
  };
  return { d, notes };
}

async function signe(corps: string, secret = SECRET) {
  return new Headers({ "X-Sign": await sha256Hex(corps + secret) });
}

Deno.test("signature : sha256(corps . secret), insensible à la casse", async () => {
  const corps = '{"timestamp":1674539549,"name":"cardAdded","payload":{"ownerId":6,"id":11}}';
  const s = await sha256Hex(corps + SECRET);
  assertEquals(await signatureMellowValide(corps, s, SECRET), true);
  assertEquals(await signatureMellowValide(corps, s.toUpperCase(), SECRET), true);
  assertEquals(await signatureMellowValide(corps + " ", s, SECRET), false);
  assertEquals(await signatureMellowValide(corps, s, "autre"), false);
  assertEquals(await signatureMellowValide(corps, null, SECRET), false);
  assertEquals(await signatureMellowValide(corps, s, null), false);
});

Deno.test("traiter : signé → noté puis appliqué", async () => {
  const corps = JSON.stringify({ timestamp: 1674539549, name: "freelancerRegistered", payload: { uuid: FUUID } });
  const { d, notes } = deps();
  const r = await traiter(corps, await signe(corps), URL_SANS, { signature: SECRET, jeton: null }, d);
  assertEquals(r.status, 200);
  assertEquals(notes, ["enr:freelancerRegistered:64", "app:evt-1:inscrit"]);
});

Deno.test("traiter : doublon déjà traité → 200 sans réappliquer", async () => {
  const corps = JSON.stringify({ timestamp: 1, name: "cardAdded", payload: { ownerId: 6, id: 11 } });
  const { d, notes } = deps(true);
  const r = await traiter(corps, await signe(corps), URL_SANS, { signature: SECRET, jeton: null }, d);
  assertEquals(r, { status: 200, corps: { ok: true, doublon: true } });
  assertEquals(notes.length, 1);
});

Deno.test("traiter : refus (secret absent, signature, jeton, json, nom) sans rien noter", async () => {
  const corps = JSON.stringify({ name: "cardAdded", payload: {} });
  const { d, notes } = deps();
  assertEquals((await traiter(corps, await signe(corps), URL_SANS, { signature: null, jeton: null }, d)).status, 503);
  assertEquals((await traiter(corps, await signe(corps, "faux"), URL_SANS, { signature: SECRET, jeton: null }, d)).status, 401);
  assertEquals((await traiter(corps, await signe(corps), URL_SANS, { signature: SECRET, jeton: "tok" }, d)).status, 401);
  assertEquals((await traiter(corps, await signe(corps), new URL(`${URL_SANS}?token=mauvais`), { signature: SECRET, jeton: "tok" }, d)).status, 401);
  assertEquals((await traiter("pas du json", await signe("pas du json"), URL_SANS, { signature: SECRET, jeton: null }, d)).status, 400);
  assertEquals((await traiter("[1]", await signe("[1]"), URL_SANS, { signature: SECRET, jeton: null }, d)).status, 400);
  const sansNom = JSON.stringify({ payload: {} });
  assertEquals((await traiter(sansNom, await signe(sansNom), URL_SANS, { signature: SECRET, jeton: null }, d)).status, 400);
  assertEquals(notes, []);
  const ok = await traiter(corps, await signe(corps), new URL(`${URL_SANS}?token=tok`), { signature: SECRET, jeton: "tok" }, d);
  assertEquals(ok.status, 200);
});

Deno.test("lireEvenement : freelance par uuid, ou par ownerId pour un moyen de paiement", () => {
  const ins = lireEvenement({ timestamp: 1674539549, name: "freelancerVerified", payload: { uuid: FUUID.toUpperCase() } })!;
  assertEquals([ins.action, ins.freelancer_uuid, ins.freelancer_id, ins.horodatage], ["verifie", FUUID, null, "2023-01-24T05:52:29.000Z"]);
  const carte = lireEvenement({ name: "cardAdded", payload: { ownerId: 6, id: "c1", uuid: FUUID } })!;
  assertEquals([carte.action, carte.freelancer_uuid, carte.freelancer_id, carte.horodatage], ["carte_ajoutee", null, 6, null]);
  assertEquals(lireEvenement({ name: "walletRemoved", payload: { ownerId: 7 } })!.action, "moyen_retire");
  assertEquals(lireEvenement({ name: "taxationStatusChanged", payload: { uuid: FUUID, taxationStatusId: 2 } })!.action, "fiscal");
  const tache = lireEvenement({ name: "taskPaid", payload: { uuid: FUUID } })!;
  assertEquals([tache.action, tache.tache_uuid, tache.freelancer_uuid], ["tache", FUUID, null]);
  assertEquals(lireEvenement({ name: "quelqueChose", payload: null })!.action, "autre");
  assertEquals(lireEvenement({ name: "  " }), null);
});

function evt(name: string, payload: Record<string, unknown> = {}): Evenement {
  return lireEvenement({ name, payload })!;
}

Deno.test("changement : inscrit, vérifié, carte ajoutée / retirée, prêt", () => {
  const complet = { inscrit: true, profil_complet: true, moyen_paiement: false, carte: false, pret_at: null };
  assertEquals(changement(evt("cardAdded", { ownerId: 6 }), complet, T),
    { carte: true, moyen_paiement: true, pret: true, pret_at: T.toISOString(), lu_at: T.toISOString() });
  const pret = { inscrit: true, profil_complet: true, moyen_paiement: true, carte: true, pret_at: "2026-12-01T00:00:00Z" };
  assertEquals(changement(evt("cardRemoved", { ownerId: 6 }), pret, T),
    { carte: false, moyen_paiement: false, pret: false, lu_at: T.toISOString() });
  // Un compte retiré alors qu'une carte vérifiée reste : toujours prêt.
  assertEquals(changement(evt("bankAccountRemoved", { ownerId: 6 }), pret, T), { moyen_paiement: true, pret: true, lu_at: T.toISOString() });
  assertEquals(changement(evt("freelancerRegistered", { uuid: FUUID }), { profil_complet: false }, T),
    { inscrit: true, pret: false, lu_at: T.toISOString() });
  assertEquals(changement(evt("freelancerVerified", { uuid: FUUID }), {}, T), { verifie: true, pret: false, lu_at: T.toISOString() });
  // Pas cru tel quel (peut ne pas être vérifié) : la sync relit.
  assertEquals(changement(evt("bankAccountAdded", { ownerId: 6 }), complet, T), null);
  assertEquals(changement(evt("taxationStatusChanged", { uuid: FUUID }), complet, T), null);
  assertEquals(changement(evt("taskPaid", { uuid: FUUID }), complet, T), null);
});
