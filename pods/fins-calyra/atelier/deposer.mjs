// Dépose la banque de la slide de fin Calyra à l'OS (1078), par la fonction Edge `pods` et le jeton du podz
// remakes_louaannee (son label sert Calyra). Le jeton vient de l'environnement, jamais d'un fichier.
//
//   POD_JETON=… npm run etat                       les modèles déjà déposés et leurs langues
//   POD_JETON=… npm run deposer                    tout ce qui manque (rendu à la volée)
//   POD_JETON=… npm run deposer -- --modeles tel-bol-saumon --langues fr,en
//   POD_JETON=… npm run deposer -- --remplacer     redépose aussi ce qui est déjà là (un modèle redessiné)
//
// Rien n'est servi tant que le label n'a pas la slide de fin allumée (page Labels & applications) et qu'un post
// n'est pas coché « remplacer » ou « ajouter » dans la Bible (« À cocher »).
import { imageModele, LANGUES, MODELES, referenceModele } from "./rendu.mjs";

const POD = "remakes_louaannee";
const URL_DEFAUT = "https://mbikecieskoobeizixig.supabase.co";

async function appelPod(corps) {
  const jeton = process.env.POD_JETON;
  if (!jeton) throw new Error("POD_JETON manquant");
  const r = await fetch(`${process.env.SUPABASE_URL ?? URL_DEFAUT}/functions/v1/pods`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-pod-jeton": jeton },
    body: JSON.stringify({ pod: POD, ...corps }),
  });
  const json = await r.json().catch(() => ({ ok: false, error: `HTTP ${r.status}` }));
  if (!r.ok && json.ok !== false) return { ...json, ok: false, error: `HTTP ${r.status}` };
  return json;
}

const args = process.argv.slice(2);
const valeur = (nom) => {
  const i = args.indexOf(nom);
  return i >= 0 ? (args[i + 1] ?? "").split(",").filter(Boolean) : null;
};

const etat = await appelPod({ action: "fin_app_etat" });
if (!etat.ok) throw new Error(`état : ${etat.error}`);

if (args.includes("--etat")) {
  console.log(`${etat.application.nom} : ${etat.modeles.length} modèle(s) déposé(s) sur ${MODELES.length}`);
  for (const m of etat.modeles) {
    const manque = LANGUES.filter((l) => !m.langues.includes(l));
    console.log(`  ${m.cle} (${m.variante}) : ${m.langues.length}/${LANGUES.length} langues${m.reference ? "" : ", sans référence"}${manque.length ? ` — manque ${manque.join(", ")}` : ""}${m.actif ? "" : " — inactif"}`);
  }
  process.exit(0);
}

const remplacer = args.includes("--remplacer");
const langues = valeur("--langues") ?? LANGUES;
const cles = valeur("--modeles");
const modeles = cles ? MODELES.filter((m) => cles.includes(m.cle)) : MODELES;
const deja = new Map(etat.modeles.map((m) => [m.cle, m]));

const envoyer = async (modele, langue, canvas) => {
  const r = await appelPod({
    action: "fin_app_image",
    cle: modele.cle,
    photo: modele.photo,
    variante: modele.variante,
    langue,
    jpeg_base64: canvas.toBuffer("image/jpeg", 90).toString("base64"),
  });
  if (!r.ok) throw new Error(`${modele.cle} ${langue} : ${r.error}`);
};

let n = 0;
for (const mo of modeles) {
  const avant = deja.get(mo.cle);
  if (remplacer || !avant?.reference) {
    await envoyer(mo, "reference", await referenceModele(mo));
    n += 1;
  }
  for (const l of langues) {
    if (!remplacer && avant?.langues.includes(l)) continue;
    await envoyer(mo, l, await imageModele(mo, l));
    n += 1;
  }
  console.log(`${mo.cle} : fait`);
}
console.log(`${n} image(s) déposée(s).`);
