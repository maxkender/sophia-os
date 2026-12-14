import { assert, assertEquals } from "jsr:@std/assert@1";
import {
  ceQueMellowDemande, CORPS_MELLOW_NOUVEAU, emailMellowNouveau, emailRenvoiInvitation, langueEnvoiMellowNouveau, LANGUES_MELLOW_NOUVEAU,
  ligneRappelMellow, modeleMellowNouveau, paragrapheBienvenueMellow,
} from "./mellow_nouveaux.ts";
import { motsInterdits, problemesModele, problemesTraduction } from "./whatsapp_modeles_v2.ts";
import { aideDejaDite } from "./ruul.ts";

// Ce que Max ne veut jamais lire dans un texte pour un nouveau posteur.
const INTERDITS = [/moving our payments/i, /moving to mellow/i, /sorry/i, /extra step/i, /already (done|validated)/i, /are kept/i, /support@mellow/i];

function propre(t: string) {
  for (const re of INTERDITS) assert(!re.test(t), `texte interdit ${re} : ${t}`);
  assertEquals(motsInterdits(t), []);
}

Deno.test("ce que Mellow demande : numéro fiscal, pas besoin d'être indépendant, Visa / Mastercard", () => {
  const t = ceQueMellowDemande("PL");
  assert(/tax number/.test(t) && /national ID number/.test(t));
  assert(/don't need to be self-employed or to have a company/.test(t));
  assert(/Visa or Mastercard/.test(t));
  assert(/PESEL/.test(t));
  assert(/self-employed/.test(ceQueMellowDemande(null)));
});

Deno.test("Hongrie : jamais « pas besoin d'être indépendant », l'adóazonosító jel", () => {
  const t = ceQueMellowDemande("hu");
  assert(!/self-employed|company/i.test(t));
  assert(/adóazonosító jel/.test(t));
  for (const x of [
    paragrapheBienvenueMellow({ email: "a@b.co", pays: "HU", checklist: "https://x" }),
    ligneRappelMellow({ email: "a@b.co", pays: "HU" }),
    emailMellowNouveau({ prenom: "Ana", pays: "HU", email: "a@b.co", etape: "invitation", prochaine: "x" }).corps,
    emailRenvoiInvitation({ prenom: "Ana", pays: "HU", email: "a@b.co", lien: "https://my.mellow.io/x" }).corps,
    CORPS_MELLOW_NOUVEAU.hu,
  ]) assert(!/self-employed|company|vállalkoz/i.test(x), x);
});

Deno.test("les textes des nouveaux : une seule consigne de contact (Help), le renvoi, rien d'interdit", () => {
  const mail = emailMellowNouveau({ prenom: "Ana", pays: "RO", email: "ana@example.com", etape: "invitation", prochaine: "tell us and we'll send it again" });
  propre(mail.corps);
  assert(!/tell us/i.test(mail.corps));
  assert(/Resend my Mellow invitation/.test(mail.corps));
  assert(aideDejaDite(mail.corps));
  assertEquals(mail.corps.match(/Help/g)?.length, 1);
  propre(paragrapheBienvenueMellow({ email: "ana@example.com", pays: "RO", checklist: "https://x" }));
  propre(ligneRappelMellow({ email: "ana@example.com", pays: "RO" }));
  const renvoi = emailRenvoiInvitation({ prenom: "Ana", pays: "RO", email: "ana@example.com", lien: "https://my.mellow.io/registration/invite?x=1" });
  propre(renvoi.corps);
  assert(renvoi.corps.includes("https://my.mellow.io/registration/invite?x=1"));
  assert(aideDejaDite(renvoi.corps));
});

Deno.test("le modèle WhatsApp : valide dans ses 24 langues, mêmes variables et bouton, rien d'interdit", () => {
  const en = modeleMellowNouveau("en");
  assertEquals(en.nom, "mellow_setup_new_poster");
  assertEquals(problemesModele(en), []);
  assertEquals(LANGUES_MELLOW_NOUVEAU.length, 24);
  for (const l of LANGUES_MELLOW_NOUVEAU) {
    const m = modeleMellowNouveau(l);
    assertEquals(problemesModele(m), [], l);
    if (l !== "en") assertEquals(problemesTraduction(en, m), [], l);
    propre(m.corps);
    assert(m.corps.includes("Resend my Mellow invitation"), l);
    assert(/Visa/.test(m.corps) && /Mastercard/.test(m.corps), l);
  }
});

Deno.test("la langue d'envoi : la sienne si approuvée, sinon l'anglais ; Hongrie : le hongrois ou rien", () => {
  const tout = new Set(["en", "hu", "pl", "pt_BR"]);
  assertEquals(langueEnvoiMellowNouveau({ pays: "PL", langue: "pl", approuvees: tout }), "pl");
  assertEquals(langueEnvoiMellowNouveau({ pays: "BR", langue: "pt-BR", approuvees: tout }), "pt_BR");
  assertEquals(langueEnvoiMellowNouveau({ pays: "RO", langue: "ro", approuvees: tout }), "en");
  assertEquals(langueEnvoiMellowNouveau({ pays: "RO", langue: "ro", approuvees: new Set() }), null);
  assertEquals(langueEnvoiMellowNouveau({ pays: "HU", langue: "en", approuvees: tout }), "hu");
  assertEquals(langueEnvoiMellowNouveau({ pays: "HU", langue: "hu", approuvees: new Set(["en"]) }), null);
});
