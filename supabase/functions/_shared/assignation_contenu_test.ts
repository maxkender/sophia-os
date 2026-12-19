/**
 * Le pool d'assignation lu EN ENTIER.
 *
 * Ces tests ne vérifient pas « la pagination marche » : ils reconstituent la
 * panne. Un faux PostgREST applique `max-rows` EXACTEMENT comme le vrai —
 * c'est-à-dire par-dessus le `limit` demandé, et en répondant 200 sans erreur —
 * de sorte que chaque test peut montrer les deux versions côte à côte : ce que
 * l'ancienne lecture rendait, ce que la nouvelle rend.
 */

import { assert, assertEquals, assertRejects } from "jsr:@std/assert@1";

import { oublierSondeMultiApp } from "./applications_moteur.ts";
import {
  assignerCompteJour,
  assignerDrainLot,
  assignerTousComptes,
  chargerAssignationReglages,
  compteSertApplicationRappel,
  contenuIdsDesLabels,
  creerMemoAssignation,
  decksAssignation,
  imageSlidePost,
  lireFenetreRepartition,
  lireHistoriquePassages,
  listerComptesSousQuota,
  poolContenusPrets,
  programmerRappelsJ7,
  raisonCompteNonServable,
} from "./assignation_contenu.ts";
import { PLAFOND_LIGNES, TAILLE_PAGE, lireTout } from "./lots.ts";
import { ID_SOPHIA, type ApplicationMoteur } from "./multi_app.ts";
import { oublierSondeTiersApplication } from "./tiers_application.ts";

interface Lien {
  label_id: string;
  contenu_id: string;
}

/** Ce qu'une requête a demandé — pour prouver la forme des pages, pas juste leur résultat. */
interface Trace {
  label: string | null;
  labelsIn: string[] | null;
  apres: string | null;
  limite: number | null;
  ordonne: boolean;
}

/**
 * Faux PostgREST.
 *
 * Le seul point qui compte : `max-rows` s'applique PAR-DESSUS le `limit`
 * demandé et la réponse reste un 200 sans `error`. C'est ce qui rend la
 * troncature indétectable côté appelant, et c'est ce que `.limit(5000)` ne
 * change pas.
 */
function fauxClient(liens: Lien[], traces: Trace[], erreurs: Array<string | null> = []) {
  const from = (_table: string) => {
    const etat: Trace = {
      label: null,
      labelsIn: null,
      apres: null,
      limite: null,
      ordonne: false,
    };

    const maillon = {
      select: (_colonnes: string) => maillon,
      eq: (colonne: string, valeur: string) => {
        if (colonne === "label_id") etat.label = valeur;
        return maillon;
      },
      in: (colonne: string, valeurs: string[]) => {
        if (colonne === "label_id") etat.labelsIn = valeurs;
        return maillon;
      },
      gt: (colonne: string, valeur: string) => {
        if (colonne === "contenu_id") etat.apres = valeur;
        return maillon;
      },
      order: (_colonne: string, _opts?: unknown) => {
        etat.ordonne = true;
        return maillon;
      },
      limit: (n: number) => {
        etat.limite = n;
        return maillon;
      },
      then: (
        onfulfilled?: (v: { data: Lien[] | null; error: { message: string } | null }) => unknown,
        onrejected?: (r: unknown) => unknown,
      ) => {
        traces.push({ ...etat });

        const erreur = erreurs.shift() ?? null;
        if (erreur) {
          return Promise.resolve(onfulfilled?.({ data: null, error: { message: erreur } }));
        }

        let lignes = liens.filter((l) => {
          if (etat.label !== null) return l.label_id === etat.label;
          if (etat.labelsIn !== null) return etat.labelsIn.includes(l.label_id);
          return true;
        });
        if (etat.ordonne) {
          lignes = [...lignes].sort((a, b) => (a.contenu_id < b.contenu_id ? -1 : 1));
        }
        if (etat.apres !== null) lignes = lignes.filter((l) => l.contenu_id > etat.apres!);

        // max-rows PAR-DESSUS le limit demandé : c'est toute la panne.
        const coupe = Math.min(etat.limite ?? PLAFOND_LIGNES, PLAFOND_LIGNES);
        const data = lignes.slice(0, coupe);
        void onrejected;
        return Promise.resolve(onfulfilled?.({ data, error: null }));
      },
    };
    return maillon;
  };

  // deno-lint-ignore no-explicit-any
  return { from } as any;
}

/** Ids triables dans le même ordre que leur numéro (le faux serveur trie en texte). */
function idContenu(n: number): string {
  return `c${String(n).padStart(5, "0")}`;
}

function liensDuLabel(label: string, combien: number, depuis = 0): Lien[] {
  return Array.from({ length: combien }, (_, i) => ({
    label_id: label,
    contenu_id: idContenu(depuis + i),
  }));
}

Deno.test("un label de 1500 liens : l'ancienne lecture en rendait 1000, sans erreur", async () => {
  const liens = liensDuLabel("alpha_male", 1500);
  const traces: Trace[] = [];
  const supabase = fauxClient(liens, traces);

  // Exactement l'ancien code : lireParLots découpait les label_id, donc les 9
  // labels du dépôt tenaient dans UN lot et une seule requête partait.
  const { data, error } = await supabase
    .from("contenu_labels")
    .select("contenu_id")
    .in("label_id", ["alpha_male"]);

  assertEquals(error, null, "PostgREST répond 200 : il n'y a rien à relire");
  assertEquals(data.length, PLAFOND_LIGNES);
  assert(
    data.length < liens.length,
    "500 liens manquaient, et le pool amputé passait pour le pool entier",
  );
});

Deno.test("un label de 1500 liens : la lecture paginée les rend tous", async () => {
  const liens = liensDuLabel("alpha_male", 1500);
  const traces: Trace[] = [];
  const supabase = fauxClient(liens, traces);

  const ids = await contenuIdsDesLabels(supabase, ["alpha_male"], "Slideshows du label");

  assertEquals(ids.length, 1500);
  assertEquals(new Set(ids).size, 1500);
  assertEquals(ids[0], idContenu(0));
  assertEquals(ids[1499], idContenu(1499));
});

Deno.test("chaque page déclare sa borne sous le plafond, et repart APRÈS le curseur", async () => {
  const traces: Trace[] = [];
  const supabase = fauxClient(liensDuLabel("alpha_male", 1500), traces);

  await contenuIdsDesLabels(supabase, ["alpha_male"], "Slideshows du label");

  // 1500 lignes en pages de 999 : 999 puis 501, et c'est fini.
  //
  // Ce test attendait une TROISIÈME requête, la page vide de confirmation.
  // `lireTout` sort désormais sur page COURTE, et l'attente a été corrigée ici
  // plutôt qu'affaiblie parce que la garantie a changé de nature : la taille
  // demandée (`TAILLE_PAGE` = plafond − 1) est STRICTEMENT sous `max-rows`, donc
  // le serveur n'a rien à rogner par-dessus notre propre borne et une page
  // courte ne peut venir que d'une table épuisée. Ce que le test continue
  // d'épingler ci-dessous — `limite < PLAFOND_LIGNES` sur CHAQUE page — est
  // exactement la prémisse qui rend cette sortie légitime : si quelqu'un
  // remontait la taille de page au plafond, l'assertion tomberait avant que la
  // sortie anticipée ne se mette à perdre des lignes en silence.
  //
  // Le gain n'est pas cosmétique : la sortie sur page vide DOUBLAIT les
  // allers-retours de tout appel tenant en une page (un label de 965 liens
  // payait une requête entière pour s'entendre dire qu'il n'y avait plus rien),
  // dans une fonction dont le mode de panne documenté est le timeout à 280 s.
  assertEquals(traces.length, 2);
  assertEquals(traces.map((t) => t.apres), [null, idContenu(998)]);

  for (const t of traces) {
    assert(t.ordonne, "sans order, PostgREST ne garantit pas la disjonction des pages");
    assert(t.limite !== null && t.limite < PLAFOND_LIGNES, `borne attendue sous le plafond`);
    assertEquals(t.limite, TAILLE_PAGE);
    assertEquals(t.labelsIn, null, "on ne passe plus par un in(label_id, …)");
  }
});

Deno.test("deux labels au-dessus du plafond à eux deux : 1916 liens, aucun perdu", async () => {
  // La volumétrie réelle du jour : alpha_male 965, smart_girl 951. Un compte
  // qui porte les deux en demandait 1916 et en recevait 1000.
  const liens = [
    ...liensDuLabel("alpha_male", 965, 0),
    ...liensDuLabel("smart_girl", 951, 965),
  ];
  const traces: Trace[] = [];
  const supabase = fauxClient(liens, traces);

  const ids = await contenuIdsDesLabels(
    supabase,
    ["alpha_male", "smart_girl"],
    "Slideshows du label",
  );

  assertEquals(ids.length, 1916);
  // Un label par requête : chaque page reste loin sous le plafond, ce qui est
  // le seul moyen d'être sûr que le serveur n'a rien rogné.
  //
  // UNE requête par label, et non deux : 965 et 951 liens tiennent chacun dans
  // une page de 999, donc la page est courte dès le premier tour et `lireTout`
  // s'arrête là. Le test attendait quatre requêtes du temps où la boucle
  // réclamait une page vide de confirmation ; l'attente est corrigée, pas
  // relâchée — ce qu'elle épingle reste le point qui compte, à savoir qu'un
  // label est lu SEUL et jamais dans un `in(label_id, …)` commun où les deux
  // volumétries s'additionneraient à 1916 pour se faire couper à 1000.
  assertEquals(traces.map((t) => t.label), ["alpha_male", "smart_girl"]);
});

Deno.test("un contenu portant deux labels du compte n'est rendu qu'une fois", async () => {
  const liens: Lien[] = [
    { label_id: "alpha_male", contenu_id: idContenu(1) },
    { label_id: "alpha_male", contenu_id: idContenu(2) },
    { label_id: "smart_girl", contenu_id: idContenu(2) },
    { label_id: "smart_girl", contenu_id: idContenu(3) },
  ];
  const supabase = fauxClient(liens, []);

  const ids = await contenuIdsDesLabels(
    supabase,
    ["alpha_male", "smart_girl"],
    "Slideshows du label",
  );

  assertEquals(ids, [idContenu(1), idContenu(2), idContenu(3)]);
});

Deno.test("l'ancre globale contenu_id perd des liens — et la perte est INVISIBLE", async () => {
  // C'est la raison d'être de la boucle label par label. Ici la page se termine
  // au milieu des lignes du contenu c00001 : reprendre à `contenu_id > c00001`
  // saute son lien smart_girl.
  const liens: Lien[] = [
    { label_id: "alpha_male", contenu_id: idContenu(0) },
    { label_id: "alpha_male", contenu_id: idContenu(1) },
    { label_id: "smart_girl", contenu_id: idContenu(1) },
    { label_id: "alpha_male", contenu_id: idContenu(2) },
    { label_id: "smart_girl", contenu_id: idContenu(2) },
  ];
  const labels = ["alpha_male", "smart_girl"];

  // La forme tentante : un seul passage sur tous les labels, ancré sur contenu_id.
  const supabaseGlobal = fauxClient(liens, []);
  const globale = await lireTout<Lien>(
    "Ancre globale (la forme qu'on écarte)",
    (curseur, _taille) => {
      let q = supabaseGlobal.from("contenu_labels").select("contenu_id, label_id").in(
        "label_id",
        labels,
      );
      if (curseur) q = q.gt("contenu_id", curseur.contenu_id);
      return q.order("contenu_id").limit(2);
    },
    { ancre: (l) => l.contenu_id, taillePage: 2 },
  );

  assertEquals(globale.length, 4, "un lien sur cinq est perdu");
  assert(
    !globale.some((l) => l.contenu_id === idContenu(1) && l.label_id === "smart_girl"),
    "c'est le lien smart_girl de c00001 qui disparaît",
  );

  // Et voici pourquoi c'est un PIÈGE et non un bug : l'ensemble dédupliqué
  // d'ids est identique. La lecture ment déjà, mais l'appelant d'aujourd'hui
  // ne peut pas s'en apercevoir — il est correct par une propriété de SON code
  // (il déduplique), pas par une propriété de la lecture.
  const supabaseParLabel = fauxClient(liens, []);
  const parLabel = await contenuIdsDesLabels(supabaseParLabel, labels, "Slideshows du label");
  assertEquals(
    [...new Set(globale.map((l) => l.contenu_id))].sort(),
    [...parLabel].sort(),
  );

  // La différence se voit dès qu'on regarde les LIENS et non les ids : la
  // boucle label par label les rend tous les cinq.
  let liensLus = 0;
  for (const label of labels) {
    const supabase = fauxClient(liens, []);
    liensLus += (await lireTout<Lien>(
      `Liens de ${label}`,
      (curseur, taille) => {
        let q = supabase.from("contenu_labels").select("contenu_id").eq("label_id", label);
        if (curseur) q = q.gt("contenu_id", curseur.contenu_id);
        return q.order("contenu_id").limit(taille);
      },
      { ancre: (l) => l.contenu_id, taillePage: 2 },
    )).length;
  }
  assertEquals(liensLus, 5);
});

Deno.test("une erreur de page est REMONTÉE, jamais confondue avec « plus rien à lire »", async () => {
  const traces: Trace[] = [];
  // La 2e requête échoue : la 1re page est pleine, donc une lecture qui
  // avalerait l'erreur rendrait 999 ids et aurait l'air d'un pool complet.
  const supabase = fauxClient(liensDuLabel("alpha_male", 1500), traces, [null, "boom"]);

  const erreur = await assertRejects(
    () => contenuIdsDesLabels(supabase, ["alpha_male"], "Slideshows du label"),
    Error,
  );
  assert(erreur.message.includes("Slideshows du label"), erreur.message);
  assert(erreur.message.includes("alpha_male"), "le message doit nommer le label fautif");
  assert(erreur.message.includes("boom"), erreur.message);
});

Deno.test("aucun label : aucune requête, et pas de pool fantôme", async () => {
  const traces: Trace[] = [];
  const supabase = fauxClient(liensDuLabel("alpha_male", 10), traces);

  assertEquals(await contenuIdsDesLabels(supabase, [], "Slideshows du label"), []);
  assertEquals(traces.length, 0);
});

/* ==========================================================================
 * Le mémo de run : mêmes candidats, moins d'allers-retours.
 *
 * Ces tests ne mesurent pas « le cache marche ». Ils épinglent la seule chose
 * qu'un cache peut casser ici : l'ENSEMBLE DE CANDIDATS. La boucle de pioche
 * appelle le pool jusqu'à `manquants + 8` fois par compte ; si la mémoïsation
 * changeait ne serait-ce qu'un élément entre deux tentatives, on aurait troqué
 * un timeout contre un bug d'assignation — un contenu servi à un créateur qui
 * n'y a pas droit, ce qui est bien pire que lent.
 * ======================================================================== */

interface LigneContenu {
  id: string;
  statut: string;
  import_statut: string;
  ugc_compatible: boolean;
  application_id: string | null;
  musique_url: string | null;
  musique_titre: string | null;
  musique_plateforme: string | null;
}

interface LignePassage {
  id: string;
  compte_id: string;
  contenu_id: string;
  date_publication_prevue: string | null;
}

/** Ce qu'une requête a demandé, toutes tables confondues. */
interface Requete {
  table: string;
  eq: Record<string, unknown>;
  in: Record<string, unknown[]>;
  apres: { colonne: string; valeur: string } | null;
  ordonne: string | null;
  limite: number | null;
}

/**
 * Faux PostgREST multi-tables.
 *
 * Même règle que le faux client du haut de fichier, et c'est la règle qui
 * compte : `max-rows` s'applique PAR-DESSUS le `limit` demandé, et la réponse
 * reste un 200 sans `error`.
 */
// deno-lint-ignore no-explicit-any
function fauxBase(tables: Record<string, any[]>, requetes: Requete[], erreurs: Array<string | null> = []) {
  const from = (table: string) => {
    const etat: Requete = { table, eq: {}, in: {}, apres: null, ordonne: null, limite: null };
    const maillon = {
      select: (_c: string) => maillon,
      eq: (colonne: string, valeur: unknown) => {
        etat.eq[colonne] = valeur;
        return maillon;
      },
      in: (colonne: string, valeurs: unknown[]) => {
        etat.in[colonne] = valeurs;
        return maillon;
      },
      gt: (colonne: string, valeur: string) => {
        etat.apres = { colonne, valeur };
        return maillon;
      },
      not: (_c: string, _op: string, _v: unknown) => maillon,
      order: (colonne: string, _opts?: unknown) => {
        etat.ordonne = colonne;
        return maillon;
      },
      limit: (n: number) => {
        etat.limite = n;
        return maillon;
      },
      lignes: () => {
        // deno-lint-ignore no-explicit-any
        let lignes: any[] = [...(tables[table] ?? [])];
        for (const [colonne, valeur] of Object.entries(etat.eq)) {
          lignes = lignes.filter((l) => l[colonne] === valeur);
        }
        for (const [colonne, valeurs] of Object.entries(etat.in)) {
          lignes = lignes.filter((l) => valeurs.includes(l[colonne]));
        }
        if (etat.ordonne) {
          const c = etat.ordonne;
          lignes.sort((a, b) => (String(a[c]) < String(b[c]) ? -1 : 1));
        }
        if (etat.apres) {
          const { colonne, valeur } = etat.apres;
          lignes = lignes.filter((l) => String(l[colonne]) > valeur);
        }
        return lignes.slice(0, Math.min(etat.limite ?? PLAFOND_LIGNES, PLAFOND_LIGNES));
      },
      maybeSingle: () => ({
        then: (onfulfilled?: (v: unknown) => unknown) => {
          requetes.push({ ...etat });
          return Promise.resolve(onfulfilled?.({ data: maillon.lignes()[0] ?? null, error: null }));
        },
      }),
      then: (onfulfilled?: (v: unknown) => unknown, _onrejected?: (r: unknown) => unknown) => {
        requetes.push({ ...etat });
        const erreur = erreurs.shift() ?? null;
        if (erreur) {
          return Promise.resolve(onfulfilled?.({ data: null, error: { message: erreur } }));
        }
        return Promise.resolve(onfulfilled?.({ data: maillon.lignes(), error: null }));
      },
    };
    return maillon;
  };
  // deno-lint-ignore no-explicit-any
  return { from } as any;
}

function contenuPret(n: number, sur: Partial<LigneContenu> = {}): LigneContenu {
  return {
    id: idContenu(n),
    statut: "valide",
    import_statut: "done",
    ugc_compatible: false,
    application_id: "app-1",
    musique_url: null,
    musique_titre: null,
    musique_plateforme: null,
    ...sur,
  };
}

/** Bibliothèque d'essai : `combien` contenus, tous tagués `label`. */
function bibliotheque(label: string, combien: number, sur: Partial<LigneContenu> = {}) {
  return {
    contenu_labels: Array.from({ length: combien }, (_, i) => ({
      label_id: label,
      contenu_id: idContenu(i),
    })),
    contenus: Array.from({ length: combien }, (_, i) => contenuPret(i, sur)),
  };
}

Deno.test("mémo : le pool est IDENTIQUE avec et sans mémoïsation", async () => {
  // Le cœur de l'invariance. Trois tentatives de pioche, comme la vraie boucle.
  const donnees = bibliotheque("alpha_male", 40);
  const args = { ugcAi: false };

  const sansRequetes: Requete[] = [];
  const sansMemo = fauxBase(donnees, sansRequetes);
  const poolsSansMemo = [];
  for (let t = 0; t < 3; t += 1) {
    poolsSansMemo.push(await poolContenusPrets(sansMemo, ["alpha_male"], args));
  }

  const avecRequetes: Requete[] = [];
  const avecMemo = fauxBase(donnees, avecRequetes);
  const memo = creerMemoAssignation();
  const poolsAvecMemo = [];
  for (let t = 0; t < 3; t += 1) {
    poolsAvecMemo.push(await poolContenusPrets(avecMemo, ["alpha_male"], args, memo));
  }

  // Même ensemble, même ordre, mêmes champs : l'aval (bandesDeTirage,
  // tirerAuHasard, repecherContenuD) ne peut pas voir la différence.
  assertEquals(poolsAvecMemo[0], poolsSansMemo[0]);
  assertEquals(poolsAvecMemo[1], poolsSansMemo[1]);
  assertEquals(poolsAvecMemo[2], poolsSansMemo[2]);
  assertEquals(poolsAvecMemo[2], poolsAvecMemo[0], "trois tentatives, un seul pool");

  // Et voilà ce qu'on a acheté : 3 tentatives × (1 page de labels + 1 lot de
  // contenus) = 6 allers-terours, ramenés à 2.
  assertEquals(sansRequetes.length, 6);
  assertEquals(avecRequetes.length, 2);
});

Deno.test("mémo : la clé porte le drapeau UGC ; l'application n'est plus un filtre des contenus", async () => {
  // Le risque réel d'un cache mal clé n'est pas la lenteur, c'est de servir le
  // pool d'un créateur UGC à un créateur classique. `ugc_compatible` est un
  // FILTRE de cette lecture : il doit donc être dans la clé.
  //
  // `contenus.application_id`, lui, n'en est PLUS un (multi-app : un contenu
  // sert toutes les applications de ses labels). Le test qui l'épinglait comme
  // partition est réécrit ici : un contenu dont la colonne historique dit
  // « app-2 » reste dans le pool, et aucune requête ne filtre dessus.
  const donnees = {
    contenu_labels: [
      { label_id: "alpha_male", contenu_id: idContenu(1) },
      { label_id: "alpha_male", contenu_id: idContenu(2) },
      { label_id: "alpha_male", contenu_id: idContenu(3) },
    ],
    contenus: [
      contenuPret(1, { ugc_compatible: false, application_id: "app-1" }),
      contenuPret(2, { ugc_compatible: true, application_id: "app-1" }),
      contenuPret(3, { ugc_compatible: false, application_id: "app-2" }),
    ],
  };
  const requetes: Requete[] = [];
  const supabase = fauxBase(donnees, requetes);
  const memo = creerMemoAssignation();
  const labels = ["alpha_male"];

  const classique = await poolContenusPrets(supabase, labels, { ugcAi: false }, memo);
  const ugc = await poolContenusPrets(supabase, labels, { ugcAi: true }, memo);
  const classiqueBis = await poolContenusPrets(supabase, labels, { ugcAi: false }, memo);

  assertEquals(classique.map((c) => c.id), [idContenu(1), idContenu(3)]);
  assertEquals(ugc.map((c) => c.id), [idContenu(2)]);
  assertEquals(classiqueBis, classique);

  // Le mapping label → contenus ne dépend pas de l'UGC : une seule lecture.
  // Les contenus : une par drapeau UGC, la troisième demande vient du mémo.
  assertEquals(requetes.filter((r) => r.table === "contenu_labels").length, 1);
  assertEquals(requetes.filter((r) => r.table === "contenus").length, 2);
  for (const r of requetes) {
    assert(!("application_id" in r.eq), "plus aucun filtre contenus.application_id");
  }
});

Deno.test("mémo : l'ordre des labels ne crée pas deux entrées", async () => {
  // Deux comptes portent les mêmes labels, saisis dans un ordre différent. Sans
  // clé triée le mémo raterait exactement le cas qui le justifie — la flotte
  // partage une poignée de labels.
  const donnees = {
    contenu_labels: [
      { label_id: "alpha_male", contenu_id: idContenu(1) },
      { label_id: "smart_girl", contenu_id: idContenu(2) },
    ],
    contenus: [contenuPret(1), contenuPret(2)],
  };
  const requetes: Requete[] = [];
  const supabase = fauxBase(donnees, requetes);
  const memo = creerMemoAssignation();

  const a = await contenuIdsDesLabels(supabase, ["alpha_male", "smart_girl"], "Pool", memo);
  const b = await contenuIdsDesLabels(supabase, ["smart_girl", "alpha_male"], "Pool", memo);
  const c = await contenuIdsDesLabels(supabase, ["alpha_male", "alpha_male", "smart_girl"], "Pool", memo);

  assertEquals(a, b);
  assertEquals(a, c);
  assertEquals(requetes.length, 2, "un aller-retour par label, une seule fois");
});

Deno.test("mémo : l'appelant peut trier sa copie sans abîmer l'entrée suivante", async () => {
  // Le mémo rend une COPIE. Sans ça, le premier appelant qui trie ou vide son
  // tableau en place corromprait le pool de tous les comptes suivants du lot —
  // une famine parfaitement silencieuse, et impossible à relier à sa cause.
  const donnees = bibliotheque("alpha_male", 5);
  const supabase = fauxBase(donnees, []);
  const memo = creerMemoAssignation();

  const premier = await contenuIdsDesLabels(supabase, ["alpha_male"], "Pool", memo);
  premier.length = 0;
  const second = await contenuIdsDesLabels(supabase, ["alpha_male"], "Pool", memo);
  assertEquals(second.length, 5);

  const poolA = await poolContenusPrets(supabase, ["alpha_male"], { ugcAi: false }, memo);
  poolA.length = 0;
  const poolB = await poolContenusPrets(supabase, ["alpha_male"], { ugcAi: false }, memo);
  assertEquals(poolB.length, 5);
});

Deno.test("mémo : une lecture EN ÉCHEC n'est pas conservée", async () => {
  // Une erreur réseau transitoire sur un label resterait sinon collée au mémo
  // pour tout le run et ferait échouer tous les comptes qui partagent ce label.
  // On transformerait une lecture ratée en famine de flotte : exactement ce que
  // ce chantier cherche à éviter.
  const donnees = bibliotheque("alpha_male", 5);
  const requetes: Requete[] = [];
  const supabase = fauxBase(donnees, requetes, ["réseau coupé"]);
  const memo = creerMemoAssignation();

  await assertRejects(
    () => contenuIdsDesLabels(supabase, ["alpha_male"], "Slideshows du label", memo),
    Error,
  );

  const apres = await contenuIdsDesLabels(supabase, ["alpha_male"], "Slideshows du label", memo);
  assertEquals(apres.length, 5, "la demande suivante relit au lieu de rejouer l'échec");
});

/* ==========================================================================
 * L'historique des passages : découper le FILTRE ne borne pas la RÉPONSE.
 * ======================================================================== */

function passagesDuCompte(compteId: string, combien: number): LignePassage[] {
  return Array.from({ length: combien }, (_, i) => ({
    id: `p${String(i).padStart(5, "0")}`,
    compte_id: compteId,
    // Volontairement peu de contenus distincts : c'est le point, la relation
    // est many-to-one et le lot de 100 contenus ne borne rien.
    contenu_id: idContenu(i % 20),
    date_publication_prevue: `2026-01-${String((i % 28) + 1).padStart(2, "0")}`,
  }));
}

Deno.test("historique : l'ancienne lecture s'arrêtait à 1000 passages, sans erreur", async () => {
  const passages = passagesDuCompte("compte-1", 1500);
  const supabase = fauxBase({ passages }, []);

  // Exactement l'ancienne forme : `lireParLots` découpait les contenu_id, donc
  // 20 contenus tenaient dans UN lot et une seule requête partait — sans limite.
  const { data, error } = await supabase
    .from("passages")
    .select("contenu_id, date_publication_prevue")
    .eq("compte_id", "compte-1")
    .in("contenu_id", Array.from({ length: 20 }, (_, i) => idContenu(i)));

  assertEquals(error, null, "PostgREST répond 200 : il n'y a rien à relire");
  assertEquals(data.length, PLAFOND_LIGNES);
});

Deno.test("historique : la lecture paginée rend tous les passages du compte", async () => {
  const passages = passagesDuCompte("compte-1", 1500);
  const requetes: Requete[] = [];
  const supabase = fauxBase({ passages }, requetes);

  const hist = await lireHistoriquePassages(
    supabase,
    "compte-1",
    Array.from({ length: 20 }, (_, i) => idContenu(i)),
  );

  assertEquals(hist.length, 1500);
  assertEquals(new Set(hist.map((h) => h.id)).size, 1500, "ni doublon ni trou");
  // L'ancre est `passages.id` et non `contenu_id` : avec 20 contenus pour 1500
  // passages, une ancre `contenu_id` reboucherait ou sauterait des lignes.
  for (const r of requetes) {
    assertEquals(r.ordonne, "id");
    assert(r.limite !== null && r.limite < PLAFOND_LIGNES);
  }
});

Deno.test("historique : un compte de volumétrie réelle ne coûte QU'UN aller-retour", async () => {
  // 131 comptes × plusieurs tentatives de pioche : paginer ne doit rien coûter
  // dans le cas normal, sinon on échange une troncature contre un timeout.
  // ~2 passages/jour depuis juillet ≈ 120, très loin des 999 d'une page.
  const requetes: Requete[] = [];
  const supabase = fauxBase({ passages: passagesDuCompte("compte-1", 120) }, requetes);

  const hist = await lireHistoriquePassages(
    supabase,
    "compte-1",
    Array.from({ length: 20 }, (_, i) => idContenu(i)),
  );

  assertEquals(hist.length, 120);
  assertEquals(requetes.length, 1, "page courte = fin de lecture, pas de page de confirmation");
});

Deno.test("historique : le filtre reste découpé par lots de 100 contenus", async () => {
  // L'autre borne, celle du 20/08 : au-delà de ~650 ids l'URL PostgREST déborde
  // et la requête part en 400. Paginer la réponse ne dispense pas de découper
  // le filtre — ce sont deux pannes différentes.
  const requetes: Requete[] = [];
  const supabase = fauxBase({ passages: passagesDuCompte("compte-1", 10) }, requetes);

  await lireHistoriquePassages(
    supabase,
    "compte-1",
    Array.from({ length: 250 }, (_, i) => idContenu(i)),
  );

  assertEquals(requetes.length, 3, "250 contenus → 100 + 100 + 50");
  assertEquals(requetes.map((r) => r.in.contenu_id.length), [100, 100, 50]);
});

/* ==========================================================================
 * Multi-applications : l'application de chaque créneau.
 *
 * Ces tests font tourner `assignerCompteJour` de bout en bout sur un faux
 * PostgREST qui tient la base en mémoire (lectures, insertions, mises à jour),
 * decks remplacés (ils appellent un modèle). Ils épinglent d'abord ce qui ne
 * doit PAS changer — le chemin Sophia d'aujourd'hui, requête pour requête —,
 * puis la répartition, le repli et ce qu'il ne doit jamais déclencher : une
 * baisse de quota sur la foi d'une réserve Unswipe vide.
 * ======================================================================== */

const UNSWIPE = "00000000-0000-4000-8000-000000000003";
const JOUR = "2026-10-03";

/** Ce que rend PostgREST quand la base ne répond plus (mesuré : 503). */
const PANNE_BASE = {
  code: "PGRST002",
  message: "Could not query the database for the schema cache. Retrying.",
};

/** Une opération vue par le faux serveur. */
interface Op {
  table: string;
  op: "select" | "insert" | "update" | "delete" | "upsert";
  colonnes: string | null;
  head: boolean;
  filtres: Array<[string, string, unknown]>;
  ordres: Array<{ colonne: string; asc: boolean }>;
  limite: number | null;
  valeurs: unknown;
}

/**
 * Faux PostgREST à état : assez de PostgREST pour la boucle d'assignation, et
 * rien de plus. Une table « absente » répond en erreur à toute requête — c'est
 * ainsi que la sonde du schéma 0256 voit une base d'avant la migration. Une
 * table « en panne » répond comme PostgREST quand la base ne répond plus (503
 * PGRST002), pour ses `n` prochaines requêtes (`Infinity` : tout le test).
 */
function fauxMoteur(
  // deno-lint-ignore no-explicit-any
  tables: Record<string, any[]>,
  opts: { absentes?: string[]; pannes?: Record<string, number> } = {},
) {
  const journal: Op[] = [];
  const pannes = { ...(opts.pannes ?? {}) };
  let seq = 0;
  const from = (table: string) => {
    const op: Op = {
      table,
      op: "select",
      colonnes: null,
      head: false,
      filtres: [],
      ordres: [],
      limite: null,
      valeurs: null,
    };
    let mode: "liste" | "single" | "maybe" = "liste";
    /** Clés `onConflict` d'un upsert. */
    let conflit: string[] = [];
    /** `ignoreDuplicates` d'un upsert : une ligne déjà là reste telle quelle. */
    let garderExistant = false;
    // deno-lint-ignore no-explicit-any
    const lignes = (): any[] => (tables[table] ??= []);
    // deno-lint-ignore no-explicit-any
    const valeur = (l: any, colonne: string): unknown => {
      if (!colonne.includes(".")) return l[colonne];
      const [rel, champ] = colonne.split(".");
      let emb = l[rel];
      if (emb === undefined && table === "passages" && rel === "posts") {
        emb = (tables.posts ?? []).find((p) => p.id === l.post_id);
      }
      if (Array.isArray(emb)) emb = emb[0];
      return emb?.[champ];
    };
    const compare = (a: unknown, b: unknown) =>
      typeof a === "number" && typeof b === "number"
        ? a - b
        : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
    const filtrer = () =>
      lignes().filter((l) =>
        op.filtres.every(([c, o, v]) => {
          const x = valeur(l, c);
          switch (o) {
            case "eq":
              return x === v;
            case "in":
              return (v as unknown[]).includes(x);
            case "gt":
              return x !== undefined && x !== null && compare(x, v) > 0;
            case "gte":
              return x !== undefined && x !== null && compare(x, v) >= 0;
            case "lt":
              return x !== undefined && x !== null && compare(x, v) < 0;
            case "lte":
              return x !== undefined && x !== null && compare(x, v) <= 0;
            case "is":
              return v === null ? x === null || x === undefined : x === v;
            case "notnull":
              return x !== null && x !== undefined;
            default:
              return true;
          }
        })
      );
    const executer = () => {
      journal.push({ ...op, filtres: [...op.filtres], ordres: [...op.ordres] });
      if (opts.absentes?.includes(table)) {
        return { data: null, count: null, error: { message: `relation "${table}" does not exist` } };
      }
      if ((pannes[table] ?? 0) > 0) {
        pannes[table] -= 1;
        return { data: null, count: null, error: { ...PANNE_BASE }, status: 503 };
      }
      // deno-lint-ignore no-explicit-any
      let data: any[] = [];
      if (op.op === "select") {
        data = filtrer();
        if (op.ordres.length > 0) {
          data = [...data].sort((a, b) => {
            for (const o of op.ordres) {
              const d = compare(valeur(a, o.colonne), valeur(b, o.colonne));
              if (d !== 0) return o.asc ? d : -d;
            }
            return 0;
          });
        }
        data = data.slice(0, Math.min(op.limite ?? PLAFOND_LIGNES, PLAFOND_LIGNES));
        if (op.head) return { data: null, count: data.length, error: null };
      } else if (op.op === "insert") {
        const valeurs = Array.isArray(op.valeurs) ? op.valeurs : [op.valeurs];
        data = valeurs.map((v) => ({ id: `${table}-${++seq}`, ...(v as object) }));
        lignes().push(...data);
      } else if (op.op === "update") {
        data = filtrer();
        for (const l of data) Object.assign(l, op.valeurs);
      } else if (op.op === "delete") {
        data = filtrer();
        tables[table] = lignes().filter((l) => !data.includes(l));
      } else if (op.op === "upsert") {
        const valeurs = (Array.isArray(op.valeurs) ? op.valeurs : [op.valeurs]) as Array<
          Record<string, unknown>
        >;
        for (const v of valeurs) {
          const i = lignes().findIndex((l) => conflit.length > 0 && conflit.every((c) => l[c] === v[c]));
          if (i >= 0) {
            if (!garderExistant) lignes()[i] = { ...lignes()[i], ...v };
          } else lignes().push({ ...v });
        }
        data = valeurs;
      }
      if (mode === "single") {
        return data.length === 1
          ? { data: data[0], error: null }
          : { data: null, error: { message: `single : ${data.length} ligne(s)` } };
      }
      if (mode === "maybe") return { data: data[0] ?? null, error: null };
      return { data, error: null };
    };
    const maillon = {
      select: (colonnes?: string, o?: { head?: boolean }) => {
        op.colonnes = colonnes ?? "*";
        op.head = Boolean(o?.head);
        return maillon;
      },
      insert: (v: unknown) => {
        op.op = "insert";
        op.valeurs = v;
        return maillon;
      },
      update: (v: unknown) => {
        op.op = "update";
        op.valeurs = v;
        return maillon;
      },
      delete: () => {
        op.op = "delete";
        return maillon;
      },
      upsert: (v: unknown, o?: { onConflict?: string; ignoreDuplicates?: boolean }) => {
        op.op = "upsert";
        op.valeurs = v;
        conflit = (o?.onConflict ?? "").split(",").map((c) => c.trim()).filter(Boolean);
        garderExistant = Boolean(o?.ignoreDuplicates);
        return maillon;
      },
      eq: (c: string, v: unknown) => (op.filtres.push([c, "eq", v]), maillon),
      in: (c: string, v: unknown[]) => (op.filtres.push([c, "in", v]), maillon),
      gt: (c: string, v: unknown) => (op.filtres.push([c, "gt", v]), maillon),
      gte: (c: string, v: unknown) => (op.filtres.push([c, "gte", v]), maillon),
      lt: (c: string, v: unknown) => (op.filtres.push([c, "lt", v]), maillon),
      lte: (c: string, v: unknown) => (op.filtres.push([c, "lte", v]), maillon),
      is: (c: string, v: unknown) => (op.filtres.push([c, "is", v]), maillon),
      not: (c: string, o: string, v: unknown) => {
        if (o === "is" && v === null) op.filtres.push([c, "notnull", null]);
        return maillon;
      },
      like: (_c: string, _v: string) => maillon,
      order: (colonne: string, o?: { ascending?: boolean }) => {
        op.ordres.push({ colonne, asc: o?.ascending !== false });
        return maillon;
      },
      limit: (n: number) => ((op.limite = n), maillon),
      single: () => ((mode = "single"), maillon),
      maybeSingle: () => ((mode = "maybe"), maillon),
      then: (onfulfilled?: (v: unknown) => unknown, onrejected?: (r: unknown) => unknown) =>
        Promise.resolve(executer()).then(onfulfilled, onrejected),
    };
    return maillon;
  };
  // deno-lint-ignore no-explicit-any
  return { client: { from } as any, journal, tables };
}

const APPS: Array<ApplicationMoteur & { created_at: string }> = [
  { id: ID_SOPHIA, slug: "sophia", nom: "Sophia", langues: null, actif: true, created_at: "1" },
  { id: UNSWIPE, slug: "unswipe", nom: "Unswipe", langues: null, actif: true, created_at: "2" },
];

/**
 * Une base d'essai : un compte, un label servant Sophia ET Unswipe, `n`
 * contenus prêts avec des passages à faire, et un historique de `fenetre`
 * passages (applications dans l'ordre chronologique).
 */
function baseEssai(args: {
  n?: number;
  // deno-lint-ignore no-explicit-any
  compte?: Record<string, any>;
  liens?: Array<{ label_id: string; application_id: string }>;
  pertinences?: Array<{ contenu_id: string; application_id: string; eligible: boolean }>;
  fenetre?: string[];
  ugc?: boolean;
}) {
  const n = args.n ?? 6;
  const ids = Array.from({ length: n }, (_, i) => idContenu(i));
  // Historique : un passage par jour avant JOUR, sur un contenu hors pool.
  const fenetre = args.fenetre ?? [];
  const passages = fenetre.map((app, i) => {
    const jour = new Date(Date.parse(`${JOUR}T00:00:00Z`) - (fenetre.length - i) * 86_400_000)
      .toISOString()
      .slice(0, 10);
    return {
      id: `hist-${String(i).padStart(3, "0")}`,
      compte_id: "k1",
      contenu_id: `ancien-${i}`,
      date_publication_prevue: jour,
      created_at: `${jour}T01:00:00Z`,
      application_id: app === "unswipe" ? UNSWIPE : ID_SOPHIA,
      post_id: `post-hist-${i}`,
      posts: { est_test: false },
    };
  });
  return {
    comptes: [{
      id: "k1",
      langue: "fr",
      posts_par_jour: 1,
      is_active: true,
      parts_applications: null,
      ...args.compte,
    }],
    compte_labels: [{ compte_id: "k1", label_id: "L1", labels: { nom: "smart_girl", slug: "smart-girl" } }],
    label_applications: args.liens ?? [
      { label_id: "L1", application_id: ID_SOPHIA },
      { label_id: "L1", application_id: UNSWIPE },
    ],
    applications: APPS.map((a) => ({ ...a })),
    contenu_labels: ids.map((id) => ({ label_id: "L1", contenu_id: id })),
    contenus: ids.map((id) => ({
      id,
      statut: "valide",
      import_statut: "done",
      ugc_compatible: Boolean(args.ugc),
      musique_url: null,
      musique_titre: null,
      musique_plateforme: null,
      sujet_id: null,
      structure_slides: [],
      titre: id,
    })),
    contenu_tier_etat: ids.map((id) => ({
      contenu_id: id,
      tier: "B",
      tier_cycle: 1,
      passages_prevus: 2,
      restants: 2,
    })),
    contenu_pertinences: args.pertinences ?? [],
    // Vue 0270 : l'état tierlist PAR APPLICATION des contenus éligibles.
    contenu_application_tier_etat: etatsApplication(args.pertinences ?? []),
    contenu_langue_decks: [] as unknown[],
    passages,
    posts: passages.map((p) => ({ id: p.post_id, compte_id: "k1", est_test: false })),
    reglages: [],
  };
}

const DECK = [{ position: 1, texte_overlay: "texte", position_sophia: false }];

/**
 * Lignes de `contenu_application_tier_etat` (0270) pour les pertinences
 * non-Sophia éligibles : tier d'entrée paresseux (note 65 → B), cycle 0,
 * 2 passages restants — le pendant, par application, des lignes
 * `contenu_tier_etat` de `baseEssai`.
 */
function etatsApplication(
  pertinences: Array<{ contenu_id: string; application_id: string; eligible: boolean }>,
) {
  return pertinences
    .filter((p) => p.application_id !== ID_SOPHIA && p.eligible)
    .map((p) => ({
      contenu_id: p.contenu_id,
      application_id: p.application_id,
      tier: "B",
      tier_cycle: 0,
      passages_prevus: 2,
      restants: 2,
      materialise: false,
      eligible: true,
      note: 65,
    }));
}

/** Remplace les decks le temps d'un test ; rend les appels faits. */
async function avecDecks<T>(
  application: (contenuId: string, app: ApplicationMoteur) =>
    | { statut: "pret"; slides: typeof DECK; hashtags: string | null }
    | { statut: "ineligible" | "echec"; raison: string; cuit?: boolean },
  corps: (appels: { sophia: string[]; application: string[] }) => Promise<T>,
): Promise<T> {
  const avant = { ...decksAssignation };
  const appels = { sophia: [] as string[], application: [] as string[] };
  decksAssignation.sophia = (_s, contenuId, _langue) => {
    appels.sophia.push(contenuId);
    return Promise.resolve({ slides: DECK, hashtags: "#sophia" });
  };
  // deno-lint-ignore no-explicit-any
  (decksAssignation as any).application = (_s: unknown, contenuId: string, _l: string, app: ApplicationMoteur) => {
    appels.application.push(contenuId);
    return Promise.resolve(application(contenuId, app));
  };
  try {
    oublierSondeMultiApp();
    oublierSondeTiersApplication();
    return await corps(appels);
  } finally {
    decksAssignation.sophia = avant.sophia;
    decksAssignation.application = avant.application;
    oublierSondeMultiApp();
    oublierSondeTiersApplication();
  }
}

const REGLAGES = { postsParJour: 1, repechagePassages: 1, ecartMinMemeContenu: 14 };
/** Règle 0271 désactivée, pour isoler ce que mesure un test. */
const REGLAGES_SANS_ECART = { ...REGLAGES, ecartMinMemeContenu: 0 };
const COLONNES_NOUVELLES = ["application_id", "application_visee_id", "repli_motif"];
const jamaisPret = () => ({ statut: "echec" as const, raison: "ne doit pas être appelé" });

function insertsPassages(journal: Op[]) {
  return journal.filter((o) => o.table === "passages" && o.op === "insert")
    .map((o) => o.valeurs as Record<string, unknown>);
}
function insertsPosts(journal: Op[]) {
  return journal.filter((o) => o.table === "posts" && o.op === "insert")
    .map((o) => o.valeurs as Record<string, unknown>);
}
function estLectureFenetre(o: Op) {
  return o.table === "passages" && o.op === "select" && o.filtres.some(([, f]) => f === "lte");
}

Deno.test("multi-app — schéma 0256 absent : le chemin d'avant, aucune table ni colonne nouvelle", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({ compte: { parts_applications: { sophia: 50, unswipe: 50 } } });
    const { client, journal } = fauxMoteur(base, { absentes: ["label_applications"] });

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(detail.replis, undefined);
    assertEquals(appels.application, [], "aucun deck d'application");
    // Seuls la sonde et le filet (labels → applications du compte) touchent une
    // table 0256 ; rien d'autre de nouveau n'est lu.
    const nouvelles = ["contenu_pertinences", "contenu_langue_decks", "applications"];
    assertEquals(journal.filter((o) => nouvelles.includes(o.table)), []);
    const liens = journal.filter((o) => o.table === "label_applications");
    assertEquals(liens.length, 2, "la sonde, puis le filet du compte");
    assert(liens[1].filtres.some(([c, f, v]) => c === "label_id" && f === "in" && String(v) === "L1"));
    assertEquals(journal.filter(estLectureFenetre), []);
    for (const v of [...insertsPassages(journal), ...insertsPosts(journal)]) {
      for (const c of COLONNES_NOUVELLES) assert(!(c in v), `colonne ${c} écrite sans 0256`);
    }
  });
});

Deno.test("decks Sophia qui lèvent à chaque essai : la raison dit l'erreur, le quota ne baisse pas", async () => {
  await avecDecks(jamaisPret, async () => {
    // 19/10 : langue `pt-br` (minuscules) hors langues cibles, chaque deck levait,
    // et la raison disait « pool OK, minuit n'a probablement pas atteint ce compte ».
    decksAssignation.sophia = () => Promise.reject(new Error("Langue pt-br hors langues cibles"));
    const base = baseEssai({ compte: { langue: "pt-br", posts_par_jour: 2 } });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids, []);
    assert(detail.raison?.startsWith("Deck PT-BR impossible"), detail.raison);
    assert(detail.raison?.includes("hors langues cibles"), detail.raison);
    assert(!detail.raison?.includes("probablement pas atteint"), detail.raison);
    assertEquals(detail.quotaBaisse, undefined);
    assertEquals(journal.filter((o) => o.table === "comptes" && o.op === "update"), []);
  });
});

Deno.test("multi-app — compte 100 % Sophia, schéma prêt : pas de fenêtre, pas de deck d'application, insert d'avant", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    // Le label sert AUSSI Unswipe (active) : le compte y est éligible, mais sans
    // part. C'est l'état de la flotte le jour où Unswipe est cochée.
    const base = baseEssai({});
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.application, []);
    assertEquals(appels.sophia.length, 1);
    assertEquals(journal.filter(estLectureFenetre), [], "aucune fenêtre lue");
    assertEquals(journal.filter((o) => o.table === "contenu_langue_decks"), []);
    // Une seule lecture de pertinence : les exclusions Sophia explicites.
    const pertinences = journal.filter((o) => o.table === "contenu_pertinences");
    assertEquals(pertinences.length, 1);
    assert(pertinences[0].filtres.some(([c, , v]) => c === "application_id" && v === ID_SOPHIA));
    assert(pertinences[0].filtres.some(([c, , v]) => c === "eligible" && v === false));
    // L'historique est lu SANS application_id (select d'avant).
    const histo = journal.filter((o) =>
      o.table === "passages" && o.op === "select" && o.filtres.some(([c, f]) => c === "contenu_id" && f === "in")
    );
    assert(histo.length > 0);
    for (const h of histo) assert(!String(h.colonnes).includes("application_id"));
    for (const v of [...insertsPassages(journal), ...insertsPosts(journal)]) {
      for (const c of COLONNES_NOUVELLES) assert(!(c in v), `colonne ${c} écrite au chemin historique`);
    }
  });
});

Deno.test("multi-app — la fenêtre : 10 derniers posts réels, jusqu'au jour inclus, du plus ancien au plus récent", async () => {
  const base = baseEssai({ fenetre: ["sophia", "unswipe", "sophia"] });
  // Un passage de test et un passage futur : ni l'un ni l'autre ne comptent.
  base.passages.push(
    {
      id: "test-1",
      compte_id: "k1",
      contenu_id: "x",
      date_publication_prevue: JOUR,
      created_at: `${JOUR}T02:00:00Z`,
      application_id: UNSWIPE,
      post_id: "post-test",
      posts: { est_test: true },
    },
    {
      id: "futur-1",
      compte_id: "k1",
      contenu_id: "y",
      date_publication_prevue: "2026-10-10",
      created_at: `${JOUR}T02:00:00Z`,
      application_id: UNSWIPE,
      post_id: "post-futur",
      posts: { est_test: false },
    },
  );
  const { client, journal } = fauxMoteur(base);

  const fenetre = await lireFenetreRepartition(
    client,
    "k1",
    JOUR,
    new Map([[ID_SOPHIA, "sophia"], [UNSWIPE, "unswipe"]]),
  );

  assertEquals(fenetre.map((e) => e.application), ["sophia", "unswipe", "sophia"]);
  assertEquals(journal.length, 1, "UNE lecture par compte");
  const lecture = journal[0];
  assertEquals(lecture.limite, 10);
  assert(lecture.limite! < PLAFOND_LIGNES, "bornée sous le plafond");
  assertEquals(lecture.ordres, [
    { colonne: "date_publication_prevue", asc: false },
    { colonne: "created_at", asc: false },
  ]);
  assert(lecture.filtres.some(([c, f, v]) => c === "date_publication_prevue" && f === "lte" && v === JOUR));
  assert(lecture.filtres.some(([c, f, v]) => c === "posts.est_test" && f === "eq" && v === false));
  assert(String(lecture.colonnes).includes("posts!inner(est_test)"));
});

Deno.test("multi-app — 70/30 dont la fenêtre est toute Sophia : le créneau part sur Unswipe", async () => {
  const pret = () => ({ statut: "pret" as const, slides: DECK, hashtags: "#unswipe" });
  await avecDecks(pret, async (appels) => {
    const base = baseEssai({
      compte: { parts_applications: { sophia: 70, unswipe: 30 } },
      fenetre: Array(9).fill("sophia"),
      pertinences: [0, 1, 2].map((i) => ({
        contenu_id: idContenu(i),
        application_id: UNSWIPE,
        eligible: true,
      })),
    });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(detail.replis, undefined);
    assertEquals(appels.sophia, [], "pas de deck Sophia pour un créneau Unswipe");
    assertEquals(appels.application.length, 1);
    assert([0, 1, 2].map(idContenu).includes(appels.application[0]), "tiré dans la réserve Unswipe");
    const [passage] = insertsPassages(journal);
    assertEquals(passage.application_id, UNSWIPE);
    assert(!("application_visee_id" in passage));
    assertEquals(passage.hashtags, "#unswipe");
    assertEquals(insertsPosts(journal)[0].application_id, UNSWIPE);
    assertEquals(journal.filter(estLectureFenetre).length, 1, "fenêtre lue une fois");
  });
});

Deno.test("multi-app — réserve Unswipe vide : repli Sophia tracé, et le quota n'est PAS baissé", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    // Deux créneaux, la répartition en réclame deux Unswipe, la réserve Unswipe
    // est vide (aucune ligne éligible). Sophia a de quoi servir : les deux
    // créneaux se replient, et rien ne doit atteindre la baisse de quota.
    const base = baseEssai({
      compte: { parts_applications: { sophia: 70, unswipe: 30 }, posts_par_jour: 2 },
      fenetre: Array(9).fill("sophia"),
    });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 2);
    assertEquals(detail.quotaBaisse, undefined);
    assertEquals(detail.raison, undefined);
    assertEquals(appels.application, []);
    assertEquals(appels.sophia.length, 2);
    assertEquals(detail.replis, [
      { visee: "unswipe", motif: "reserve_vide" },
      { visee: "unswipe", motif: "reserve_vide" },
    ]);
    for (const p of insertsPassages(journal)) {
      assertEquals(p.application_id, ID_SOPHIA);
      assertEquals(p.application_visee_id, UNSWIPE);
      assertEquals(p.repli_motif, "reserve_vide");
    }
    assertEquals(
      journal.filter((o) => o.table === "comptes" && o.op === "update"),
      [],
      "aucune écriture de posts_par_jour",
    );
  });
});

Deno.test("multi-app — réserve Unswipe vide ET compte sans label Sophia : pas de diagnostic, pas de baisse", async () => {
  await avecDecks(jamaisPret, async () => {
    // Le label ne sert QUE Unswipe : il n'y a pas de pool Sophia où se replier.
    // Un passage déjà là aujourd'hui rendrait la baisse possible (2 → 1) : elle
    // ne doit pas avoir lieu, le problème est un réglage, pas un pool mince.
    const base = baseEssai({
      compte: { posts_par_jour: 2 },
      liens: [{ label_id: "L1", application_id: UNSWIPE }],
    });
    base.passages.push({
      id: "deja-1",
      compte_id: "k1",
      contenu_id: "z",
      date_publication_prevue: JOUR,
      created_at: `${JOUR}T00:30:00Z`,
      application_id: UNSWIPE,
      post_id: "post-deja",
      posts: { est_test: false },
    });
    base.posts.push({ id: "post-deja", compte_id: "k1", est_test: false });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids, []);
    assertEquals(detail.quotaBaisse, undefined);
    // La raison dit QUOI régler (ici : la réserve), pas seulement « pas de repli ».
    assertEquals(
      detail.raison,
      "Compte 100 % Unswipe : réserve Unswipe vide pour ses labels. " +
        "Pas de repli Sophia : aucun label de ce compte ne sert Sophia.",
    );
    assertEquals(detail.nonServable, true, "le drain doit l'écarter de la suite de la chaîne");
    assertEquals(journal.filter((o) => o.table === "comptes" && o.op === "update"), []);
    assertEquals(journal.filter((o) => o.table === "contenu_tier_etat" && o.filtres.some(([c]) => c === "contenu_id") && o.colonnes === "contenu_id, restants, passages_prevus"), [], "pas de diagnostic");
  });
});

Deno.test("multi-app — budget de cuisson du lot dépassé : repli Sophia immédiat, aucun deck d'application cuit", async () => {
  const pret = () => ({ statut: "pret" as const, slides: DECK, hashtags: "#unswipe" });
  await avecDecks(pret, async (appels) => {
    const base = baseEssai({
      compte: { parts_applications: { sophia: 70, unswipe: 30 } },
      fenetre: Array(9).fill("sophia"),
      pertinences: [0, 1, 2].map((i) => ({
        contenu_id: idContenu(i),
        application_id: UNSWIPE,
        eligible: true,
      })),
    });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {
      echeance: Date.now() - 1,
    });

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.application, [], "aucune cuisson après l'échéance");
    assertEquals(appels.sophia.length, 1);
    assertEquals(detail.replis, [{ visee: "unswipe", motif: "budget" }]);
    const [passage] = insertsPassages(journal);
    assertEquals(passage.application_id, ID_SOPHIA);
    assertEquals(passage.repli_motif, "budget");
  });
});

Deno.test("multi-app — échecs de deck répétés : le lot cesse d'essayer cette application × langue", async () => {
  const echec = () => ({ statut: "echec" as const, raison: "modèle muet", cuit: true });
  await avecDecks(echec, async (appels) => {
    const base = baseEssai({
      compte: { parts_applications: { sophia: 70, unswipe: 30 } },
      fenetre: Array(9).fill("sophia"),
      pertinences: [0, 1, 2].map((i) => ({
        contenu_id: idContenu(i),
        application_id: UNSWIPE,
        eligible: true,
      })),
    });
    const memo = creerMemoAssignation();
    const { client } = fauxMoteur(base);

    const premier = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {}, memo);
    assertEquals(appels.application.length, 3, "3 essais pour le premier compte");
    assertEquals(premier.replis, [{ visee: "unswipe", motif: "deck_echec" }]);

    // Même lot (même mémo), nouveau passage du même profil : la panne est
    // connue, plus d'essai de cuisson.
    const second = await assignerCompteJour(
      client,
      base.comptes[0],
      JOUR,
      REGLAGES,
      { forcer: true },
      memo,
    );
    assertEquals(appels.application.length, 3, "aucun nouvel essai de cuisson");
    assertEquals(second.replis, [{ visee: "unswipe", motif: "deck_echec" }]);
  });
});

Deno.test("multi-app — échecs relus en cache : ne bloquent pas l'application pour le lot", async () => {
  // Échec servi par le cache (cuit absent) : aucun coût payé, le compteur de
  // pannes du lot ne bouge pas — le compte suivant réessaie sa réserve.
  const echecCache = () => ({ statut: "echec" as const, raison: "ancien échec" });
  await avecDecks(echecCache, async (appels) => {
    const base = baseEssai({
      compte: { parts_applications: { sophia: 70, unswipe: 30 } },
      fenetre: Array(9).fill("sophia"),
      pertinences: [0, 1, 2].map((i) => ({
        contenu_id: idContenu(i),
        application_id: UNSWIPE,
        eligible: true,
      })),
    });
    const memo = creerMemoAssignation();
    const { client } = fauxMoteur(base);

    await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {}, memo);
    const apresPremier = appels.application.length;
    assert(apresPremier >= 1);
    assertEquals(memo.echecsDeck.size, 0, "aucune panne comptée pour un échec en cache");
  });
});

Deno.test("multi-app — deck inéligible : contenu suivant, puis repli Sophia (3 essais au plus)", async () => {
  const ineligible = () => ({ statut: "ineligible" as const, raison: "base polluée" });
  await avecDecks(ineligible, async (appels) => {
    // Compte MIXTE (Sophia y garde une part) : le repli Sophia lui est permis.
    // Fenêtre vide : la plus grosse part (Unswipe) prend le créneau.
    const base = baseEssai({
      n: 8,
      compte: { parts_applications: { sophia: 10, unswipe: 90 } },
      pertinences: [0, 1, 2, 3, 4].map((i) => ({
        contenu_id: idContenu(i),
        application_id: UNSWIPE,
        eligible: true,
      })),
    });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(appels.application.length, 3, "trois contenus essayés, pas un de plus");
    assertEquals(new Set(appels.application).size, 3, "jamais deux fois le même");
    assertEquals(detail.ids.length, 1);
    assertEquals(detail.replis, [{ visee: "unswipe", motif: "deck_ineligible" }]);
    const [passage] = insertsPassages(journal);
    assertEquals(passage.application_id, ID_SOPHIA);
    assertEquals(passage.repli_motif, "deck_ineligible");
    // Les contenus refusés pour Unswipe sont écartés du repli de CE créneau.
    assert(!appels.application.includes(passage.contenu_id as string));
  });
});

Deno.test("multi-app — deck inéligible sur toute la réserve (2 contenus) : repli après le 2e", async () => {
  const ineligible = () => ({ statut: "ineligible" as const, raison: "base polluée" });
  await avecDecks(ineligible, async (appels) => {
    const base = baseEssai({
      compte: { parts_applications: { sophia: 10, unswipe: 90 } },
      pertinences: [0, 1].map((i) => ({
        contenu_id: idContenu(i),
        application_id: UNSWIPE,
        eligible: true,
      })),
    });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(appels.application.sort(), [idContenu(0), idContenu(1)]);
    // Le motif est celui du dernier essai, pas « réserve vide ».
    assertEquals(detail.replis, [{ visee: "unswipe", motif: "deck_ineligible" }]);
    assertEquals(insertsPassages(journal)[0].application_visee_id, UNSWIPE);
  });
});

Deno.test("multi-app — un compte UGC reste Sophia, quelle que soit sa répartition", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({
      ugc: true,
      compte: {
        ugc_ai: true,
        ugc_persona_id: "persona-1",
        parts_applications: { sophia: 10, unswipe: 90 },
      },
      pertinences: [0, 1].map((i) => ({
        contenu_id: idContenu(i),
        application_id: UNSWIPE,
        eligible: true,
      })),
    });
    // deno-lint-ignore no-explicit-any
    (base as any).ugc_personas = [{ id: "persona-1", image_face_url: "https://x/face.png" }];
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.application, []);
    assertEquals(appels.sophia.length, 1);
    assertEquals(journal.filter(estLectureFenetre), [], "chemin historique : pas de fenêtre");
    assert(!("application_id" in insertsPassages(journal)[0]));
  });
});

Deno.test("multi-app — même contenu, autre application, à moins de 7 jours : écarté", async () => {
  // Sophia doit tirer c00001 et jamais c00000, passé en Unswipe il y a 3 jours
  // sur ce même compte. Tirage aléatoire : on rejoue pour ne pas réussir par
  // chance.
  for (let essai = 0; essai < 8; essai += 1) {
    await avecDecks(jamaisPret, async (appels) => {
      const base = baseEssai({
        n: 2,
        compte: { parts_applications: { sophia: 70, unswipe: 30 } },
        // 6 Sophia + 3 Unswipe sur 9 : le créneau revient à Sophia.
        fenetre: ["sophia", "sophia", "unswipe", "sophia", "sophia", "unswipe", "sophia", "sophia", "unswipe"],
      });
      base.passages.push({
        id: "recent-unswipe",
        compte_id: "k1",
        contenu_id: idContenu(0),
        date_publication_prevue: "2026-09-30",
        created_at: "2026-09-30T01:00:00Z",
        application_id: UNSWIPE,
        post_id: "post-recent",
        posts: { est_test: false },
      });
      // c00001 a lui aussi déjà tourné sur ce compte (Sophia, il y a un mois) :
      // les deux tombent dans la même bande « déjà posté », et seul l'écart
      // entre applications peut les départager.
      //
      // D'où `REGLAGES_SANS_ECART` plus bas : l'écart minimum de 0271 écarterait
      // c00000 à lui seul (3 jours < 14), et ce test ne prouverait plus rien sur
      // la règle inter-applications qu'il est censé couvrir.
      base.passages.push({
        id: "ancien-sophia",
        compte_id: "k1",
        contenu_id: idContenu(1),
        date_publication_prevue: "2026-09-01",
        created_at: "2026-09-01T01:00:00Z",
        application_id: ID_SOPHIA,
        post_id: "post-ancien",
        posts: { est_test: false },
      });
      base.posts.push(
        { id: "post-recent", compte_id: "k1", est_test: false },
        { id: "post-ancien", compte_id: "k1", est_test: false },
      );
      const { client, journal } = fauxMoteur(base);

      const detail = await assignerCompteJour(
        client,
        base.comptes[0],
        JOUR,
        REGLAGES_SANS_ECART,
        {},
      );

      assertEquals(detail.ids.length, 1);
      assertEquals(appels.sophia, [idContenu(1)]);
      assertEquals(insertsPassages(journal)[0].application_id, ID_SOPHIA);
    });
  }
});

// ---------------------------------------------------------------------------
// 0271 — écart minimum avant qu'un même post repasse sur le même compte
// ---------------------------------------------------------------------------

/**
 * Deux contenus déjà passés sur CE compte, à des dates opposées :
 *   - c00000, tier B, posté il y a 2 jours
 *   - c00001, tier C, posté il y a 30 jours
 *
 * Le rang dit c00000 (B > C), la récence dit c00001. Le même décor sert donc à
 * prouver les deux comportements, sans aléa : l'écart à 14 jours relègue le B
 * fraîchement posté derrière le C ancien, l'écart à 0 rend la main au rang.
 */
function baseRecence() {
  const base = baseEssai({ n: 2 });
  base.contenu_tier_etat = [
    { contenu_id: idContenu(0), tier: "B", tier_cycle: 1, passages_prevus: 2, restants: 2 },
    { contenu_id: idContenu(1), tier: "C", tier_cycle: 1, passages_prevus: 1, restants: 1 },
  ];
  const poser = (cid: string, jour: string, suffixe: string) => {
    base.passages.push({
      id: `vu-${suffixe}`,
      compte_id: "k1",
      contenu_id: cid,
      date_publication_prevue: jour,
      created_at: `${jour}T01:00:00Z`,
      application_id: ID_SOPHIA,
      post_id: `post-vu-${suffixe}`,
      posts: { est_test: false },
    });
    base.posts.push({ id: `post-vu-${suffixe}`, compte_id: "k1", est_test: false });
  };
  poser(idContenu(0), "2026-10-01", "recent");
  poser(idContenu(1), "2026-09-03", "ancien");
  return base;
}

Deno.test("0271 — un post repassé il y a 2 jours cède la place à un plus ancien de rang INFÉRIEUR", async () => {
  // Le cas Jens : même deck, mêmes images, même texte, à 1 ou 2 jours d'écart.
  // Avant 0271, `dejaPoste` ne regardait pas la date et le B gagnait toujours.
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseRecence();
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1, "le créneau est servi, pas perdu");
    assertEquals(appels.sophia, [idContenu(1)], "le C ancien passe devant le B d'avant-hier");
  });
});

Deno.test("0271 — écart à 0 : le rang reprend la main, comportement d'avant à l'identique", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseRecence();
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(
      client,
      base.comptes[0],
      JOUR,
      REGLAGES_SANS_ECART,
      {},
    );

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia, [idContenu(0)], "sans écart, le B récent gagne comme avant");
  });
});

Deno.test("0271 — seul contenu du pool et tout juste posté : SERVI quand même", async () => {
  // Choix assumé : un doublon espacé vaut mieux qu'un jour sans post. C'est ce
  // qui garantit qu'aucun quota ne baisse à cause de la règle, y compris sur
  // les langues à petit vivier qui l'ont motivée.
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({ n: 1 });
    base.passages.push({
      id: "vu-hier",
      compte_id: "k1",
      contenu_id: idContenu(0),
      date_publication_prevue: "2026-10-02",
      created_at: "2026-10-02T01:00:00Z",
      application_id: ID_SOPHIA,
      post_id: "post-vu-hier",
      posts: { est_test: false },
    });
    base.posts.push({ id: "post-vu-hier", compte_id: "k1", est_test: false });
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1, "aucun créneau perdu");
    assertEquals(appels.sophia, [idContenu(0)]);
  });
});

Deno.test("0271 — un passage PROGRAMMÉ pour demain compte aussi comme récent", async () => {
  // L'écart est en valeur absolue : sans ça, la même nuit pourrait servir le
  // même deck aujourd'hui et demain, chacun ignorant l'autre.
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({ n: 2 });
    base.contenu_tier_etat = [
      { contenu_id: idContenu(0), tier: "B", tier_cycle: 1, passages_prevus: 2, restants: 2 },
      { contenu_id: idContenu(1), tier: "C", tier_cycle: 1, passages_prevus: 1, restants: 1 },
    ];
    base.passages.push({
      id: "demain",
      compte_id: "k1",
      contenu_id: idContenu(0),
      date_publication_prevue: "2026-10-04",
      created_at: `${JOUR}T01:00:00Z`,
      application_id: ID_SOPHIA,
      post_id: "post-demain",
      posts: { est_test: false },
    });
    base.posts.push({ id: "post-demain", compte_id: "k1", est_test: false });
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia, [idContenu(1)], "le B de demain est relégué, le C neuf sort");
  });
});

/** Règle du 28/10 allumée : 10 jours sans la même accroche ni la même couverture. */
const REGLAGES_DOUBLONS = { ...REGLAGES, ecartMinMemeAccroche: 10 };
const ACCROCHE = "hobbies that will make you dangerously confident";
const COUVERTURE = "195272597968aec6";

/**
 * Un B neuf (idContenu(0)) qui porte `sig`, un C neuf (idContenu(1)) sans
 * rapport, et un post d'un AUTRE contenu, hors du pool (autre label), à
 * l'accroche et à la couverture connues, publié `il_y_a` jours avant JOUR.
 */
function baseDoublons(sig: { accroche?: string | null; empreinte?: string | null }, ilYa = 3) {
  const base = baseEssai({ n: 2 });
  base.contenu_tier_etat = [
    { contenu_id: idContenu(0), tier: "B", tier_cycle: 1, passages_prevus: 2, restants: 2 },
    { contenu_id: idContenu(1), tier: "C", tier_cycle: 1, passages_prevus: 1, restants: 1 },
  ];
  // deno-lint-ignore no-explicit-any
  const contenus = base.contenus as any[];
  Object.assign(contenus[0], { accroche_norm: sig.accroche ?? null, couverture_empreinte: sig.empreinte ?? null });
  Object.assign(contenus[1], { accroche_norm: "une tout autre accroche", couverture_empreinte: "e6ae687959725219" });
  contenus.push({
    ...contenus[1],
    id: "autre-label",
    accroche_norm: ACCROCHE,
    couverture_empreinte: COUVERTURE,
  });
  const jour = new Date(Date.parse(`${JOUR}T00:00:00Z`) - ilYa * 86_400_000).toISOString().slice(0, 10);
  base.passages.push({
    id: "vu-doublon",
    compte_id: "k1",
    contenu_id: "autre-label",
    date_publication_prevue: jour,
    created_at: `${jour}T01:00:00Z`,
    application_id: ID_SOPHIA,
    post_id: "post-vu-doublon",
    posts: { est_test: false },
  });
  base.posts.push({ id: "post-vu-doublon", compte_id: "k1", est_test: false });
  return base;
}

Deno.test("28/10 — même accroche qu'un autre contenu posté il y a 3 jours : relégué derrière un C neuf", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseDoublons({ accroche: ACCROCHE });
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES_DOUBLONS, {});

    assertEquals(detail.ids.length, 1, "le créneau est servi");
    assertEquals(appels.sophia, [idContenu(1)], "le C à l'accroche neuve passe devant le B à l'accroche déjà vue");
  });
});

Deno.test("28/10 — même couverture (empreinte à 1 bit) sous un autre identifiant : relégué aussi", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseDoublons({ accroche: "une accroche neuve", empreinte: "195272597968aec7" });
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES_DOUBLONS, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia, [idContenu(1)], "même image de couverture : le B cède sa place");
  });
});

Deno.test("28/10 — doublon posté il y a 12 jours : hors fenêtre, le rang reprend la main", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseDoublons({ accroche: ACCROCHE }, 12);
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES_DOUBLONS, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia, [idContenu(0)]);
  });
});

Deno.test("28/10 — règle éteinte (réglage absent) : comportement d'avant, aucune lecture de plus", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseDoublons({ accroche: ACCROCHE });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia, [idContenu(0)], "sans la règle, le B gagne comme avant");
    assertEquals(
      journal.some((o) => o.table === "passages" && o.filtres.some(([c, op]) => c === "date_publication_prevue" && op === "gte")),
      false,
      "pas de lecture des posts récents",
    );
  });
});

Deno.test("28/10 — seul contenu du pool et doublon d'accroche : SERVI quand même (relégué, jamais écarté)", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseDoublons({ accroche: ACCROCHE });
    base.contenu_tier_etat = base.contenu_tier_etat.filter((e) => e.contenu_id === idContenu(0));
    base.contenu_labels = base.contenu_labels.filter((l) => l.contenu_id === idContenu(0));
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES_DOUBLONS, {});

    assertEquals(detail.ids.length, 1, "aucun créneau perdu à cause de la règle");
    assertEquals(appels.sophia, [idContenu(0)]);
  });
});

Deno.test("multi-app — pool Sophia : seule une ligne Sophia EXPLICITEMENT non éligible exclut", async () => {
  oublierSondeMultiApp();
  const base = baseEssai({
    n: 4,
    pertinences: [
      { contenu_id: idContenu(0), application_id: ID_SOPHIA, eligible: false },
      { contenu_id: idContenu(1), application_id: ID_SOPHIA, eligible: true },
      // Non éligible pour Unswipe : sans effet sur Sophia.
      { contenu_id: idContenu(2), application_id: UNSWIPE, eligible: false },
      // c00003 : aucune ligne — stock historique, éligible.
    ],
  });
  const { client, journal } = fauxMoteur(base);
  const memo = creerMemoAssignation();
  const sophia = APPS[0] as ApplicationMoteur;
  const regle = { application: sophia, langue: "fr" };

  const pool = await poolContenusPrets(client, ["L1"], { ugcAi: false, regle }, memo);
  const encore = await poolContenusPrets(client, ["L1"], { ugcAi: false, regle }, memo);

  assertEquals(pool.map((c) => c.id), [idContenu(1), idContenu(2), idContenu(3)]);
  assertEquals(encore, pool);
  assertEquals(
    journal.filter((o) => o.table === "contenu_pertinences").length,
    1,
    "l'ensemble exclu est lu une fois par run",
  );

  // Pool Unswipe : il FAUT une ligne éligible, aucun contenu sans ligne.
  const unswipe = APPS[1] as ApplicationMoteur;
  const poolUnswipe = await poolContenusPrets(
    client,
    ["L1"],
    { ugcAi: false, regle: { application: unswipe, langue: "fr" } },
    memo,
  );
  assertEquals(poolUnswipe, []);
});

Deno.test("multi-app — pool Unswipe : ligne éligible requise, deck inéligible écarté, jamais d'UGC", async () => {
  const base = baseEssai({
    n: 4,
    pertinences: [0, 1, 2].map((i) => ({
      contenu_id: idContenu(i),
      application_id: UNSWIPE,
      eligible: true,
    })),
  });
  base.contenu_langue_decks.push(
    { id: "d1", contenu_id: idContenu(1), application_id: UNSWIPE, langue: "fr", variante: "unswipe", statut: "ineligible" },
    // Inéligible dans une AUTRE langue : sans effet en fr.
    { id: "d2", contenu_id: idContenu(2), application_id: UNSWIPE, langue: "de", variante: "unswipe", statut: "ineligible" },
  );
  const { client } = fauxMoteur(base);
  const unswipe = APPS[1] as ApplicationMoteur;

  const pool = await poolContenusPrets(client, ["L1"], {
    ugcAi: false,
    regle: { application: unswipe, langue: "fr" },
  });
  assertEquals(pool.map((c) => c.id), [idContenu(0), idContenu(2)]);

  const ugc = await poolContenusPrets(client, ["L1"], {
    ugcAi: true,
    regle: { application: unswipe, langue: "fr" },
  });
  assertEquals(ugc, []);
});

/* -------------------------------------------------------------------------
 * Sonde illisible : jamais de pub Sophia sur un compte 100 % Unswipe.
 *
 * Panne de la base en début de lot (503 PGRST002) : la sonde du schéma 0256
 * est illisible et le compte part sur le chemin historique, qui prend TOUS ses
 * labels pour des labels Sophia. Un compte dont les labels ne servent que
 * Unswipe n'a pas de répartition (parts NULL) : il recevait un deck Sophia. Le
 * filet relit `label_applications` pour ses labels et le fait rejouer.
 * ---------------------------------------------------------------------- */

/** Le compte k1 ne porte qu'un label qui sert Unswipe seule. */
function base100Unswipe() {
  return baseEssai({ liens: [{ label_id: "L1", application_id: UNSWIPE }] });
}

/** Les opérations hors sonde et filet (qui seules touchent les tables 0256). */
function opsMetier(journal: Op[]) {
  return journal
    .filter((o) => o.table !== "label_applications" && o.table !== "applications")
    .filter((o) => !(o.table === "passages" && o.colonnes === "application_id" && o.limite === 1));
}

Deno.test("sonde illisible — compte 100 % Unswipe : lève (à rejouer), aucun passage ni deck Sophia", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = base100Unswipe();
    const { client, journal } = fauxMoteur(base, { pannes: { applications: Infinity } });

    await assertRejects(
      () => assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {}),
      Error,
      "un label ne sert pas Sophia — à rejouer",
    );

    assertEquals(appels.sophia, [], "aucun deck Sophia");
    assertEquals(appels.application, []);
    assertEquals(insertsPassages(journal), []);
    assertEquals(insertsPosts(journal), []);
    assertEquals(journal.filter((o) => o.table === "comptes" && o.op === "update"), [], "quota intact");
    // Le filet lit les liens des labels DU COMPTE, borné.
    const filet = journal.filter((o) => o.table === "label_applications" && o.filtres.length > 0);
    assertEquals(filet.length, 1);
    assert(filet[0].limite !== null && filet[0].limite < PLAFOND_LIGNES);
  });
});

Deno.test("sonde illisible — compte mixte (un label Sophia, un label Unswipe seule) : lève aussi", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({ liens: [{ label_id: "L2", application_id: UNSWIPE }] });
    base.compte_labels.push({ compte_id: "k1", label_id: "L2", labels: { nom: "focus", slug: "focus" } });
    const { client, journal } = fauxMoteur(base, { pannes: { applications: Infinity } });

    await assertRejects(
      () => assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {}),
      Error,
      "à rejouer",
    );
    assertEquals(appels.sophia, []);
    assertEquals(insertsPassages(journal), []);
  });
});

Deno.test("sonde illisible — compte Sophia pur, filet lisible : chemin historique, à l'identique", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    // Un contenu : le tirage est déterministe, les deux runs comparables.
    const liens = [{ label_id: "L1", application_id: ID_SOPHIA }];
    const reference = baseEssai({ n: 1, liens });
    const { client: clientRef, journal: journalRef } = fauxMoteur(reference, {
      absentes: ["label_applications"],
    });
    const avant = await assignerCompteJour(clientRef, reference.comptes[0], JOUR, REGLAGES, {});
    oublierSondeMultiApp();

    const base = baseEssai({ n: 1, liens });
    const { client, journal } = fauxMoteur(base, { pannes: { applications: Infinity } });
    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail, avant);
    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia.length, 2, "un deck Sophia par run");
    // Hors sonde et filet : requête pour requête, le chemin d'avant 0256.
    assertEquals(opsMetier(journal), opsMetier(journalRef));
    for (const v of [...insertsPassages(journal), ...insertsPosts(journal)]) {
      for (const c of COLONNES_NOUVELLES) assert(!(c in v), `colonne ${c} écrite au chemin historique`);
    }
  });
});

Deno.test("sonde illisible — label sans application cochée : disponible pour personne, à rejouer (21/10)", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({ liens: [] });
    const { client, journal } = fauxMoteur(base, { pannes: { applications: Infinity } });

    await assertRejects(
      () => assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {}),
      Error,
      "à rejouer",
    );
    assertEquals(appels.sophia, []);
    assertEquals(insertsPassages(journal), []);
  });
});

Deno.test("sonde illisible — filet en échec (panne, pas une absence) : lève, même pour un compte Sophia", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    // Sonde (2 essais) puis filet (2 essais) : quatre 503. On ne sait pas ce que
    // servent ses labels — publier Sophia serait parier.
    const base = baseEssai({ liens: [] });
    const { client, journal } = fauxMoteur(base, { pannes: { label_applications: 4 } });

    await assertRejects(
      () => assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {}),
      Error,
      "applications des labels illisibles",
    );
    assertEquals(appels.sophia, []);
    assertEquals(insertsPassages(journal), []);
  });
});

Deno.test("sonde illisible — filet : un hoquet est retenté une fois, puis le compte Sophia passe", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    // Sonde : 2 essais en panne. Filet : 1er essai en panne, le 2e passe.
    const base = baseEssai({ liens: [{ label_id: "L1", application_id: ID_SOPHIA }] });
    const { client, journal } = fauxMoteur(base, { pannes: { label_applications: 3 } });

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia.length, 1);
    assertEquals(journal.filter((o) => o.table === "label_applications").length, 4);
  });
});

Deno.test("sonde absente (vraie table absente) — compte 100 % Unswipe : chemin historique, comme avant 0256", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    // Avant 0256, aucun label ne peut servir Unswipe : le filet constate
    // l'absence de la table et rend la main au code d'avant.
    const base = base100Unswipe();
    const { client } = fauxMoteur(base, { absentes: ["label_applications"] });

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia.length, 1);
  });
});

Deno.test("sonde illisible — « illisible » n'est pas gardé pour le lot : le compte suivant resonde", async () => {
  await avecDecks(jamaisPret, async () => {
    // Les deux essais de la sonde du premier compte tombent en panne ; la base
    // revient ensuite. Avant, le mémo gardait « illisible » pour tout le lot.
    const base = baseEssai({ liens: [{ label_id: "L1", application_id: ID_SOPHIA }], compte: { posts_par_jour: 2 }, n: 4 });
    const { client, journal } = fauxMoteur(base, { pannes: { applications: 2 } });
    const memo = creerMemoAssignation();
    const estSonde = (o: Op) => o.table === "label_applications" && o.filtres.length === 0;

    const premier = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {}, memo);
    assertEquals(premier.ids.length, 2);
    assertEquals(journal.filter(estSonde).length, 2, "deux essais, illisible");
    assertEquals(memo.schema.size, 0, "« illisible » oublié du mémo");
    assertEquals(journal.filter((o) => o.table === "contenu_pertinences"), [], "chemin historique");

    const second = await assignerCompteJour(
      client,
      base.comptes[0],
      JOUR,
      REGLAGES,
      { forcer: true },
      memo,
    );
    assertEquals(second.ids.length, 1);
    assertEquals(journal.filter(estSonde).length, 3, "le compte suivant a resondé");
    assertEquals(memo.schema.size, 1, "« prêt » est gardé, lui");
    assert(journal.some((o) => o.table === "contenu_pertinences"), "chemin « prêt »");
  });
});

/* -------------------------------------------------------------------------
 * Drain de la nuit : un compte qui lève est rejoué sans bloquer les autres, et
 * la nuit écrit son verdict dans `assignation_journal` (0267).
 * ---------------------------------------------------------------------- */

/** k1 : 100 % Unswipe (label L2). k2 : Sophia pur (label L1, sans ligne). */
function baseDrain() {
  const base = baseEssai({
    liens: [{ label_id: "L1", application_id: ID_SOPHIA }, { label_id: "L2", application_id: UNSWIPE }],
  });
  const fin = new Date(Date.now() - 86_400_000).toISOString();
  const compte = base.comptes[0];
  return {
    ...base,
    comptes: [
      { ...compte, id: "k1", persona_nom: "unswipe-seul", warmup_ends_at: fin },
      { ...compte, id: "k2", persona_nom: "sophia-pur", warmup_ends_at: fin },
    ],
    compte_labels: [
      { compte_id: "k1", label_id: "L2", labels: { nom: "focus", slug: "focus" } },
      { compte_id: "k2", label_id: "L1", labels: { nom: "smart_girl", slug: "smart-girl" } },
    ],
  };
}

Deno.test("drain — sonde illisible : le compte 100 % Unswipe est en erreur (rejoué), l'autre est servi", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseDrain();
    const { client, journal, tables } = fauxMoteur(base, { pannes: { applications: Infinity } });

    const lot = await assignerDrainLot(client, JOUR);

    const k1 = lot.resultats.find((r) => r.compteId === "k1")!;
    const k2 = lot.resultats.find((r) => r.compteId === "k2")!;
    assertEquals(k1.crees, 0);
    assert(k1.erreur?.includes("à rejouer"), k1.erreur);
    assertEquals(k2.erreur, undefined);
    assertEquals(k2.crees, 1);
    assertEquals(lot.echecs, ["k1"], "écarté de la suite de la chaîne, pas de la nuit");
    assertEquals(appels.sophia.length, 1, "un seul deck Sophia : celui de k2");
    assertEquals(insertsPassages(journal).map((p) => p.compte_id), ["k2"]);
    assertEquals(journal.filter((o) => o.table === "comptes" && o.op === "update"), [], "aucun quota touché");

    // Le verdict de la nuit est écrit, erreur comprise.
    const verdicts = tables.assignation_journal as Array<Record<string, unknown>>;
    assertEquals(verdicts.length, 2);
    const v1 = verdicts.find((v) => v.compte_id === "k1")!;
    const v2 = verdicts.find((v) => v.compte_id === "k2")!;
    assertEquals([v1.jour, v1.quota, v1.crees, v1.raison], [JOUR, 1, 0, null]);
    assert(String(v1.erreur).includes("à rejouer"));
    assertEquals([v2.jour, v2.quota, v2.crees, v2.erreur], [JOUR, 1, 1, null]);
    const upserts = journal.filter((o) => o.table === "assignation_journal");
    assertEquals(upserts.map((o) => o.op), ["upsert"], "une écriture par lot");
  });
});

Deno.test("drain — la nuit écrit sa raison : compte non servable (Unswipe désactivée)", async () => {
  await avecDecks(jamaisPret, async () => {
    const base = baseDrain();
    base.applications[1].actif = false;
    const { client, tables } = fauxMoteur(base);

    const lot = await assignerDrainLot(client, JOUR);

    assertEquals(lot.echecs, ["k1"]);
    const v1 = (tables.assignation_journal as Array<Record<string, unknown>>)
      .find((v) => v.compte_id === "k1")!;
    assertEquals(
      v1.raison,
      "Compte 100 % Unswipe : Unswipe est désactivée. " +
        "Pas de repli Sophia : aucun label de ce compte ne sert Sophia.",
    );
    assertEquals(v1.erreur, null);
  });
});

Deno.test("drain — journal en panne : le lot rend quand même ses résultats", async () => {
  await avecDecks(jamaisPret, async () => {
    const base = baseDrain();
    const { client, journal } = fauxMoteur(base, { pannes: { assignation_journal: Infinity } });

    const lot = await assignerDrainLot(client, JOUR);

    assertEquals(lot.traites, 2);
    assertEquals(lot.resultats.find((r) => r.compteId === "k2")?.crees, 1);
    assertEquals(journal.filter((o) => o.table === "assignation_journal").length, 1);
  });
});

Deno.test("journal — une recharge (forcer) garde le verdict de la nuit, un test n'écrit rien, une réassignation le remplace", async () => {
  const pret = () => ({ statut: "pret" as const, slides: DECK, hashtags: "#unswipe" });
  await avecDecks(pret, async () => {
    const base = baseDrain();
    base.applications[1].actif = false;
    const { client, journal, tables } = fauxMoteur(base);
    const verdict = () =>
      (tables.assignation_journal as Array<Record<string, unknown>>).find((v) => v.compte_id === "k1")!;
    const ecrituresJournal = () => journal.filter((o) => o.table === "assignation_journal").length;

    await assignerDrainLot(client, JOUR);
    const nuit = verdict().raison;
    assert(String(nuit).includes("Unswipe est désactivée"), String(nuit));

    // Dans la journée : Unswipe rallumée, sa réserve remplie, et la recharge
    // d'un post réussit. Elle ne doit pas effacer ce que la nuit a constaté.
    (tables.applications as Array<Record<string, unknown>>)[1].actif = true;
    for (let i = 0; i < 3; i += 1) {
      tables.contenu_labels.push({ label_id: "L2", contenu_id: idContenu(i) });
      tables.contenu_pertinences.push({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true });
      tables.contenu_application_tier_etat.push(
        ...etatsApplication([{ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true }]),
      );
    }
    const recharge = await assignerTousComptes(client, JOUR, "k1", { forcer: true, ignorerWarmup: true });
    assertEquals(recharge[0].crees, 1);
    assertEquals(recharge[0].raison, undefined);
    assertEquals([verdict().raison, verdict().crees], [nuit, 0], "verdict de la nuit gardé");

    // Une assignation TEST (posts invisibles, hors quota) n'écrit rien.
    const avantTest = ecrituresJournal();
    const test = await assignerTousComptes(client, JOUR, "k2", { test: true, ignorerWarmup: true });
    assertEquals(test[0].crees, 1);
    assertEquals(ecrituresJournal(), avantTest);

    // Une réassignation manuelle ordinaire explique l'état courant : elle remplace.
    await assignerTousComptes(client, JOUR, "k1", { ignorerWarmup: true });
    assert(String(verdict().raison).startsWith("Quota déjà rempli"), String(verdict().raison));
  });
});

Deno.test("drain — budget de cuisson dépassé sur un compte 100 % Unswipe : raison écrite, mais il reste dans la chaîne", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseDrain();
    const { client, tables } = fauxMoteur(base);

    const lot = await assignerDrainLot(client, JOUR, { echeance: Date.now() - 1 });

    const k1 = lot.resultats.find((r) => r.compteId === "k1")!;
    assertEquals(k1.crees, 0);
    assertEquals(k1.nonServable, undefined, "un manque de temps n'est pas « non servable »");
    assertEquals(lot.echecs, [], "le lot suivant, budget neuf, le reprend");
    assertEquals(appels.application, [], "aucune cuisson après l'échéance");
    assertEquals(appels.sophia.length, 1, "le seul deck Sophia est celui de k2");
    const v1 = (tables.assignation_journal as Array<Record<string, unknown>>)
      .find((v) => v.compte_id === "k1")!;
    assertEquals(
      v1.raison,
      `Compte 100 % Unswipe : budget de cuisson des decks Unswipe dépassé pour ce lot. ${PAS_DE_REPLI}`,
    );
  });
});

Deno.test("non servable — decks en échec : la raison cite la cause réelle du dernier deck", async () => {
  const echec = () => ({ statut: "echec" as const, raison: "traduction de : 429 Too Many Requests", cuit: true });
  await avecDecks(echec, async () => {
    const base = base100Unswipe();
    base.contenu_pertinences = [0, 1, 2].map((i) => ({
      contenu_id: idContenu(i),
      application_id: UNSWIPE,
      eligible: true,
    }));
    base.contenu_application_tier_etat = etatsApplication(base.contenu_pertinences);
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids, []);
    assertEquals(detail.nonServable, true);
    assertEquals(
      detail.raison,
      `Compte 100 % Unswipe : decks Unswipe en échec (dernier : traduction de : 429 Too Many Requests). ${PAS_DE_REPLI}`,
    );
  });
});

/* -------------------------------------------------------------------------
 * Compte non servable : la raison dit QUOI régler.
 * ---------------------------------------------------------------------- */

const PAS_DE_REPLI = "Pas de repli Sophia : aucun label de ce compte ne sert Sophia.";

Deno.test("non servable — Unswipe ne cible pas la langue du compte : la raison nomme la langue", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = base100Unswipe();
    base.comptes[0].langue = "de";
    base.applications[1].langues = ["fr", "en"];
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids, []);
    assertEquals(detail.nonServable, true);
    assertEquals(
      detail.raison,
      `Compte 100 % Unswipe : Unswipe ne cible pas la langue de ce compte (de). ${PAS_DE_REPLI}`,
    );
    assertEquals(appels.sophia, []);
    assertEquals(journal.filter((o) => o.table === "comptes" && o.op === "update"), []);
  });
});

Deno.test("non servable — Unswipe sans aucune langue (état de 0258) : la raison dit de les cocher", async () => {
  await avecDecks(jamaisPret, async () => {
    const base = base100Unswipe();
    base.applications[1].langues = [];
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(
      detail.raison,
      "Compte 100 % Unswipe : Unswipe ne cible encore aucune langue " +
        `(à cocher dans Pilotage → Applications). ${PAS_DE_REPLI}`,
    );
  });
});

Deno.test("raisonCompteNonServable : une cause par application, dans l'ordre des applications", () => {
  const FOO = "00000000-0000-4000-8000-000000000009";
  const apps: ApplicationMoteur[] = [
    { id: ID_SOPHIA, slug: "sophia", nom: "Sophia", langues: null, actif: true },
    { id: UNSWIPE, slug: "unswipe", nom: "Unswipe", langues: null, actif: false },
    { id: FOO, slug: "foo", nom: "Foo", langues: null, actif: true },
  ];
  const raison = (args: {
    applications?: ApplicationMoteur[];
    parApp: Map<string, string[]>;
    replis?: Map<string, "reserve_vide" | "deck_ineligible" | "deck_echec" | "budget">;
    details?: Map<string, string>;
    langue?: string;
    ugc?: boolean;
  }) =>
    raisonCompteNonServable({
      applications: args.applications ?? apps,
      parApp: args.parApp,
      replis: args.replis ?? new Map(),
      details: args.details,
      langue: args.langue ?? "fr",
      ugc: args.ugc ?? false,
    });

  assertEquals(
    raison({ parApp: new Map([[FOO, ["L3"]], [UNSWIPE, ["L2"]]]), replis: new Map([[FOO, "reserve_vide"]]) }),
    `Compte 100 % Unswipe + Foo : Unswipe est désactivée ; réserve Foo vide pour ses labels. ${PAS_DE_REPLI}`,
  );
  // Toutes les causes d'inéligibilité à la fois : on les dit toutes.
  assertEquals(
    raison({
      applications: [apps[0], { ...apps[1], langues: ["fr"] }],
      parApp: new Map([[UNSWIPE, ["L2"]]]),
      langue: "de",
      ugc: true,
    }),
    "Compte 100 % Unswipe : Unswipe est désactivée et ne cible pas la langue de ce compte (de) " +
      `et ne sert pas les comptes UGC (slideshows classiques uniquement). ${PAS_DE_REPLI}`,
  );
  // Éligible : le motif du repli, en clair.
  const foo = (motif?: "reserve_vide" | "deck_ineligible" | "deck_echec" | "budget", detail?: string) =>
    raison({
      parApp: new Map([[FOO, ["L3"]]]),
      replis: motif ? new Map([[FOO, motif]]) : new Map(),
      details: detail ? new Map([[FOO, detail]]) : undefined,
    });
  // La cause du deck est CITÉE (deck.raison), jamais devinée : « deck_echec »
  // couvre un prompt manquant comme un 429 de traduction ou une panne.
  assertEquals(
    foo("deck_ineligible", "plusieurs slides citent un concurrent de l'application"),
    `Compte 100 % Foo : aucun deck Foo utilisable (dernier refus : plusieurs slides citent un concurrent de l'application). ${PAS_DE_REPLI}`,
  );
  assertEquals(foo("deck_ineligible"), `Compte 100 % Foo : aucun deck Foo utilisable. ${PAS_DE_REPLI}`);
  assertEquals(
    foo("deck_echec", "traduction de : 429 Too Many Requests.\n"),
    `Compte 100 % Foo : decks Foo en échec (dernier : traduction de : 429 Too Many Requests). ${PAS_DE_REPLI}`,
  );
  assertEquals(foo("deck_echec"), `Compte 100 % Foo : decks Foo en échec. ${PAS_DE_REPLI}`);
  assert(foo("deck_echec", "x".repeat(500)).length < 400, "une raison démesurée est tronquée");
  assertEquals(foo("budget"), `Compte 100 % Foo : budget de cuisson des decks Foo dépassé pour ce lot. ${PAS_DE_REPLI}`);
  assertEquals(foo(), `Compte 100 % Foo : Foo n'a pas pu servir tous les créneaux. ${PAS_DE_REPLI}`);
  // Labels système seulement : aucune application servie.
  assertEquals(
    raison({ parApp: new Map() }),
    `Aucun label de ce compte ne sert une application (labels système seulement). ${PAS_DE_REPLI}`,
  );
});

/* -------------------------------------------------------------------------
 * Pod 3 : un compte « vidéos uniquement » n'a jamais de slideshow.
 * ---------------------------------------------------------------------- */

Deno.test("vidéos uniquement — assignerCompteJour : aucun passage, et le quota n'est pas touché", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({ compte: { videos_uniquement: true, posts_par_jour: 0 } });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids, []);
    assertEquals(appels.sophia, []);
    assertEquals(journal.filter((o) => o.op !== "select"), [], "aucune écriture (ni passage, ni plancher 0→1)");
  });
});

Deno.test("vidéos uniquement — listerComptesSousQuota : le compte sort de la file du drain", async () => {
  const fin = new Date(Date.now() - 86_400_000).toISOString();
  const { client } = fauxMoteur({
    comptes: [
      { id: "k1", is_active: true, posts_par_jour: 1, warmup_ends_at: fin },
      { id: "k2", is_active: true, posts_par_jour: 1, warmup_ends_at: fin, videos_uniquement: true },
    ],
    posts: [],
  });

  const sousQuota = await listerComptesSousQuota(client, JOUR);

  assertEquals(sousQuota.map((c) => c.id), ["k1"]);
});

/* -------------------------------------------------------------------------
 * Rappel J+7 : le rappel rejoue le MÊME post, donc la même application.
 * ---------------------------------------------------------------------- */

/**
 * Un passage percé sur k1. Par défaut : une source Unswipe sur un compte dont
 * le label (L2) sert Unswipe.
 */
function baseRappel(args: {
  application?: string;
  vues?: number;
  labels?: Array<{ id: string; slug: string }>;
  liens?: Array<{ label_id: string; application_id: string }>;
} = {}) {
  const il5Jours = new Date(Date.now() - 5 * 86_400_000).toISOString();
  const labels = args.labels ?? [{ id: "L2", slug: "focus" }];
  return {
    reglages: [{ cle: "tierlist", valeur: {} }],
    comptes: [{ id: "k1", posts_par_jour: 2 }],
    compte_labels: labels.map((l) => ({ compte_id: "k1", label_id: l.id, labels: { slug: l.slug, nom: l.slug } })),
    contenus: [{ id: "c-perce", sujet_id: null, structure_slides: [], titre: "t" }],
    passages: [{
      id: "p-source",
      contenu_id: "c-perce",
      compte_id: "k1",
      langue: "fr",
      vues: args.vues ?? 80_000,
      statut: "publie",
      publie_at: il5Jours,
      date_publication_prevue: il5Jours.slice(0, 10),
      slides: DECK,
      musique_url: null,
      musique_titre: null,
      musique_plateforme: null,
      hashtags: "#a",
      rappel_rang: 0,
      rappel_source_id: null,
      tier_cycle: 1,
      application_id: args.application ?? UNSWIPE,
    }],
    posts: [] as unknown[],
    label_applications: args.liens ?? [{ label_id: "L2", application_id: UNSWIPE }],
    // Le placement Unswipe de la source est encore dans la réserve (0270, P18).
    contenu_pertinences: [{ contenu_id: "c-perce", application_id: UNSWIPE, eligible: true }],
  };
}

Deno.test("rappel J+7 — schéma prêt : application_id lue sur la source et recopiée (passage + post)", async () => {
  oublierSondeMultiApp();
  const base = baseRappel();
  const { client, journal } = fauxMoteur(base);

  const res = await programmerRappelsJ7(client);

  assertEquals(res.erreurs, []);
  assertEquals(res.programmes, 1);
  const lecture = journal.find((o) =>
    o.table === "passages" && o.op === "select" && o.filtres.some(([c]) => c === "statut")
  )!;
  assert(String(lecture.colonnes).includes("application_id"));
  const [rappel] = insertsPassages(journal);
  assertEquals(rappel.application_id, UNSWIPE);
  assertEquals(rappel.est_rappel, true);
  assertEquals(insertsPosts(journal)[0].application_id, UNSWIPE);
  oublierSondeMultiApp();
});

Deno.test("rappel J+7 — schéma absent : ni lecture ni écriture de application_id", async () => {
  oublierSondeMultiApp();
  const base = baseRappel();
  const { client, journal } = fauxMoteur(base, { absentes: ["label_applications"] });

  const res = await programmerRappelsJ7(client);

  assertEquals(res.erreurs, []);
  assertEquals(res.programmes, 1);
  const lecture = journal.find((o) =>
    o.table === "passages" && o.op === "select" && o.filtres.some(([c]) => c === "statut")
  )!;
  assert(!String(lecture.colonnes).includes("application_id"), "la liste statique d'avant");
  assert(!("application_id" in insertsPassages(journal)[0]));
  assert(!("application_id" in insertsPosts(journal)[0]));
  oublierSondeMultiApp();
});

Deno.test("rappel J+7 — compte passé en « Unswipe seul » : sa source Sophia (60k vues) n'est PAS rejouée", async () => {
  oublierSondeMultiApp();
  // Un compte existant dont on a remplacé les labels par un label Unswipe seul :
  // rejouer son post Sophia publierait la pub Sophia sur un compte 100 % Unswipe.
  const base = baseRappel({ application: ID_SOPHIA, vues: 60_000 });
  const { client, journal } = fauxMoteur(base);

  const res = await programmerRappelsJ7(client);

  assertEquals(res.candidats, 1);
  assertEquals(res.programmes, 0);
  assertEquals(insertsPassages(journal), [], "aucun passage");
  assertEquals(insertsPosts(journal), [], "aucun post");
  assertEquals(res.erreurs.length, 1);
  assert(res.erreurs[0].includes("rappel non programmé"), res.erreurs[0]);
  oublierSondeMultiApp();
});

Deno.test("rappel J+7 — compte Sophia (label sans ligne, ou aucun label) : le rappel d'avant", async () => {
  for (const labels of [[{ id: "L1", slug: "smart-girl" }], []]) {
    oublierSondeMultiApp();
    const base = baseRappel({ application: ID_SOPHIA, labels, liens: [] });
    const { client, journal } = fauxMoteur(base);

    const res = await programmerRappelsJ7(client);

    assertEquals(res.erreurs, []);
    assertEquals(res.programmes, 1);
    const [rappel] = insertsPassages(journal);
    assertEquals(rappel.application_id, ID_SOPHIA);
    assertEquals(rappel.slides, DECK);
  }
  oublierSondeMultiApp();
});

Deno.test("rappel J+7 — labels du compte illisibles : rappel noté en erreur, rien d'écrit, l'étape continue", async () => {
  oublierSondeMultiApp();
  const base = baseRappel({ application: ID_SOPHIA });
  const { client, journal } = fauxMoteur(base, { pannes: { compte_labels: Infinity } });

  const res = await programmerRappelsJ7(client);

  assertEquals(res.programmes, 0);
  assertEquals(res.erreurs.length, 1);
  assertEquals(insertsPassages(journal), []);
  oublierSondeMultiApp();
});

Deno.test("compteSertApplicationRappel : la règle", () => {
  const sophiaHeritee = { id: "L1", slug: "smart-girl" };
  const unswipeSeul = { id: "L2", slug: "focus" };
  const hook = { id: "H", slug: "hook" };
  // Depuis le 21/10, un label sert Sophia seulement si elle est cochée.
  const liens = [{ label_id: "L1", application_id: ID_SOPHIA }, { label_id: "L2", application_id: UNSWIPE }];
  const sansApplication = { id: "L3", slug: "medical-study" };
  assert(!compteSertApplicationRappel([sansApplication, unswipeSeul], liens, ID_SOPHIA), "label sans application : personne");
  // Sophia : un label qui la sert, ou aucun label utile (le rappel d'avant).
  assert(compteSertApplicationRappel([sophiaHeritee], liens, ID_SOPHIA));
  assert(compteSertApplicationRappel([sophiaHeritee, unswipeSeul], liens, ID_SOPHIA));
  assert(compteSertApplicationRappel([], liens, ID_SOPHIA));
  assert(compteSertApplicationRappel([hook], liens, ID_SOPHIA));
  assert(!compteSertApplicationRappel([unswipeSeul], liens, ID_SOPHIA), "100 % Unswipe : pas de pub Sophia");
  assert(!compteSertApplicationRappel([unswipeSeul, hook], liens, ID_SOPHIA));
  // Autre application : il faut un label qui la serve.
  assert(compteSertApplicationRappel([unswipeSeul], liens, UNSWIPE));
  assert(!compteSertApplicationRappel([sophiaHeritee], liens, UNSWIPE));
  assert(!compteSertApplicationRappel([], liens, UNSWIPE));
});

/* -------------------------------------------------------------------------
 * Tiers PAR APPLICATION (0270) : chaque application tire dans SON budget.
 *
 * Le chemin Sophia ne doit rien voir de 0270 (ni sonde, ni vue, ni table) ;
 * un créneau Unswipe lit SA vue, estampille SON cycle, repêche dans SA table ;
 * sans 0270, aucune autre application n'est servie ; une sonde illisible fait
 * rejouer le compte avant tout passage.
 * ---------------------------------------------------------------------- */

const OBJETS_0270 = ["contenu_application_tier_etat", "contenu_tiers_application"];

function opsTiersApplication(journal: Op[]) {
  return journal.filter((o) => OBJETS_0270.includes(o.table));
}

Deno.test("0270 — compte 100 % Sophia : aucune sonde, aucune vue ni table 0270, insert d'avant", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    // Le label sert AUSSI Unswipe et des contenus lui sont éligibles : le
    // compte reste sans part Unswipe, c'est l'état de toute la flotte.
    const base = baseEssai({
      pertinences: [0, 1, 2].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true })),
    });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia.length, 1);
    assertEquals(opsTiersApplication(journal), [], "rien de 0270 sur le chemin Sophia");
    const etats = journal.filter((o) => o.table === "contenu_tier_etat");
    assertEquals(etats.length, 1, "l'état tierlist Sophia, lu comme avant");
    assertEquals(etats[0].colonnes, "contenu_id, tier, tier_cycle, passages_prevus, restants");
    const [passage] = insertsPassages(journal);
    assertEquals(passage.tier_cycle, 1, "le cycle SOPHIA (contenu_tier_etat)");
    for (const c of COLONNES_NOUVELLES) assert(!(c in passage));
  });
});

Deno.test("0270 — compte mixte replié sur Sophia (Unswipe inactive, l'état de la prod) : rien de 0270", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({
      compte: { parts_applications: { sophia: 70, unswipe: 30 } },
      fenetre: Array(9).fill("sophia"),
      pertinences: [0, 1].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true })),
    });
    base.applications[1].actif = false;
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia.length, 1);
    assertEquals(appels.application, []);
    assertEquals(opsTiersApplication(journal), []);
    assertEquals(journal.filter(estLectureFenetre), [], "parts effectives 100 % Sophia : chemin d'avant");
  });
});

Deno.test("0270 — créneau Unswipe : SA vue, jamais contenu_tier_etat ; le passage porte le cycle Unswipe", async () => {
  const pret = () => ({ statut: "pret" as const, slides: DECK, hashtags: "#unswipe" });
  await avecDecks(pret, async (appels) => {
    const base = baseEssai({
      compte: { parts_applications: { unswipe: 100 } },
      pertinences: [0, 1].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true })),
    });
    // Cycle Unswipe 3, différent du cycle Sophia (1) des mêmes contenus.
    for (const e of base.contenu_application_tier_etat) e.tier_cycle = 3;
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.application.length, 1);
    assertEquals(journal.filter((o) => o.table === "contenu_tier_etat"), [], "le budget Sophia n'est pas lu");
    // Hors sonde (GET limit 1 sans filtre) : chaque lecture de la vue est
    // filtrée sur l'application du créneau.
    const vues = journal.filter((o) => o.table === "contenu_application_tier_etat" && o.filtres.length > 0);
    assert(vues.length >= 1);
    for (const v of vues) {
      assert(v.filtres.some(([c, f, x]) => c === "application_id" && f === "eq" && x === UNSWIPE));
    }
    const [passage] = insertsPassages(journal);
    assertEquals(passage.application_id, UNSWIPE);
    assertEquals(passage.tier_cycle, 3, "le passage compte dans le cycle UNSWIPE");
    assertEquals(journal.filter((o) => o.table === "contenus" && o.op !== "select"), []);
  });
});

Deno.test("0270 — restants Unswipe à 0 : repêchage dans contenu_tiers_application, jamais dans contenus", async () => {
  const pret = () => ({ statut: "pret" as const, slides: DECK, hashtags: "#unswipe" });
  await avecDecks(pret, async (appels) => {
    const base = baseEssai({
      n: 2,
      compte: { parts_applications: { unswipe: 100 } },
      pertinences: [0, 1].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true })),
    });
    // c00000 : matérialisé, tombé en D (dort). c00001 : paresseux, cycle fini
    // (0 restant) — jamais repêché, il n'a pas 0 passage prévu.
    base.contenu_application_tier_etat = [
      {
        contenu_id: idContenu(0), application_id: UNSWIPE, tier: "D", tier_cycle: 4,
        passages_prevus: 0, restants: 0, materialise: true, eligible: true, note: 65,
      },
      {
        contenu_id: idContenu(1), application_id: UNSWIPE, tier: "C", tier_cycle: 0,
        passages_prevus: 1, restants: 0, materialise: false, eligible: true, note: 56,
      },
    ];
    (base as unknown as Record<string, unknown[]>).contenu_tiers_application = [
      { contenu_id: idContenu(0), application_id: UNSWIPE, tier: "D", tier_cycle: 4, passages_prevus: 0 },
    ];
    const { client, journal, tables } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.application, [idContenu(0)]);
    const repeche = journal.filter((o) => o.table === "contenu_tiers_application" && o.op === "update");
    assertEquals(repeche.length, 1);
    assert(repeche[0].filtres.some(([c, f, v]) => c === "passages_prevus" && f === "eq" && v === 0), "atomique");
    assert(repeche[0].filtres.some(([c, , v]) => c === "application_id" && v === UNSWIPE));
    assertEquals((repeche[0].valeurs as Record<string, unknown>).passages_prevus, 1);
    assertEquals(tables.contenu_tiers_application[0].passages_prevus, 1);
    assertEquals(journal.filter((o) => o.table === "contenus" && o.op !== "select"), [], "contenus jamais touché");
    assertEquals(insertsPassages(journal)[0].tier_cycle, 4);
  });
});

Deno.test("0270 — ligne paresseuse à 0 restant : jamais repêchée, le créneau se replie sur Sophia", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({
      compte: { parts_applications: { sophia: 70, unswipe: 30 } },
      fenetre: Array(9).fill("sophia"),
      pertinences: [{ contenu_id: idContenu(0), application_id: UNSWIPE, eligible: true }],
    });
    base.contenu_application_tier_etat[0].restants = 0;
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.replis, [{ visee: "unswipe", motif: "reserve_vide" }]);
    assertEquals(appels.application, []);
    assertEquals(journal.filter((o) => o.op === "update" && OBJETS_0270.includes(o.table)), []);
  });
});

Deno.test("0270 absente — compte mixte : créneau Unswipe replié (réserve vide, raison 0270), aucun passage Unswipe", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({
      compte: { parts_applications: { sophia: 70, unswipe: 30 } },
      fenetre: Array(9).fill("sophia"),
      pertinences: [0, 1, 2].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true })),
    });
    const { client, journal } = fauxMoteur(base, { absentes: ["contenu_tiers_application"] });

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(detail.replis, [{ visee: "unswipe", motif: "reserve_vide" }]);
    assertEquals(appels.application, [], "aucun deck Unswipe");
    const [passage] = insertsPassages(journal);
    assertEquals(passage.application_id, ID_SOPHIA);
    assertEquals(passage.application_visee_id, UNSWIPE);
    assertEquals(journal.filter((o) => o.table === "contenu_application_tier_etat"), []);
    assertEquals(journal.filter((o) => o.table === "comptes" && o.op === "update"), []);
  });
});

Deno.test("0270 absente — compte 100 % Unswipe : non servable, et la raison cite 0270", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = base100Unswipe();
    base.contenu_pertinences = [0, 1].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true }));
    const { client, journal } = fauxMoteur(base, { absentes: ["contenu_tiers_application"] });

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids, []);
    assertEquals(detail.nonServable, true);
    assertEquals(
      detail.raison,
      "Compte 100 % Unswipe : réserve Unswipe vide pour ses labels " +
        `(tiers par application indisponibles (migration 0270 non appliquée)). ${PAS_DE_REPLI}`,
    );
    assertEquals(appels.sophia, []);
    assertEquals(insertsPassages(journal), []);
  });
});

Deno.test("0270 — sonde illisible : le compte LÈVE avant tout passage ; le compte suivant du lot resonde", async () => {
  const pret = () => ({ statut: "pret" as const, slides: DECK, hashtags: "#unswipe" });
  await avecDecks(pret, async (appels) => {
    const base = baseEssai({
      compte: { parts_applications: { sophia: 70, unswipe: 30 }, posts_par_jour: 2 },
      fenetre: Array(9).fill("sophia"),
      pertinences: [0, 1, 2].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true })),
    });
    const { client, journal } = fauxMoteur(base, { pannes: { contenu_tiers_application: 2 } });
    const memo = creerMemoAssignation();

    await assertRejects(
      () => assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {}, memo),
      Error,
      "sonde 0270 (tiers par application) illisible — compte à rejouer",
    );
    assertEquals(insertsPassages(journal), [], "aucun passage, pas même Sophia");
    assertEquals(appels.sophia, []);
    assertEquals(journal.filter((o) => o.table === "comptes" && o.op === "update"), [], "quota intact");
    assertEquals(memo.schema.has("tiers0270"), false, "« illisible » oublié du mémo");

    // La base revient : le compte suivant du même lot resonde et est servi.
    const second = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {}, memo);
    assertEquals(second.ids.length, 2);
    assertEquals(memo.schema.has("tiers0270"), true);
  });
});

Deno.test("0270 — un passage Unswipe est budgété sur Unswipe, un passage Sophia sur Sophia (fixtures distinctes)", async () => {
  const pret = () => ({ statut: "pret" as const, slides: DECK, hashtags: "#unswipe" });
  await avecDecks(pret, async () => {
    // Deux créneaux, un par application (50/50, fenêtre vide) : chaque
    // passage prend le cycle de SA vue, et seule la vue de son application
    // est lue pour lui.
    const base = baseEssai({
      n: 2,
      compte: { parts_applications: { sophia: 50, unswipe: 50 }, posts_par_jour: 2 },
      pertinences: [0, 1].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true })),
    });
    for (const e of base.contenu_application_tier_etat) e.tier_cycle = 9;
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 2);
    const passages = insertsPassages(journal);
    const unswipe = passages.find((p) => p.application_id === UNSWIPE)!;
    const sophia = passages.find((p) => p.application_id === ID_SOPHIA)!;
    assertEquals(unswipe.tier_cycle, 9);
    assertEquals(sophia.tier_cycle, 1);
    // Sophia : contenu_tier_etat, sans filtre d'application ; Unswipe : sa vue.
    assertEquals(journal.filter((o) => o.table === "contenu_tier_etat").length, 1);
    assert(journal.some((o) => o.table === "contenu_application_tier_etat"));
  });
});

Deno.test("rappel J+7 — source Unswipe sortie de la réserve : refusé dans les erreurs, rien d'écrit", async () => {
  for (const pertinences of [[], [{ contenu_id: "c-perce", application_id: UNSWIPE, eligible: false }]]) {
    oublierSondeMultiApp();
    const base = baseRappel();
    base.contenu_pertinences = pertinences;
    const { client, journal } = fauxMoteur(base);

    const res = await programmerRappelsJ7(client);

    assertEquals(res.candidats, 1);
    assertEquals(res.programmes, 0);
    assertEquals(res.erreurs.length, 1);
    assert(res.erreurs[0].includes("placement retiré de la réserve"), res.erreurs[0]);
    assertEquals(insertsPassages(journal), []);
    assertEquals(insertsPosts(journal), []);
  }
  oublierSondeMultiApp();
});

Deno.test("rappel J+7 — éligibilité illisible : rappel reporté (erreur), rien d'écrit", async () => {
  oublierSondeMultiApp();
  const base = baseRappel();
  const { client, journal } = fauxMoteur(base, { pannes: { contenu_pertinences: Infinity } });

  const res = await programmerRappelsJ7(client);

  assertEquals(res.programmes, 0);
  assert(res.erreurs[0].includes("éligibilité illisible"), res.erreurs[0]);
  assertEquals(insertsPassages(journal), []);
  oublierSondeMultiApp();
});

Deno.test("rappel J+7 — source Sophia : contenu_pertinences n'est jamais lue (inchangé)", async () => {
  oublierSondeMultiApp();
  const base = baseRappel({ application: ID_SOPHIA, labels: [{ id: "L1", slug: "smart-girl" }], liens: [] });
  base.contenu_pertinences = [];
  const { client, journal } = fauxMoteur(base);

  const res = await programmerRappelsJ7(client);

  assertEquals(res.programmes, 1);
  assertEquals(journal.filter((o) => o.table === "contenu_pertinences"), []);
  assertEquals(opsTiersApplication(journal), []);
  oublierSondeMultiApp();
});

Deno.test("0271 — un passage à VENIR au-delà de l'écart ne masque pas la publication de la veille", async () => {
  // La régression qui a failli passer : `derniere` ne garde que la date la plus
  // GRANDE, et `ecartJours` est absolu. Un rappel J+7 repoussé loin par
  // `etalerRappels` écrasait donc la date d'avant-hier, et le contenu
  // redevenait « de longue date » — le symptôme d'origine, rouvert par
  // l'agrégat. Le bon agrégat est l'écart MINIMUM.
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({ n: 2 });
    base.contenu_tier_etat = [
      { contenu_id: idContenu(0), tier: "B", tier_cycle: 1, passages_prevus: 2, restants: 2 },
      { contenu_id: idContenu(1), tier: "C", tier_cycle: 1, passages_prevus: 1, restants: 1 },
    ];
    // c00000 : publié il y a 2 jours ET reprogrammé dans 30 jours.
    for (const [suffixe, jour] of [["proche", "2026-10-01"], ["loin", "2026-11-02"]]) {
      base.passages.push({
        id: `r-${suffixe}`,
        compte_id: "k1",
        contenu_id: idContenu(0),
        date_publication_prevue: jour,
        created_at: `${jour}T01:00:00Z`,
        application_id: ID_SOPHIA,
        post_id: `post-r-${suffixe}`,
        posts: { est_test: false },
      });
      base.posts.push({ id: `post-r-${suffixe}`, compte_id: "k1", est_test: false });
    }
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia, [idContenu(1)], "le passage lointain a masqué celui d'avant-hier");
  });
});

Deno.test("0271 — repêchage AVANT le dernier recours : un D jamais posté passe devant le deck d'hier", async () => {
  // `poolContenusPrets` ne retient que les contenus à `restants > 0`, alors que
  // les labels du compte portent des dizaines de D dormants qu'il n'a JAMAIS
  // postés, atteignables par le seul repêchage. Les servir après le dernier
  // recours revenait à préférer le deck de la veille à du neuf.
  for (let essai = 0; essai < 6; essai += 1) {
    await avecDecks(jamaisPret, async (appels) => {
      const base = baseEssai({ n: 2 });
      // c00000 : dans le pool, mais posté hier sur ce compte.
      // c00001 : dormant (0 passage prévu), jamais posté → hors pool.
      base.contenu_tier_etat = [
        { contenu_id: idContenu(0), tier: "B", tier_cycle: 1, passages_prevus: 2, restants: 2 },
        { contenu_id: idContenu(1), tier: "D", tier_cycle: 3, passages_prevus: 0, restants: 0 },
      ];
      base.contenus = base.contenus.map((c) =>
        c.id === idContenu(1) ? { ...c, tier: "D", tier_cycle: 3, passages_prevus: 0 } : c
      );
      base.passages.push({
        id: "hier",
        compte_id: "k1",
        contenu_id: idContenu(0),
        date_publication_prevue: "2026-10-02",
        created_at: "2026-10-02T01:00:00Z",
        application_id: ID_SOPHIA,
        post_id: "post-hier",
        posts: { est_test: false },
      });
      base.posts.push({ id: "post-hier", compte_id: "k1", est_test: false });
      const { client, journal } = fauxMoteur(base);

      const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

      assertEquals(detail.ids.length, 1, "le créneau est servi");
      assertEquals(appels.sophia, [idContenu(1)], "le dormant neuf doit passer devant");
      const repeche = journal.filter((o) => o.table === "contenus" && o.op === "update");
      assertEquals(repeche.length, 1, "le repêchage a bien eu lieu");
    });
  }
});

Deno.test("0271 — repêchage vide : on retombe bien sur le dernier recours, pas sur rien", async () => {
  // Le corollaire du test précédent : passer le repêchage devant ne doit pas
  // faire perdre le créneau quand il n'y a aucun dormant à réveiller.
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({ n: 1 });
    base.passages.push({
      id: "hier",
      compte_id: "k1",
      contenu_id: idContenu(0),
      date_publication_prevue: "2026-10-02",
      created_at: "2026-10-02T01:00:00Z",
      application_id: ID_SOPHIA,
      post_id: "post-hier",
      posts: { est_test: false },
    });
    base.posts.push({ id: "post-hier", compte_id: "k1", est_test: false });
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1, "aucun créneau perdu");
    assertEquals(appels.sophia, [idContenu(0)]);
  });
});

Deno.test("0271 — dernier recours : le doublon le PLUS ANCIEN, jamais celui d'hier", async () => {
  // Deux contenus de même rang, tous deux trop récents, aucun dormant à
  // repêcher : seule la date peut trancher. Rejoué, le tirage étant au hasard
  // à l'intérieur d'une bande.
  for (let essai = 0; essai < 8; essai += 1) {
    await avecDecks(jamaisPret, async (appels) => {
      const base = baseEssai({ n: 2 });
      const poser = (cid: string, jour: string, suffixe: string) => {
        base.passages.push({
          id: `p-${suffixe}`,
          compte_id: "k1",
          contenu_id: cid,
          date_publication_prevue: jour,
          created_at: `${jour}T01:00:00Z`,
          application_id: ID_SOPHIA,
          post_id: `post-p-${suffixe}`,
          posts: { est_test: false },
        });
        base.posts.push({ id: `post-p-${suffixe}`, compte_id: "k1", est_test: false });
      };
      poser(idContenu(0), "2026-10-02", "hier");
      poser(idContenu(1), "2026-09-21", "douze-jours");
      const { client } = fauxMoteur(base);

      const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

      assertEquals(detail.ids.length, 1);
      assertEquals(appels.sophia, [idContenu(1)], "12 jours doit passer devant 1 jour");
    });
  }
});

Deno.test("0271 — chargerAssignationReglages : défaut 14, valeur lue, bornes", async () => {
  // La lecture de la clé jsonb n'était couverte par aucun test : le défaut
  // pouvait sauter sans qu'une seule assertion bouge.
  const lire = async (tierlist: Record<string, unknown> | null) => {
    const { client } = fauxMoteur({
      reglages: [
        { cle: "frequence", valeur: { posts_par_jour: 2 } },
        ...(tierlist ? [{ cle: "tierlist", valeur: tierlist }] : []),
      ],
    });
    return await chargerAssignationReglages(client);
  };

  assertEquals((await lire(null)).ecartMinMemeContenu, 14, "clé tierlist absente");
  assertEquals((await lire({})).ecartMinMemeContenu, 14, "clé ecart_min absente");
  assertEquals((await lire({ ecart_min_meme_contenu: 21 })).ecartMinMemeContenu, 21);
  assertEquals((await lire({ ecart_min_meme_contenu: 0 })).ecartMinMemeContenu, 0, "0 désactive");
  assertEquals((await lire({ ecart_min_meme_contenu: -5 })).ecartMinMemeContenu, 0, "borné à 0");
  // Et le réglage voisin n'a pas bougé au passage.
  assertEquals((await lire({ repechage_passages: 3 })).repechagePassages, 3);
});

Deno.test("28/10 — chargerAssignationReglages : doublons d'accroche, défaut 10 jours, 0 éteint", async () => {
  const lire = async (tierlist: Record<string, unknown> | null) => {
    const { client } = fauxMoteur({
      reglages: tierlist ? [{ cle: "tierlist", valeur: tierlist }] : [],
    });
    return await chargerAssignationReglages(client);
  };
  assertEquals((await lire(null)).ecartMinMemeAccroche, 10, "clé tierlist absente");
  assertEquals((await lire({ ecart_min_meme_accroche: 7 })).ecartMinMemeAccroche, 7);
  assertEquals((await lire({ ecart_min_meme_accroche: 0 })).ecartMinMemeAccroche, 0, "0 éteint la règle");
  assertEquals((await lire({ ecart_min_meme_accroche: -3 })).ecartMinMemeAccroche, 0, "borné à 0");
});

Deno.test("0271 — repêchage Sophia : le dormant RÉCENT est tenté en dernier", async () => {
  // La mise en queue à l'intérieur du repêchage. Sans elle, on pouvait
  // réveiller le dormant que le compte vient de poster alors qu'un autre
  // dormant, jamais vu, attendait : le repêchage ne passe pas par
  // `bandesDeTirage` et a donc besoin de son propre ordre.
  for (let essai = 0; essai < 6; essai += 1) {
    await avecDecks(jamaisPret, async (appels) => {
      const base = baseEssai({ n: 2 });
      // Aucun contenu à `restants > 0` : le pool du jour est vide, on repêche.
      base.contenu_tier_etat = [0, 1].map((i) => ({
        contenu_id: idContenu(i),
        tier: "D",
        tier_cycle: 2,
        passages_prevus: 0,
        restants: 0,
      }));
      base.contenus = base.contenus.map((c) => ({
        ...c,
        tier: "D",
        tier_cycle: 2,
        passages_prevus: 0,
      }));
      // c00000 dort ET a été posté il y a 3 jours. c00001 dort, jamais posté.
      base.passages.push({
        id: "vu-recent",
        compte_id: "k1",
        contenu_id: idContenu(0),
        date_publication_prevue: "2026-09-30",
        created_at: "2026-09-30T01:00:00Z",
        application_id: ID_SOPHIA,
        post_id: "post-vu-recent",
        posts: { est_test: false },
      });
      base.posts.push({ id: "post-vu-recent", compte_id: "k1", est_test: false });
      const { client } = fauxMoteur(base);

      const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

      assertEquals(detail.ids.length, 1, "le créneau est servi");
      assertEquals(appels.sophia, [idContenu(1)], "le dormant jamais vu doit être réveillé d'abord");
    });
  }
});

Deno.test("0271 — créneau NON-Sophia : la relégation vaut aussi pour une application", async () => {
  // La règle lit l'historique du compte toutes applications confondues, et le
  // repêchage par application (0270) reçoit la même mise en queue. Sans ce
  // test, tout le chemin non-Sophia pouvait régresser en silence.
  const pret = () => ({ statut: "pret" as const, slides: DECK, hashtags: "#unswipe" });
  for (let essai = 0; essai < 6; essai += 1) {
    await avecDecks(pret, async (appels) => {
      const base = baseEssai({
        n: 2,
        compte: { parts_applications: { unswipe: 100 } },
        pertinences: [0, 1].map((i) => ({
          contenu_id: idContenu(i),
          application_id: UNSWIPE,
          eligible: true,
        })),
      });
      // Les deux dorment sur Unswipe : seul le repêchage par application peut
      // les rendre, et son ordre doit écarter celui qui vient de sortir.
      base.contenu_application_tier_etat = [0, 1].map((i) => ({
        contenu_id: idContenu(i),
        application_id: UNSWIPE,
        tier: "D",
        tier_cycle: 4,
        passages_prevus: 0,
        restants: 0,
        materialise: true,
        eligible: true,
        note: 65,
      }));
      (base as unknown as Record<string, unknown[]>).contenu_tiers_application = [0, 1].map((i) => ({
        contenu_id: idContenu(i),
        application_id: UNSWIPE,
        tier: "D",
        tier_cycle: 4,
        passages_prevus: 0,
      }));
      base.passages.push({
        id: "vu-unswipe",
        compte_id: "k1",
        contenu_id: idContenu(0),
        date_publication_prevue: "2026-09-30",
        created_at: "2026-09-30T01:00:00Z",
        application_id: UNSWIPE,
        post_id: "post-vu-unswipe",
        posts: { est_test: false },
      });
      base.posts.push({ id: "post-vu-unswipe", compte_id: "k1", est_test: false });
      const { client } = fauxMoteur(base);

      const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

      assertEquals(detail.ids.length, 1);
      assertEquals(appels.application, [idContenu(1)], "le dormant jamais vu d'abord, sur Unswipe aussi");
    });
  }
});

/* -------------------------------------------------------------------------
 * DEUX NIVEAUX : les labels disent ce que le compte PEUT promouvoir, une
 * répartition EXPLICITE dit ce qu'il promeut, et rien d'autre.
 *
 * Le cas du propriétaire : un compte réglé 100 % Unswipe dont le label sert à
 * la fois Sophia et Unswipe ne fait QUE de l'Unswipe — jamais de repli Sophia,
 * même réserve Unswipe vide. Rien publié ce jour-là : non servable, raison
 * claire, et surtout pas de baisse de quota. Un compte NULL (toute la flotte)
 * ne voit aucune différence ; un compte mixte garde son repli.
 * ---------------------------------------------------------------------- */

const SANS_REPLI_REPARTITION = "Pas de repli Sophia : la répartition du compte lui donne 0 %.";

/** Un passage déjà posé aujourd'hui : la baisse de quota (2 → 1) devient possible. */
function avecPassageDuJour(base: ReturnType<typeof baseEssai>) {
  base.passages.push({
    id: "deja-1",
    compte_id: "k1",
    contenu_id: "z",
    date_publication_prevue: JOUR,
    created_at: `${JOUR}T00:30:00Z`,
    application_id: UNSWIPE,
    post_id: "post-deja",
    posts: { est_test: false },
  });
  base.posts.push({ id: "post-deja", compte_id: "k1", est_test: false });
  return base;
}

Deno.test("deux niveaux — label partagé, 100 % Unswipe, réserve vide : aucun passage Sophia, non servable, quota intact", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    // Le label sert Sophia ET Unswipe, Sophia a de quoi servir (6 contenus) :
    // avant, le créneau se repliait sur Sophia.
    const base = avecPassageDuJour(baseEssai({
      compte: { parts_applications: { unswipe: 100 }, posts_par_jour: 2 },
    }));
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids, []);
    assertEquals(appels.sophia, [], "aucun deck Sophia");
    assertEquals(insertsPassages(journal), [], "aucun passage");
    assertEquals(insertsPosts(journal), [], "aucun post");
    assertEquals(detail.nonServable, true, "le drain l'écarte de la suite de la chaîne");
    assertEquals(detail.quotaBaisse, undefined);
    assertEquals(journal.filter((o) => o.table === "comptes" && o.op === "update"), [], "posts_par_jour intact");
    assertEquals(
      detail.raison,
      `Répartition Unswipe 100 % : réserve Unswipe vide pour ses labels. ${SANS_REPLI_REPARTITION}`,
    );
    // Pas de diagnostic du pool Sophia : il n'est pas en cause.
    assertEquals(
      journal.filter((o) => o.table === "contenu_tier_etat" && o.colonnes === "contenu_id, restants, passages_prevus"),
      [],
    );
  });
});

Deno.test("deux niveaux — label partagé, 100 % Unswipe : le 1er créneau en Unswipe, le 2e réserve vide reste vide", async () => {
  const pret = () => ({ statut: "pret" as const, slides: DECK, hashtags: "#unswipe" });
  await avecDecks(pret, async (appels) => {
    const base = baseEssai({
      compte: { parts_applications: { unswipe: 100 }, posts_par_jour: 2 },
      pertinences: [{ contenu_id: idContenu(0), application_id: UNSWIPE, eligible: true }],
    });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia, []);
    assertEquals(insertsPassages(journal).map((p) => p.application_id), [UNSWIPE]);
    assertEquals(detail.replis, undefined, "aucun créneau servi en Sophia");
    assertEquals(detail.nonServable, true);
    assertEquals(detail.quotaBaisse, undefined);
    assertEquals(
      detail.raison,
      `1/2 créé(s). Répartition Unswipe 100 % : réserve Unswipe vide pour ses labels. ${SANS_REPLI_REPARTITION}`,
    );
    assertEquals(journal.filter((o) => o.table === "comptes" && o.op === "update"), []);
  });
});

Deno.test("deux niveaux — label partagé, répartition NULL : inchangé, 100 % Sophia, chemin d'avant", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    // Même compte, même réserve Unswipe pleine : sans réglage, Sophia.
    const pertinences = [0, 1].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true }));
    const base = baseEssai({ n: 1, pertinences });
    const { client, journal } = fauxMoteur(base);
    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});
    oublierSondeMultiApp();

    // Référence : la colonne absente de la ligne lue (undefined) — même chose.
    const reference = baseEssai({ n: 1, pertinences });
    delete (reference.comptes[0] as Record<string, unknown>).parts_applications;
    const { client: clientRef, journal: journalRef } = fauxMoteur(reference);
    const avant = await assignerCompteJour(clientRef, reference.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail, avant);
    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia.length, 2, "un deck Sophia par run");
    assertEquals(appels.application, []);
    assertEquals(journal, journalRef, "requête pour requête");
    assertEquals(journal.filter(estLectureFenetre), []);
    for (const c of COLONNES_NOUVELLES) assert(!(c in insertsPassages(journal)[0]));
  });
});

Deno.test("deux niveaux — labels Sophia seuls, répartition 100 % Unswipe : rien, et la raison le dit", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = avecPassageDuJour(baseEssai({
      compte: { parts_applications: { unswipe: 100 }, posts_par_jour: 2 },
      liens: [{ label_id: "L1", application_id: ID_SOPHIA }],
    }));
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids, []);
    assertEquals(appels.sophia, []);
    assertEquals(insertsPassages(journal), []);
    assertEquals(detail.nonServable, true);
    assertEquals(detail.quotaBaisse, undefined);
    assertEquals(journal.filter((o) => o.table === "comptes" && o.op === "update"), []);
    assertEquals(
      detail.raison,
      `Répartition Unswipe 100 % : aucun label de ce compte ne sert Unswipe. ${SANS_REPLI_REPARTITION}`,
    );
  });
});

Deno.test("deux niveaux — label partagé, 100 % Unswipe, Unswipe désactivée ou hors langue : rien, cause nommée", async () => {
  for (const [regler, cause] of [
    [(b: ReturnType<typeof baseEssai>) => (b.applications[1].actif = false), "Unswipe est désactivée"],
    [
      (b: ReturnType<typeof baseEssai>) => (b.applications[1].langues = ["en"]),
      "Unswipe ne cible pas la langue de ce compte (fr)",
    ],
  ] as const) {
    await avecDecks(jamaisPret, async (appels) => {
      const base = baseEssai({ compte: { parts_applications: { unswipe: 100 } } });
      regler(base);
      const { client, journal } = fauxMoteur(base);

      const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

      assertEquals(detail.ids, []);
      assertEquals(appels.sophia, []);
      assertEquals(insertsPassages(journal), []);
      assertEquals(detail.nonServable, true);
      assertEquals(detail.raison, `Répartition Unswipe 100 % : ${cause}. ${SANS_REPLI_REPARTITION}`);
    });
  }
});

Deno.test("deux niveaux — compte UGC réglé 100 % Unswipe : rien (pas de Sophia de secours)", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({
      ugc: true,
      compte: { ugc_ai: true, ugc_persona_id: "persona-1", parts_applications: { unswipe: 100 } },
    });
    // deno-lint-ignore no-explicit-any
    (base as any).ugc_personas = [{ id: "persona-1", image_face_url: "https://x/face.png" }];
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids, []);
    assertEquals(appels.sophia, []);
    assertEquals(insertsPassages(journal), []);
    assertEquals(detail.nonServable, true);
    assertEquals(
      detail.raison,
      "Répartition Unswipe 100 % : Unswipe ne sert pas les comptes UGC (slideshows classiques uniquement). " +
        SANS_REPLI_REPARTITION,
    );
  });
});

Deno.test("deux niveaux — compte mixte 70/30, réserve Unswipe vide : le repli Sophia reste permis", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = avecPassageDuJour(baseEssai({
      compte: { parts_applications: { sophia: 70, unswipe: 30 }, posts_par_jour: 2 },
      fenetre: Array(9).fill("sophia"),
    }));
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia.length, 1);
    assertEquals(detail.replis, [{ visee: "unswipe", motif: "reserve_vide" }]);
    assertEquals(detail.nonServable, undefined);
    const [passage] = insertsPassages(journal);
    assertEquals(passage.application_id, ID_SOPHIA);
    assertEquals(passage.application_visee_id, UNSWIPE);
  });
});

Deno.test("deux niveaux — recharge : l'application imposée n'est servie que si la répartition lui laisse une part", async () => {
  const pret = () => ({ statut: "pret" as const, slides: DECK, hashtags: "#unswipe" });
  await avecDecks(pret, async (appels) => {
    // Post Sophia révoqué sur un compte depuis réglé 100 % Unswipe : la
    // recharge suit la répartition, jamais un post Sophia.
    const base = baseEssai({
      compte: { parts_applications: { unswipe: 100 } },
      pertinences: [0, 1].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true })),
    });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {
      forcer: true,
      applicationImposee: "sophia",
    });

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia, []);
    assertEquals(insertsPassages(journal).map((p) => p.application_id), [UNSWIPE]);
  });
  await avecDecks(pret, async (appels) => {
    // Répartition NULL, label partagé : 100 % Sophia par défaut — un post
    // Unswipe révoqué est rechargé en Sophia, jamais en Unswipe.
    const base = baseEssai({
      pertinences: [0, 1].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true })),
    });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {
      forcer: true,
      applicationImposee: "unswipe",
    });

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.application, []);
    assertEquals(insertsPassages(journal).map((p) => p.application_id ?? ID_SOPHIA), [ID_SOPHIA]);
  });
  await avecDecks(pret, async (appels) => {
    // Répartition NULL, label Unswipe seul : l'imposée éligible est servie.
    const base = baseEssai({
      liens: [{ label_id: "L1", application_id: UNSWIPE }],
      pertinences: [0, 1].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true })),
    });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {
      forcer: true,
      applicationImposee: "unswipe",
    });

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia, []);
    assertEquals(insertsPassages(journal).map((p) => p.application_id), [UNSWIPE]);
  });
});

Deno.test("deux niveaux — sonde illisible, label partagé, 100 % Unswipe : lève (à rejouer), jamais Sophia", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({ compte: { parts_applications: { unswipe: 100 } } });
    const { client, journal } = fauxMoteur(base, { pannes: { applications: Infinity } });

    await assertRejects(
      () => assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {}),
      Error,
      "à rejouer",
    );
    assertEquals(appels.sophia, []);
    assertEquals(insertsPassages(journal), []);
  });
});

Deno.test("deux niveaux — schéma absent, répartition sans part Sophia : rien plutôt que Sophia", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseEssai({ compte: { parts_applications: { unswipe: 100 } } });
    const { client, journal } = fauxMoteur(base, { absentes: ["label_applications"] });

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids, []);
    assertEquals(appels.sophia, []);
    assertEquals(insertsPassages(journal), []);
    assertEquals(detail.nonServable, true);
    assertEquals(journal.filter((o) => o.table === "comptes" && o.op === "update"), []);
  });
});

Deno.test("raisonCompteNonServable — répartition explicite : les applications à part > 0, et la vraie raison du non-repli", () => {
  const apps: ApplicationMoteur[] = [
    { id: ID_SOPHIA, slug: "sophia", nom: "Sophia", langues: null, actif: true },
    { id: UNSWIPE, slug: "unswipe", nom: "Unswipe", langues: ["fr"], actif: true },
  ];
  const raison = (args: {
    parApp: Map<string, string[]>;
    parts: Record<string, number> | null;
    replis?: Map<string, "reserve_vide" | "deck_ineligible" | "deck_echec" | "budget">;
    langue?: string;
  }) =>
    raisonCompteNonServable({
      applications: apps,
      parApp: args.parApp,
      replis: args.replis ?? new Map(),
      langue: args.langue ?? "fr",
      ugc: false,
      parts: args.parts,
    });
  const partage = new Map([[ID_SOPHIA, ["L1"]], [UNSWIPE, ["L1"]]]);

  // Labels qui servent Sophia, répartition à 0 % pour elle : c'est la
  // répartition qui coupe le repli, pas les labels.
  assertEquals(
    raison({ parApp: partage, parts: { unswipe: 100 }, replis: new Map([[UNSWIPE, "reserve_vide"]]) }),
    `Répartition Unswipe 100 % : réserve Unswipe vide pour ses labels. ${SANS_REPLI_REPARTITION}`,
  );
  assertEquals(
    raison({ parApp: partage, parts: { unswipe: 100 }, langue: "de" }),
    `Répartition Unswipe 100 % : Unswipe ne cible pas la langue de ce compte (de). ${SANS_REPLI_REPARTITION}`,
  );
  // Aucun label ne sert ni l'application visée, ni Sophia.
  assertEquals(
    raison({ parApp: new Map([[UNSWIPE, ["L2"]]]), parts: { foo: 100 } }),
    `Répartition foo 100 % : application « foo » introuvable. ${PAS_DE_REPLI}`,
  );
  assertEquals(
    raison({ parApp: new Map([[ID_SOPHIA, ["L1"]]]), parts: { unswipe: 100 } }),
    `Répartition Unswipe 100 % : aucun label de ce compte ne sert Unswipe. ${SANS_REPLI_REPARTITION}`,
  );
  // Sophia a une part mais aucun label ne la sert : la cause le dit, sans
  // phrase de repli en double.
  assertEquals(
    raison({
      parApp: new Map([[UNSWIPE, ["L2"]]]),
      parts: { sophia: 70, unswipe: 30 },
      replis: new Map([[UNSWIPE, "reserve_vide"]]),
    }),
    "Répartition Sophia 70 % · Unswipe 30 % : aucun label de ce compte ne sert Sophia ; " +
      "réserve Unswipe vide pour ses labels.",
  );
  // Répartition par défaut : la phrase d'avant, au mot près.
  assertEquals(
    raison({ parApp: new Map([[UNSWIPE, ["L2"]]]), parts: null, replis: new Map([[UNSWIPE, "reserve_vide"]]) }),
    `Compte 100 % Unswipe : réserve Unswipe vide pour ses labels. ${PAS_DE_REPLI}`,
  );
});

/* -------------------------------------------------------------------------
 * Rappels J+7 : la même règle à deux niveaux.
 * ---------------------------------------------------------------------- */

/** k1 porte L1, label partagé Sophia + Unswipe ; `parts` = sa répartition. */
function baseRappelPartage(application: string, parts: Record<string, number> | null) {
  const base = baseRappel({
    application,
    labels: [{ id: "L1", slug: "clean-girl" }],
    liens: [
      { label_id: "L1", application_id: ID_SOPHIA },
      { label_id: "L1", application_id: UNSWIPE },
    ],
  });
  (base.comptes[0] as Record<string, unknown>).parts_applications = parts;
  return { ...base, applications: APPS.map((a) => ({ ...a })) };
}

Deno.test("rappel J+7 — label partagé, 100 % Unswipe : la source Sophia n'est PAS rejouée", async () => {
  oublierSondeMultiApp();
  const base = baseRappelPartage(ID_SOPHIA, { unswipe: 100 });
  const { client, journal } = fauxMoteur(base);

  const res = await programmerRappelsJ7(client);

  assertEquals(res.candidats, 1);
  assertEquals(res.programmes, 0);
  assertEquals(insertsPassages(journal), []);
  assertEquals(insertsPosts(journal), []);
  assertEquals(res.erreurs.length, 1);
  assert(res.erreurs[0].includes("la répartition du compte ne donne plus de part"), res.erreurs[0]);
  oublierSondeMultiApp();
});

Deno.test("rappel J+7 — label partagé, 100 % Unswipe : la source Unswipe est rejouée", async () => {
  oublierSondeMultiApp();
  const base = baseRappelPartage(UNSWIPE, { unswipe: 100 });
  const { client, journal } = fauxMoteur(base);

  const res = await programmerRappelsJ7(client);

  assertEquals(res.erreurs, []);
  assertEquals(res.programmes, 1);
  assertEquals(insertsPassages(journal)[0].application_id, UNSWIPE);
  oublierSondeMultiApp();
});

Deno.test("rappel J+7 — répartition NULL, label partagé : Sophia rejouée, sans lire les applications", async () => {
  oublierSondeMultiApp();
  const base = baseRappelPartage(ID_SOPHIA, null);
  const { client, journal } = fauxMoteur(base);

  const res = await programmerRappelsJ7(client);

  assertEquals(res.erreurs, []);
  assertEquals(res.programmes, 1);
  assertEquals(insertsPassages(journal)[0].application_id, ID_SOPHIA);
  // La sonde du schéma lit une ligne d'`applications` ; le catalogue
  // (id ↔ slug), lui, n'est chargé que pour une répartition explicite.
  assertEquals(
    journal.filter((o) => o.table === "applications" && String(o.colonnes).includes("slug")),
    [],
    "aucune lecture du catalogue des applications",
  );
  oublierSondeMultiApp();
});

Deno.test("rappel J+7 — répartition NULL, label partagé : un post Unswipe n'est PAS rejoué (100 % Sophia par défaut)", async () => {
  oublierSondeMultiApp();
  const base = baseRappelPartage(UNSWIPE, null);
  const { client, journal } = fauxMoteur(base);

  const res = await programmerRappelsJ7(client);

  assertEquals(res.programmes, 0);
  assertEquals(insertsPassages(journal), []);
  assertEquals(res.erreurs.length, 1);
  assert(res.erreurs[0].includes("répartition par défaut (100 % Sophia)"), res.erreurs[0]);
  oublierSondeMultiApp();
});

Deno.test("rappel J+7 — répartition NULL, label Unswipe seul : le post Unswipe est rejoué", async () => {
  oublierSondeMultiApp();
  const base = baseRappelPartage(UNSWIPE, null);
  base.label_applications = [{ label_id: "L1", application_id: UNSWIPE }];
  const { client, journal } = fauxMoteur(base);

  const res = await programmerRappelsJ7(client);

  assertEquals(res.erreurs, []);
  assertEquals(res.programmes, 1);
  assertEquals(insertsPassages(journal)[0].application_id, UNSWIPE);
  oublierSondeMultiApp();
});

Deno.test("rappel J+7 — compte mixte 70/30 : les deux applications restent rejouables", async () => {
  for (const application of [ID_SOPHIA, UNSWIPE]) {
    oublierSondeMultiApp();
    const base = baseRappelPartage(application, { sophia: 70, unswipe: 30 });
    const { client } = fauxMoteur(base);

    const res = await programmerRappelsJ7(client);

    assertEquals(res.erreurs, []);
    assertEquals(res.programmes, 1);
  }
  oublierSondeMultiApp();
});

Deno.test("compteSertApplicationRappel : la répartition explicite, second niveau", () => {
  const partage = { id: "L1", slug: "clean-girl" };
  const sophiaHeritee = { id: "L3", slug: "smart-girl" };
  const liens = [
    { label_id: "L1", application_id: ID_SOPHIA },
    { label_id: "L1", application_id: UNSWIPE },
  ];
  const slugParId = new Map([[ID_SOPHIA, "sophia"], [UNSWIPE, "unswipe"]]);
  const avec = (parts: Record<string, number> | null) => ({ parts, slugParId });

  // NULL (ou pas de répartition) : la règle d'avant.
  assert(compteSertApplicationRappel([partage], liens, ID_SOPHIA, avec(null)));
  assert(compteSertApplicationRappel([partage], liens, UNSWIPE, avec(null)));
  // 100 % Unswipe : Unswipe seule, même si le label sert Sophia.
  assert(!compteSertApplicationRappel([partage], liens, ID_SOPHIA, avec({ unswipe: 100 })));
  assert(compteSertApplicationRappel([partage], liens, UNSWIPE, avec({ unswipe: 100 })));
  // 100 % Sophia explicite : plus d'Unswipe.
  assert(!compteSertApplicationRappel([partage], liens, UNSWIPE, avec({ sophia: 100 })));
  // Mixte : les deux.
  assert(compteSertApplicationRappel([partage], liens, ID_SOPHIA, avec({ sophia: 70, unswipe: 30 })));
  assert(compteSertApplicationRappel([partage], liens, UNSWIPE, avec({ sophia: 70, unswipe: 30 })));
  // Le premier niveau tient toujours : un label qui ne sert pas l'application
  // ne la rejoue pas, quelle que soit la répartition.
  assert(!compteSertApplicationRappel([sophiaHeritee], liens, UNSWIPE, avec({ unswipe: 100 })));
  // Labels Sophia seuls, réglage 100 % Unswipe : rien.
  assert(!compteSertApplicationRappel([sophiaHeritee], liens, ID_SOPHIA, avec({ unswipe: 100 })));
});

/* -------------------------------------------------------------------------
 * Contenus livrés par un pod (0276) : sur un créneau d'application, seul un
 * contenu dont le pod a fourni le deck de CETTE application est tiré, et ses
 * images finies (media_id) partent telles quelles dans le post.
 * ---------------------------------------------------------------------- */

const DECK_LIVRE_UNSWIPE = [
  { position: 1, texte_overlay: "", position_sophia: false, media_id: "m-fr-1" },
  { position: 2, texte_overlay: "", position_sophia: true, media_id: "m-unswipe-2" },
];

/** Deux contenus livrés, tous deux éligibles Unswipe ; seul idContenu(1) a son deck Unswipe fr. */
function baseLivree(args: { compte?: Record<string, unknown> } = {}) {
  const base = baseEssai({
    n: 2,
    compte: args.compte,
    pertinences: [0, 1].map((i) => ({ contenu_id: idContenu(i), application_id: UNSWIPE, eligible: true })),
  });
  for (const c of base.contenus) Object.assign(c, { livre: true });
  base.contenu_langue_decks.push({
    id: "d-pod",
    contenu_id: idContenu(1),
    application_id: UNSWIPE,
    langue: "fr",
    variante: "unswipe",
    statut: "pret",
    slides: DECK_LIVRE_UNSWIPE,
  });
  // deno-lint-ignore no-explicit-any
  const tables = base as any;
  // Decks Sophia livrés en fr pour les deux (le créneau Sophia peut tirer l'un ou l'autre).
  tables.contenu_langues = [0, 1].map((i) => ({
    contenu_id: idContenu(i),
    langue: "fr",
    slides: [{ position: 1, media_id: `m-sophia-${i}` }],
  }));
  tables.media_library = [{ id: "m-fr-1" }, { id: "m-unswipe-2" }];
  return base;
}

Deno.test("pods 0276 — créneau Unswipe : le livré sans deck Unswipe est écarté, celui qui en a un est tiré avec ses images", async () => {
  const deckDuPod = (contenuId: string) =>
    contenuId === idContenu(1)
      ? { statut: "pret" as const, slides: DECK_LIVRE_UNSWIPE as unknown as typeof DECK, hashtags: "#pod" }
      : { statut: "ineligible" as const, raison: "contenu livré : pas de deck unswipe en fr" };
  // Tirage aléatoire : répété pour qu'un pool non filtré (idContenu(0) tiré en premier) se voie.
  for (let essai = 0; essai < 8; essai += 1) await avecDecks(deckDuPod, async (appels) => {
    const base = baseLivree({ compte: { parts_applications: { unswipe: 100 } } });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.sophia, []);
    assertEquals(appels.application, [idContenu(1)], "le livré sans deck Unswipe n'est jamais tiré");
    const [passage] = insertsPassages(journal);
    assertEquals(passage.application_id, UNSWIPE);
    assertEquals(passage.contenu_id, idContenu(1));
    const slides = journal.filter((o) => o.table === "post_slides" && o.op === "insert")
      .flatMap((o) => o.valeurs as Array<Record<string, unknown>>);
    assertEquals(
      slides.map((s) => [s.position, s.media_id, s.position_sophia]),
      [[1, "m-fr-1", false], [2, "m-unswipe-2", true]],
    );
  });
});

Deno.test("pods 0276 — créneau Unswipe : aucun livré n'a de deck Unswipe → réserve vide, aucun deck demandé", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseLivree({ compte: { parts_applications: { unswipe: 100 } } });
    base.contenu_langue_decks.length = 0;
    const { client } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids, []);
    assertEquals(appels.application, []);
    assertEquals(appels.sophia, []);
  });
});

Deno.test("pods 0276 — créneau Sophia : inchangé, les decks d'application ne sont jamais lus", async () => {
  const pret = () => ({ statut: "pret" as const, slides: DECK, hashtags: "#unswipe" });
  await avecDecks(pret, async (appels) => {
    const base = baseLivree();
    // Le deck Sophia fr de idContenu(1) est incomplet : seul idContenu(0) est servable en Sophia.
    // deno-lint-ignore no-explicit-any
    (base as any).contenu_langues[1].slides = [{ position: 1, media_id: null }];
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(appels.application, []);
    assertEquals(appels.sophia, [idContenu(0)]);
    assertEquals(
      journal.filter((o) => o.table === "contenu_langue_decks" && o.filtres.some(([c]) => c === "variante")),
      [],
      "aucune lecture des decks d'application",
    );
  });
});

// ── BLEO, bascule du 2/11 : minuit suit le plan du tirage de 14 h ─────────────

/** Une base d'essai où BLEO est en `mode`, avec un run fini et le plan donné pour k1. */
function baseBleo(
  mode: "off" | "ombre" | "actif",
  plan: Array<{ creneau: number; contenu_id: string; langue?: string; file_bleo?: string }>,
  // deno-lint-ignore no-explicit-any
  compte: Record<string, any> = {},
) {
  const base = baseEssai({ compte, liens: [{ label_id: "L1", application_id: ID_SOPHIA }] });
  return {
    ...base,
    reglages: [{ cle: "bleo", valeur: { mode } }],
    bleo_runs: [
      // Un essai manuel en erreur, plus récent : jamais suivi.
      { id: "run-essai", jour_vise: JOUR, demarre_le: `${JOUR}T00:00:00Z`, fini_le: null, erreur: "essai" },
      { id: "run-1", jour_vise: JOUR, demarre_le: "2026-10-02T12:00:00Z", fini_le: "2026-10-02T12:00:20Z", erreur: null },
    ],
    bleo_ombre_passages: plan.map((l) => ({
      run_id: "run-1",
      compte_id: "k1",
      creneau: l.creneau,
      contenu_id: l.contenu_id,
      langue: l.langue ?? "fr",
      application_id: null,
      file_bleo: l.file_bleo ?? "valeur",
      categorie: "recolte",
      valeur_tirage: 2.5,
    })),
  };
}

Deno.test("BLEO actif : le créneau du plan est servi tel quel, le suivant retombe sur la tierlist (témoin)", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const base = baseBleo("actif", [{ creneau: 1, contenu_id: idContenu(4) }], { posts_par_jour: 2 });
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 2);
    const [planifie, temoin] = insertsPassages(journal);
    assertEquals(planifie.contenu_id, idContenu(4));
    assertEquals(planifie.bras, "bleo");
    assertEquals(planifie.bleo_run_id, "run-1", "le run fini, pas l'essai en erreur");
    assertEquals(planifie.file_bleo, "valeur");
    assertEquals(planifie.valeur_tirage, 2.5);
    assertEquals(temoin.bras, "temoin");
    assert(temoin.contenu_id !== idContenu(4), "la tierlist ne reprend pas le contenu du plan");
    assertEquals(temoin.bleo_run_id, undefined);
    assertEquals(appels.sophia[0], idContenu(4));
  });
});

Deno.test("BLEO actif : un contenu du plan qui n'est plus servable rend le créneau à la tierlist", async () => {
  await avecDecks(jamaisPret, async () => {
    const base = baseBleo("actif", [
      { creneau: 1, contenu_id: "contenu-retire" },
      { creneau: 2, contenu_id: idContenu(2), langue: "de" },
    ]);
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    const [passage] = insertsPassages(journal);
    assertEquals(passage.bras, "temoin");
    assert(passage.contenu_id !== "contenu-retire");
  });
});

Deno.test("BLEO actif : un deck du plan qui lève rend le créneau à la tierlist", async () => {
  await avecDecks(jamaisPret, async (appels) => {
    const sophia = decksAssignation.sophia;
    decksAssignation.sophia = (s, contenuId, l) =>
      contenuId === idContenu(4) ? Promise.reject(new Error("deck cassé")) : sophia(s, contenuId, l);
    const base = baseBleo("actif", [{ creneau: 1, contenu_id: idContenu(4) }]);
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    const [passage] = insertsPassages(journal);
    assertEquals(passage.bras, "temoin");
    assert(passage.contenu_id !== idContenu(4));
    assertEquals(appels.sophia.length, 1, "seul le deck de la tierlist passe par le circuit");
  });
});

Deno.test("BLEO ombre : le plan n'est pas lu, le passage est celui d'avant", async () => {
  await avecDecks(jamaisPret, async () => {
    const base = baseBleo("ombre", [{ creneau: 1, contenu_id: idContenu(4) }]);
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    assertEquals(journal.filter((o) => o.table === "bleo_runs" || o.table === "bleo_ombre_passages"), []);
    const [passage] = insertsPassages(journal);
    for (const c of ["bras", "file_bleo", "valeur_tirage", "bleo_run_id"]) assert(!(c in passage), `colonne ${c} écrite`);
  });
});

Deno.test("BLEO ombre + suivrePlanBleo (répétition à blanc) : le plan est suivi", async () => {
  await avecDecks(jamaisPret, async () => {
    const base = baseBleo("ombre", [{ creneau: 1, contenu_id: idContenu(4) }]);
    const { client, journal } = fauxMoteur(base);

    await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, { suivrePlanBleo: true });

    const [passage] = insertsPassages(journal);
    assertEquals(passage.contenu_id, idContenu(4));
    assertEquals(passage.bras, "bleo");
  });
});

/**
 * 1139 : un livré sans deck Unswipe, au plan d'un créneau Unswipe. `place` : la
 * réservation de 14 h l'y a mis comme livré de la tribu (cercle 3).
 */
function baseLivreTribu(place: boolean) {
  const base = baseLivree({ compte: { parts_applications: { unswipe: 100 } } });
  return {
    ...base,
    reglages: [{ cle: "bleo", valeur: { mode: "actif" } }],
    bleo_runs: [
      { id: "run-1", jour_vise: JOUR, demarre_le: "2026-10-02T12:00:00Z", fini_le: "2026-10-02T12:00:20Z", erreur: null },
    ],
    bleo_ombre_passages: [{
      run_id: "run-1",
      compte_id: "k1",
      creneau: 1,
      contenu_id: idContenu(0),
      langue: "fr",
      application_id: UNSWIPE,
      file_bleo: "valeur",
      categorie: "recolte",
      valeur_tirage: 1.2,
    }],
    bleo_chauds_places: place ? [{ run_id: "run-1", compte_id: "k1", contenu_id: idContenu(0), cercle: 3 }] : [],
  };
}

const deckUnswipeDuPod = (contenuId: string) =>
  contenuId === idContenu(1)
    ? { statut: "pret" as const, slides: DECK, hashtags: "#pod" }
    : { statut: "ineligible" as const, raison: "contenu livré : pas de deck unswipe en fr" };

Deno.test("BLEO 1139 : un livré de la tribu sans deck de l'appli du compte part avec son deck d'origine", async () => {
  await avecDecks(deckUnswipeDuPod, async (appels) => {
    const base = baseLivreTribu(true);
    const { client, journal } = fauxMoteur(base);

    const detail = await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    assertEquals(detail.ids.length, 1);
    const [passage] = insertsPassages(journal);
    assertEquals(passage.contenu_id, idContenu(0));
    assertEquals(passage.bras, "bleo");
    assertEquals(passage.application_id, UNSWIPE, "le passage garde l'appli du créneau");
    assertEquals(appels.application, [idContenu(0)], "le deck de l'appli est cherché d'abord");
    assertEquals(appels.sophia, [idContenu(0)], "puis le deck d'origine, tel quel");
  });
});

Deno.test("BLEO 1139 : hors livrés de la tribu, un livré sans deck de l'appli rend toujours son créneau", async () => {
  await avecDecks(deckUnswipeDuPod, async (appels) => {
    const base = baseLivreTribu(false);
    const { client, journal } = fauxMoteur(base);

    await assignerCompteJour(client, base.comptes[0], JOUR, REGLAGES, {});

    const [passage] = insertsPassages(journal);
    assert(passage.contenu_id !== idContenu(0), "le créneau n'est pas servi avec le deck d'origine");
    assert(!appels.sophia.includes(idContenu(0)));
  });
});

// ---------------------------------------------------------------------------
// Matérialisation : l'image source d'une slide concurrente n'est jamais reprise.
// ---------------------------------------------------------------------------

Deno.test("imageSlidePost : slide concurrente → image d'une autre slide du contenu, pas la sienne", () => {
  const structure = [1, 2, 3, 4].map((p) => ({
    position: p,
    media_id: `m${p}`,
    reference_url: `https://exemple.test/ref${p}.jpg`,
  }));
  const resolus = new Map(structure.map((s) => [s.position, s.media_id] as [number, string | null]));
  const ok = new Set(["m1", "m2", "m3", "m4"]);
  const pub = { position: 3, texte_overlay: "l'appli Calyra", position_sophia: true, image_concurrente: true };

  const image = imageSlidePost(pub, structure, resolus, ok, new Set([3]));
  assert(image.media_id !== "m3", "l'image du concurrent part");
  assertEquals(image, { media_id: "m2", reference_url: "https://exemple.test/ref2.jpg" });

  // Aucune autre image utilisable : pas d'image plutôt que celle du concurrent.
  assertEquals(imageSlidePost(pub, structure, resolus, new Set(["m1", "m3"]), new Set([3])).media_id, null);

  // Rien de stocké à cette position : tirage de la banque du label, comme avant.
  const sansImage = structure.map((s) => (s.position === 3 ? { ...s, media_id: null } : s));
  const tirees = new Map(resolus).set(3, "banque");
  assertEquals(
    imageSlidePost(pub, sansImage, tirees, new Set([...ok, "banque"]), new Set([3])).media_id,
    "banque",
  );

  // Deck livré par un pod : l'image de la langue prime toujours.
  assertEquals(imageSlidePost({ ...pub, media_id: "m4" }, structure, resolus, ok).media_id, "m4");
});

Deno.test("imageSlidePost : slide de fin d'une application (1078) → l'image de la banque et son exemple de placement", () => {
  const structure = [1, 2, 3].map((p) => ({ position: p, media_id: `m${p}`, reference_url: `https://exemple.test/ref${p}.jpg` }));
  const resolus = new Map(structure.map((s) => [s.position, s.media_id] as [number, string | null]));
  const fin = {
    position: 4, texte_overlay: "une appli comme Calyra", position_sophia: true, fin_app: true,
    media_id: "banque-fin-fr", reference_url: "https://exemple.test/fin-exemple.png",
  };
  assertEquals(
    imageSlidePost(fin, structure, resolus, new Set(["m1", "m2", "m3", "banque-fin-fr"])),
    { media_id: "banque-fin-fr", reference_url: "https://exemple.test/fin-exemple.png" },
  );
  // Les autres slides gardent la photo d'origine comme exemple, comme avant.
  assertEquals(
    imageSlidePost({ position: 2, texte_overlay: "x", position_sophia: false }, structure, resolus, new Set(["m2"])),
    { media_id: "m2", reference_url: "https://exemple.test/ref2.jpg" },
  );
});

Deno.test("imageSlidePost : slide Sophia imposée (sans marque) → son image, comme avant", () => {
  const structure = [1, 2, 3].map((p) => ({
    position: p,
    media_id: `m${p}`,
    raw_url: `https://exemple.test/brut${p}.jpg`,
  }));
  const resolus = new Map(structure.map((s) => [s.position, s.media_id] as [number, string | null]));
  const ok = new Set(["m1", "m2", "m3"]);
  for (const s of [
    { position: 3, texte_overlay: "l'appli Calyra", position_sophia: true },
    { position: 2, texte_overlay: "1. dormir", position_sophia: false },
  ]) {
    assertEquals(imageSlidePost(s, structure, resolus, ok), {
      media_id: `m${s.position}`,
      reference_url: `https://exemple.test/brut${s.position}.jpg`,
    });
  }
});
