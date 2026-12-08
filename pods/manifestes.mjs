#!/usr/bin/env node
// Les posts des comptes modèles des podz : relevé Apify, base de l'OS, manifestes.
//
// Décidé par Max le 6/12 (P90) : le manifeste d'un podz garde TOUS les posts à
// 10 k ou plus de ses comptes modèles, pas seulement ses 30 plus vus. Le lundi
// et le jeudi (tâche planifiée « Podz : relevé des comptes modèles »), on relève
// leurs derniers posts : les nouveaux entrent, et les vues des récents sont
// remises à jour. Un post récent qui passe 10 k devient prouvé et part en tête
// de la liste à refaire (0986 : « les récents qui ont marché d'abord », reposter
// un post récent qui a marché est ce qui rapporte le plus de vues). Ce script :
//   1. relève les posts des comptes modèles des podz actifs (Apify,
//      clockworks~tiktok-scraper). Les comptes modèles d'un podz : `pods.modeles`
//      (la Bible des comptes les ajoute et les retire, 0985) ; s'il est vide (un
//      podz tout juste créé), les comptes de son manifeste et les @ de son nom ;
//   2. les écrit dans la base (`podz_posts_modeles`, migrations 0982 et 0984),
//      d'où le compteur de la page Podz : posts prouvés qui restent à refaire ;
//   3. ajoute au manifeste (`sources/manifeste.json`) les posts à 10 k ou plus
//      qui n'y sont pas encore (ceux de ce relevé, et ceux que l'OS a relevés
//      depuis le dernier passage : 1020, un compte ajouté est relevé tout de
//      suite par la fonction pods), là où il range déjà les siens (`posts`, ou
//      `comptes[].posts`), au format de ses posts (`ajoute_par` dit quel relevé
//      les a trouvés). Les posts déjà dans le manifeste ne changent pas. Un podz
//      sans manifeste (alpha_male, rh…) n'a que la base.
//
// Le genre : un podz ne refait que des diaporamas, sauf si son manifeste dit
// `posts_prouves.videos: true` (décidé au relevé complet : au moins 2 vidéos et
// 10 % des posts qu'il a déjà, ou de ceux qu'il a refaits ; coolgirl, inkform
// et recetas le 6/12). Les autres posts sont gardés en base, non retenus.
//
// Depuis la racine du dépôt :
//   NODE_USE_ENV_PROXY=1 node pods/manifestes.mjs --compter            nombre de posts de chaque compte modèle
//   NODE_USE_ENV_PROXY=1 node pods/manifestes.mjs --complet [podz…]    tout le compte modèle (lancement d'un podz)
//   NODE_USE_ENV_PROXY=1 node pods/manifestes.mjs --hebdo [podz…]      lundi et jeudi : les derniers posts des comptes
//                                                                      qui publient encore (un compte jamais
//                                                                      relevé l'est en entier)
// Options : --essai (n'écrit rien), --sans-base (les manifestes seulement),
// --relu <fichier> (reprend un relevé gardé, sans rappeler Apify), --max <n>
// (posts par compte ; 1000 en complet, 30 en hebdo), --actifs-depuis <jours>
// (hebdo : 45).
// [podz…] : slugs (originaux_milly) ou noms de dossiers (milly) ; tous les
// podz actifs sinon.
//
// Accès : Apify par le proxy de la session (aucun jeton dans ce fichier) ; la
// base par son API REST, avec la clé lue dans SECRET_KEY_SUPABASE_SOPHIA_OS
// (jamais écrite ni affichée).
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = dirname(fileURLToPath(import.meta.url));
const ACTEUR = "clockworks~tiktok-scraper";
const APIFY = "https://api.apify.com/v2";
const BASE = process.env.SUPABASE_URL ?? "https://mbikecieskoobeizixig.supabase.co";
const SEUIL = 10_000;
const AUJOURDHUI = new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------------------
// Arguments
// ---------------------------------------------------------------------------
const args = process.argv.slice(2);
const mode = args.includes("--complet") ? "complet" : args.includes("--hebdo") ? "hebdo" : args.includes("--compter") ? "compter" : null;
if (!mode) {
  console.error("Précise --compter, --complet ou --hebdo (voir l'en-tête du script).");
  process.exit(2);
}
const essai = args.includes("--essai");
const sansBase = essai || args.includes("--sans-base");
function valeur(nom, defaut) {
  const i = args.indexOf(nom);
  return i >= 0 && args[i + 1] ? Number(args[i + 1]) : defaut;
}
const maxParCompte = valeur("--max", mode === "hebdo" ? 30 : 1000);
const actifsDepuis = valeur("--actifs-depuis", 45);
const choisis = args.filter((a, i) => !a.startsWith("--") && !["--max", "--actifs-depuis", "--relu"].includes(args[i - 1]));

if (process.env.HTTPS_PROXY && process.env.NODE_USE_ENV_PROXY !== "1") {
  console.error("Lance-le avec NODE_USE_ENV_PROXY=1 devant node : sans ça, fetch ignore le proxy de la session.");
  process.exit(2);
}
const CLE = process.env.SECRET_KEY_SUPABASE_SOPHIA_OS;
if (!CLE && mode !== "compter") {
  console.error("SECRET_KEY_SUPABASE_SOPHIA_OS manquante : impossible d'écrire dans la base.");
  process.exit(2);
}

// ---------------------------------------------------------------------------
// Les podz, leurs manifestes et leurs comptes modèles
// ---------------------------------------------------------------------------
const pseudo = (s) => String(s ?? "").trim().replace(/^@+/, "").toLowerCase();
const idDeUrl = (url) => (String(url ?? "").match(/\/(?:photo|video)\/(\d{10,25})/) ?? [])[1] ?? null;
/** La page TikTok d'un son (« …/music/original-sound-7702257341650995981 ») : les outils des podz la lisent (mentalapp). */
const urlMusique = (m) => {
  if (!m?.id) return null;
  const nom = String(m.titre ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return `https://www.tiktok.com/music/${nom || "son"}-${m.id}`;
};
/** Le lien d'un post : `/photo/` pour un diaporama, comme dans les manifestes. */
const urlDe = (p) => `https://www.tiktok.com/@${p.compte}/${p.diaporama ? "photo" : "video"}/${p.tiktok_id}`;
/** Les @ du nom d'un podz (« Remakes @fathom0g (Sophia) »), comme 0785. */
const comptesDuNom = (nom) => [...String(nom ?? "").matchAll(/@([A-Za-z0-9._]+)/g)].map((m) => pseudo(m[1]).replace(/\.+$/, "")).filter(Boolean);

function slugDuPodz(dossier) {
  const api = join(RACINE, dossier, "atelier", "api.ts");
  if (!existsSync(api)) return null;
  const t = readFileSync(api, "utf8");
  return (t.match(/POD\s*=\s*["']([^"']+)/) ?? t.match(/pod:\s*["']([^"']+)/) ?? [])[1] ?? null;
}

/** Les dossiers des podz (pods/<dossier>/atelier/api.ts), par slug. */
function dossiersParSlug() {
  const m = new Map();
  for (const dossier of readdirSync(RACINE).sort()) {
    const slug = slugDuPodz(dossier);
    if (slug && !m.has(slug)) m.set(slug, dossier);
  }
  return m;
}

function lireManifeste(dossier) {
  const chemin = dossier && join(RACINE, dossier, "sources", "manifeste.json");
  if (!chemin || !existsSync(chemin)) return null;
  const texte = readFileSync(chemin, "utf8");
  return { chemin, texte, manifeste: JSON.parse(texte) };
}

/** Tous les posts TikTok d'un manifeste, où qu'il les range (`posts`, `comptes[].posts`, `les_plus_vus`…). */
function postsDuManifeste(m) {
  const posts = [];
  const parcourir = (v) => {
    if (Array.isArray(v)) v.forEach(parcourir);
    else if (v && typeof v === "object") {
      if (idDeUrl(v.url)) posts.push(v);
      Object.values(v).forEach(parcourir);
    }
  };
  parcourir(m);
  return posts;
}

/** Les comptes d'un manifeste : `compte`, `comptes`, et le compte des posts de `posts` et de `comptes[].posts`. */
function comptesDuManifeste(m) {
  const comptes = new Set();
  if (m.compte) comptes.add(pseudo(m.compte));
  const principaux = [...(Array.isArray(m.posts) ? m.posts : [])];
  for (const c of Array.isArray(m.comptes) ? m.comptes : []) {
    if (typeof c === "string") comptes.add(pseudo(c));
    else if (c && typeof c === "object") {
      comptes.add(pseudo(c.compte ?? c.pseudo ?? c.nom));
      if (Array.isArray(c.posts)) principaux.push(...c.posts);
    }
  }
  for (const p of principaux) {
    if (p?.compte) comptes.add(pseudo(p.compte));
    const x = String(p?.url ?? "").match(/tiktok\.com\/@([^/?]+)\//);
    if (x) comptes.add(pseudo(x[1]));
  }
  comptes.delete("");
  return comptes;
}

/** Les identifiants TikTok déjà dans un manifeste, où qu'ils soient. */
function idsDuManifeste(m) {
  return new Set(postsDuManifeste(m).map((p) => (p.id && /^\d{10,25}$/.test(String(p.id)) ? String(p.id) : idDeUrl(p.url))).filter(Boolean));
}

/**
 * Les podz à relever et leurs comptes modèles : `pods.modeles`, ou, s'il est vide, les comptes de leur manifeste et
 * les @ de leur nom. Sans la clé de la base (--compter seulement), les podz qui ont un manifeste.
 */
async function lirePodz() {
  const parSlug = dossiersParSlug();
  const lignes = CLE
    ? await rest("pods?select=slug,nom,actif,modeles&order=slug")
    : [...parSlug.keys()].map((slug) => ({ slug, nom: "", actif: true, modeles: [] }));
  const liste = [];
  for (const l of lignes) {
    const dossier = parSlug.get(l.slug) ?? null;
    const garde = choisis.length ? choisis.includes(l.slug) || (dossier && choisis.includes(dossier)) : l.actif;
    if (!garde) continue;
    const lu = lireManifeste(dossier);
    if (!CLE && !lu) continue;
    // `pods.modeles` fait foi (la Bible l'écrit, 0985) ; vide (un podz tout juste créé) : son manifeste et son nom.
    const modeles = (l.modeles ?? []).map(pseudo).filter(Boolean);
    const comptes = new Set(modeles.length ? modeles : [...comptesDuNom(l.nom), ...(lu ? comptesDuManifeste(lu.manifeste) : [])]);
    comptes.delete("");
    liste.push({ pod: l.slug, dossier, ...(lu ?? {}), comptes: [...comptes].sort() });
  }
  return liste;
}

// ---------------------------------------------------------------------------
// Base (API REST, clé de service)
// ---------------------------------------------------------------------------
async function rest(chemin, options = {}) {
  const r = await fetch(`${BASE}/rest/v1/${chemin}`, {
    ...options,
    headers: { apikey: CLE, authorization: `Bearer ${CLE}`, "content-type": "application/json", ...(options.headers ?? {}) },
  });
  if (!r.ok) throw new Error(`base : ${chemin.split("?")[0]} → ${r.status} ${(await r.text()).slice(0, 300)}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

// ---------------------------------------------------------------------------
// Apify
// ---------------------------------------------------------------------------
async function apify(chemin, corps) {
  const enTetes = { "content-type": "application/json" };
  if (process.env.APIFY_TOKEN) enTetes.authorization = `Bearer ${process.env.APIFY_TOKEN}`;
  const r = await fetch(`${APIFY}/${chemin}`, { method: corps ? "POST" : "GET", headers: enTetes, body: corps ? JSON.stringify(corps) : undefined });
  if (!r.ok) throw new Error(`Apify : ${chemin.split("?")[0]} → ${r.status} ${(await r.text()).slice(0, 300)}`);
  return r.json();
}

/** Lance un relevé, attend la fin, rend les posts et le coût. */
async function relever(comptes, parCompte) {
  let run = (
    await apify(`acts/${ACTEUR}/runs`, {
      profiles: comptes,
      resultsPerPage: parCompte,
      shouldDownloadSlideshowImages: false,
      shouldDownloadVideos: false,
      shouldDownloadCovers: false,
      shouldDownloadSubtitles: false,
      proxyCountryCode: "None",
    })
  ).data;
  console.log(`Apify : relevé lancé (${comptes.length} comptes, ${parCompte} posts au plus chacun), run ${run.id}`);
  const debut = Date.now();
  while (["READY", "RUNNING"].includes(run.status)) {
    if (Date.now() - debut > 90 * 60_000) throw new Error(`run Apify ${run.id} toujours ${run.status} après 90 min`);
    await new Promise((ok) => setTimeout(ok, 15_000));
    run = (await apify(`actor-runs/${run.id}`)).data;
  }
  if (run.status !== "SUCCEEDED") throw new Error(`run Apify ${run.id} : ${run.status}`);
  const items = [];
  for (let decalage = 0; ; decalage += 1000) {
    const lot = await apify(`datasets/${run.defaultDatasetId}/items?clean=true&offset=${decalage}&limit=1000`);
    items.push(...lot);
    if (lot.length < 1000) break;
  }
  return { items, cout: run.usageTotalUsd ?? null, minutes: Math.round((Date.now() - debut) / 60_000) };
}

// Une légende coupée au milieu d'un emoji garde un demi-caractère que la base refuse
// (PGRST102, relevé des 13 comptes du 6/12) : on coupe par caractère et on retire les restes.
const legendeDe = (t) => (t ? Array.from(String(t)).slice(0, 500).join("").replace(/[\ud800-\udfff]/gu, "") || null : null);

function versPost(item) {
  const id = item.id ? String(item.id) : null;
  if (!id || !/^\d{10,25}$/.test(id)) return null;
  const auteur = item.authorMeta ?? {};
  const musique = item.musicMeta ?? {};
  return {
    tiktok_id: id,
    compte: pseudo(auteur.name),
    url: urlDe({ compte: pseudo(auteur.name), diaporama: Boolean(item.isSlideshow), tiktok_id: id }),
    publie_le: item.createTimeISO ?? null,
    diaporama: Boolean(item.isSlideshow),
    vues: Number(item.playCount ?? 0),
    likes: Number(item.diggCount ?? 0),
    partages: Number(item.shareCount ?? 0),
    enregistrements: Number(item.collectCount ?? 0),
    commentaires: Number(item.commentCount ?? 0),
    legende: legendeDe(item.text),
    slides: Array.isArray(item.slideshowImageLinks) && item.slideshowImageLinks.length ? item.slideshowImageLinks.length : null,
    musique: musique.musicName || musique.musicId ? { titre: musique.musicName ?? null, id: musique.musicId ? String(musique.musicId) : null } : null,
    total_compte: Number(auteur.video ?? 0) || null,
  };
}

// ---------------------------------------------------------------------------
// Manifeste : ajouter les posts prouvés absents, sans toucher au reste
// ---------------------------------------------------------------------------
// Le manifeste se réécrit dans son propre format, pour que le diff ne montre
// que les posts ajoutés : indentation de 1, 2 ou 4, et parfois un post par
// ligne (bitter).
function serialiser(objet, { indent, finLigne, postsCompacts }) {
  let brut = JSON.stringify(objet, null, indent);
  if (postsCompacts) {
    const lignes = objet.posts.map((p) => " ".repeat(indent * 2) + JSON.stringify(p)).join(",\n");
    brut = JSON.stringify({ ...objet, posts: ["__POSTS__"] }, null, indent).replace(
      /\[\n\s*"__POSTS__"\n(\s*)\]/,
      (_, fin) => `[\n${lignes}\n${fin}]`,
    );
  }
  return brut + (finLigne ? "\n" : "");
}

function formatDe(texte, objet) {
  for (const postsCompacts of [false, true]) {
    for (const indent of [1, 2, 4]) {
      for (const finLigne of [true, false]) {
        const format = { indent, finLigne, postsCompacts };
        if (serialiser(objet, format) === texte) return format;
      }
    }
  }
  console.log("  (format du manifeste non reconnu : réécrit avec une indentation de 1)");
  return { indent: 1, finLigne: true, postsCompacts: false };
}

/** Où ranger les nouveaux posts d'un compte : là où le manifeste range déjà les siens. */
function tableauDe(m, compte) {
  if (Array.isArray(m.posts)) return m.posts;
  const parCompte = Array.isArray(m.comptes) && m.comptes.some((c) => c && typeof c === "object" && Array.isArray(c.posts));
  if (parCompte) {
    let c = m.comptes.find((x) => x && typeof x === "object" && pseudo(x.compte ?? x.pseudo ?? x.nom) === compte);
    if (!c) {
      c = { compte, ajoute_par: mode === "complet" ? "releve_complet" : "releve_lundi", posts: [] };
      m.comptes.push(c);
    }
    c.posts ??= [];
    return c.posts;
  }
  // Sinon son plus long tableau de posts au premier niveau (`les_plus_vus`…), ou un nouveau `posts`.
  let meilleur = null;
  for (const [cle, v] of Object.entries(m)) {
    if (!Array.isArray(v)) continue;
    const n = v.filter((x) => idDeUrl(x?.url)).length;
    if (n && (!meilleur || n > meilleur.n)) meilleur = { cle, n };
  }
  if (meilleur) return m[meilleur.cle];
  m.posts = [];
  return m.posts;
}

/** Le genre d'un post écrit comme le tableau l'écrit déjà (`type` de inkform, `format` de zayn ou recetas). */
function champsDeGenre(tableau, diaporama) {
  const champs = {};
  const types = tableau.map((x) => x?.type).filter(Boolean);
  if (types.some((t) => /^(diaporama|vid[ée]o)$/i.test(t))) champs.type = diaporama ? "diaporama" : "video";
  const formats = tableau.map((x) => x?.format).filter(Boolean);
  if (formats.length && formats.every((x) => /^(diaporama|vid[ée]o)$/i.test(x))) champs.format = diaporama ? "diaporama" : "vidéo";
  return champs;
}

/**
 * Ajoute au manifeste du podz ses posts prouvés absents : à 10 k ou plus, du genre qu'il refait (`videos`), du plus vu
 * au moins vu. Les posts déjà là ne changent pas.
 */
function completerManifeste(podz, postsReleves, videos) {
  const { manifeste, texte } = podz;
  const format = formatDe(texte, manifeste);
  const connus = idsDuManifeste(manifeste);
  const nouveaux = postsReleves
    .filter((p) => p.vues >= SEUIL && (p.diaporama || videos) && !connus.has(p.tiktok_id))
    .sort((a, b) => b.vues - a.vues);
  const deja = manifeste.posts_prouves;
  if (nouveaux.length === 0 && deja && deja.videos === videos) return { ajoutes: 0, ecrit: false };
  for (const p of nouveaux) {
    const tableau = tableauDe(manifeste, p.compte);
    const entree = {
      id: p.tiktok_id,
      url: urlDe(p),
      compte: p.compte,
      publie_le: p.publie_le ? p.publie_le.slice(0, 10) : null,
      ...champsDeGenre(tableau, p.diaporama),
      vues: p.vues,
      likes: p.likes,
      partages: p.partages,
      enregistrements: p.enregistrements,
      commentaires: p.commentaires,
    };
    if (p.slides) entree.slides = p.slides;
    if (p.legende) entree.legende = p.legende;
    if (p.musique) entree.musique = { ...p.musique, url: urlMusique(p.musique) };
    entree.releve_le = AUJOURDHUI;
    entree.ajoute_par = mode === "complet" ? "releve_complet" : "releve_lundi";
    tableau.push(entree);
  }
  manifeste.posts_prouves = {
    regle:
      "Depuis le 6/12 (décision de Max), ce manifeste garde tous les posts à 10 k vues ou plus de ses comptes modèles, du genre que le podz refait (les diaporamas ; les vidéos aussi si `videos` vaut true) : relevé complet le 6/12, puis les nouveaux chaque lundi (pods/manifestes.mjs). Refais d'abord les posts prouvés pas encore refaits, du plus vu au moins vu : la page Podz les compte.",
    ...(deja ?? {}),
    videos,
    [mode === "complet" ? "releve_complet_le" : "releve_lundi_le"]: AUJOURDHUI,
  };
  if (!essai) writeFileSync(podz.chemin, serialiser(manifeste, format));
  return { ajoutes: nouveaux.length, ecrit: !essai };
}

/**
 * Le podz refait-il aussi des vidéos ? Son manifeste le dit (`posts_prouves.videos`), sinon la base s'en souvient
 * (une vidéo retenue ou non), sinon les posts qu'il a déjà ou qu'il a refaits : au moins 2 vidéos et 10 %.
 */
async function videosDuPodz(p, parId, refaits) {
  const dit = p.manifeste?.posts_prouves?.videos;
  if (typeof dit === "boolean") return dit;
  if (!sansBase) {
    const [v] = await rest(`podz_posts_modeles?select=retenu&pod=eq.${encodeURIComponent(p.pod)}&diaporama=is.false&order=retenu.desc&limit=1`);
    if (v && relu === null && mode === "hebdo") return v.retenu;
  }
  const ids = new Set([...(p.manifeste ? idsDuManifeste(p.manifeste) : []), ...(refaits.get(p.pod) ?? [])]);
  let diapos = 0;
  let videos = 0;
  for (const id of ids) {
    const x = parId.get(id);
    if (x) x.diaporama ? diapos++ : videos++;
  }
  // Sans relevé de ces posts, le genre que le manifeste écrit.
  if (!diapos && !videos && p.manifeste) {
    for (const post of postsDuManifeste(p.manifeste)) {
      const g = String(post.type ?? post.format ?? "").toLowerCase();
      if (/^vid[ée]o$/.test(g)) videos++;
      else if (g === "diaporama" || /\/photo\//.test(String(post.url))) diapos++;
    }
  }
  return videos >= 2 && videos >= 0.1 * (diapos + videos);
}

// ---------------------------------------------------------------------------
// Programme
// ---------------------------------------------------------------------------
const podz = await lirePodz();
if (!podz.length) throw new Error("aucun podz à relever");

const comptesDe = new Map(); // compte → podz qui le suivent
for (const p of podz) for (const c of p.comptes) comptesDe.set(c, [...(comptesDe.get(c) ?? []), p]);
let comptes = [...comptesDe.keys()].sort();
const sansModele = podz.filter((p) => !p.comptes.length).map((p) => p.pod);
console.log(
  `${podz.length} podz, ${comptes.length} comptes modèles${sansModele.length ? ` (sans compte modèle : ${sansModele.join(", ")})` : ""}` +
    `${essai ? " (essai : rien n'est écrit)" : sansBase ? " (la base n'est pas écrite)" : ""}`,
);

if (mode === "compter") {
  const { items, cout } = await relever(comptes, 1);
  const vus = new Map(items.map(versPost).filter(Boolean).map((p) => [p.compte, p.total_compte]));
  let total = 0;
  for (const c of comptes) {
    const n = vus.get(c);
    total += n ?? 0;
    console.log(`${c.padEnd(24)} ${n == null ? "aucun post lu (compte privé, renommé ou supprimé ?)" : `${n} posts`}  ← ${comptesDe.get(c).map((p) => p.pod).join(", ")}`);
  }
  console.log(`Total : ${total} posts. Coût de ce comptage : ${cout?.toFixed(3) ?? "?"} $.`);
  process.exit(0);
}

// Hebdo : seulement les comptes qui publient encore ; un compte jamais relevé l'est en entier.
let complets = mode === "complet" ? comptes : [];
if (mode === "hebdo") {
  // Le dernier post connu de chaque compte (une requête par compte : l'API
  // REST plafonne une réponse à 1 000 lignes).
  const derniers = new Map();
  for (const c of comptes) {
    const [r] = await rest(`podz_posts_modeles?select=publie_le&compte=eq.${encodeURIComponent(c)}&order=publie_le.desc.nullslast&limit=1`);
    if (r) derniers.set(c, r.publie_le);
  }
  const limite = Date.now() - actifsDepuis * 86_400_000;
  complets = comptes.filter((c) => !derniers.has(c));
  const arretes = comptes.filter((c) => derniers.has(c) && (!derniers.get(c) || Date.parse(derniers.get(c)) < limite));
  if (arretes.length) console.log(`Ne publient plus depuis ${actifsDepuis} jours, pas relevés : ${arretes.join(", ")}`);
  comptes = comptes.filter((c) => derniers.has(c) && !arretes.includes(c));
}

// Le relevé est gardé dans un fichier temporaire : si la suite échoue,
// `--relu <fichier>` la refait sans payer Apify une deuxième fois.
const releves = [];
let coutTotal = 0;
const relu = args.includes("--relu") ? args[args.indexOf("--relu") + 1] : null;
if (relu) {
  releves.push(...JSON.parse(readFileSync(relu, "utf8")).map((p) => ({ ...p, legende: legendeDe(p.legende) })));
  console.log(`Relevé relu dans ${relu} : ${releves.length} posts (Apify non rappelé)`);
} else {
  for (const [liste, parCompte] of [
    [complets, mode === "complet" ? maxParCompte : 1000],
    [mode === "hebdo" ? comptes : [], maxParCompte],
  ]) {
    if (!liste.length) continue;
    const { items, cout, minutes } = await relever(liste, parCompte);
    coutTotal += cout ?? 0;
    const posts = items.map(versPost).filter((p) => p && liste.includes(p.compte));
    console.log(`Apify : ${posts.length} posts lus en ${minutes} min, ${cout?.toFixed(2) ?? "?"} $`);
    releves.push(...posts);
  }
  const sauvegarde = join(tmpdir(), `manifestes-${mode}-${Date.now()}.json`);
  writeFileSync(sauvegarde, JSON.stringify(releves));
  console.log(`Relevé gardé dans ${sauvegarde}`);
}

const parCompte = new Map();
for (const p of releves) parCompte.set(p.compte, [...(parCompte.get(p.compte) ?? []), p]);
const muets = [...comptesDe.keys()].filter((c) => (mode === "complet" || complets.includes(c) || comptes.includes(c)) && !parCompte.has(c));
if (muets.length) console.log(`${relu ? "Absents du relevé relu" : "Aucun post lu"} : ${muets.join(", ")}${relu ? "" : " (compte privé, renommé ou supprimé ?)"}`);

// Le genre que chaque podz refait (diaporamas ; vidéos aussi pour quelques-uns).
const parId = new Map(releves.map((p) => [p.tiktok_id, p]));
const refaits = new Map();
if (CLE) {
  const lignesRefaits = await rest("rpc/podz_posts_refaits", { method: "POST", body: "{}" });
  if (lignesRefaits.length >= 1000) console.log("  (attention : 1 000 posts refaits lus, la base en a peut-être plus)");
  for (const r of lignesRefaits) refaits.set(r.pod, [...(refaits.get(r.pod) ?? []), r.tiktok_id]);
}
const videosDe = new Map();
for (const p of podz) videosDe.set(p.pod, await videosDuPodz(p, parId, refaits));
const avecVideos = podz.filter((p) => videosDe.get(p.pod)).map((p) => p.pod);
console.log(`Refont aussi des vidéos : ${avecVideos.length ? avecVideos.join(", ") : "aucun"} ; les autres, les diaporamas seulement.`);

// 1. La base.
const maintenant = new Date().toISOString();
const lignes = [];
for (const [compte, posts] of parCompte) {
  for (const p of comptesDe.get(compte) ?? []) {
    for (const x of posts) {
      lignes.push({
        pod: p.pod, tiktok_id: x.tiktok_id, compte, url: urlDe(x), publie_le: x.publie_le, diaporama: x.diaporama,
        retenu: x.diaporama || videosDe.get(p.pod), vues: x.vues, likes: x.likes, partages: x.partages,
        enregistrements: x.enregistrements, commentaires: x.commentaires, legende: x.legende, releve_le: maintenant,
      });
    }
  }
}
if (!sansBase) {
  for (let i = 0; i < lignes.length; i += 500) {
    await rest("podz_posts_modeles?on_conflict=pod,tiktok_id", {
      method: "POST",
      headers: { prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(lignes.slice(i, i + 500)),
    });
  }
}
console.log(`Base : ${lignes.length} lignes ${sansBase ? "à écrire (pas écrites)" : "écrites"} dans podz_posts_modeles.`);

// 1 bis (0986). Un post que le manifeste exclut (`statut: "exclu"`) ne se refait pas : il sort de la
// liste à refaire (`podz_posts_modeles.ecarte`). Un post déjà écarté (à la main, ou par le guichet)
// garde sa raison.
if (!sansBase) {
  let ecartes = 0;
  for (const p of podz) {
    if (!p.manifeste) continue;
    for (const x of postsDuManifeste(p.manifeste).filter((y) => y.statut === "exclu")) {
      const raison = `exclu du manifeste${x.motif ? ` : ${String(x.motif).slice(0, 240)}` : ""}`;
      const r = await rest(`podz_posts_modeles?pod=eq.${encodeURIComponent(p.pod)}&tiktok_id=eq.${idDeUrl(x.url)}&ecarte=is.null`, {
        method: "PATCH",
        headers: { prefer: "return=representation" },
        body: JSON.stringify({ ecarte: raison }),
      });
      ecartes += Array.isArray(r) ? r.length : 0;
    }
  }
  if (ecartes) console.log(`Écartés (exclus de leur manifeste) : ${ecartes} post(s).`);
}

// 1020 (8/12) : un compte ajouté depuis la page d'un label ou la Bible est relevé en entier tout de suite par l'OS
// (fonction pods, `podz_releves_modeles`). Il n'est donc plus « jamais relevé » ici, et ce passage ne lit que ses
// derniers posts : ses posts à 10 k ou plus que l'OS a relevés depuis le dernier passage du script entrent aussi au
// manifeste (sans musique ni nombre de slides, que la base ne garde pas).
async function postsRelevesParLOS(p) {
  const depuis = p.manifeste?.posts_prouves?.releve_lundi_le ?? p.manifeste?.posts_prouves?.releve_complet_le;
  if (sansBase || !p.manifeste || !/^\d{4}-\d{2}-\d{2}$/.test(String(depuis ?? ""))) return [];
  const lignes = await rest(
    `podz_posts_modeles?select=tiktok_id,compte,publie_le,diaporama,vues,likes,partages,enregistrements,commentaires,legende` +
      `&pod=eq.${encodeURIComponent(p.pod)}&vues=gte.${SEUIL}&ecarte=is.null&premier_releve_le=gte.${depuis}&limit=1000`,
  );
  return lignes
    .filter((l) => p.comptes.includes(l.compte))
    .map((l) => ({
      tiktok_id: String(l.tiktok_id), compte: l.compte, publie_le: l.publie_le, diaporama: Boolean(l.diaporama),
      vues: Number(l.vues ?? 0), likes: Number(l.likes ?? 0), partages: Number(l.partages ?? 0),
      enregistrements: Number(l.enregistrements ?? 0), commentaires: Number(l.commentaires ?? 0),
      legende: legendeDe(l.legende), slides: null, musique: null,
    }));
}

// 2. Les manifestes, et le compteur.
const compteur = sansBase ? new Map() : new Map((await rest("rpc/podz_posts_prouves", { method: "POST", body: "{}" })).map((r) => [r.pod, r]));
console.log("\npodz                          relevés  à 10 k+  retenus 10 k+  ajoutés au manifeste  prouvés  refaits  à refaire");
for (const p of podz) {
  const posts = p.comptes.flatMap((c) => parCompte.get(c) ?? []);
  // Les posts de ce relevé d'abord ; ceux que l'OS a relevés entre-temps comblent (1020).
  const ids = new Set(posts.map((x) => x.tiktok_id));
  const parLOS = (await postsRelevesParLOS(p)).filter((x) => !ids.has(x.tiktok_id));
  if (!posts.length && !parLOS.length) continue;
  const videos = videosDe.get(p.pod);
  const ajoutes = p.manifeste ? completerManifeste(p, [...posts, ...parLOS], videos).ajoutes : "(sans manifeste)";
  const k = compteur.get(p.pod);
  const dix = posts.filter((x) => x.vues >= SEUIL);
  console.log(
    `${p.pod.padEnd(29)} ${String(posts.length).padStart(7)}  ${String(dix.length).padStart(7)}  ${String(dix.filter((x) => x.diaporama || videos).length).padStart(13)}  ${String(ajoutes).padStart(20)}  ${String(k?.prouves ?? "—").padStart(7)}  ${String(k?.refaits ?? "—").padStart(7)}  ${String(k?.restants ?? "—").padStart(9)}`,
  );
}
console.log(`\nCoût Apify : ${coutTotal.toFixed(2)} $.${essai ? " Essai : ni la base ni les manifestes n'ont changé." : sansBase ? " La base n'a pas changé." : ""}`);
