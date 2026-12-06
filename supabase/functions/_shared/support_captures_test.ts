import { assert, assertEquals, assertStringIncludes } from "jsr:@std/assert@1";

import {
  type AppelModele,
  type CaptureLue,
  cheminCopie,
  dedoublonner,
  formatImage,
  jetonsSlack,
  lireAvecModele,
  lireCaptureSlack,
  lireOctets,
  lireReponseLecture,
  ligneCapture,
  marqueDe,
  OCTETS_MAX_MODELE,
  preparerImage,
  type Stockage,
  telechargerSlack,
  texteAvecLignes,
  texteLecture,
  versCaptureDemande,
} from "./support_captures.ts";
import { CAPTURE_ILLISIBLE, contientCapture } from "./slack_captures.ts";

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 1, 2, 3]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1, 2]);
const ascii = (s: string) => new TextEncoder().encode(s);
const avec = (tete: Uint8Array, n = 16) => {
  const o = new Uint8Array(Math.max(n, tete.length));
  o.set(tete);
  return o;
};
const HEIC = avec(new Uint8Array([0, 0, 0, 24, ...ascii("ftypheic")]));
const AVIF = avec(new Uint8Array([0, 0, 0, 24, ...ascii("ftypavif")]));
const WEBP = avec(new Uint8Array([...ascii("RIFF"), 0, 0, 0, 0, ...ascii("WEBPVP8 ")]));
const GIF = avec(ascii("GIF89a"));
const HTML = ascii("<!DOCTYPE html><html><body>Sign in to Slack</body></html>");

const LECTURE_JSON = JSON.stringify({
  lisible: true, appli: "Mellow", ecran: "Tasks", texte_visible: "Your active tasks will show up here",
  erreur: null, resume: "The Mellow dashboard shows no task yet.",
});

function stockage(o: Partial<Stockage> = {}): Stockage & { gardes: string[] } {
  const gardes: string[] = [];
  return {
    gardes,
    garder: (chemin) => {
      gardes.push(chemin);
      return Promise.resolve(chemin);
    },
    lire: () => Promise.resolve(PNG),
    convertir: () => Promise.resolve(WEBP),
    ...o,
  };
}

Deno.test("support captures : le vrai format d'après les premiers octets", () => {
  assertEquals(formatImage(PNG)?.mime, "image/png");
  assertEquals(formatImage(JPEG)?.mime, "image/jpeg");
  assertEquals(formatImage(HEIC)?.mime, "image/heic");
  assertEquals(formatImage(AVIF)?.mime, "image/avif");
  assertEquals(formatImage(WEBP)?.mime, "image/webp");
  assertEquals(formatImage(GIF)?.mime, "image/gif");
  assertEquals(formatImage(HTML)?.mime, "text/html");
  assertEquals(formatImage(new Uint8Array([1, 2])), null);
});

Deno.test("support captures : PNG, JPEG, WEBP, HEIC passent tels quels ; GIF, AVIF et trop lourd sont convertis", async () => {
  for (const o of [PNG, JPEG, WEBP, HEIC]) {
    const p = await preparerImage(o, () => Promise.reject(new Error("pas appelé")));
    assertEquals(p.conversion, null);
    assertEquals(p.mime, formatImage(o)!.mime);
  }
  const raisons: string[] = [];
  const conv = (r: string) => {
    raisons.push(r);
    return Promise.resolve(WEBP);
  };
  assertEquals((await preparerImage(GIF, conv)).mime, "image/webp");
  assertEquals((await preparerImage(AVIF, conv)).mime, "image/webp");
  const gros = avec(JPEG, OCTETS_MAX_MODELE + 10);
  const p = await preparerImage(gros, conv);
  assertEquals(p.mime, "image/webp");
  assertStringIncludes(p.conversion!, "image/jpeg");
  assertEquals(raisons.length, 3);
  assertStringIncludes(raisons[2]!, "trop lourde");
});

Deno.test("support captures : la raison précise quand l'image ne peut pas aller au modèle", async () => {
  const echec = async (o: Uint8Array, conv: ((r: string) => Promise<Uint8Array>) | null) => {
    try {
      await preparerImage(o, conv);
      return "aucune";
    } catch (e) {
      return (e as Error).message;
    }
  };
  assertStringIncludes(await echec(HTML, null), "page HTML");
  assertStringIncludes(await echec(new Uint8Array(), null), "vide");
  assertStringIncludes(await echec(GIF, null), "conversion impossible");
  assertStringIncludes(await echec(GIF, () => Promise.reject(new Error("HTTP 422"))), "conversion en échec : HTTP 422");
  assertStringIncludes(await echec(avec(ascii("hello world, not an image")), null), "format inconnu");
});

Deno.test("support captures : la réponse du modèle (JSON, ```json, texte libre)", () => {
  const l = lireReponseLecture(LECTURE_JSON)!;
  assertEquals(l.appli, "Mellow");
  assertEquals(l.erreur, null);
  assert(l.lisible);
  assertEquals(lireReponseLecture("```json\n" + LECTURE_JSON + "\n```")!.ecran, "Tasks");
  assertEquals(lireReponseLecture("The Ruul page shows [Invalid code].")!.resume, "The Ruul page shows Invalid code.");
  assertEquals(lireReponseLecture(""), null);
  assertEquals(lireReponseLecture('{"lisible": false, "resume": "Black screen"}')!.lisible, false);
});

Deno.test("support captures : la ligne du bot garde la forme « [Screenshot: …] 📎 lien », sans crochet dedans", () => {
  const lecture = { lisible: true, appli: "TikTok", ecran: "Upload", texte_visible: "Maximum [9] photos", erreur: "You can add up to 9 photos", resume: "TikTok refuses a 10th photo." };
  const ligne = ligneCapture({ statut: "lu", lecture, permalien: "https://x.slack.com/files/U1/F1/a.png" });
  assertEquals(ligne.match(/\[Screenshot: ([^\]]*)\]/)![1], texteLecture(lecture));
  assertStringIncludes(ligne, 'Error shown: "You can add up to 9 photos"');
  assert(ligne.endsWith(" 📎 https://x.slack.com/files/U1/F1/a.png"));
  assert(contientCapture(ligne));
  assertEquals(ligneCapture({ statut: "illisible", lecture: null, permalien: null }), `[Screenshot: ${CAPTURE_ILLISIBLE}]`);
  assertEquals(marqueDe(ligne, "https://p"), "https://p");
  assertEquals(texteAvecLignes("help", [{ ligne: "[Screenshot: a]" }, { ligne: "[Screenshot: b]" }]), "help\n\n[Screenshot: a]\n[Screenshot: b]");
  assertEquals(texteAvecLignes("help", []), "help");
});

Deno.test("support captures : l'image part EN IMAGE au modèle (inline_data), repli sur le modèle suivant", async () => {
  const vus: { modele: string; mime?: string; data?: string; texte?: string }[] = [];
  const appel: AppelModele = (modele, parts) => {
    vus.push({ modele, mime: parts[1]?.inline_data?.mime_type, data: parts[1]?.inline_data?.data, texte: parts[0]?.text });
    return modele === "m1" ? Promise.reject(new Error("503 overloaded")) : Promise.resolve(LECTURE_JSON);
  };
  const r = await lireAvecModele("QUJD", "image/png", "No task?", appel, ["m1", "m2"]);
  assertEquals(r.modele, "m2");
  assertEquals(vus.map((v) => [v.modele, v.mime, v.data]), [["m1", "image/png", "QUJD"], ["m2", "image/png", "QUJD"]]);
  assertStringIncludes(vus[0]!.texte!, 'the poster wrote "No task?"');
});

Deno.test("support captures : Slack essaie chaque jeton, garde le premier qui lit, et dit pourquoi les autres échouent", async () => {
  const appels: string[] = [];
  const f = ((url: string, init?: RequestInit) => {
    const auth = new Headers(init?.headers).get("authorization");
    appels.push(`${url.includes("files.info") ? "info" : "get"} ${auth}`);
    if (auth === "Bearer xoxb-b") return Promise.resolve(new Response(PNG, { status: 200, headers: { "content-type": "image/png" } }));
    return Promise.resolve(new Response("", { status: 403 }));
  }) as typeof fetch;
  const jetons = [{ nom: "A", jeton: "xoxb-a" }, { nom: "B", jeton: "xoxb-b" }];
  const t = await telechargerSlack({ id: "F1", url: "https://files.slack.com/files-pri/T1-F1/download/a.png", taille: 100 }, jetons, f);
  assertEquals(t.octets?.length, PNG.length);
  assertEquals(t.etapes, ["téléchargée avec B"]);
  // Le jeton qui a marché passe devant la fois suivante.
  appels.length = 0;
  await telechargerSlack({ id: "F2", url: "https://files.slack.com/x", taille: null }, jetons, f);
  assertEquals(appels, ["get Bearer xoxb-b"]);
});

Deno.test("support captures : Slack limite le débit (429) → on attend et on réessaie une fois", async () => {
  let n = 0;
  const f = (() => {
    n++;
    if (n === 1) return Promise.resolve(new Response("", { status: 429, headers: { "retry-after": "0" } }));
    return Promise.resolve(new Response(PNG, { status: 200, headers: { "content-type": "image/png" } }));
  }) as typeof fetch;
  const t = await telechargerSlack({ id: "F9", url: "https://files.slack.com/files-pri/T1-F9/download/a.png", taille: 100 }, [{ nom: "C", jeton: "xoxb-c" }], f);
  assertEquals(t.octets?.length, PNG.length);
  assertEquals(n, 2);
});

Deno.test("support captures : Slack sans files:read → raison précise (http_403 et missing_scope de files.info)", async () => {
  const f = ((url: string) => {
    if (url.includes("files.info")) {
      return Promise.resolve(new Response(JSON.stringify({ ok: false, error: "missing_scope", needed: "files:read" }), {
        status: 200, headers: { "content-type": "application/json", "x-oauth-scopes": "chat:write,channels:history" },
      }));
    }
    return Promise.resolve(new Response("", { status: 403 }));
  }) as typeof fetch;
  const t = await telechargerSlack({ id: "F9", url: "https://files.slack.com/x", taille: null }, [{ nom: "SLACK_HM_BOT_TOKEN", jeton: "xoxb-z" }], f);
  assertEquals(t.octets, null);
  assertStringIncludes(t.erreur!, "SLACK_HM_BOT_TOKEN: http_403");
  assertStringIncludes(t.erreur!, "missing_scope (needed: files:read)");
  assertStringIncludes(t.erreur!, "[scopes: chat:write,channels:history]");
  // Une page de connexion HTML (200) n'est pas une image.
  const html = (() => Promise.resolve(new Response(HTML, { status: 200, headers: { "content-type": "text/html" } }))) as unknown as typeof fetch;
  const t2 = await telechargerSlack({ id: null, url: "https://files.slack.com/x", taille: null }, [{ nom: "A", jeton: "xoxb-q" }], html);
  assertStringIncludes(t2.erreur!, "page de connexion HTML");
  assertEquals((await telechargerSlack({ id: "F1", url: null, taille: null }, [{ nom: "A", jeton: "x" }], html)).erreur, "pas d'url_private (fichier caché, supprimé ou externe)");
  assertStringIncludes((await telechargerSlack({ id: "F1", url: "u", taille: 30_000_000 }, [{ nom: "A", jeton: "x" }], html)).erreur!, "trop_lourde");
  assertStringIncludes((await telechargerSlack({ id: "F1", url: "u", taille: null }, [], html)).erreur!, "aucun jeton");
});

Deno.test("support captures : une capture Slack lue de bout en bout (copie, modèle, ligne, marque)", async () => {
  const f = (() => Promise.resolve(new Response(JPEG, { status: 200, headers: { "content-type": "image/jpeg" } }))) as unknown as typeof fetch;
  const s = stockage();
  const c = await lireCaptureSlack(
    { id: "F7", nom: "shot.jpg", mimetype: "image/jpeg", url: "https://files.slack.com/x", permalien: "https://w.slack.com/files/U1/F7/shot.jpg", taille: 13 },
    { deps: { stockage: s, appel: () => Promise.resolve(LECTURE_JSON), modeles: ["m"] }, jetons: [{ nom: "A", jeton: "xoxb" }], fetchFn: f },
  );
  assertEquals(c.statut, "lu");
  assertEquals(c.modele, "m");
  assertEquals(c.mime, "image/jpeg");
  assert(c.chemin!.startsWith("captures/slack/") && c.chemin!.endsWith("/F7.jpg"));
  assertEquals(s.gardes.length, 1);
  assertEquals(c.marque, "https://w.slack.com/files/U1/F7/shot.jpg");
  assertStringIncludes(c.ligne, "Mellow, Tasks.");
});

Deno.test("support captures : un échec du modèle ou un téléchargement raté donne « illisible » avec la raison", async () => {
  const base = { source: "help" as const, ref: "p/1.png", chemin: "p/1.png", url: null, permalien: null, etapes: [] };
  const panne = await lireOctets(base, PNG, { deps: { stockage: stockage(), appel: () => Promise.reject(new Error("402 crédits")), modeles: ["m"] }, dejaStocke: true });
  assertEquals(panne.statut, "illisible");
  assertStringIncludes(panne.raison!, "modèle en échec (m: 402 crédits)");
  assertEquals(panne.ligne, `[Screenshot: ${CAPTURE_ILLISIBLE}]`);
  const rien = await lireOctets(base, null, { deps: { stockage: stockage() }, erreurTelechargement: "Storage support/p/1.png : Object not found" });
  assertEquals(rien.raison, "Storage support/p/1.png : Object not found");
  const noir = await lireOctets(base, PNG, { deps: { stockage: stockage(), appel: () => Promise.resolve('{"lisible":false,"resume":"Black screen"}'), modeles: ["m"] }, dejaStocke: true });
  assertEquals(noir.statut, "illisible");
  assertStringIncludes(noir.raison!, "Black screen");
});

Deno.test("support captures : un GIF passe par la conversion du Storage avant le modèle", async () => {
  const mimes: string[] = [];
  const c = await lireOctets(
    { source: "whatsapp", ref: "wamid.X", chemin: "whatsapp/x.gif", url: null, permalien: null, etapes: [] },
    GIF,
    {
      deps: { stockage: stockage(), appel: (_m, parts) => (mimes.push(parts[1]!.inline_data!.mime_type), Promise.resolve(LECTURE_JSON)), modeles: ["m"] },
      dejaStocke: true,
    },
  );
  assertEquals(c.statut, "lu");
  assertEquals(mimes, ["image/webp"]);
  assertStringIncludes(c.etapes.join(" "), "conversion image/gif");
});

Deno.test("support captures : jetons Slack dans l'ordre, sans doublon ni absent", () => {
  const env: Record<string, string> = { SLACK_HM_BOT_TOKEN: "a", SLACK_BOT_TOKEN2: "b", SLACK_BOT_TOKEN: "a" };
  assertEquals(jetonsSlack((n) => env[n]).map((j) => j.nom), ["SLACK_HM_BOT_TOKEN", "SLACK_BOT_TOKEN2"]);
});

Deno.test("support captures : lireCapturesDemande garde la meilleure lecture de chaque capture, prête pour un prompt", () => {
  const lignes = [
    { id: "1", source: "slack", ref: "F1", statut: "illisible", raison: "http_403", lecture: null, cree_at: "2026-12-03T08:00:00Z" },
    { id: "2", source: "slack", ref: "F1", statut: "lu", raison: null, lecture: lireReponseLecture(LECTURE_JSON), cree_at: "2026-12-05T10:00:00Z" },
    { id: "3", source: "help", ref: "p/1.png", statut: "illisible", raison: "Storage : introuvable", lecture: null, cree_at: "2026-12-03T09:00:00Z" },
  ];
  const d = dedoublonner(lignes);
  assertEquals(d.map((l) => l.id), ["3", "2"]);
  const c = versCaptureDemande(d[1] as unknown as Record<string, unknown>, 2);
  assertStringIncludes(c.texte, "Screenshot 2 (Slack, 05/12 10:00 UTC): Mellow, Tasks.");
  assertStringIncludes(versCaptureDemande(d[0] as unknown as Record<string, unknown>, 1).texte, "not readable (Storage : introuvable)");
});

Deno.test("support captures : chemin de la copie dans le seau", () => {
  assertEquals(cheminCopie("slack", "F0C/../x", "png", new Date("2026-12-05T10:00:00Z")), "captures/slack/2026-12-05/F0C_.._x.png");
});

// Forme : une CaptureLue complète reste sérialisable pour la table.
Deno.test("support captures : la capture lue est sérialisable", () => {
  const c: CaptureLue = {
    source: "email", ref: "m:a.png", statut: "lu", raison: null, lecture: null, modele: "m", mime: "image/png", taille: 1, chemin: null,
    url: null, permalien: null, ligne: "[Screenshot: x]", marque: "[Screenshot: x]", etapes: [],
  };
  assertEquals(JSON.parse(JSON.stringify(c)).source, "email");
});

Deno.test("support captures : un long texte visible est raccourci, le résumé et l'erreur restent entiers", () => {
  const l = { lisible: true, appli: "Mellow", ecran: "Onboarding", texte_visible: "x ".repeat(600), erreur: "We couldn't find an invitation", resume: "No invitation found for this email." };
  const t = texteLecture(l);
  assert(t.length <= 700);
  assertStringIncludes(t, "Summary: No invitation found for this email.");
  assertStringIncludes(t, 'Error shown: "We couldn\'t find an invitation".');
  assert(t.endsWith('…".'));
});
