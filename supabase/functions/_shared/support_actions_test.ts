// Tests sans réseau ni envoi : un faux port (aucune base, aucune fonction appelée). Noms et adresses fictifs.
import { assert, assertEquals, assertFalse, assertStringIncludes } from "jsr:@std/assert@1";
import {
  ACTIONS_SUPPORT, type CompteWarmup, controlerDemande, type DemandeActionSupport, type DonneesPaieStatut, executerActionSupport, lireLienTiktok,
  type LigneJournal, type LigneMellow, lundiDe, memeHandle, motInterdit, PARAMETRES_PERMIS, type PortActions, type PostLu, texteAutorise,
} from "./support_actions.ts";
import { detailErreurApi, peutEtreAdresseConnue } from "./mellow_api.ts";

const POSTEUR = "11111111-2222-4333-8444-555555555555";
const AUTRE = "99999999-2222-4333-8444-555555555555";
const DEMANDE = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee";
const POST = "22222222-3333-4444-8555-666666666666";
const COMPTE = "33333333-4444-4555-8666-777777777777";
const ADMIN = "admin:44444444-5555-4666-8777-888888888888";
const LIEN_MELLOW = "https://my.mellow.io/registration/invite?utm_source=company_invite&utm_medium=invite&invite_from=1&hashtoken=x&type=freelancer-registration";

interface Faux extends PortActions {
  journal: LigneJournal[];
  appels: { quoi: string; corps?: unknown }[];
}

function faux(o: {
  reglage?: boolean;
  pause?: boolean;
  mellowLigne?: LigneMellow | null;
  mellow?: (action: string, corps: Record<string, unknown>) => Record<string, unknown>;
  post?: PostLu | null;
  sansLien?: PostLu[];
  dejaUtilise?: string | null;
  semaine?: { calculee: boolean; payee: boolean };
  comptes?: CompteWarmup[];
  paie?: Partial<DonneesPaieStatut>;
  maintenant?: string;
} = {}): Faux {
  const journal: LigneJournal[] = [];
  const appels: { quoi: string; corps?: unknown }[] = [];
  return {
    journal,
    appels,
    reglageActions: () => Promise.resolve(o.reglage ?? true),
    enPause: () => Promise.resolve(o.pause ?? false),
    journaliser: (l) => {
      journal.push(l);
      return Promise.resolve(`j${journal.length}`);
    },
    mellow: (action, corps) => {
      appels.push({ quoi: `mellow:${action}`, corps });
      return Promise.resolve(o.mellow ? o.mellow(action, corps) : { ok: true });
    },
    lireMellow: () => Promise.resolve(o.mellowLigne ?? null),
    lirePost: () => Promise.resolve(o.post ?? null),
    postsSansLien: () => Promise.resolve(o.sansLien ?? []),
    remplacerPost: (postId) => {
      appels.push({ quoi: "remplacer", corps: postId });
      return Promise.resolve({ ok: true, newPostId: "nouveau" });
    },
    comptesWarmup: () => Promise.resolve(o.comptes ?? []),
    releverCompte: (id) => {
      appels.push({ quoi: "releve", corps: id });
      return Promise.resolve({ ok: true, existe: true, abonnements: 7 });
    },
    comptePret: () => Promise.resolve(true),
    lienDejaUtilise: () => Promise.resolve(o.dejaUtilise ?? null),
    semainePaie: () => Promise.resolve(o.semaine ?? { calculee: false, payee: false }),
    ecrireLien: (postId, url) => {
      appels.push({ quoi: "ecrireLien", corps: { postId, url } });
      return Promise.resolve();
    },
    resoudreLienCourt: () => Promise.resolve("https://www.tiktok.com/@luna.test42/video/7400000000000000001?is_from_webapp=1"),
    lirePaie: () => Promise.resolve({
      canal_paie: "mellow", calcul: { prevus: 12, faits: 11, manques: 1, montant: 7, statut: "ok", raison: null, action: "payer" },
      semaine: null, precedente: { semaine: "2026-11-23", montant: 7, montant_corrige: null, paye_at: "2026-11-30T09:00:00Z" },
      mellow: { poster_id: POSTEUR, email: "luna@example.com", invite_at: "2026-12-03T10:00:00Z", inscrit: true, profil_complet: true, moyen_paiement: true, pret: true },
      mellow_tache: null, ruul: null, upwork: null, ...(o.paie ?? {}),
    }),
    maintenant: () => new Date(o.maintenant ?? "2026-12-05T14:00:00Z"),
  };
}

function demande(action: string, parametres: Record<string, unknown> = {}, extra: Partial<DemandeActionSupport> = {}): DemandeActionSupport {
  return { action, poster_id: POSTEUR, demande_id: DEMANDE, parametres, par: "max", ...extra };
}

const post = (x: Partial<PostLu> = {}): PostLu => ({
  id: POST, poster_id: POSTEUR, compte_id: COMPTE, handle: "luna.test42", date: "2026-12-05", type: "contenu", est_test: false, publie_at: null, publie_url: null, ...x,
});

// ----------------------------------------------------------------------------------- garde-fous

Deno.test("interdits : montant, paiement, jalon, bonus, suppression de compte → refusés, escaladés, journalisés, rien appelé", async () => {
  for (const nom of ["changer_montant", "payer_semaine", "paiement_relancer", "supprimer_compte", "delete_account", "jalon_liberer", "milestone_release",
    "désactiver_compte", "bonus_ajouter", "kill_compte", "refundPoster", "modifierTarif", "pay"]) {
    const port = faux();
    const r = await executerActionSupport(port, demande(nom, {}, { simulation: false }));
    assertEquals(r.statut, "refuse", nom);
    assert(r.escalade, nom);
    assertFalse(r.ok, nom);
    assertEquals(r.texte_posteur, null, nom);
    assertEquals(port.appels.length, 0, nom);
    assertEquals(port.journal.length, 1, nom);
    assertEquals(port.journal[0]!.ok, false);
  }
});

Deno.test("interdits : une clé de paramètre de montant / paiement est refusée, même sur une action permise", async () => {
  for (const cle of ["montant", "amount", "payment_id", "jalon", "bonus", "supprimer"]) {
    const port = faux();
    const r = await executerActionSupport(port, demande("mellow_changer_email", { email: "luna@example.com", [cle]: 10 }));
    assertEquals(r.statut, "refuse", cle);
    assert(r.escalade);
    assertStringIncludes(r.raison, "interdit");
    assertEquals(port.appels.length, 0);
  }
});

Deno.test("les noms permis ne déclenchent pas les mots interdits", () => {
  for (const a of ACTIONS_SUPPORT) {
    assertEquals(motInterdit(a), null, a);
    for (const k of PARAMETRES_PERMIS[a]) assertEquals(motInterdit(k), null, k);
  }
});

Deno.test("validation : action inconnue, clé non permise, poster_id, demande_id, par", () => {
  assertFalse(controlerDemande(demande("mellow_tout_refaire")).ok);
  assertFalse(controlerDemande(demande("post_remplacer", { post_id: POST, compte_id: COMPTE })).ok);
  assertFalse(controlerDemande(demande("post_remplacer", { post_id: { id: POST } })).ok);
  assertFalse(controlerDemande(demande("paie_statut", {}, { poster_id: "pas-un-uuid" })).ok);
  assertFalse(controlerDemande(demande("paie_statut", {}, { demande_id: "x" })).ok);
  assertFalse(controlerDemande(demande("paie_statut", {}, { par: "quelqu'un" })).ok);
  assertFalse(controlerDemande(demande("paie_statut", {}, { par: "admin:moi" })).ok);
  assert(controlerDemande(demande("paie_statut", {}, { par: ADMIN })).ok);
  assert(controlerDemande(demande("paie_statut", {}, { par: "bot" })).ok);
  const c = controlerDemande(demande("paie_statut"));
  assert(c.ok && c.d.simulation, "simulation par défaut");
});

Deno.test("exécution : refusée si support_actions est éteint (la simulation reste permise)", async () => {
  const port = faux({ reglage: false, mellowLigne: { poster_id: POSTEUR, email: "old@example.com", invite_at: "2026-12-03T10:00:00Z", inscrit: false } });
  const r = await executerActionSupport(port, demande("mellow_changer_email", { email: "luna@example.com" }, { simulation: false }));
  assertEquals(r.statut, "refuse");
  assertStringIncludes(r.raison, "support_actions");
  assertEquals(port.appels.length, 0);
  const s = await executerActionSupport(faux({ reglage: false }), demande("mellow_changer_email", { email: "luna@example.com" }));
  assertEquals(s.statut, "simule");
});

Deno.test("pause : le bot n'exécute rien, Max si", async () => {
  const ligne: LigneMellow = { poster_id: POSTEUR, email: "old@example.com", invite_at: "2026-12-03T10:00:00Z", inscrit: false };
  const bot = await executerActionSupport(faux({ pause: true, mellowLigne: ligne }), demande("mellow_synchroniser", {}, { simulation: false, par: "bot" }));
  assertEquals(bot.statut, "refuse");
  assertStringIncludes(bot.raison, "paused");
  const max = await executerActionSupport(faux({ pause: true, mellowLigne: ligne, mellow: () => ({ ok: true, trouve: true, apres: { inscrit: false } }) }), demande("mellow_synchroniser", {}, { simulation: false }));
  assertEquals(max.statut, "fait");
});

Deno.test("une erreur du port devient « erreur », escaladée et journalisée (ne lève pas)", async () => {
  const port = faux();
  port.lireMellow = () => Promise.reject(new Error("base indisponible"));
  const r = await executerActionSupport(port, demande("mellow_synchroniser"));
  assertEquals(r.statut, "erreur");
  assert(r.escalade);
  assertEquals(port.journal.length, 1);
  assertStringIncludes(String(port.journal[0]!.erreur), "base indisponible");
});

// ----------------------------------------------------------------------------------- Mellow

Deno.test("changer l'email : Hotmail / Outlook / « + » → on redemande une adresse, rien n'est appelé", async () => {
  for (const email of ["luna@hotmail.com", "luna@outlook.fr", "luna@live.com", "luna+tiktok@example.com"]) {
    const port = faux();
    const r = await executerActionSupport(port, demande("mellow_changer_email", { email }, { simulation: false }));
    assertEquals(r.statut, "a_demander", email);
    assert(r.texte_posteur && texteAutorise(r.texte_posteur));
    assertEquals(port.appels.length, 0);
  }
  const vide = await executerActionSupport(faux(), demande("mellow_changer_email", { email: "pas une adresse" }));
  assertEquals(vide.statut, "a_preciser");
});

Deno.test("changer l'email : la simulation ne demande que l'aperçu (jamais executer)", async () => {
  const port = faux({
    mellowLigne: { poster_id: POSTEUR, email: "luna@hotmail.com", invite_at: null, inscrit: false, erreur: "HTTP 422" },
    mellow: () => ({ ok: true, apercu: true, ancienne: "luna@hotmail.com", nouvelle: "luna@example.com", existe_chez_mellow: null, deja_lie_a: null }),
  });
  const r = await executerActionSupport(port, demande("mellow_changer_email", { email: "Luna@Example.com " }));
  assertEquals(r.statut, "simule");
  assertEquals(port.appels.length, 1);
  assertEquals((port.appels[0]!.corps as Record<string, unknown>).executer, undefined);
  assertEquals((port.appels[0]!.corps as Record<string, unknown>).email, "luna@example.com");
  assertStringIncludes(String(r.texte_posteur), "luna@example.com");
});

Deno.test("changer l'email : exécution = aperçu puis executer, le lien d'inscription est redonné", async () => {
  const port = faux({
    mellowLigne: { poster_id: POSTEUR, email: "luna@hotmail.com", invite_at: null, inscrit: false },
    mellow: (_a, c) => c.executer ? { ok: true, nouvelle: "luna@example.com", rattache: false, invitation_envoyee: true, lien_inscription: LIEN_MELLOW } : { ok: true, apercu: true, deja_lie_a: null },
  });
  const r = await executerActionSupport(port, demande("mellow_changer_email", { email: "luna@example.com" }, { simulation: false }));
  assertEquals(r.statut, "fait");
  assertEquals(port.appels.map((a) => (a.corps as Record<string, unknown>).executer), [undefined, true]);
  assertStringIncludes(String(r.texte_posteur), LIEN_MELLOW);
  assert(texteAutorise(r.texte_posteur));
  assertEquals(port.journal[0]!.par, "max");
  assertEquals(port.journal[0]!.simulation, false);
});

Deno.test("changer l'email : adresse déjà liée à un autre profil → refusé, escaladé, pas d'exécution", async () => {
  const port = faux({ mellow: () => ({ ok: true, apercu: true, deja_lie_a: AUTRE }) });
  const r = await executerActionSupport(port, demande("mellow_changer_email", { email: "luna@example.com" }, { simulation: false }));
  assertEquals(r.statut, "refuse");
  assert(r.escalade);
  assertEquals(port.appels.length, 1);
});

Deno.test("changer l'email : déjà inscrit → refusé (un humain)", async () => {
  const port = faux({ mellowLigne: { poster_id: POSTEUR, email: "luna@example.com", invite_at: "2026-12-03T10:00:00Z", inscrit: true } });
  const r = await executerActionSupport(port, demande("mellow_changer_email", { email: "luna2@example.com" }, { simulation: false }));
  assertEquals(r.statut, "refuse");
  assertEquals(port.appels.length, 0);
});

Deno.test("renvoyer l'invitation : jamais invité → « inviter » de ce posteur seul, en aperçu en simulation", async () => {
  const port = faux({ mellow: () => ({ ok: true, apercu: true, a_inviter: 1 }) });
  const r = await executerActionSupport(port, demande("mellow_renvoyer_invitation"));
  assertEquals(r.statut, "simule");
  assertEquals(port.appels[0]!.quoi, "mellow:inviter");
  assertEquals(port.appels[0]!.corps, { poster_ids: [POSTEUR], executer: false });
});

Deno.test("renvoyer l'invitation : invité pas inscrit → synchro, puis le lien et l'adresse", async () => {
  const port = faux({
    mellowLigne: { poster_id: POSTEUR, email: "luna@example.com", invite_at: "2026-12-03T10:00:00Z", inscrit: false },
    mellow: () => ({ ok: true, trouve: true, apres: { inscrit: false }, lien_inscription: LIEN_MELLOW }),
  });
  const r = await executerActionSupport(port, demande("mellow_renvoyer_invitation", {}, { simulation: false }));
  assertEquals(r.statut, "fait");
  assertEquals(port.appels[0]!.quoi, "mellow:poster_sync");
  assertStringIncludes(String(r.texte_posteur), "luna@example.com");
  assertStringIncludes(String(r.texte_posteur), LIEN_MELLOW);
});

Deno.test("renvoyer l'invitation : adresse Hotmail → on redemande une adresse", async () => {
  const port = faux({ mellowLigne: { poster_id: POSTEUR, email: "luna@hotmail.com", invite_at: "2026-12-03T10:00:00Z", inscrit: false } });
  const r = await executerActionSupport(port, demande("mellow_renvoyer_invitation", {}, { simulation: false }));
  assertEquals(r.statut, "a_demander");
  assertEquals(port.appels.length, 0);
});

// ----------------------------------------------------------------------------------- liens TikTok

Deno.test("lireLienTiktok : liens de post complets, courts, et refus", () => {
  assertEquals(lireLienTiktok("https://www.tiktok.com/@Luna.Test42/photo/7400000000000000001?is_from_webapp=1&sender_device=pc")?.url,
    "https://www.tiktok.com/@luna.test42/photo/7400000000000000001");
  assertEquals(lireLienTiktok("voilà : tiktok.com/@luna_test/video/7400000000000000002.")?.id, "7400000000000000002");
  assertEquals(lireLienTiktok("https://m.tiktok.com/@luna_test/video/7400000000000000003/")?.handle, "luna_test");
  assert(lireLienTiktok("https://vm.tiktok.com/ZMabc123/")?.court);
  assert(lireLienTiktok("https://vt.tiktok.com/ZSxyz789/")?.court);
  assert(lireLienTiktok("https://www.tiktok.com/t/ZT8abc/")?.court);
  assertEquals(lireLienTiktok("https://www.tiktok.com/@luna_test"), null);
  assertEquals(lireLienTiktok("@luna_test"), null);
  assertEquals(lireLienTiktok("https://www.instagram.com/p/abc/"), null);
  assertEquals(lireLienTiktok("https://tiktok.com.evil.example/@luna/video/7400000000000000001"), null);
  assertEquals(lireLienTiktok(""), null);
});

Deno.test("memeHandle et lundiDe", () => {
  assert(memeHandle("luna.test42", "@Luna.Test42"));
  assert(memeHandle("luna.test42", "luna.test7"));
  assertFalse(memeHandle("abc1", "abd1"));
  assertEquals(lundiDe("2026-12-05"), "2026-11-30");
  assertEquals(lundiDe("2026-11-30"), "2026-11-30");
  assertEquals(lundiDe("2026-12-06"), "2026-11-30");
});

const URL_OK = "https://www.tiktok.com/@luna.test42/photo/7400000000000000009";

Deno.test("corriger le lien : simulation sans écriture, exécution sur les deux tables par le port", async () => {
  const sim = faux({ sansLien: [post({ date: "2026-12-04" })] });
  const r = await executerActionSupport(sim, demande("post_corriger_lien", { url: `${URL_OK}?lang=en` }));
  assertEquals(r.statut, "simule");
  assertEquals(sim.appels.length, 0);
  const port = faux({ sansLien: [post({ date: "2026-12-04" })] });
  const e = await executerActionSupport(port, demande("post_corriger_lien", { url: URL_OK }, { simulation: false }));
  assertEquals(e.statut, "fait");
  assertEquals(port.appels, [{ quoi: "ecrireLien", corps: { postId: POST, url: URL_OK } }]);
});

Deno.test("corriger le lien : lien court résolu", async () => {
  const port = faux({ sansLien: [post({ date: "2026-12-04" })] });
  const r = await executerActionSupport(port, demande("post_corriger_lien", { url: "https://vm.tiktok.com/ZMabc123/" }));
  assertEquals(r.statut, "simule");
  assertEquals(r.detail.url, "https://www.tiktok.com/@luna.test42/video/7400000000000000001");
});

Deno.test("corriger le lien : garde-fous (@, id déjà vu, semaine payée ou calculée, plusieurs posts, futur)", async () => {
  const autreHandle = await executerActionSupport(faux({ post: post({ date: "2026-12-04" }) }), demande("post_corriger_lien", { url: "https://www.tiktok.com/@quelquun.dautre/photo/7400000000000000009", post_id: POST }, { simulation: false }));
  assertEquals(autreHandle.statut, "a_preciser");
  const deja = await executerActionSupport(faux({ post: post({ date: "2026-12-04" }), dejaUtilise: "autre-post" }), demande("post_corriger_lien", { url: URL_OK, post_id: POST }, { simulation: false }));
  assertEquals(deja.statut, "refuse");
  const payee = faux({ post: post({ date: "2026-11-27" }), semaine: { calculee: true, payee: true } });
  assertEquals((await executerActionSupport(payee, demande("post_corriger_lien", { url: URL_OK, post_id: POST }, { simulation: false }))).statut, "refuse");
  assertEquals(payee.appels.length, 0);
  const calculee = await executerActionSupport(faux({ post: post({ date: "2026-11-27" }), semaine: { calculee: true, payee: false } }), demande("post_corriger_lien", { url: URL_OK, post_id: POST }, { simulation: false }));
  assertEquals(calculee.statut, "refuse");
  assertStringIncludes(calculee.raison, "paie");
  // Un post déjà compté (lien faux à remplacer) sur une semaine calculée : le montant ne bouge pas, permis.
  const remplace = await executerActionSupport(faux({ post: post({ date: "2026-11-27", publie_url: "https://www.tiktok.com/@luna.test42/photo/7400000000000000001" }), semaine: { calculee: true, payee: false } }), demande("post_corriger_lien", { url: URL_OK, post_id: POST }, { simulation: false }));
  assertEquals(remplace.statut, "fait");
  const plusieurs = await executerActionSupport(faux({ sansLien: [post({ date: "2026-12-03" }), post({ id: "x", date: "2026-12-04" })] }), demande("post_corriger_lien", { url: URL_OK }));
  assertEquals(plusieurs.statut, "a_preciser");
  const pasALui = await executerActionSupport(faux({ post: post({ poster_id: AUTRE }) }), demande("post_corriger_lien", { url: URL_OK, post_id: POST }));
  assertEquals(pasALui.statut, "refuse");
  const futur = await executerActionSupport(faux({ post: post({ date: "2026-12-07" }) }), demande("post_corriger_lien", { url: URL_OK, post_id: POST }));
  assertEquals(futur.statut, "a_preciser");
  const illisible = await executerActionSupport(faux(), demande("post_corriger_lien", { url: "my post is up" }));
  assertEquals(illisible.statut, "a_preciser");
});

// ----------------------------------------------------------------------------------- posts, warm-up, paie

Deno.test("remplacer un post : garde-fous puis remplacement", async () => {
  const pasALui = await executerActionSupport(faux({ post: post({ poster_id: AUTRE }) }), demande("post_remplacer", { post_id: POST }, { simulation: false }));
  assertEquals(pasALui.statut, "refuse");
  const publie = await executerActionSupport(faux({ post: post({ publie_url: URL_OK }) }), demande("post_remplacer", { post_id: POST }, { simulation: false }));
  assertEquals(publie.statut, "refuse");
  const passe = await executerActionSupport(faux({ post: post({ date: "2026-12-04" }) }), demande("post_remplacer", { post_id: POST }, { simulation: false }));
  assertEquals(passe.statut, "refuse");
  const video = await executerActionSupport(faux({ post: post({ type: "video" }) }), demande("post_remplacer", { post_id: POST }, { simulation: false }));
  assertEquals(video.statut, "refuse");
  const sim = faux({ post: post() });
  assertEquals((await executerActionSupport(sim, demande("post_remplacer", { post_id: POST, motif: "sound unavailable" }))).statut, "simule");
  assertEquals(sim.appels.length, 0);
  const port = faux({ post: post({ date: "2026-12-06" }) });
  const r = await executerActionSupport(port, demande("post_remplacer", { post_id: POST }, { simulation: false }));
  assertEquals(r.statut, "fait");
  assertEquals(port.appels, [{ quoi: "remplacer", corps: POST }]);
});

Deno.test("warm-up : la simulation ne relit pas TikTok, l'exécution relit puis dit le résultat", async () => {
  const comptes: CompteWarmup[] = [{ id: COMPTE, handle: "luna.test42", warmup_started_at: "2026-12-01T10:00:00Z", pret: false, dernier_releve: { abonnements: 2, existe: true, releve_at: "2026-12-04T10:00:00Z" } }];
  const sim = faux({ comptes });
  assertEquals((await executerActionSupport(sim, demande("warmup_recompter"))).statut, "simule");
  assertEquals(sim.appels.length, 0);
  const port = faux({ comptes });
  const r = await executerActionSupport(port, demande("warmup_recompter", {}, { simulation: false }));
  assertEquals(r.statut, "fait");
  assertEquals(port.appels, [{ quoi: "releve", corps: COMPTE }]);
  assertStringIncludes(String(r.texte_posteur), "@luna.test42");
  const aucun = await executerActionSupport(faux(), demande("warmup_recompter", {}, { simulation: false }));
  assertEquals(aucun.statut, "rien_a_faire");
});

Deno.test("statut de paie : lecture seule, permise réglage éteint, texte court en anglais", async () => {
  const port = faux({ reglage: false });
  const r = await executerActionSupport(port, demande("paie_statut", {}, { simulation: false }));
  assertEquals(r.statut, "fait");
  assertStringIncludes(String(r.texte_posteur), "11 of 12 posts");
  assertStringIncludes(String(r.texte_posteur), "Dec 7");
  assertStringIncludes(String(r.texte_posteur), "Mellow");
  assertFalse(r.escalade);
  assertEquals(port.appels.length, 0);
  const futur = await executerActionSupport(faux(), demande("paie_statut", { semaine: "2026-12-14" }));
  assertEquals(futur.statut, "refuse");
  const retard = await executerActionSupport(faux({
    paie: { semaine: { montant: 7, montant_corrige: null, paye_at: null, statut: "ok", faits: 12, prevus: 12 } },
  }), demande("paie_statut", { semaine: "2026-11-23" }));
  assert(retard.escalade, "semaine due et pas payée → un humain");
});

Deno.test("textes au posteur : jamais bot / AI / automatic", () => {
  assert(texteAutorise("We've just sent your Mellow invitation."));
  assertFalse(texteAutorise("Our bot replied."));
  assertFalse(texteAutorise("This is an AI answer."));
  assertFalse(texteAutorise("It was sent automatically."));
  assert(texteAutorise("Both accounts are paid."));
});

Deno.test("tous les textes produits par les scénarios passent le filtre", async () => {
  const cas: [PortActions, DemandeActionSupport][] = [
    [faux(), demande("mellow_changer_email", { email: "luna@hotmail.com" })],
    [faux({ mellowLigne: { poster_id: POSTEUR, email: "luna@example.com", invite_at: "2026-12-03T10:00:00Z", inscrit: true, pret: false, profil_complet: false } }), demande("mellow_renvoyer_invitation")],
    [faux({ mellow: () => ({ ok: true, trouve: true, apres: { inscrit: true, profil_complet: true, pret: false } }) }), demande("mellow_synchroniser")],
    [faux(), demande("post_corriger_lien", { url: "x" })],
    [faux(), demande("paie_statut")],
  ];
  for (const [port, d] of cas) {
    const r = await executerActionSupport(port, d);
    assert(texteAutorise(r.texte_posteur), String(r.texte_posteur));
  }
});

// ----------------------------------------------------------------------------------- erreurs Mellow (05/12, les 422)

Deno.test("detailErreurApi / peutEtreAdresseConnue : un 422 muet est lu comme « adresse peut-être connue »", () => {
  assertEquals(detailErreurApi(null), "(corps vide)");
  assertEquals(detailErreurApi({}), "(corps vide)");
  assertEquals(detailErreurApi({ message: "email already exists" }), "\"email already exists\"");
  assertStringIncludes(detailErreurApi({ violations: [{ propertyPath: "email" }] }), "propertyPath");
  assert(peutEtreAdresseConnue("POST /customer/freelancers : HTTP 422 (corps vide)"));
  assert(peutEtreAdresseConnue("POST /customer/freelancers : HTTP 422 \"email already exists\""));
  assertFalse(peutEtreAdresseConnue("POST /customer/freelancers : HTTP 422 \"phone is invalid\""));
  assertFalse(peutEtreAdresseConnue("POST /customer/freelancers : HTTP 500 (corps vide)"));
});
