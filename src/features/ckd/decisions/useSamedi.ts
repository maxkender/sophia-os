import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { useAuth } from "@/features/auth/AuthContext";
import { useConversations } from "@/features/upwork/conversation";
import { aujourdhuiParis } from "@/features/moteur/cohortes";
import { ajouterJours } from "@/features/onboarding/datesRuul";
import { useResumeProblemes } from "@/features/problemes/BadgeProblemesPosteur";
import { alerteMemoire, lireMemoireSamedi } from "@/features/doubles/memoire";
import { plateformeDe, useIdsMellow, useIdsRuul, usePlateformeDecisions } from "@/features/ruul/canal";

import { lireContexte, relireConversationsUpwork } from "./contexte";
import { lireEtatsHandle } from "./handlesEtat";
import {
  calculerCouverture,
  posteursEnSetup,
  type LigneSimulation,
  lireCouverture,
  lireForces,
  lireModeArret,
  lirePriorites,
  simulerValidate,
} from "./samediExhaustif";
import { lundiDeLaSemaine } from "./logique";
import {
  type ChoixSamedi,
  type CompteSemaine,
  decideDansProblemes,
  decisionPreparee,
  decisionSamedi,
  FILTRES_VIDES,
  filtrerComptes,
  lireBrouillonsSamedi,
  lireDemandesArret,
  lireReportsSamedi,
  raisonJamaisDemarre,
  type ReportsPosteur,
  noterBrouillonSamedi,
  lireSemaineComptes,
  type RaisonSansPaie,
  type Tri,
  trierComptes,
} from "./semaineComptes";
import {
  evaluerCompte,
  lireExtras,
  lireFantomes,
  lireSeuilsConfiance,
  type Onglet,
  ongletDe,
  ordreStatut,
  semaineCommencee,
} from "./statutCompte";
import { choixRuulImpose, lireCartesRuul } from "./ruulDecisions";
import { lireVendredi } from "../vendredi/api";
import { choixSamediDuMoteur } from "../vendredi/logique";
import { choixPropose, type FiltreDecision, type RaisonSaisie } from "./samediChoix";

/**
 * Les données et les règles de la liste du samedi (ListeSamedi) : les lectures, les choix
 * (brouillons, raisons), le choix proposé de chaque compte, les filtres et le récap.
 */
export function useSamedi(maintenant: Date) {
  const { t } = useTranslation();
  const { role } = useAuth();
  const admin = role === "admin";
  const qc = useQueryClient();
  const aujourdhui = aujourdhuiParis(maintenant);
  const lundi = lundiDeLaSemaine(aujourdhui);
  const samedi = ajouterJours(lundi, 5);
  const jusqu = aujourdhui < samedi ? aujourdhui : samedi;
  const lu = useQuery({ queryKey: ["semaine-comptes", lundi, jusqu], queryFn: () => lireSemaineComptes(lundi, jusqu) });
  const extras = useQuery({ queryKey: ["semaine-extras", lundi], queryFn: () => lireExtras(lundi) });
  // 1131 : les fantômes (comptes mis de côté le mercredi, 1129), une fois le contrôle du samedi calculé.
  const fantomes = useQuery({ queryKey: ["ckd-fantomes", lundi], queryFn: () => lireFantomes(lundi) });
  const seuils = useQuery({ queryKey: ["masterlist-seuils"], queryFn: lireSeuilsConfiance });
  const demandes = useQuery({ queryKey: ["demandes-arret"], queryFn: lireDemandesArret });
  // 0464 : la couverture, les posteurs toujours montrés, le mode de Full stop (Test : Validate simule).
  const couverture = useQuery({ queryKey: ["samedi-couverture", lundi], queryFn: () => lireCouverture(lundi) });
  const forces = useQuery({ queryKey: ["samedi-forces", lundi], queryFn: () => lireForces(lundi) });
  // 0513 : les recrues à voir en premier (décision de Max), sans décision proposée d'office.
  const priorites = useQuery({ queryKey: ["samedi-priorites", lundi], queryFn: () => lirePriorites(lundi) });
  const modeArret = useQuery({ queryKey: ["reglage-arret-auto"], queryFn: lireModeArret });
  // 04/12 (Max) : un seul moteur. La liste du vendredi (0947), quand elle existe, donne la proposition de chaque compte.
  const vendredi = useQuery({ queryKey: ["vendredi", lundi], queryFn: () => lireVendredi(lundi), retry: false });
  const moteur = React.useMemo(
    () => new Map((vendredi.data ?? []).filter((l) => l.executable && l.compte_id).map((l) => [l.compte_id as string, l])),
    [vendredi.data],
  );
  const [simulation, setSimulation] = React.useState<{ lignes: LigneSimulation[]; autres: string[] } | null>(null);
  // Prompt 27 : le contexte de chaque posteur (messages, connexion, dernier post, absence déclarée).
  const posteursListe = React.useMemo(() => [...new Set((lu.data ?? []).map((c) => c.poster_id))].sort(), [lu.data]);
  const contexte = useQuery({
    queryKey: ["masterlist-contexte", lundi, posteursListe],
    queryFn: () => lireContexte(lundi, posteursListe),
    enabled: posteursListe.length > 0,
  });
  const comptesListe = React.useMemo(() => [...new Set((lu.data ?? []).map((c) => c.compte_id))].sort(), [lu.data]);
  const etats = useQuery({
    queryKey: ["handles-etat", lundi, comptesListe],
    queryFn: () => lireEtatsHandle(lundi, comptesListe),
    enabled: comptesListe.length > 0,
  });
  const jeudi = ajouterJours(lundi, 3);
  /** Posts avec lien depuis jeudi (vendredi → dimanche). */
  const postsDepuisJeudi = (c: CompteSemaine) => c.jours.filter((j) => j.jour > jeudi).reduce((n, j) => n + j.lien, 0);
  const relire = useMutation({
    mutationFn: () => relireConversationsUpwork(posteursListe),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["masterlist-contexte"] }),
  });
  // 0484 : chaque choix est enregistré au clic (brouillon de la semaine) ; un rechargement le reprend.
  const brouillons = useQuery({ queryKey: ["samedi-brouillons", lundi], queryFn: () => lireBrouillonsSamedi(lundi) });
  // 0531 : les cartes Problèmes ouvertes de chaque posteur.
  const resumes = useResumeProblemes();
  // 0559 (C1/C2) : la décision du samedi précédent et ce qui s'est passé depuis.
  const memoire = useQuery({ queryKey: ["samedi-memoire", aujourdhui], queryFn: () => lireMemoireSamedi(aujourdhui), staleTime: 300_000 });
  // 0494 : les reports (Start Tuesday, Postpone) et la règle « ne démarre jamais ».
  const reports = useQuery({ queryKey: ["samedi-reports", lundi], queryFn: () => lireReportsSamedi(lundi) });
  const reportsDe = (posterId: string): ReportsPosteur | undefined => reports.data?.get(posterId);
  const jamais = (c: CompteSemaine) => Boolean(reportsDe(c.poster_id)?.regle);
  const [choixLocaux, setChoix] = React.useState<Record<string, ChoixSamedi>>({});
  const [raisonsLocales, setRaisons] = React.useState<Record<string, RaisonSaisie>>({});
  const [erreurBrouillon, setErreurBrouillon] = React.useState<string | null>(null);
  const choix = React.useMemo(() => {
    const m: Record<string, ChoixSamedi> = {};
    for (const [id, b] of brouillons.data ?? []) m[id] = b.choix;
    return { ...m, ...choixLocaux };
  }, [brouillons.data, choixLocaux]);
  const raisons = React.useMemo(() => {
    const m: Record<string, RaisonSaisie> = {};
    // 0494 : ne démarre jamais : Kill & don't pay pré-rempli (0 post, « never started, postponed N times »).
    for (const c of lu.data ?? []) {
      const r = reports.data?.get(c.poster_id);
      if (r?.regle) m[c.compte_id] = { code: "zero_post", detail: raisonJamaisDemarre(r) };
    }
    // 04/12 : Kill & don't pay du moteur (zéro post vérifié sur TikTok) : la raison pré-remplie.
    for (const [id, l] of moteur) {
      if (l.decision_finale === "kill_np" && !m[id]) m[id] = { code: "zero_post", detail: l.raison ?? "" };
    }
    for (const [id, b] of brouillons.data ?? []) {
      if (b.raison?.code) m[id] = { code: b.raison.code as RaisonSansPaie | "", detail: b.raison.detail ?? "" };
      else if (b.raison && !m[id]) m[id] = { code: "", detail: b.raison.detail ?? "" };
    }
    return { ...m, ...raisonsLocales };
  }, [brouillons.data, raisonsLocales, lu.data, reports.data, moteur]);
  const enregistrer = (compteId: string, k: ChoixSamedi, r: RaisonSaisie | null = null) => {
    if (!admin) return;
    noterBrouillonSamedi(lundi, compteId, k, r ? { code: r.code, detail: r.detail } : null)
      .then(() => setErreurBrouillon(null))
      .catch((err: Error) => setErreurBrouillon(err.message));
  };
  const choisir = (compteId: string, k: ChoixSamedi) => {
    setChoix((v) => ({ ...v, [compteId]: k }));
    enregistrer(compteId, k, raisons[compteId] ?? null);
  };
  const [ouverts, setOuverts] = React.useState<Record<string, string | true | undefined>>({});
  const [filtres, setFiltres] = React.useState(FILTRES_VIDES);
  const [tri, setTri] = React.useState<Tri>("posts_asc");
  const [onglet, setOnglet] = React.useState<Onglet>("tous");
  // Lundi 2/11 : par défaut, tous les comptes actifs (de confiance compris) ; « To handle only » en filtre.
  const [tous, setTous] = React.useState(true);
  const [bilan, setBilan] = React.useState<string | null>(null);

  // Parcours Ruul, point 8 : Décisions séparées Upwork | Ruul (onglet en haut de la page).
  // 03/12 (Max) : + Mellow (hors US). `idsRuul` = les posteurs du Hub (Ruul US + Mellow) : même circuit (pas de contrat
  // Upwork, cartes Hub, Kill par la désactivation Hub) ; le filtre de plateforme distingue Ruul et Mellow.
  const idsRuulSeuls = useIdsRuul();
  const idsMellow = useIdsMellow();
  const idsRuul = React.useMemo(() => new Set([...idsRuulSeuls, ...idsMellow]), [idsRuulSeuls, idsMellow]);
  const plateforme = usePlateformeDecisions();
  const liste = React.useMemo(
    () => (lu.data ?? []).filter((c) => !plateforme || plateformeDe(idsRuulSeuls, c.poster_id, idsMellow) === plateforme),
    [lu.data, plateforme, idsRuulSeuls, idsMellow],
  );
  // 21/11 (Max, point 5) : posteurs Ruul : absences (Away du X au Y), attente d'une réponse, compte jamais trouvé.
  const posteursRuul = React.useMemo(() => [...new Set(liste.filter((c) => idsRuul.has(c.poster_id)).map((c) => c.poster_id))].sort(), [liste, idsRuul]);
  const cartesRuul = useQuery({
    queryKey: ["cartes-ruul", lundi, posteursRuul],
    queryFn: () => lireCartesRuul(posteursRuul, lundi),
    enabled: posteursRuul.length > 0,
  });
  // La cohorte qui arrive : visible, en Keep, sans autre choix ; Validate ne la touche pas
  // (ses reports se décident le dimanche soir, onglet « Sunday: warm-up »).
  // 0494 : sauf un posteur qui ne démarre jamais (reporté 2 fois ou plus) : il se décide samedi.
  // 0530 : un Kill samedi décidé dans Problèmes se traite ce samedi, même pour la cohorte qui arrive.
  const aVenir = (c: CompteSemaine) =>
    !semaineCommencee(c.cohorte_lundi, lundi) && !jamais(c) && !decideDansProblemes(brouillons.data?.get(c.compte_id));
  // Un posteur Ruul n'a pas de contrat Upwork : ce n'est pas « sans contrat » (son Kill passe par ruul_desactiver, 0694).
  const extraDe = React.useCallback((c: CompteSemaine) => {
    const ex = extras.data?.get(c.compte_id);
    return ex && idsRuul.has(c.poster_id) ? { ...ex, sans_contrat: false } : ex;
  }, [extras.data, idsRuul]);
  const x = extraDe;
  const evals = React.useMemo(() => new Map(liste.map((c) => [c.compte_id, evaluerCompte(c, extraDe(c), {
    lundi, aujourdhui, maintenant, page: "samedi", seuils: seuils.data, fantome: fantomes.data?.get(c.compte_id),
  })])), [liste, extraDe, seuils.data, lundi, aujourdhui, maintenant, fantomes.data]);
  const e = (c: CompteSemaine) => evals.get(c.compte_id)!;
  const demandeDe = new Map((demandes.data ?? []).map((d) => [d.poster_id, d]));
  // 0464 : quelle que soit la cohorte.
  const demandeCompte = (c: CompteSemaine) => demandeDe.get(c.poster_id) ?? null;
  const forcesDe = (posterId: string) => forces.data?.get(posterId) ?? [];
  const choixDe = (c: CompteSemaine): ChoixSamedi => {
    if (aVenir(c)) return "keep";
    if (choix[c.compte_id]) return choix[c.compte_id];
    const prise = decisionSamedi(c);
    if (prise) return prise;
    // 0494 : reporté 2 fois ou plus, ou toujours 0 post après sa première semaine : Kill & don't pay proposé.
    // 21/11 (Max) : un posteur Ruul qui demande l'arrêt reste en Kill ; sinon absent plus de 7 jours, en attente de notre
    // réponse, ou compte jamais trouvé : Keep.
    const impose = idsRuul.has(c.poster_id) && !demandeCompte(c) ? choixRuulImpose(cartesRuul.data?.get(c.poster_id), lundi) : null;
    if (impose) return impose;
    if (jamais(c)) return "kill_np";
    if (demandeCompte(c)) return "kill";
    // 04/12 (Max) : la décision du moteur du vendredi (celle de Max sur la page du vendredi, sinon la proposition).
    const m = moteur.get(c.compte_id);
    if (m) return choixSamediDuMoteur(m.decision_finale);
    // « Kill Saturday » choisi jeudi : Kill & pay pré-sélectionné (Max valide toujours samedi).
    if (etats.data?.get(c.compte_id)?.kill_jeudi_at) return "kill";
    // 0464 : reporté 2 fois, No channel (et les autres raisons) : Kill & pay proposé.
    if (forcesDe(c.poster_id).length) return "kill";
    // 0559 (C2) : gardé le samedi d'avant et toujours 0 post avec lien : Kill pré-sélectionné.
    const alerte = alerteMemoire(memoire.data?.get(c.poster_id), aujourdhui);
    if (alerte?.choix === "kill") return "kill";
    // « Pas maintenant » toujours régulier : Doubler, seulement si le calcul le propose (≥ 2 semaines, pays ≥ 50 par compte).
    const propose = choixPropose(e(c));
    if (alerte?.choix === "double" && propose === "double") return "double";
    // 21/11 (Max) : Ruul : jours d'absence ou de panne cette semaine et plus de Kill proposé par l'OS (recalculé) : Keep.
    if (propose === "kill" && idsRuul.has(c.poster_id) && c.ckd_samedi_action !== "ne_pas_renouveler"
        && (cartesRuul.data?.get(c.poster_id)?.absences ?? []).some((a) => a.fin >= lundi)) return "keep";
    return propose;
  };
  const filtres_ = filtrerComptes(liste, filtres);
  const duOnglet = (o: Onglet) => filtres_.filter((c) => o === "tous" || ongletDe(c, lundi, fantomes.data) === o);
  // 0464 : un posteur « toujours montré » (demande d'arrêt, reporté 2 fois, Kill Saturday, No channel) est à traiter.
  const force = (c: CompteSemaine) => forcesDe(c.poster_id).length > 0 || Boolean(demandeCompte(c));
  // 0492 : une décision préparée (fiche Posters, ou un choix déjà noté) autre que Keep : « To handle ».
  const preparee = (c: CompteSemaine) => !aVenir(c) && !decisionSamedi(c) && decisionPreparee(brouillons.data?.get(c.compte_id));
  const prioritaire = (c: CompteSemaine) => Boolean(priorites.data?.has(c.poster_id));
  const aTraiter = (c: CompteSemaine) =>
    prioritaire(c) || jamais(c) || force(c) || preparee(c) || e(c).statut === "rouge" || e(c).statut === "orange";
  const [filtreDecision, setFiltreDecision] = React.useState<FiltreDecision>("");
  const duFiltreDecision = (c: CompteSemaine) =>
    !filtreDecision || (filtreDecision === "preparee" ? preparee(c) : filtreDecision === "jamais" ? jamais(c) : choixDe(c) === filtreDecision);
  const visibles = trierComptes(duOnglet(onglet), tri).sort(
    (a, b) =>
      Number(prioritaire(b)) - Number(prioritaire(a)) || Number(jamais(b)) - Number(jamais(a)) || Number(force(b)) - Number(force(a)) ||
      Number(preparee(b)) - Number(preparee(a)) || ordreStatut(e(a), e(b)),
  );
  const montres = visibles.filter(duFiltreDecision);
  const principaux = tous ? montres : montres.filter(aTraiter);
  const confiance = montres.filter((c) => e(c).statut === "vert" && !force(c) && !preparee(c) && !jamais(c));
  const posteursMontres = React.useMemo(() => new Set(liste.map((c) => c.poster_id)), [liste]);
  // 0469 : la conversation Upwork de chaque posteur (liste, toujours montrés).
  const conv = useConversations([...liste.map((c) => c.poster_id), ...[...(forces.data?.keys() ?? [])]]);
  // 26/11 (Max) : les posteurs en set-up (cohorte à venir) ne comptent pas comme posteurs actifs.
  const enSetup = React.useMemo(() => posteursEnSetup(liste, lundi), [liste, lundi]);
  const cover = couverture.data ? calculerCouverture(couverture.data, posteursMontres, enSetup) : null;
  const jours = liste[0]?.jours.map((j) => j.jour) ?? [];
  const nbCol = jours.length + 9;
  const compteurs = {
    rouge: visibles.filter((c) => e(c).statut === "rouge").length,
    orange: visibles.filter((c) => e(c).statut === "orange").length,
    vert: confiance.length,
  };
  const aDecider = liste.filter((c) => !decisionSamedi(c) && !aVenir(c));
  const nbChoix = (k: ChoixSamedi) => aDecider.filter((c) => choixDe(c) === k).length;
  const sansPaie = aDecider.filter((c) => choixDe(c) === "kill_np");
  const libelleRaison = (r: RaisonSansPaie) => t(`autoOnglets.decisions.liste.samedi.sansPaie.raisons.${r}`);
  // 0464 : un posteur toujours montré sans compte dans la liste : sa carte, Kill proposé.
  const forcesSansCompte = [...(forces.data?.entries() ?? [])]
    .filter(([p]) => !posteursMontres.has(p) && (!plateforme || plateformeDe(idsRuulSeuls, p, idsMellow) === plateforme))
    .map(([p, f]) => ({ poster_id: p, forces: f, nom: couverture.data?.find((l) => l.poster_id === p)?.nom ?? null }));
  const [choixForces, setChoixForces] = React.useState<Record<string, "kill" | "rien">>({});
  const choixForceDe = (p: string) => choixForces[p] ?? "kill";

  const recap = () => {
    const parties = (["kill", "kill_np", "double", "recreate", "pause"] as const)
      .map((k) => ({ k, n: nbChoix(k) }))
      .filter((p) => p.n > 0)
      .map((p) => `${p.n} ${t(`autoOnglets.decisions.liste.samedi.choix.${p.k}`)}`);
    const forcesKill = forcesSansCompte.filter((f) => choixForceDe(f.poster_id) === "kill").length;
    if (forcesKill) parties.push(`${forcesKill} ${t("autoOnglets.decisions.liste.samedi.recap.recrues")}`);
    return parties.length ? parties.join(", ") : t("autoOnglets.decisions.liste.samedi.recap.rien");
  };

  /** 0464 : Full stop sur Test : ce que ferait Validate, ligne par ligne ; rien n'est écrit. */
  const simuler = async () => {
    const kills = [
      ...aDecider.filter((c) => ["kill", "kill_np"].includes(choixDe(c)))
        .map((c) => ({ poster_id: c.poster_id, compte_id: c.compte_id, choix: choixDe(c) as "kill" | "kill_np" })),
      ...forcesSansCompte.filter((f) => choixForceDe(f.poster_id) === "kill").map((f) => ({ poster_id: f.poster_id, compte_id: null, choix: "kill" as const })),
    ];
    const autres = (["double", "recreate", "pause"] as const)
      .map((k) => ({ k, n: nbChoix(k) }))
      .filter((p) => p.n > 0)
      .map((p) => `${p.n} ${t(`autoOnglets.decisions.liste.samedi.choix.${p.k}`)}`);
    setSimulation({ lignes: await simulerValidate(lundi, kills), autres });
    return { decides: 0, kills: 0, reports: 0, erreurs: [] as string[], simulation: true };
  };

  return {
    maintenant, t, admin, qc, aujourdhui, lundi, jusqu, lu, extras, couverture, forces, priorites, modeArret,
    simulation, setSimulation, contexte, etats, postsDepuisJeudi, relire, brouillons, resumes, memoire, reportsDe,
    jamais, setChoix, setRaisons, erreurBrouillon, raisons, enregistrer, choisir, ouverts, setOuverts, filtres,
    setFiltres, tri, setTri, onglet, setOnglet, tous, setTous, bilan, setBilan, idsRuul, liste, cartesRuul, aVenir, x,
    e, demandeCompte, forcesDe, choixDe, duOnglet, force, preparee, prioritaire, aTraiter, filtreDecision,
    setFiltreDecision, visibles, principaux, confiance, conv, cover, jours, nbCol, compteurs, aDecider, sansPaie,
    libelleRaison, forcesSansCompte, setChoixForces, choixForceDe, recap, simuler,
  };
}

export type EtatSamedi = ReturnType<typeof useSamedi>;
