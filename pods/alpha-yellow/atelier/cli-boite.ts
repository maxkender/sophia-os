// Usage : POD_JETON=… node atelier/cli-boite.ts [--limite 30] [--tout]
//
// BLEO (L4) : la boîte du label, ce que le podz décline aujourd'hui. Dans
// l'ordre de l'OS : les générations 2 d'abord, puis les familles jamais
// déclinées, puis les verdicts les plus récents. Pour chaque ligne : la sorte
// (G1 : l'accroche du parent mot pour mot ; G2 : l'accroche reformulée), le
// parent à déclarer au dépôt, les déclinaisons déjà faites sur 3, et le post
// parent tel que posté (slides, vues, r).
//
// En tête, la jauge et ce qui est déjà déposé. 0986 (décision de Max du 6/12) :
// le podz ne livre que sur un besoin du label (plus d'imports, ou un manque au
// dernier plan : « Besoin du label »), d'abord les remakes des posts prouvés de
// son compte modèle (10 k ou plus, les récents qui ont marché d'abord : la liste
// « Posts prouvés à refaire »), puis les déclinaisons de la boîte dans l'ordre ;
// le full test ne revient que quand il n'y a plus de post à refaire.
// Une famille « au budget » passe beaucoup en ce moment : la décliner quand
// même si elle est en tête, ses déclinaisons partiront plus tard.
//
// Dépôt : dans originaux/<id>.json, "type_bleo": "full_test" ou
// "type_bleo": "declinaison" avec "parent_contenu_id": "<id complet>".
// Un remake : "type_bleo": "full_test" et "remake_de": "<lien du post>".
// Images du parent : npm run images -- --depuis <id8 du parent>.
// Sortie : donnees/boite.json (la réponse complète).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { appelPod } from "./api.ts";

type Slide = { position: number; texte: string | null; appli: boolean; image: string | null };
type Passage = { langue: string; vues: number; r: number | null; url: string | null };
type Ligne = {
  rang: number;
  sorte: "g1" | "g2";
  accroche_attendue: "identique" | "reformulee";
  accroche: string | null;
  parent_contenu_id: string;
  faites: number;
  au_budget: boolean;
  parent: { titre: string | null; langue_source: string | null; generation: number | null } | null;
  post: (Passage & { slides: Slide[] }) | null;
  passages: Passage[];
};
// 0986 (décision de Max du 6/12) : les posts prouvés des comptes modèles qui restent à refaire.
type Remakes = {
  etat: "remakes" | "alerte" | "full_test" | "sans_modele";
  message: string;
  modeles: string[];
  prouves: number;
  refaits: number;
  importes: number;
  ecartes: number;
  restants: number;
  restants_recents: number;
  restants_50k: number;
  jours_restants: number | null;
  du_jour: number;
  suivants: { url: string; compte: string; vues: number; publie_le: string | null; recent: boolean; legende: string | null }[];
};
type Reponse = {
  jour: string;
  podz_bleo: boolean;
  jauge: { familles_en_boite: number; semaines: number | null; part_full_test: number; par_jour: number; full_tests_du_jour: number };
  deposes_aujourdhui: { full_test: number; declinaison: number; sans_type: number; remake?: number };
  remakes?: Remakes | null;
  // 0986 : le besoin du label (null : la règle ne s'applique pas à ce podz).
  besoin?: { par_jour: number | null; raison: string } | null;
  boite: Ligne[];
};

const args = process.argv.slice(2);
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const limite = Number(opt("--limite") ?? 30);

// Le rythme du podz (pods/rythme.json, tenu par le chef) : la clé est le nom du dossier.
let parJour: number | undefined;
try {
  const rythme = JSON.parse(readFileSync("../rythme.json", "utf8")) as Record<string, { par_jour?: number; pause?: boolean }>;
  const r = rythme[basename(process.cwd())];
  if (r && !r.pause && typeof r.par_jour === "number") parJour = r.par_jour;
} catch {
  // sans rythme.json : l'OS prend le rythme mesuré sur 7 jours
}

const r = await appelPod<Reponse>({ action: "boite", limite, ...(parJour ? { par_jour: parJour } : {}) });
if (!r.ok) throw new Error(r.error);
mkdirSync("donnees", { recursive: true });
writeFileSync("donnees/boite.json", JSON.stringify(r, null, 1));

console.log(r.podz_bleo
  ? "Podz sur BLEO : oui — suis pods/ROUTINE.md §4 (voie 1)."
  : "Podz sur BLEO : pas encore — aujourd'hui, suis pods/ROUTINE-avant-bleo.md (la boîte ci-dessous est pour information).");
const k = (n: number | null | undefined) => (n == null ? "—" : n >= 1000 ? `${Math.round(n / 100) / 10} k` : String(n));
const j = r.jauge;
const deja = r.deposes_aujourdhui;
// 0986 (décision de Max du 6/12) : d'abord les posts prouvés du compte modèle (un remake est un full
// test qui déclare "remake_de"), puis les déclinaisons ; le full test revient quand il n'y a plus
// rien à refaire (avant, le guichet le refuse : remakes_a_faire).
const rm = r.remakes ?? null;
const remakesFaits = deja.remake ?? 0;
const fullTestsFaits = Math.max(0, deja.full_test - remakesFaits);
const resteDuJour = Math.max(0, j.par_jour - deja.full_test - deja.declinaison);
const remakesDuJour = Math.min(rm?.restants ?? 0, resteDuJour);
const fullTestsRestants = Math.min(Math.max(0, j.full_tests_du_jour - fullTestsFaits), resteDuJour - remakesDuJour);
const declinaisonsRestantes = Math.max(0, resteDuJour - remakesDuJour - fullTestsRestants);
if (r.besoin) {
  console.log(`Besoin du label (0986) : ${r.besoin.raison}` +
    (r.besoin.par_jour == null ? "." : ` → ${j.par_jour} livraison(s) aujourd'hui.`));
}
console.log(`Boîte du ${r.jour} : ${j.familles_en_boite} famille(s) gagnante(s) à décliner` +
  (j.semaines == null ? "" : `, ${j.semaines} semaine(s) d'avance`));
console.log(`Jauge : ${Math.round(j.part_full_test * 100)} % de full tests → aujourd'hui ${j.full_tests_du_jour} full test(s) sur ${j.par_jour}`);
// 0986 : les posts prouvés des comptes modèles à refaire, les récents qui ont marché d'abord.
if (rm) {
  const etat = {
    remakes: "remakes d'abord",
    alerte: "ALERTE : bientôt plus de remake",
    full_test: "plus de remake à faire",
    sans_modele: "aucun compte modèle relevé",
  }[rm.etat] ?? rm.etat;
  console.log(`\nPosts prouvés à refaire (${etat}) : ${rm.restants} post(s) à refaire (par paliers de vues, le plus haut d'abord) de ` +
    `${rm.modeles.map((c) => `@${c}`).join(", ") || "aucun compte modèle"}, dont ${rm.restants_recents} récent(s) ` +
    `et ${rm.restants_50k} à 50 k ou plus ; ${rm.refaits} refait(s), ${rm.importes} déjà dans le label, ${rm.ecartes} écarté(s).`);
  console.log(`   ${rm.message}.`);
  if (rm.etat === "alerte") {
    console.log("   ALERTE : écris-le en tête de ton compte rendu (« plus que " + rm.restants +
      " posts à refaire, le podz va passer en full test ») : le chef relève les comptes modèles ou en ajoute un.");
  }
  for (const p of rm.suivants.slice(0, Math.max(remakesDuJour + 2, 5))) {
    console.log(`   ${p.recent ? "RÉCENT · " : ""}${k(p.vues)} vues · @${p.compte} · ${p.publie_le ? p.publie_le.slice(0, 10) : "?"} · ${p.url}`);
    if (p.legende) console.log(`      « ${p.legende.replace(/\s+/g, " ").slice(0, 110)} »`);
  }
  if (rm.restants > 0 && j.par_jour > 0) console.log("   Dépôt d'un remake : \"type_bleo\": \"full_test\" et \"remake_de\": \"<lien du post>\" (le quota de " +
    "full tests ne le retient pas ; refusé s'il est déjà refait ou dans le label : prends le suivant).");
}
console.log(`\nDéjà déposé aujourd'hui : ${remakesFaits} remake(s), ${deja.declinaison} déclinaison(s), ${fullTestsFaits} full test(s)` +
  (deja.sans_type ? `, ${deja.sans_type} sans type_bleo` : ""));
if (j.par_jour <= 0) {
  console.log("Rien à livrer aujourd'hui : le label n'en a pas besoin (Besoin du label ci-dessus). Fais seulement le compte rendu.");
} else {
  console.log(`Reste à faire, dans l'ordre : ${remakesDuJour} remake(s) des posts prouvés (liste ci-dessus), ` +
    `${declinaisonsRestantes} déclinaison(s) dans l'ordre ci-dessous, ${fullTestsRestants} full test(s)` +
    (rm && rm.restants > 0 ? " (aucun tant qu'il reste des posts à refaire)." : "."));
}
if (!r.boite.length && j.par_jour > 0) {
  console.log(rm && rm.restants > 0
    ? "\nBoîte vide : le reste du jour en remakes des posts prouvés (liste ci-dessus)."
    : "\nBoîte vide : uniquement des full tests aujourd'hui (à signaler dans le compte rendu).");
}

for (const l of r.boite.slice(0, args.includes("--tout") ? r.boite.length : Math.max(declinaisonsRestantes + 3, 5))) {
  const sorte = l.sorte === "g2" ? "G2 · accroche à REFORMULER (même promesse, autres mots)" : "G1 · accroche du parent MOT POUR MOT";
  console.log(`\n#${l.rang} ${sorte} · ${l.faites}/3 faites${l.au_budget ? " · famille au budget (partira plus tard)" : ""}`);
  console.log(`   parent_contenu_id : ${l.parent_contenu_id}  (génération ${l.parent?.generation ?? 0}, ${l.parent?.langue_source ?? "?"})`);
  console.log(`   accroche de la famille : « ${l.accroche ?? "—"} »`);
  if (l.post) {
    console.log(`   post parent (${l.post.langue}, ${k(l.post.vues)} vues, r ${l.post.r ?? "—"}) ${l.post.url ?? ""}`);
    for (const s of l.post.slides) {
      console.log(`     ${s.position}. ${s.appli ? "[appli] " : ""}${(s.texte ?? "").replace(/\s+/g, " ").slice(0, 140)}`);
    }
  }
  if (l.passages.length) {
    console.log(`   meilleurs passages : ${l.passages.map((p) => `${p.langue} ${k(p.vues)} (r ${p.r ?? "—"})`).join(" · ")}`);
  }
  console.log(`   images : npm run images -- --depuis ${l.parent_contenu_id.slice(0, 8)}`);
}
