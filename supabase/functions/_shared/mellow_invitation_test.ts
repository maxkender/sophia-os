/** 04/12 : l'invitation Mellow d'une recrue dès sa création (mellow_invitation.ts). Rien n'est envoyé : fetch simulé. */
import { assert, assertEquals } from "jsr:@std/assert@1";
import { type CandidatMellow, decisionInvitationRecrue, inviterSurMellow, lancerInvitationMellow, posterIdValide } from "./mellow_invitation.ts";

const ID = "00000000-0000-0000-0000-0000000000a1";
const AUTRE = "00000000-0000-0000-0000-0000000000b2";
const candidat = (poster_id: string): CandidatMellow => ({ poster_id, email: "poster@example.com", prenom: "Ana", nom: "Test", pays: "FR" });

Deno.test("inviter_recrue : rien tant que reglages.mellow.invitations_actives est faux", () => {
  const d = decisionInvitationRecrue(ID, { invitations_actives: false, pause: false, candidats: [candidat(ID)] });
  assertEquals(d.inviter, false);
  assert(!d.inviter && d.raison.includes("invitations_actives"));
});

Deno.test("inviter_recrue : rien pendant la pause des actions automatiques", () => {
  const d = decisionInvitationRecrue(ID, { invitations_actives: true, pause: true, candidats: [candidat(ID)] });
  assertEquals(d, { inviter: false, raison: "paused" });
});

Deno.test("inviter_recrue : seulement un candidat de mellow_candidats (US, STOP, ne plus contacter, déjà invité : absents)", () => {
  const non = decisionInvitationRecrue(ID, { invitations_actives: true, pause: false, candidats: [candidat(AUTRE)] });
  assertEquals(non.inviter, false);
  const oui = decisionInvitationRecrue(ID, { invitations_actives: true, pause: false, candidats: [candidat(AUTRE), candidat(ID)] });
  assertEquals(oui, { inviter: true, candidat: candidat(ID) });
});

Deno.test("inviter_recrue : identifiant de posteur (uuid) et canal Mellow seulement", () => {
  assertEquals(posterIdValide(` ${ID.toUpperCase()} `), ID);
  assertEquals(posterIdValide("abc"), null);
  assertEquals(posterIdValide(42), null);
  assert(inviterSurMellow("mellow"));
  assert(!inviterSurMellow("ruul"));
  assert(!inviterSurMellow(null));
});

Deno.test("lancerInvitationMellow : un appel à la fonction mellow, avec le secret des crons, pour ce seul posteur", async () => {
  const appels: { url: string; init: RequestInit }[] = [];
  const fetchFn = ((url: string, init: RequestInit) => {
    appels.push({ url, init });
    return Promise.resolve(new Response(JSON.stringify({ ok: true, invite: true, invites: 1 }), { status: 200 }));
  }) as unknown as typeof fetch;
  const r = await lancerInvitationMellow(ID, { url: "https://projet.example.co", secret: "s3cret", fetchFn });
  assertEquals(r.ok, true);
  assertEquals(appels.length, 1);
  assertEquals(appels[0].url, "https://projet.example.co/functions/v1/mellow");
  assertEquals((appels[0].init.headers as Record<string, string>)["x-cron-secret"], "s3cret");
  assertEquals(JSON.parse(String(appels[0].init.body)), { action: "inviter_recrue", poster_id: ID });
});

Deno.test("lancerInvitationMellow : ne lève jamais (réseau, HTTP 500, ok:false, secret manquant, id invalide)", async () => {
  const erreurs = console.error;
  console.error = () => {};
  try {
    const panne = (() => Promise.reject(new Error("réseau"))) as unknown as typeof fetch;
    assertEquals((await lancerInvitationMellow(ID, { url: "https://x", secret: "s", fetchFn: panne })).erreur, "réseau");
    const http500 = (() => Promise.resolve(new Response("oops", { status: 500 }))) as unknown as typeof fetch;
    assertEquals((await lancerInvitationMellow(ID, { url: "https://x", secret: "s", fetchFn: http500 })).erreur, "HTTP 500");
    const refus = (() => Promise.resolve(new Response(JSON.stringify({ ok: false, error: "Mellow : 401" }), { status: 200 }))) as unknown as typeof fetch;
    assertEquals((await lancerInvitationMellow(ID, { url: "https://x", secret: "s", fetchFn: refus })).erreur, "Mellow : 401");
    let appele = false;
    const espion = (() => { appele = true; return Promise.resolve(new Response("{}")); }) as unknown as typeof fetch;
    assertEquals((await lancerInvitationMellow(ID, { url: "https://x", secret: null, fetchFn: espion })).ok, false);
    assertEquals((await lancerInvitationMellow("pas-un-uuid", { url: "https://x", secret: "s", fetchFn: espion })).ok, false);
    assertEquals(appele, false);
  } finally {
    console.error = erreurs;
  }
});
