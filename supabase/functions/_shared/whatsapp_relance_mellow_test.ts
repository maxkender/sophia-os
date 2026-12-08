import { assert, assertEquals } from "jsr:@std/assert@1";

import {
  cleMellow, deciderRelanceMellow, ETAPES_MELLOW, etapeMellow, type FaitsMellow, LANGUES_MELLOW, langueMellow, ligneMellow,
  MODELE_MELLOW_ETAPE, messageMellow, modeleMellowEtape, motifMellow, NOM_MODELE_MELLOW_ETAPE, relanceMellowAllumee, relanceMellowDue,
  rienAPoster, TEXTES_MELLOW,
} from "./whatsapp_relance_mellow.ts";
import {
  MODELE_MELLOW_SETUP, MODELES_RELANCES_V2, MODELES_SLACK_V3, MODELES_V2, motsInterdits, problemesModele, problemesTraduction,
} from "./whatsapp_modeles_v2.ts";

// Lundi de cohorte 07/12/2026 ; mardi 08/12 13 h à Paris = J+1.
const LUNDI = "2026-12-07";
const J0 = new Date("2026-12-07T12:00:00Z");
const J1 = new Date("2026-12-08T12:00:00Z");
const J14 = new Date("2026-12-21T12:00:00Z");
const J15 = new Date("2026-12-22T12:00:00Z");

function faits(o: Partial<FaitsMellow> = {}): FaitsMellow {
  return {
    contact_id: "c1", poster_id: "p1", site_id: null, e164: "+36201234567", optin_at: "2026-11-30T10:00:00Z", optout_at: null,
    prenom: "Anna Kovács", pays: "HU", accepte_at: null, signe_at: "2026-11-28T10:00:00Z", desinscrit_at: null, expire_at: null,
    statut_site: null, is_active: true, premiere_connexion_at: null, cohorte_lundi: LUNDI, canal_paie: "mellow",
    ruul_onboarding: null, ruul_ready_at: null, warmup_started_at: null, premier_post_at: null, prevus_a_date: 2, publies_semaine: 0,
    arrete: false, absent: false, panne: false, envois_jour: 0, envois_semaine: 0, deja: [], handle: "anna.study", warmup_fini: false,
    mellow: true,
    ...o,
  };
}

const CONNECTE = "2026-12-01T10:00:00Z";

Deno.test("l'étape : connexion, puis TikTok + warm-up, puis premier post ; rien pendant le warm-up ou sans post prévu", () => {
  assertEquals(etapeMellow(faits()), "connexion");
  assertEquals(etapeMellow(faits({ premiere_connexion_at: CONNECTE })), "tiktok_warmup");
  assertEquals(etapeMellow(faits({ premiere_connexion_at: CONNECTE, warmup_started_at: CONNECTE, warmup_fini: false })), null);
  assertEquals(etapeMellow(faits({ premiere_connexion_at: CONNECTE, warmup_started_at: CONNECTE, warmup_fini: true })), "premier_post");
  const rien = faits({ premiere_connexion_at: CONNECTE, warmup_started_at: CONNECTE, warmup_fini: true, prevus_a_date: 0 });
  assertEquals(etapeMellow(rien), null);
  assert(rienAPoster(rien));
  assert(!rienAPoster(faits()));
  assertEquals(etapeMellow(faits({ premier_post_at: "2026-12-07T15:00:00Z" })), null);
});

Deno.test("due : J0 non, J+1 oui, J+14 oui, J+15 non ; Mellow seulement ; une fois par étape", () => {
  assert(!relanceMellowDue(faits(), J0));
  assert(relanceMellowDue(faits(), J1));
  assert(relanceMellowDue(faits(), J14));
  assert(!relanceMellowDue(faits(), J15));
  assert(!relanceMellowDue(faits({ mellow: false }), J1));
  assert(!relanceMellowDue(faits({ mellow: undefined }), J1));
  assert(!relanceMellowDue(faits({ poster_id: null }), J1));
  assert(!relanceMellowDue(faits({ cohorte_lundi: null }), J1));
  assert(!relanceMellowDue(faits({ cohorte_lundi: "2026-12-14" }), J1));
  assert(!relanceMellowDue(faits({ premier_post_at: "2026-12-07T15:00:00Z" }), J1));
  // Déjà partie pour cette étape : non ; partie pour l'étape d'avant : oui (le posteur a avancé).
  assert(!relanceMellowDue(faits({ deja: [motifMellow("connexion")] }), J1));
  assert(relanceMellowDue(faits({ premiere_connexion_at: CONNECTE, deja: [motifMellow("connexion")] }), J1));
  // Warm-up en cours : pas bloqué, rien.
  assert(!relanceMellowDue(faits({ premiere_connexion_at: CONNECTE, warmup_started_at: CONNECTE, warmup_fini: false }), J1));
  // Les autres relances déjà parties ne comptent pas.
  assert(relanceMellowDue(faits({ deja: ["relance:account_ready", "relance:warmup_start"] }), J1));
});

Deno.test("J+1 se lit à l'heure du pays : lundi 23 h 30 UTC = mardi à Budapest", () => {
  assert(relanceMellowDue(faits(), new Date("2026-12-07T23:30:00Z")));
  assert(!relanceMellowDue(faits({ pays: "US", e164: "+12025550123" }), new Date("2026-12-07T23:30:00Z")));
});

Deno.test("la décision : garde-fous communs, clé et motif par étape", () => {
  const d = deciderRelanceMellow(faits(), { modeAutorise: true, maintenant: J1, langue: "hu" })!;
  assertEquals(d.refus, null);
  assertEquals(d.etape, "connexion");
  assertEquals(d.motif, "relance:mellow_etape:connexion");
  assertEquals(d.cle, cleMellow("connexion", "p1"));
  assertEquals(d.cle, "relance:mellow_etape:connexion:p1");
  assertEquals(d.message?.langue, "hu");
  assertEquals(deciderRelanceMellow(faits(), { modeAutorise: true, maintenant: J0 }), null);
  const refus = (o: Partial<FaitsMellow>, modeAutorise = true, maintenant = J1) =>
    deciderRelanceMellow(faits(o), { modeAutorise, maintenant })?.refus;
  assertEquals(refus({}, false), "mode test : numéro non autorisé");
  assertEquals(refus({ optin_at: null }), "pas d'accord WhatsApp");
  assertEquals(refus({ optout_at: J0.toISOString() }), "pas d'accord WhatsApp");
  assertEquals(refus({ arrete: true }), "posteur arrêté ou killé");
  assertEquals(refus({ envois_jour: 1 }), "déjà 1 message WhatsApp aujourd'hui");
  assertEquals(refus({ envois_semaine: 4 }), "déjà 4 messages WhatsApp cette semaine");
  assertEquals(refus({}, true, new Date("2026-12-08T21:30:00Z")), "hors 9 h – 21 h (heure du posteur)");
  assertEquals(refus({ bloque: "contrat terminé" }), "relance bloquée : contrat terminé");
  assertEquals(refus({ injoignable: true }), "numéro injoignable (131026 / 130497 déjà reçu)");
  assertEquals(refus({ premiere_connexion_at: CONNECTE, handle: null }), "pas de @ TikTok sur le compte perso");
});

Deno.test("la langue : traduction si elle existe, sinon l'anglais (pt-BR, es-419, bs, no)", () => {
  const cas: [string | null, string][] = [
    ["hu", "hu"], ["sr", "sr"], ["sr-Latn", "sr"], ["fi", "fi"], ["bs", "hr"], ["hr", "hr"], ["lt", "lt"], ["pl", "pl"],
    ["es-419", "es"], ["es", "es"], ["it", "it"], ["sk", "sk"], ["pt-BR", "pt_BR"], ["pt", "pt_BR"], ["ro", "ro"], ["lv", "lv"],
    ["tr", "tr"], ["fr", "fr"], ["en", "en"], ["cs", "cs"], ["el", "el"], ["bg", "bg"], ["de", "de"], ["no", "nb"], ["nb", "nb"],
    ["ru", "ru"], ["nl", "nl"], ["da", "da"], ["sv", "sv"], ["ja", "en"], ["", "en"], [null, "en"],
  ];
  for (const [code, attendu] of cas) assertEquals(langueMellow(code), attendu, String(code));
});

Deno.test("chaque langue a son corps, son bouton et les 3 lignes ; aucun mot interdit ; règles de Meta", () => {
  assertEquals(Object.keys(TEXTES_MELLOW).sort(), [...LANGUES_MELLOW].sort());
  assertEquals(LANGUES_MELLOW.length, 24);
  for (const l of LANGUES_MELLOW) {
    const t = TEXTES_MELLOW[l];
    assertEquals(Object.keys(t.lignes).sort(), [...ETAPES_MELLOW].sort(), l);
    for (const e of ETAPES_MELLOW) {
      const ligne = t.lignes[e];
      assert(ligne.trim().length > 10, `${l} ${e}`);
      assert(!/[\n\r\t]/.test(ligne), `${l} ${e} : retour à la ligne`);
      assertEquals(motsInterdits(ligne), [], `${l} ${e}`);
      if (e === "tiktok_warmup") {
        assert(ligne.includes("@{handle}"), `${l} : @{handle}`);
        assert(ligne.includes("\"Start warmup\""), `${l} : "Start warmup" en anglais`);
      } else {
        assert(!ligne.includes("{handle}"), `${l} ${e}`);
      }
      if (e === "connexion") assert(ligne.includes("vik-studios-creators.com"), `${l} : domaine de l'email`);
      // 08/12 : une seule phrase, sans deux-points (le corps en a déjà un juste avant {{2}}).
      if (e === "premier_post") assert(!ligne.includes(":"), `${l} : deux-points dans la ligne du premier post`);
    }
    assertEquals(motsInterdits(t.corps), [], l);
    assertEquals(motsInterdits(t.bouton), [], l);
    const m = modeleMellowEtape(l);
    assertEquals(problemesModele(m), [], l);
    assertEquals(problemesTraduction(MODELE_MELLOW_ETAPE, m), [], l);
    // Le corps de chaque langue : les mêmes {{1}} puis {{2}}, une fois chacun.
    assertEquals([...t.corps.matchAll(/\{\{(\d+)\}\}/g)].map((x) => x[1]), ["1", "2"], l);
  }
});

Deno.test("le modèle mellow_next_step : UTILITY, bouton dashboard, dans aucune liste de soumission", () => {
  assertEquals(MODELE_MELLOW_ETAPE.nom, NOM_MODELE_MELLOW_ETAPE);
  assertEquals(MODELE_MELLOW_ETAPE.boutons.length, 1);
  assertEquals(MODELE_MELLOW_ETAPE.boutons[0].texte, "Open my dashboard");
  const listes = [...MODELES_V2, ...MODELES_RELANCES_V2, ...MODELES_SLACK_V3, MODELE_MELLOW_SETUP];
  assert(!listes.some((m) => m.nom === NOM_MODELE_MELLOW_ETAPE));
});

Deno.test("le @ est rempli, les variables sont sur une ligne, le texte anglais et traduit", () => {
  const f = faits({ premiere_connexion_at: CONNECTE, handle: "anna.study" });
  for (const l of LANGUES_MELLOW) {
    const m = messageMellow(f, l === "pt_BR" ? "pt-BR" : l)!;
    assertEquals(m.langue, l);
    assertEquals(m.etape, "tiktok_warmup");
    assert(m.variables[1].includes("@anna.study"), l);
    assert(!m.texte.includes("{handle}") && !m.texte.includes("{{"), l);
    for (const v of [...m.variables, ...m.variables_en]) assert(!/[\n\r\t]/.test(v), `${l} : ${v}`);
    assertEquals(motsInterdits(m.texte), [], l);
  }
  // Un @ déjà préfixé n'est pas doublé ; sans @, pas de ligne TikTok.
  assertEquals(ligneMellow("tiktok_warmup", "en", "@anna.study")?.includes("@@"), false);
  assertEquals(ligneMellow("tiktok_warmup", "en", null), null);
  assertEquals(messageMellow(faits({ premiere_connexion_at: CONNECTE, handle: null }), "hu"), null);
  // Prénom : le premier mot ; « there » sans prénom ; un prénom à retour à la ligne reste sur une ligne.
  const en = messageMellow(faits(), "en")!;
  assertEquals(en.texte, "Hi Anna, you haven't posted yet. Your next step to start earning: log in to your dashboard with the email we sent you " +
    "(vik-studios-creators.com).\n\nOpen your dashboard with the button below. Something blocking you? Reply here.");
  assertEquals(en.texte, en.texte_en);
  assertEquals(messageMellow(faits({ prenom: null }), "en")!.variables[0], "there");
  const hu = messageMellow(faits(), "hu")!;
  assert(hu.texte.startsWith("Szia Anna,"));
  assert(hu.texte_en.startsWith("Hi Anna,"));
});

Deno.test("le réglage : seul { mode: 'on' } allume l'envoi", () => {
  assert(relanceMellowAllumee({ mode: "on" }));
  for (const v of [null, undefined, true, "on", { mode: "off" }, { mode: "On" }, { actif: true }]) assert(!relanceMellowAllumee(v), String(v));
});
