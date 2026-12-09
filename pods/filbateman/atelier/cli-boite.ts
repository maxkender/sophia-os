// Usage : POD_JETON=… node atelier/cli-boite.ts [--limite 30] [--tout]
//
// BLEO, voie 2 (pods/ROUTINE.md §5) : la boîte du label, les familles
// gagnantes à décliner, dans l'ordre de l'OS (les générations 2 d'abord, puis
// les familles jamais déclinées, puis les verdicts les plus récents). Pour
// chaque ligne : la sorte (G1 : le titre du parent mot pour mot ; G2 : une
// accroche reformulée), le post parent (son id chez nous, pour retrouver ses
// fichiers, et le `parent_contenu_id` à déclarer), les déclinaisons déjà
// faites sur 3, ses meilleurs passages.
//
// En tête, la journée : les langues à livrer (0654 : celles où le label a un
// compte ; l'appel déclare au passage `LANGUES` à l'OS), puis le rattrapage
// (les posts gagnants à livrer dans une langue qui en manque, au plus la moitié
// du jour), puis la jauge. 0986 (décision de Max du 6/12) : le reste du jour
// va d'abord aux remakes des posts prouvés des comptes modèles (10 k ou plus,
// puis 5 k, puis 3 k quand il n'y en a plus : 1014, 1016 ; dans chaque palier,
// les récents qui ont marché d'abord : la liste « Posts prouvés à refaire »),
// puis aux déclinaisons de la boîte dans l'ordre ; le full test ne revient que
// quand il n'y a plus de post à refaire (l'alerte prévient avant).
//
// Dépôt (mode texte depuis le 01/12) : dans originaux/<id>.json, "type_bleo":
// "declinaison" et "parent_contenu_id": "<id complet>", ou "type_bleo":
// "full_test" (un post neuf d'un compte modèle, ou une accroche neuve).
// L'OS traduit le texte anglais dans les langues du label : le podz ne
// prépare plus de langue, il les déclare seulement (`LANGUES`).
// Un remake d'un podz en voie 1 (louaannee, saxum, filbateman) déclare en plus
// "remake_de": "<lien du post>", avec "type_bleo": "full_test".
// Sortie : donnees/boite.json (la réponse complète).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { appelPod, LANGUES } from "./api.ts";

type Passage = { langue: string; vues: number; r: number | null; url: string | null };
type Ligne = {
  rang: number;
  sorte: "g1" | "g2";
  accroche_attendue: "identique" | "reformulee";
  accroche: string | null;
  parent_contenu_id: string;
  faites: number;
  au_budget: boolean;
  parent: { titre: string | null; langue_source: string | null; generation: number | null; source_url: string | null; source_id: string | null } | null;
  post: Passage | null;
  passages: Passage[];
};
type Commande = { rang: number; source_id: string | null; titre: string | null; accroche: string | null; langues: string[]; en_attente: boolean };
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
  voie: 1 | 2;
  langues: { declarees: string[] | null; comptes: Record<string, number>; a_livrer: string[] | null } | null;
  rattrapage?: { du_jour: number; en_plus?: boolean; commandes: Commande[] };
  rythme?: { par_jour: number; rattrapage_du_jour: number; consommation: number; stock_jours: number | null; compte_le_plus_juste: string | null } | null;
  jauge: { familles_en_boite: number; semaines: number | null; part_full_test: number; par_jour: number; full_tests_du_jour: number };
  deposes_aujourdhui: { full_test: number; declinaison: number; sans_type: number; rattrapage?: number; remake?: number };
  remakes?: Remakes | null;
  boite: Ligne[];
};

const args = process.argv.slice(2);
const opt = (n: string) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);
const limite = Number(opt("--limite") ?? 30);

// Voie 2 (lot 4, 0655) : le rythme vient de l'OS, calculé sur les comptes du
// label ; pods/rythme.json ne garde que la pause (la clé est le nom du dossier).
let pause = false;
// 0986 : un podz en voie 1 de cette forme (louaannee, saxum, filbateman) n'a pas de rythme calculé : son
// `par_jour` de pods/rythme.json part avec l'appel (l'OS l'ignore quand il calcule le rythme).
let parJour: number | undefined;
try {
  const rythme = JSON.parse(readFileSync("../rythme.json", "utf8")) as Record<string, { pause?: boolean; par_jour?: number }>;
  const e = rythme[basename(process.cwd())];
  pause = e?.pause === true;
  if (e && !e.pause && typeof e.par_jour === "number" && e.par_jour > 0) parJour = e.par_jour;
} catch {
  // sans rythme.json : pas de pause
}

// Toutes les langues (Adrien, 08/12) : aucune langue déclarée (une déclaration ouvrirait le palier 1).
const r = await appelPod<Reponse>({ action: "boite", limite, ...(LANGUES.length ? { langues: [...LANGUES] } : {}), ...(parJour ? { par_jour: parJour } : {}) });
if (!r.ok) throw new Error(r.error);
mkdirSync("donnees", { recursive: true });
writeFileSync("donnees/boite.json", JSON.stringify(r, null, 1));

console.log(r.voie === 2
  ? "Voie 2 (remakes) : suis pods/ROUTINE.md §5."
  : "Attention : l'OS range ce podz en voie 1 (originaux) : suis pods/ROUTINE.md §4.");
if (pause) console.log("PAUSE (pods/rythme.json) : ne livre rien aujourd'hui, mesure seulement (pods/ROUTINE.md §2).");
const k = (n: number | null | undefined) => (n == null ? "—" : n >= 1000 ? `${Math.round(n / 100) / 10} k` : String(n));
const j = r.jauge;
const deja = r.deposes_aujourdhui;
const rattrapage = r.rattrapage ?? { du_jour: 0, commandes: [] };
const rattrapagesFaits = deja.rattrapage ?? 0;
const rattrapagesRestants = Math.max(0, rattrapage.du_jour - rattrapagesFaits);
const fullTestsRestants = Math.max(0, j.full_tests_du_jour - deja.full_test);
// 0655 : le rattrapage s'ajoute au rythme calculé (avant : il en prenait une part).
const partRattrapage = rattrapage.en_plus ? 0 : Math.max(rattrapage.du_jour, rattrapagesFaits);
const resteDuJour = Math.max(
  0,
  j.par_jour - partRattrapage - Math.max(j.full_tests_du_jour, deja.full_test) - deja.declinaison - deja.sans_type,
);
// 0986 (décision de Max du 6/12) : ce reste va d'abord aux posts prouvés du compte modèle, puis
// aux déclinaisons ; le full test revient quand il n'y a plus rien à refaire (avant, le guichet le
// refuse : remakes_a_faire). En voie 1 (louaannee, saxum, filbateman), un remake est un full test déclaré.
const rm = r.remakes ?? null;
const remakesDuJour = Math.min(rm?.restants ?? 0, resteDuJour);
const declinaisonsDuJour = Math.max(0, resteDuJour - remakesDuJour);
const remakesFaits = r.voie === 1 ? (deja.remake ?? 0) : deja.sans_type;
const fullTestsFaits = Math.max(0, deja.full_test - (r.voie === 1 ? (deja.remake ?? 0) : 0));
if (r.rythme) {
  console.log(`Rythme du jour (calculé par l'OS) : ${r.rythme.par_jour} livraison(s)` +
    (rattrapage.du_jour ? ` + ${rattrapage.du_jour} rattrapage(s)` : "") +
    `. Pourquoi : chaque compte du label en poste ${r.rythme.consommation} par jour` +
    (r.rythme.compte_le_plus_juste
      ? ` ; le plus juste, ${r.rythme.compte_le_plus_juste}, a ${r.rythme.stock_jours} jour(s) de posts jamais publiés.`
      : "."));
}
if (r.langues?.a_livrer) {
  const comptes = Object.entries(r.langues.comptes).map(([l, n]) => `${l} ${n}`).join(" · ") || "aucun";
  console.log(`Langues du label : ${r.langues.a_livrer.join(", ") || "aucune"} (comptes : ${comptes}) ; l'OS y traduit chaque original.`);
}
// 0781 : une langue ouverte (Adrien, Max ou la soupape) que cet atelier ne sait pas encore produire.
const aPreparer = (r.langues as { a_preparer?: string[] | null } | null)?.a_preparer ?? [];
if (aPreparer.length) {
  console.log(`Langues ouvertes, pas encore dans LANGUES (atelier/api.ts) : ${aPreparer.join(", ")}. Mode texte : rien à traduire (l'OS traduit), ajoute-les seulement à LANGUES.`);
}
if (rattrapage.commandes.length) {
  console.log(`\nRattrapage : ${rattrapage.commandes.length} post(s) gagnant(s) à livrer dans une langue qui en manque ; ` +
    `aujourd'hui ${rattrapagesRestants} d'abord (déjà fait : ${rattrapagesFaits}).`);
  for (const c of rattrapage.commandes.slice(0, Math.max(rattrapagesRestants + 2, 3))) {
    console.log(`  #${c.rang} ${c.source_id ?? "?"} → ${c.langues.join(", ")}${c.en_attente ? " (déjà déposé, attend la validation)" : ""} · « ${c.titre ?? c.accroche ?? "—"} »`);
    // Mode texte : l'OS traduit l'original dans chaque langue du label ; un ancien remake (lo-001) ne se complète plus.
    console.log("     (mode texte : rien à livrer, l'OS traduit ; signale-le si la langue manque toujours)");
  }
}
console.log("");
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
  if (rm.restants > 0 && j.par_jour > 0) console.log(r.voie === 1
    ? "   Dépôt d'un remake : \"type_bleo\": \"full_test\" et \"remake_de\": \"<lien du post>\" (le quota de " +
      "full tests ne le retient pas ; refusé s'il est déjà refait ou dans le label : prends le suivant)."
    : "   Remake : ta commande de remake habituelle, le lien du post en source ; il sort de la liste dès qu'il est livré.");
}
console.log(`\nDéjà déposé aujourd'hui : ${rattrapagesFaits} rattrapage(s), ${remakesFaits} remake(s) du compte modèle, ` +
  `${deja.declinaison} déclinaison(s), ${fullTestsFaits} full test(s)`);
console.log(`Reste à faire, dans l'ordre : ${rattrapagesRestants} rattrapage(s), ${remakesDuJour} remake(s) des posts prouvés ` +
  `(liste ci-dessus), ${declinaisonsDuJour} déclinaison(s) de la boîte (ci-dessous, dans l'ordre)` +
  (rm && rm.restants > 0
    ? " ; aucun full test tant qu'il reste des posts à refaire."
    : ` ; ${fullTestsRestants} full test(s), et s'il ne reste ni remake ni déclinaison, des full tests.`));
if (!r.boite.length) {
  console.log(rm && rm.restants > 0
    ? "\nBoîte vide : le reste du jour en remakes des posts prouvés (liste ci-dessus)."
    : "\nBoîte vide : le reste du jour en full tests (à signaler dans le compte rendu).");
}

for (const l of r.boite.slice(0, args.includes("--tout") ? r.boite.length : Math.max(declinaisonsDuJour + 3, 5))) {
  const sorte = l.sorte === "g2" ? "G2 · accroche à REFORMULER (même promesse, autres mots)" : "G1 · titre du parent MOT POUR MOT";
  console.log(`\n#${l.rang} ${sorte} · ${l.faites}/3 faites${l.au_budget ? " · famille au budget (partira plus tard)" : ""}`);
  console.log(`   parent : ${l.parent?.source_id ?? "?"} · parent_contenu_id ${l.parent_contenu_id}` +
    ` (génération ${l.parent?.generation ?? 0}, langue du titre : ${l.parent?.langue_source ?? "?"})`);
  console.log(`   titre du parent : « ${l.parent?.titre ?? "—"} »`);
  console.log(`   accroche de la famille : « ${l.accroche ?? "—"} »`);
  if (l.parent?.source_url) console.log(`   post modèle : ${l.parent.source_url}`);
  if (l.post) console.log(`   meilleur passage (${l.post.langue}, ${k(l.post.vues)} vues, r ${l.post.r ?? "—"}) ${l.post.url ?? ""}`);
  if (l.passages.length) {
    console.log(`   passages : ${l.passages.map((p) => `${p.langue} ${k(p.vues)} (r ${p.r ?? "—"})`).join(" · ")}`);
  }
}
