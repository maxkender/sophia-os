import * as React from "react";
import { BadgePosteur } from "@/features/ruul/BadgePlateforme";
import { DecisionPreparee } from "@/features/ckd/decisions/DecisionPreparee";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link, useSearchParams } from "react-router-dom";
import { ChevronRight, HelpCircle, MapPin, Plus, Search, UserPlus, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
} from "@/components/ui/card";
import { cn, messageErreur } from "@/lib/utils";
import { badgeManager, estRoleManager, useAuth } from "@/features/auth/AuthContext";
import { CompteursPhases, ListeCreateursSuivi } from "@/features/hiring/SuiviCreateurs";
import { AvatarProfil } from "@/features/hiring/AvatarProfil";
import { equipesParDm, hmsDuDm, nomProfil, resumeHm, type EquipeDm } from "@/features/hiring/suiviEquipe";
import {
  ZONE_LONGUEUR_MAX,
  normaliserZone,
  zoneDuCreateur,
  zonesConnues,
} from "@/features/hiring/zones";
import { CompteEditor, PostsParJourCompte } from "@/features/moteur/CompteEditor";
import { ChampsContactPoster } from "@/features/moteur/ChampsContactPoster";
import { MessageBienvenue } from "@/features/regles/MessageBienvenue";
import { TarifPoster } from "@/features/paie/TarifPoster";
import { nomCompletDe, separerNomComplet } from "@/features/moteur/nomComplet";
import {
  CONTACT_POSTER_VIDE,
  valeursContactDe,
  type ValeursContactPoster,
} from "@/features/moteur/contactPoster";
import { estCompteCm } from "@/features/moteur/comptesCm";
import { paysAEnvoyer, paysRequis } from "@/features/moteur/paysCompte";
import { ChampsPremierCompte, type PremierCompte } from "@/features/moteur/ChampsPremierCompte";
import { DeplacerCompte } from "@/features/moteur/DeplacerCompte";
import { FormulaireAjouterCompte } from "@/features/moteur/FormulaireAjouterCompte";
import { BadgeClassement } from "@/features/moteur/BadgeClassement";
import {
  aujourdhuiParis,
  cohortePosteur,
  COHORTE_PAS_DEMARRE,
  comparerCohortes,
  lundiDepartCompte,
  optionsCohortes,
  semaineDansCohorte,
  semaineIso,
  TRIS_POSTERS,
  type TriPosters,
} from "@/features/moteur/cohortes";
import { EnteteCompte } from "@/features/moteur/VignetteCompte";
import {
  assurerComptePoster,
  activerPoster,
  creerCompteUgcVideo,
  creerPoster,
  creerRecruteur,
  listerApplications,
  definirRole,
  demarrerWarmup,
  skipWarmup,
  comptesDuLabel,
  labelsDesComptes,
  listerComptesAvecDormants,
  listerLabels,
  listerLanguesReference,
  listerPosters,
  lireZonesCohorteRuul,
  majCompte,
  premiersJoursComptes,
  majLanguesRecruteur,
  majRecruteur,
  contactCreationComplet,
  emailPersoValide,
  majContactPoster,
  renommerPoster,
  majZoneRecruteur,
  setLabelsCompte,
  supprimerPoster,
} from "@/features/moteur/api";
import { estLabelManuel, labelsApresAjout, labelsProposesCompte } from "@/features/moteur/fileLabelsSlideshow";
import { ApplicationsDuLabel } from "@/features/moteur/repartition/ApplicationsDuLabel";
import { ChoixApplicationsCreation } from "@/features/moteur/repartition/ChoixApplicationsCreation";
import {
  cleErreurChoixCompte,
  peutChoisirApplicationsCompte,
} from "@/features/moteur/repartition/choixCreation";
import { useChoixApplicationsCreation } from "@/features/moteur/repartition/useChoixApplicationsCreation";
import {
  applicationsAfficheesCompte,
  posterPromeutApplication,
} from "@/features/moteur/repartition/logique";
import { PartsApplicationsCompte } from "@/features/moteur/repartition/PartsApplicationsCompte";
import { useLiensLabels } from "@/features/moteur/repartition/useMultiApp";
import { SelectApplication } from "@/features/moteur/SelectApplication";
import { drapeauLangue, langueInitiale, nomLangue } from "@/features/moteur/langues";
import { drapeauPays, estCodePays, nomPaysIso, paysTries } from "@/features/moteur/pays";
import { WarmupBadge } from "@/features/moteur/WarmupBadge";
import { EtapeBadge, QualiteBadge } from "@/features/moteur/EtapeBadge";
import { ETAPES, etapeCompte, qualiteAffichee, type Etape, type EtatEtape } from "@/features/moteur/etapes";
import { lireEtapesComptes, lirePosteursAyantPublie } from "@/features/moteur/etapesApi";
import { compteActif, compteEnPlace, repartirArchive } from "@/features/archive/archive";
import { CLASSE_FANTOME, useFantomes } from "@/features/fantomes/api";
import { BadgeFantome, BoutonReactiverFantome } from "@/features/fantomes/BadgeFantome";
import { SectionArchive, type LigneArchive } from "@/features/archive/SectionArchive";
import { lireInactifs } from "@/features/inactifs/api";
import { phaseCreateur, type PhaseCreateur } from "@/features/moteur/warmup";
import type {
  Classement,
  CompteAvecDetails,
  Label as LabelType,
  PosterProfil,
} from "@/features/moteur/types";
import { localeDate } from "@/locales/localeDate";
import { BoutonDelierSlack } from "@/features/slack/BoutonDelierSlack";
import { VueTableauPosteurs } from "@/features/posteurs/VueTableauPosteurs";
import { VueAnalysePosteurs, type LigneBase } from "@/features/posteurs/VueAnalysePosteurs";
import type { Libelles } from "@/features/posteurs/analyse";
import { plateformeDe, useIdsMellow, useIdsRuul } from "@/features/ruul/canal";
import { nomApplication } from "@/features/moteur/applications";
import { Replie } from "@/components/ui/replie";
import { lireActivitePosteurs } from "@/features/posteurs/analyseApi";
import {
  comparerPerf,
  ORDRE_ZONES,
  paysPaie,
  regrouperParZonePaie,
  resumer,
  SANS_PAYS,
  SANS_ZONE,
  tagsPresents,
  vuesCourtes,
  zoneDuPays,
  type GroupePays,
  type GroupeZonePaie,
  type PerfPosteur,
  type ResumeGroupe,
  type ZonesPaieLues,
} from "@/features/posteurs/zonesPaie";
import { lireTagsPosteurs, lireZonesPaiePosteurs } from "@/features/posteurs/zonesPaieApi";


const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

const MOT_DE_PASSE_INITIAL = "12345678";

/**
 * Recherche insensible à la casse et aux accents (« elodie » trouve « Élodie »).
 * ł, ı, ø, đ, æ, œ, ß n'ont pas de décomposition NFD : convertis à la main
 * (« michal » trouve « Michał », « isil » trouve « Işıl »).
 */
function sansAccents(v: string): string {
  return v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase("fr")
    .replace(/ł/g, "l")
    .replace(/ı/g, "i")
    .replace(/ø/g, "o")
    .replace(/đ/g, "d")
    .replace(/æ/g, "ae")
    .replace(/œ/g, "oe")
    .replace(/ß/g, "ss");
}

function nomAffiche(p: PosterProfil): string {
  return [p.prenom, p.nom].filter(Boolean).join(" ") || p.email || "—";
}

/** 1/12 : les étapes d'un compte TikTok créé (tout sauf « Account not created » et l'Archive). */
const ETAPES_COMPTE_CREE: readonly Etape[] = ["not_warming_up", "warming_up", "ready", "posting", "inactive"];

/** Valeur du filtre « pays à renseigner » : un `comptes.pays` encore NULL. */
const CLE_SANS_PAYS = "__sans_pays__";

/** Petits drapeaux en haut à droite des cartes grille (aperçu rapide des langues). */
function DrapeauxLangues({ codes }: { codes: string[] }) {
  const uniques = [...new Set(codes.filter(Boolean))];
  if (uniques.length === 0) return null;
  return (
    <span
      className="flex shrink-0 flex-wrap items-center justify-end gap-0.5 text-[15px] leading-none"
      aria-label={uniques.map(nomLangue).join(", ")}
    >
      {uniques.map((code) => (
        <span key={code} title={nomLangue(code)} className="select-none">
          {drapeauLangue(code)}
        </span>
      ))}
    </span>
  );
}

/**
 * Drapeaux des PAYS où l'équipe d'un recruteur poste réellement. Les langues
 * gérées ne disent pas le pays : « ru » sortait 🇷🇺 alors que la Russie n'est
 * pas un de nos marchés et que les comptes russophones sont kazakhs.
 */
function DrapeauxPays({ codes }: { codes: string[] }) {
  const uniques = [...new Set(codes.filter((c) => estCodePays(c)))].sort();
  if (uniques.length === 0) return null;
  return (
    <span
      className="flex shrink-0 flex-wrap items-center justify-end gap-0.5 text-[15px] leading-none"
      aria-label={uniques.map((c) => nomPaysIso(c)).join(", ")}
    >
      {uniques.map((code) => (
        <span key={code} title={nomPaysIso(code)} className="select-none">
          {drapeauPays(code)}
        </span>
      ))}
    </span>
  );
}

/** Compte en sommeil (`is_active = false`) : visible ici, ni assigné ni mesuré. */
function BadgeDormant() {
  const { t } = useTranslation();
  return (
    <Badge variant="outline" title={t("posters.compteDormantAide")}>
      {t("posters.compteDormant")}
    </Badge>
  );
}

function AidePosters() {
  const { t } = useTranslation();
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        aria-label={t("posters.aideTitre")}
      >
        <HelpCircle className="size-4" />
      </button>
      <span
        role="tooltip"
        className="pointer-events-none absolute left-0 top-full z-20 mt-2 hidden w-72 rounded-md border bg-card p-3 text-left text-xs leading-relaxed text-muted-foreground shadow-lifted group-hover:block group-focus-within:block"
      >
        <span className="mb-1.5 block font-medium text-foreground">{t("posters.aideTitre")}</span>
        <span className="mb-2 block">{t("posters.aideAcces")}</span>
        <span className="mb-2 block">{t("posters.aideZones")}</span>
        <span className="mb-2 block">{t("posters.labelsAide")}</span>
        <span className="mb-1.5 block">{t("etapes.legende")}</span>
        <span className="flex flex-wrap gap-1.5">
          {ETAPES.map((e) => (
            <EtapeBadge key={e} etat={{ etape: e, semaine: e === "posting" ? 1 : null }} />
          ))}
        </span>
      </span>
    </span>
  );
}

function ModalFiche({
  titre,
  onClose,
  large,
  children,
}: {
  titre: string;
  onClose: () => void;
  large?: boolean;
  children: React.ReactNode;
}) {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={onClose}
    >
      <div
        className={
          large
            ? "max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-lg border bg-card p-5 shadow-lifted"
            : "max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg border bg-card p-5 shadow-lifted"
        }
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-base font-semibold tracking-tight">{titre}</h2>
          <Button type="button" size="icon" variant="ghost" onClick={onClose} aria-label="Fermer">
            <X className="size-4" />
          </Button>
        </div>
        <div className="space-y-4">{children}</div>
      </div>
    </div>
  );
}

/** Le nom complet du poster, modifiable après sa création (l'email de connexion ne change pas). */
function EditeurNomComplet({
  poster,
  enCours,
  erreur,
  onSave,
}: {
  poster: PosterProfil;
  enCours: boolean;
  erreur: string | null;
  onSave: (nomComplet: string) => void;
}) {
  const { t } = useTranslation();
  const initial = nomCompletDe(poster);
  const [valeur, setValeur] = React.useState(initial);
  React.useEffect(() => setValeur(initial), [initial]);
  const propre = valeur.trim().replace(/\s+/g, " ");
  const modifie = Boolean(propre) && propre !== initial;
  return (
    <div className="space-y-1">
      <Label htmlFor={`fiche-${poster.id}-nom`} className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {t("posters.nomComplet")}
      </Label>
      <div className="flex gap-2">
        <Input
          id={`fiche-${poster.id}-nom`}
          value={valeur}
          onChange={(e) => setValeur(e.target.value)}
          className="h-8 max-w-sm text-sm"
        />
        {modifie && (
          <Button size="sm" className="h-8" disabled={enCours} onClick={() => onSave(propre)}>
            {enCours ? t("common.saving") : t("common.save")}
          </Button>
        )}
      </div>
      {erreur && <p className="text-xs text-destructive">{erreur}</p>}
    </div>
  );
}

/** Liens Upwork (profil, contrat) et email perso du poster (0358). */
function CreateurContact({
  poster,
  onSave,
}: {
  poster: PosterProfil;
  onSave: (valeurs: ValeursContactPoster) => void;
}) {
  const { t } = useTranslation();
  const [edit, setEdit] = React.useState(false);
  const [valeurs, setValeurs] = React.useState(() => valeursContactDe(poster));
  const rempli = Boolean(poster.upwork_url || poster.upwork_contrat_url || poster.email_perso);
  if (edit) {
    return (
      <div className="space-y-2 rounded-md border p-3">
        <ChampsContactPoster valeurs={valeurs} onChange={setValeurs} idPrefixe={`fiche-${poster.id}`} />
        <div className="flex gap-2">
          <Button
            size="sm"
            className="h-7"
            disabled={!emailPersoValide(valeurs.email_perso)}
            onClick={() => {
              onSave(valeurs);
              setEdit(false);
            }}
          >
            {t("common.save")}
          </Button>
          <Button size="sm" variant="ghost" className="h-7" onClick={() => setEdit(false)}>
            {t("common.cancel")}
          </Button>
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      {poster.upwork_url && (
        <a href={poster.upwork_url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
          {t("posters.contact.lienProfil")}
        </a>
      )}
      {poster.upwork_contrat_url && (
        <a
          href={poster.upwork_contrat_url}
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-2"
        >
          {t("posters.contact.lienContrat")}
        </a>
      )}
      {poster.email_perso && <span className="select-all">{poster.email_perso}</span>}
      <button
        type="button"
        onClick={() => {
          setValeurs(valeursContactDe(poster));
          setEdit(true);
        }}
        className="text-muted-foreground underline underline-offset-2"
      >
        {rempli ? t("posters.upworkModifier") : t("posters.upworkAjouter")}
      </button>
    </div>
  );
}

/** Dropdown langues gérées (multi : choisir une langue la bascule). */
function LangueRecruteurDropdown({ recruteur }: { recruteur: PosterProfil }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const langues = useQuery({ queryKey: ["langues-reference"], queryFn: listerLanguesReference });
  const maj = useMutation({
    mutationFn: (l: string[]) => majLanguesRecruteur(recruteur.id, l),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["posters"] }),
  });

  const actives = recruteur.langues ?? [];
  const resume = actives.length > 0 ? actives.map(nomLangue).join(", ") : t("posters.aucuneLangue");

  return (
    <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
      <select
        className={selectClass}
        value=""
        disabled={maj.isPending}
        title={resume}
        onChange={(e) => {
          const l = e.target.value;
          if (!l) return;
          const s = new Set(actives);
          if (s.has(l)) s.delete(l);
          else s.add(l);
          maj.mutate([...s]);
        }}
      >
        <option value="">{resume}</option>
        {(langues.data ?? []).map((l) => (
          <option key={l} value={l}>
            {actives.includes(l) ? `✓ ${nomLangue(l)}` : nomLangue(l)}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Zone d'un recruteur : texte libre, avec les zones déjà utilisées en
 * suggestion pour ne pas créer « Turquie + Israël » à côté de « Turkey + Israel ».
 * Vide = sans zone. Ses créateurs suivent : aucun autre champ à toucher.
 */
function EditeurZoneRecruteur({
  recruteur,
  zones,
  idPrefixe,
}: {
  recruteur: PosterProfil;
  zones: string[];
  idPrefixe: string;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const enregistree = normaliserZone(recruteur.zone_recrutement);
  const [valeur, setValeur] = React.useState(enregistree ?? "");
  React.useEffect(() => {
    setValeur(enregistree ?? "");
  }, [enregistree, recruteur.id]);
  const maj = useMutation({
    mutationFn: (zone: string | null) => majZoneRecruteur(recruteur.id, zone),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["posters"] }),
  });
  const nouvelle = normaliserZone(valeur);
  const inchangee = nouvelle === enregistree;

  return (
    <form
      className="space-y-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (!inchangee) maj.mutate(nouvelle);
      }}
    >
      <div className="flex gap-2">
        <Input
          id={`${idPrefixe}-zone`}
          list={`${idPrefixe}-zones`}
          value={valeur}
          maxLength={ZONE_LONGUEUR_MAX}
          placeholder={t("posters.zonePlaceholder")}
          onChange={(e) => {
            maj.reset();
            setValeur(e.target.value);
          }}
        />
        <datalist id={`${idPrefixe}-zones`}>
          {zones.map((z) => (
            <option key={z} value={z} />
          ))}
        </datalist>
        <Button type="submit" size="sm" variant="outline" disabled={inchangee || maj.isPending}>
          {maj.isPending ? t("common.saving") : t("posters.zoneEnregistrer")}
        </Button>
      </div>
      {maj.isError && <p className="text-xs text-destructive">{messageErreur(maj.error)}</p>}
      {maj.isSuccess && inchangee && (
        <p className="text-xs text-success">{t("posters.zoneEnregistree")}</p>
      )}
      <p className="text-[11px] text-muted-foreground">{t("posters.zoneAide")}</p>
    </form>
  );
}

function LangueCompteSelect({ compte }: { compte: CompteAvecDetails }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const langues = useQuery({ queryKey: ["langues-reference"], queryFn: listerLanguesReference });
  const maj = useMutation({
    mutationFn: (langue: string) => majCompte(compte.id, { langue }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comptes"] });
      queryClient.invalidateQueries({ queryKey: ["posters"] });
    },
  });

  return (
    <div className="space-y-1">
      <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {t("hiring.langue")}
      </Label>
      <select
        className={selectClass}
        value={compte.langue}
        disabled={maj.isPending}
        onChange={(e) => maj.mutate(e.target.value)}
      >
        {(langues.data ?? []).map((l) => (
          <option key={l} value={l}>
            {nomLangue(l)}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Pays du compte. Séparé de la langue exprès : cinq marchés anglophones
 * partagent `en`, et tant que le drapeau suivait la langue ils étaient tous
 * 🇬🇧. Le moteur ne lit pas ce champ, le changer ne touche ni l'assignation
 * ni la traduction.
 */
function PaysCompteSelect({ compte }: { compte: CompteAvecDetails }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const options = React.useMemo(() => paysTries(), []);
  const maj = useMutation({
    mutationFn: (pays: string) => majCompte(compte.id, { pays: pays || null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comptes"] });
      queryClient.invalidateQueries({ queryKey: ["posters"] });
    },
  });

  return (
    <div className="space-y-1">
      <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {t("posters.pays")}
      </Label>
      <select
        className={selectClass}
        value={compte.pays ?? ""}
        disabled={maj.isPending}
        onChange={(e) => maj.mutate(e.target.value)}
      >
        <option value="">{t("posters.paysARenseigner")}</option>
        {options.map((p) => (
          <option key={p.code} value={p.code}>
            {drapeauPays(p.code)} {p.nom}
          </option>
        ))}
      </select>
    </div>
  );
}

/**
 * Recruteur d'un créateur. Un poster créé par l'admin ou le Head of Ops leur
 * est rattaché : ils le passent ici au HM de sa zone (ticket Aram, 18/10).
 */
function ChoixRecruteur({
  poster,
  recruteurs,
}: {
  poster: PosterProfil;
  recruteurs: PosterProfil[];
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const maj = useMutation({
    mutationFn: (managerId: string) => majRecruteur(poster.id, managerId || null),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posters"] });
    },
  });

  return (
    <div className="max-w-sm space-y-1">
      <Label
        htmlFor={`recruteur-${poster.id}`}
        className="text-[10px] uppercase tracking-wide text-muted-foreground"
      >
        {t("posters.changerRecruteur")}
      </Label>
      <select
        id={`recruteur-${poster.id}`}
        className={selectClass}
        value={poster.manager_id ?? ""}
        disabled={maj.isPending}
        onChange={(e) => maj.mutate(e.target.value)}
      >
        <option value="">{t("posters.sansRecruteur")}</option>
        {recruteurs.map((r) => (
          <option key={r.id} value={r.id}>
            {nomAffiche(r)}
            {r.zone_recrutement ? ` · ${r.zone_recrutement}` : ""}
          </option>
        ))}
      </select>
      {maj.isError && <p className="text-xs text-destructive">{messageErreur(maj.error)}</p>}
    </div>
  );
}

/**
 * Labels d'un compte. Tous les labels sont proposés (plus de cloison par
 * application) ; chaque pastille dit quelles applications le label sert, donc
 * ce que le compte pourra promouvoir.
 *
 * Un label manuel (UGCV) n'est jamais tiré : seul l'admin le pose, et il
 * remplace tous les autres labels du compte (le compte sort des slideshows).
 * La base refuse d'ailleurs ce label à tout autre rôle (migration 0661).
 */
function LabelsCompteSelect({
  compteId,
  actifs,
}: {
  compteId: string;
  actifs: LabelType[];
}) {
  const { t } = useTranslation();
  const { role } = useAuth();
  const queryClient = useQueryClient();
  const labels = useQuery({
    queryKey: ["labels"],
    queryFn: () => listerLabels(),
  });
  const ids = actifs.map((l) => l.id);
  const maj = useMutation({
    mutationFn: (next: string[]) => setLabelsCompte(compteId, next),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["compte-labels-all"] });
      await queryClient.invalidateQueries({ queryKey: ["compte-labels", compteId] });
    },
  });

  const avecManuel = actifs.some((l) => estLabelManuel(l));
  const disponibles = labelsProposesCompte(labels.data ?? [], actifs, role === "admin");

  const ajouter = (id: string) => {
    const lab = disponibles.find((l) => l.id === id);
    if (!lab) return;
    if (estLabelManuel(lab) && !window.confirm(t("posters.confirmerLabelManuel", { label: lab.nom }))) return;
    maj.mutate(labelsApresAjout(ids, lab));
  };

  return (
    <div className="space-y-1">
      <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
        {t("labels.title")}
      </Label>
      <select
        className={selectClass}
        value=""
        disabled={maj.isPending || disponibles.length === 0}
        onChange={(e) => {
          const id = e.target.value;
          if (!id) return;
          ajouter(id);
        }}
      >
        <option value="">
          {actifs.length === 0 ? t("posters.choisirLabel") : t("posters.ajouterLabel")}
        </option>
        {disponibles.map((l) => (
          <option key={l.id} value={l.id}>
            {estLabelManuel(l) ? t("posters.labelManuelOption", { label: l.nom }) : l.nom}
          </option>
        ))}
      </select>
      {avecManuel && <p className="text-[11px] text-muted-foreground">{t("posters.labelManuelAide")}</p>}
      {actifs.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {actifs.map((lab) => (
            <button
              key={lab.id}
              type="button"
              disabled={maj.isPending || (estLabelManuel(lab) && role !== "admin")}
              onClick={() => maj.mutate(ids.filter((id) => id !== lab.id))}
              className="inline-flex items-baseline gap-1 rounded-md border px-1.5 py-0.5 text-[11px] hover:bg-muted"
              title={t("common.delete")}
            >
              <span>{lab.nom}</span>
              <ApplicationsDuLabel labelId={lab.id} />
              <span>×</span>
            </button>
          ))}
        </div>
      )}
      {maj.error && <p className="text-xs text-destructive">{messageErreur(maj.error)}</p>}
    </div>
  );
}


export function AdminPostersPage() {
  const { t, i18n } = useTranslation();
  const { user, role } = useAuth();
  // Choix de l'application du compte à la création (admin, Head of Ops, DM,
  // HM). Vérifié quand même ici : manage-users refuse tout autre rôle.
  const peutChoisirApps = peutChoisirApplicationsCompte(role);
  const queryClient = useQueryClient();
  const posters = useQuery({ queryKey: ["posters"], queryFn: listerPosters });
  // Cohorte Ruul (posters venus du site) → HM de la zone de leur pays.
  const cohorteRuul = useQuery({ queryKey: ["posters", "cohorte-ruul"], queryFn: lireZonesCohorteRuul });
  const zonesCohorteRuul = cohorteRuul.data;
  // Zones déjà données aux recruteurs : filtre de la page et suggestions de saisie.
  const zonesExistantes = React.useMemo(() => zonesConnues(posters.data ?? []), [posters.data]);
  // Email du recruteur d'un créateur : chercher « hugo@… » garde ses créateurs,
  // comme chercher son nom (manager_nom).
  const emailParId = React.useMemo(
    () => new Map((posters.data ?? []).map((p) => [p.id, p.email])),
    [posters.data],
  );
  // Comptes en sommeil compris (badge « Dormant ») : sous la clé ["comptes"],
  // les invalidations de la page les rechargent aussi.
  const comptes = useQuery({ queryKey: ["comptes", "avec-dormants"], queryFn: listerComptesAvecDormants });
  // 1132 : les fantômes (1129) restent avec leur posteur, grisés avec l'icône fantôme, hors de l'Archive.
  const fantomes = useFantomes();
  // TOUS les pays, avec le nombre de comptes de chacun. Une première version
  // ne listait que les marchés déjà ouverts : l'Australie, la Nouvelle-Zélande
  // et l'Irlande manquaient donc à l'appel, précisément les pays où l'on veut
  // recruter. Un pays à zéro n'est pas du bruit ici, c'est la cible.
  const paysOptions = React.useMemo(() => {
    const compte = new Map<string, number>();
    for (const c of comptes.data ?? []) {
      if (c.pays) compte.set(c.pays, (compte.get(c.pays) ?? 0) + 1);
    }
    return paysTries().map((p) => ({ ...p, n: compte.get(p.code) ?? 0 }));
  }, [comptes.data]);
  const comptesSansPays = React.useMemo(
    () => (comptes.data ?? []).filter((c) => !c.pays).length,
    [comptes.data],
  );
  const langues = useQuery({ queryKey: ["langues-reference"], queryFn: listerLanguesReference });
  const applications = useQuery({ queryKey: ["applications"], queryFn: listerApplications });
  // Liens label → application : pour le filtre « application » (comptes dont
  // les labels servent l'application). En erreur (avant 0256), le filtre
  // retombe sur Sophia (`applicationsServies` sans lien).
  const liensLabels = useLiensLabels();
  const labelsComptes = useQuery({
    queryKey: ["compte-labels-all", (comptes.data ?? []).map((c) => c.id).join(",")],
    queryFn: () => labelsDesComptes((comptes.data ?? []).map((c) => c.id)),
    enabled: (comptes.data?.length ?? 0) > 0,
  });

  // Défaut « tous » : les nouveaux (warmup pas démarré) restent visibles.
  // Étapes choisies (plusieurs à la fois) ; vide = toutes.
  const [filtreEtapes, setFiltreEtapes] = React.useState<ReadonlySet<Etape>>(() => new Set());
  const [filtreLangue, setFiltreLangue] = React.useState("");
  // Pays du compte (ISO-3166), ou CLE_SANS_PAYS pour « à renseigner ».
  const [filtrePays, setFiltrePays] = React.useState("");
  const [filtreLabel, setFiltreLabel] = React.useState("");
  // 15/11 : le filtre Label lit directement les comptes du label choisi.
  const comptesLabelFiltre = useQuery({
    queryKey: ["comptes-du-label", filtreLabel],
    queryFn: () => comptesDuLabel(filtreLabel),
    enabled: Boolean(filtreLabel),
  });
  const [filtreApp, setFiltreApp] = React.useState("tous");
  // Seulement la cohorte Ruul (posters venus du site, payés par Ruul).
  const [filtreRuul, setFiltreRuul] = React.useState(false);
  // 28 oct. (partie E) : les inactifs (0385), plus dans le menu, se filtrent ici.
  const [filtreInactifs, setFiltreInactifs] = React.useState(false);
  // 15/11 (Adrien) : tous les comptes par défaut, recrues et warmup compris ;
  // la case « seulement ceux qui ont posté » rend l'affichage du prompt 25 v4.
  const [seulementPostes, setSeulementPostes] = React.useState(false);
  const inactifs = useQuery({ queryKey: ["posters", "inactifs"], queryFn: lireInactifs, enabled: filtreInactifs });
  // Prompt 25 v4 : Posters ne montre que les posteurs qui ont publié (1er post avec lien) ;
  // les recrues sont sur Recruitment Automation → Onboarding posters.
  const ayantPoste = useQuery({ queryKey: ["posters", "ayant-publie"], queryFn: lirePosteursAyantPublie });
  const idsInactifs = React.useMemo(() => new Set((inactifs.data ?? []).map((i) => i.poster_id)), [inactifs.data]);
  // 05/12 (Max) : plus de rangement par HM. La liste se range par zone de paie (A, B, C, US), puis par pays ;
  // le pays est celui de la paie (plus ancien compte perso), la zone celle de zones_paie_pays.
  const zonesPaie = useQuery({ queryKey: ["zones-paie-posteurs"], queryFn: lireZonesPaiePosteurs, retry: false, staleTime: 300_000 });
  // « Du meilleur au pire » : les vues des 28 derniers jours (posteurs_analyse, 0962), la mesure de la vue Analyse.
  const activite = useQuery({ queryKey: ["posteurs-analyse"], queryFn: lireActivitePosteurs, retry: false, staleTime: 60_000 });
  // Tags des profils (colonne profiles.tags, peut-être pas encore en base : carte vide, filtre caché).
  const tagsProfils = useQuery({ queryKey: ["posteurs-tags"], queryFn: lireTagsPosteurs, retry: false, staleTime: 300_000 });
  const [filtreTag, setFiltreTag] = React.useState("");
  const [recherche, setRecherche] = React.useState("");
  // Cohorte et tri dans l'adresse : un lien partagé ouvre la même cohorte.
  const [params, setParams] = useSearchParams();
  const filtreCohorte = params.get("cohorte") ?? "";
  // Zone de paie (« A », « B »…, ou SANS_ZONE) ; "" = toutes. Dans l'adresse, comme la cohorte.
  const filtreZonePaie = params.get("zone") ?? "";
  // 17/11 (Max) : la vue tableau (labels × pays), dans l'adresse comme les autres filtres.
  const vueTableau = params.get("vue") === "tableau";
  // 04/12 (Max) : la vue « Analyse » (une ligne par posteur, filtres combinables, totaux), dans l'adresse aussi.
  const vueAnalyse = params.get("vue") === "analyse";
  const idsRuul = useIdsRuul();
  const idsMellow = useIdsMellow();
  const triParam = params.get("tri") as TriPosters | null;
  const tri: TriPosters = triParam && TRIS_POSTERS.includes(triParam) ? triParam : "vues_desc";
  const majParam = (cle: string, valeur: string) =>
    setParams(
      (avant) => {
        const suite = new URLSearchParams(avant);
        if (valeur) suite.set(cle, valeur);
        else suite.delete(cle);
        return suite;
      },
      { replace: true },
    );
  const labels = useQuery({
    queryKey: ["labels"],
    queryFn: () => listerLabels(),
  });

  // Badge d'application d'un compte : sa répartition, sinon ses labels
  // (`comptes.application_id` vaut Sophia pour tous les comptes). Le filtre
  // « application » lit la même règle.
  const slugParId = (id: string) => (applications.data ?? []).find((a) => a.id === id)?.slug;
  const applicationsCompte = (c: CompteAvecDetails) =>
    applicationsAfficheesCompte({
      parts: c.parts_applications,
      labels: labelsComptes.data ? (labelsComptes.data.get(c.id) ?? []) : null,
      liens: liensLabels.data ?? [],
      slugParId,
    });

  const comptesParPoster = React.useMemo(() => {
    const m = new Map<string, CompteAvecDetails[]>();
    for (const c of comptes.data ?? []) {
      const liste = m.get(c.poster_id) ?? [];
      liste.push(c);
      m.set(c.poster_id, liste);
    }
    return m;
  }, [comptes.data]);

  // Cohortes du lundi : le lundi de départ de chaque compte (premier post
  // prévu, sinon fin du warm-up), et pour le posteur le plus ancien de ses
  // comptes, sommeil compris (un posteur recréé ou doublé garde sa cohorte).
  const premiersJours = useQuery({ queryKey: ["comptes-premier-jour"], queryFn: premiersJoursComptes });

  // Un seul tag d'étape par compte (0363), les mêmes mots que le dashboard HM
  // et Cohort tracking. Sans les données (migration absente) : étape tirée du
  // seul warm-up.
  const etapes = useQuery({ queryKey: ["etapes-comptes"], queryFn: lireEtapesComptes });
  const aujourdhuiEtapes = aujourdhuiParis();
  const etatCompte = React.useCallback(
    (c: { id: string; is_active?: boolean | null; warmup_started_at: string | null; warmup_ends_at: string | null }): EtatEtape => {
      const d = etapes.data?.get(c.id);
      return etapeCompte(
        {
          compteId: c.id,
          isActive: c.is_active,
          arrete: d?.arrete,
          fantomeDepuis: d?.fantomeDepuis,
          warmupStartedAt: c.warmup_started_at,
          warmupEndsAt: c.warmup_ends_at,
          tiktokExiste: d?.tiktokExiste,
          premierJour: d?.premierJour ?? premiersJours.data?.get(c.id) ?? null,
          // « Inactive » : seulement quand on connaît le dernier post publié.
          dernierPublie: d ? d.dernierPublie : undefined,
        },
        aujourdhuiEtapes,
      );
    },
    [etapes.data, premiersJours.data, aujourdhuiEtapes],
  );
  /** L'étape d'un créateur : celle de son compte principal, actif d'abord. */
  const etatCreateur = React.useCallback(
    (p: PosterProfil): EtatEtape => {
      const tousSiens = comptesParPoster.get(p.id) ?? [];
      const actifs = tousSiens.filter(compteActif);
      const liste = actifs.length > 0 ? actifs : tousSiens;
      const principal = liste.find((c) => c.id === p.compte_id) ?? liste[0];
      return principal ? etatCompte(principal) : { etape: "not_created", semaine: null };
    },
    [comptesParPoster, etatCompte],
  );
  const lundiParCompte = React.useMemo(() => {
    const m = new Map<string, string | null>();
    for (const c of comptes.data ?? []) {
      m.set(c.id, lundiDepartCompte(premiersJours.data?.get(c.id), c.warmup_ends_at));
    }
    return m;
  }, [comptes.data, premiersJours.data]);
  // Prompt 17 (0391) : la cohorte est celle du profil, fixée dès l'offre
  // acceptée ; le calcul par les comptes reste pour qui n'en a pas.
  const cohorteProfil = React.useMemo(
    () => new Map((posters.data ?? []).map((p) => [p.id, p.cohorte_lundi ?? null])),
    [posters.data],
  );
  const cohorteDe = React.useCallback(
    (posterId: string) =>
      cohorteProfil.get(posterId) ??
      cohortePosteur((comptesParPoster.get(posterId) ?? []).map((c) => lundiParCompte.get(c.id) ?? null)),
    [cohorteProfil, comptesParPoster, lundiParCompte],
  );
  const aujourdhui = aujourdhuiParis();
  const dateCourte = (jour: string) =>
    new Intl.DateTimeFormat(localeDate(i18n.language), { day: "numeric", month: "short", timeZone: "UTC" }).format(
      new Date(`${jour}T12:00:00Z`),
    );

  // 17/11 : ?fiche=<id> ouvre la fiche (lien « nouvel onglet » de la vue tableau).
  const [ficheId, setFicheId] = React.useState<string | null>(() => params.get("fiche"));
  const [ficheCompteId, setFicheCompteId] = React.useState<string | null>(null);

  // « Créer le premier compte » d'une fiche sans compte : même choix de
  // l'application, à refaire (rien de coché) à chaque fiche ouverte.
  const choixAppsPremier = useChoixApplicationsCreation(
    peutChoisirApps && ficheId !== null,
    (posters.data ?? []).find((p) => p.id === ficheId)?.langues[0] ?? "fr",
  );
  const reinitialiserChoixPremier = choixAppsPremier.reinitialiser;
  React.useEffect(() => {
    reinitialiserChoixPremier();
  }, [ficheId, reinitialiserChoixPremier]);

  const creerCompteVide = useMutation({
    mutationFn: (p: PosterProfil) =>
      assurerComptePoster({
        userId: p.id,
        langue: p.langues[0] ?? "fr",
        ...choixAppsPremier.options,
      }),
    onSuccess: () => {
      reinitialiserChoixPremier();
      void queryClient.invalidateQueries({ queryKey: ["comptes"] });
      void queryClient.invalidateQueries({ queryKey: ["posters"] });
      void queryClient.invalidateQueries({ queryKey: ["reglages"] });
      void queryClient.invalidateQueries({ queryKey: ["compte-labels-all"] });
    },
  });

  const [ajout, setAjout] = React.useState<"ferme" | "poster" | "recruteur">("ferme");

  // Un seul champ « Full name » : premier mot = prénom, le reste = nom.
  const [nomComplet, setNomComplet] = React.useState("");
  const [contact, setContact] = React.useState<ValeursContactPoster>(CONTACT_POSTER_VIDE);
  const [langue, setLangue] = React.useState("");
  React.useEffect(() => {
    const liste = langues.data ?? [];
    if (!liste.length) return;
    setLangue((actuel) => langueInitiale(liste, actuel));
  }, [langues.data]);
  const [premierCompte, setPremierCompte] = React.useState<PremierCompte>("perso");
  const [paysCompte, setPaysCompte] = React.useState("");
  // Un pays choisi pour l'anglais n'a plus de sens une fois passé au suédois.
  React.useEffect(() => {
    setPaysCompte("");
  }, [langue]);
  const [handleTiktok, setHandleTiktok] = React.useState("");
  // Compte UGC vidéo (pod 3) : login seul côté manage-users, puis le compte
  // vidéos uniquement créé ici — ni label ni persona de la file.
  const [ugcVideo, setUgcVideo] = React.useState(false);
  const [handleInstagram, setHandleInstagram] = React.useState("");
  const [password, setPassword] = React.useState(MOT_DE_PASSE_INITIAL);
  // Application du premier compte : seulement quand manage-users crée un
  // compte slideshow (ni « aucun compte », ni UGC vidéo — celui-là n'a pas de
  // label), formulaire ouvert. Inactif ou Sophia : options vides, corps inchangé.
  const choixAppsPoster = useChoixApplicationsCreation(
    peutChoisirApps && ajout === "poster" && !ugcVideo && premierCompte === "perso",
    langue,
  );
  const [cree, setCree] = React.useState<{
    email: string;
    prenom: string;
    password: string;
    type: PremierCompte | "ugc_video";
  } | null>(null);

  const rafraichir = () => queryClient.invalidateQueries({ queryKey: ["posters"] });

  const creer = useMutation({
    mutationFn: async () => {
      const { prenom, nom } = separerNomComplet(nomComplet);
      if (ugcVideo) {
        const r = await creerPoster({ prenom, nom, password, type_compte: "aucun", contact });
        await creerCompteUgcVideo({
          posterId: r.userId,
          langue,
          ...(paysAEnvoyer(langue, paysCompte)
            ? { pays: paysAEnvoyer(langue, paysCompte)! }
            : {}),
          personaNom: prenom,
          handleTiktok,
          handleInstagram,
        });
        return r;
      }
      return creerPoster({
        prenom,
        nom,
        password,
        contact,
        langue: premierCompte === "aucun" ? undefined : langue || undefined,
        type_compte: premierCompte,
        // Prompt 15, point 7 : toujours 2 posts par jour, plus de choix.
        posts_par_jour: premierCompte === "perso" ? 2 : undefined,
        handle_tiktok: premierCompte === "perso" ? handleTiktok : undefined,
        ...(paysAEnvoyer(langue, paysCompte)
          ? { pays: paysAEnvoyer(langue, paysCompte)! }
          : {}),
        ...choixAppsPoster.options,
      });
    },
    onSuccess: (r) => {
      // 31/10 : la création renvoie le mot de passe unique de la recrue (12345678 est remplacé).
      setCree({ email: r.email, prenom: separerNomComplet(nomComplet).prenom, password: r.password ?? password, type: ugcVideo ? "ugc_video" : premierCompte });
      choixAppsPoster.reinitialiser();
      setNomComplet("");
      setContact(CONTACT_POSTER_VIDE);
      setHandleTiktok("");
      setHandleInstagram("");
      setPaysCompte("");
      setPassword(MOT_DE_PASSE_INITIAL);
      rafraichir();
      void queryClient.invalidateQueries({ queryKey: ["comptes"] });
      void queryClient.invalidateQueries({ queryKey: ["reglages"] });
      void queryClient.invalidateQueries({ queryKey: ["compte-labels-all"] });
    },
  });

  const [recPrenom, setRecPrenom] = React.useState("");
  const [recNom, setRecNom] = React.useState("");
  const [recLangues, setRecLangues] = React.useState<string[]>([]);
  const [recZone, setRecZone] = React.useState("");
  const [recCree, setRecCree] = React.useState<{
    email: string;
    erreurZone: string | null;
  } | null>(null);
  const basculerRecLangue = (l: string) =>
    setRecLangues((prev) => (prev.includes(l) ? prev.filter((x) => x !== l) : [...prev, l]));
  const creerRec = useMutation({
    mutationFn: async () => {
      const r = await creerRecruteur({
        prenom: recPrenom,
        nom: recNom,
        langues: recLangues,
      });
      // Le login existe déjà : un échec de la zone ne doit pas faire croire
      // que la création a échoué (et pousser à recréer un doublon).
      const zone = normaliserZone(recZone);
      if (!zone) return { ...r, erreurZone: null };
      try {
        await majZoneRecruteur(r.userId, zone);
        return { ...r, erreurZone: null };
      } catch (e) {
        return { ...r, erreurZone: messageErreur(e) };
      }
    },
    onSuccess: (r) => {
      setRecCree({ email: r.email, erreurZone: r.erreurZone });
      setRecPrenom("");
      setRecNom("");
      setRecLangues([]);
      setRecZone("");
      rafraichir();
    },
  });

  const [promoId, setPromoId] = React.useState<string | null>(null);
  const [promoLangues, setPromoLangues] = React.useState<string[]>([]);
  const basculerPromoLangue = (l: string) =>
    setPromoLangues((prev) => (prev.includes(l) ? prev.filter((x) => x !== l) : [...prev, l]));
  const changerRole = useMutation({
    mutationFn: (input: {
      id: string;
      role: "poster" | "hiring_manager" | "directing_manager";
      nationalite?: string;
      langues?: string[];
    }) => definirRole(input.id, input.role, input.nationalite, input.langues),
    onSuccess: () => {
      setPromoId(null);
      setPromoLangues([]);
      setFicheId(null);
      rafraichir();
    },
  });
  const basculer = useMutation({
    mutationFn: (input: { id: string; actif: boolean }) =>
      activerPoster(input.id, input.actif),
    onSuccess: rafraichir,
  });
  const warmupStart = useMutation({
    mutationFn: (compteId: string) => demarrerWarmup(compteId),
    onSuccess: () => {
      rafraichir();
      queryClient.invalidateQueries({ queryKey: ["comptes"] });
    },
  });
  const warmupSkip = useMutation({
    mutationFn: (compteId: string) => skipWarmup(compteId),
    onSuccess: () => {
      rafraichir();
      queryClient.invalidateQueries({ queryKey: ["comptes"] });
      queryClient.invalidateQueries({ queryKey: ["suivi-minuit"] });
    },
  });
  const retirer = useMutation({
    mutationFn: supprimerPoster,
    onSuccess: () => {
      setFicheId(null);
      rafraichir();
    },
  });
  const renommer = useMutation({
    mutationFn: (input: { id: string; nomComplet: string }) => renommerPoster(input.id, input.nomComplet),
    onSuccess: rafraichir,
  });
  const enregistrerContact = useMutation({
    mutationFn: (input: { id: string; valeurs: ValeursContactPoster }) =>
      majContactPoster(input.id, input.valeurs),
    onSuccess: rafraichir,
  });

  const ouvrirFiche = (id: string, compteId?: string) => {
    setFicheId(id);
    setFicheCompteId(compteId ?? comptesParPoster.get(id)?.[0]?.id ?? null);
    setPromoId(null);
    setPromoLangues([]);
  };

  const formulairePoster = (
    <Card className="border-primary/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="size-4" />
          {t("posters.title")}
        </CardTitle>
        <CardDescription>{t("posters.creerPosterDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            // Application du compte non choisie : le bloc le dit, rien ne part.
            if (!choixAppsPoster.verifier()) return;
            // Contrat Upwork obligatoire ; email perso facultatif (29 oct.).
            if (!contactCreationComplet(contact)) return;
            setCree(null);
            creer.mutate();
          }}
          className="grid gap-4 sm:grid-cols-2"
        >
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="nom-complet">{t("posters.nomComplet")}</Label>
            <Input
              id="nom-complet"
              required
              value={nomComplet}
              placeholder={t("posters.nomCompletExemple")}
              onChange={(e) => setNomComplet(e.target.value)}
            />
          </div>
          <ChampsContactPoster valeurs={contact} onChange={setContact} idPrefixe="creation" obligatoires />
          <label className="flex items-start gap-2 text-sm sm:col-span-2">
            <input
              type="checkbox"
              className="mt-0.5 size-4"
              checked={ugcVideo}
              onChange={(e) => {
                setUgcVideo(e.target.checked);
                if (e.target.checked) {
                  setPremierCompte("perso");
                  setLangue(langueInitiale(langues.data ?? [], langue));
                }
              }}
            />
            <span>
              <span className="font-medium">{t("posters.ugcVideo")}</span>
              <span className="block text-xs text-muted-foreground">{t("posters.ugcVideoAide")}</span>
            </span>
          </label>
          <ChampsPremierCompte
            allowAucun={!ugcVideo}
            typeCompte={ugcVideo ? "perso" : premierCompte}
            onType={(type) => {
              setPremierCompte(type);
              if (type !== "aucun") setLangue(langueInitiale(langues.data ?? [], langue));
            }}
            langues={langues.data ?? []}
            langue={langue}
            onLangue={setLangue}
            pays={paysCompte}
            onPays={setPaysCompte}
            handle={handleTiktok}
            onHandle={setHandleTiktok}
          />
          <ChoixApplicationsCreation etat={choixAppsPoster} idPrefixe="poster-apps" />
          {ugcVideo && (
            <div className="space-y-1">
              <Label htmlFor="premier-handle-instagram">{t("comptes.pseudoInstagram")}</Label>
              <Input
                id="premier-handle-instagram"
                value={handleInstagram}
                placeholder={t("comptes.pseudoPlaceholder")}
                onChange={(e) => setHandleInstagram(e.target.value)}
              />
            </div>
          )}
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="mdp">{t("posters.password")}</Label>
            <div className="flex gap-2">
              <Input
                id="mdp"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => setPassword(MOT_DE_PASSE_INITIAL)}
              >
                {t("posters.regenerate")}
              </Button>
            </div>
          </div>
          <div className="sm:col-span-2">
            <Button
              type="submit"
              disabled={
                creer.isPending ||
                ((ugcVideo || premierCompte !== "aucun") && !langue) ||
                ((ugcVideo || premierCompte !== "aucun") &&
                  paysRequis(langue) &&
                  !paysCompte) ||
                choixAppsPoster.bloque
              }
            >
              {creer.isPending ? t("common.saving") : t("posters.create")}
            </Button>
            {choixAppsPoster.signalerManquant && (
              <p className="mt-2 text-sm text-destructive">{t("choixCompteCreation.choisirAvant")}</p>
            )}
            {creer.isError && (
              <p className="mt-2 text-sm text-destructive">
                {(creer.error as Error).message === "NO_LABELS"
                  ? t("warmup.aucunLabel")
                  : (creer.error as Error).message === "NO_UGC_PERSONA"
                    ? t("warmup.plusDePersonaUgc")
                    : (creer.error as Error).message === "NO_UGC_LABEL"
                      ? t("warmup.labelUgcIntrouvable")
                      : (creer.error as Error).message === "NO_FREE_REFERENCE"
                        ? t("posters.creationRefusee")
                        : cleErreurChoixCompte(creer.error)
                          ? t(cleErreurChoixCompte(creer.error)!)
                          : (creer.error as Error).message}
              </p>
            )}
          </div>
        </form>

        {cree && (
          <div className="space-y-1 rounded-lg border border-success/40 bg-success/5 p-4">
            <p className="text-sm font-medium text-success">{t("posters.done")}</p>
            <p className="text-sm">
              <span className="text-muted-foreground">{t("posters.emailGenere")} : </span>
              <code className="rounded bg-muted px-1">{cree.email}</code>
            </p>
            <p className="text-sm">
              <span className="text-muted-foreground">{t("posters.password")} : </span>
              <code className="rounded bg-muted px-1">{cree.password}</code>
            </p>
            <p className="pt-1 text-xs text-muted-foreground">{t("posters.transmit")}</p>
            <p className="text-xs text-muted-foreground">
              {cree.type === "ugc_video"
                ? t("posters.creeUgcVideo")
                : cree.type === "cm"
                ? t("posters.creeCm")
                : cree.type === "aucun"
                  ? t("posters.creeAucun")
                  : t("warmup.apresCreation")}
            </p>
            {cree.type !== "ugc_video" && <MessageBienvenue prenom={cree.prenom} email={cree.email} password={cree.password} />}
          </div>
        )}
      </CardContent>
    </Card>
  );

  const formulaireRecruteur = (
    <Card className="border-primary/30">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <UserPlus className="size-4" />
          {t("posters.creerRecruteur")}
        </CardTitle>
        <CardDescription>{t("posters.creerRecruteurDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setRecCree(null);
            creerRec.mutate();
          }}
          className="grid gap-4 sm:grid-cols-3"
        >
          <div className="space-y-2">
            <Label htmlFor="recPrenom">{t("posters.prenom")}</Label>
            <Input
              id="recPrenom"
              required
              value={recPrenom}
              onChange={(e) => setRecPrenom(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="recNom">{t("posters.nom")}</Label>
            <Input id="recNom" value={recNom} onChange={(e) => setRecNom(e.target.value)} />
          </div>
          <div className="space-y-2 sm:col-span-3">
            <Label>{t("posters.languesRecruteur")}</Label>
            <div className="flex flex-wrap gap-1.5">
              {(langues.data ?? []).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => basculerRecLangue(l)}
                  className={
                    recLangues.includes(l)
                      ? "rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
                      : "rounded-full border px-2.5 py-1 text-xs hover:bg-muted"
                  }
                >
                  {nomLangue(l)}
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">{t("posters.languesRecruteurAide")}</p>
          </div>
          <div className="space-y-2 sm:col-span-3">
            <Label htmlFor="recZone">{t("posters.zone")}</Label>
            <Input
              id="recZone"
              list="recZone-zones"
              value={recZone}
              maxLength={ZONE_LONGUEUR_MAX}
              placeholder={t("posters.zonePlaceholder")}
              onChange={(e) => setRecZone(e.target.value)}
            />
            <datalist id="recZone-zones">
              {zonesExistantes.map((z) => (
                <option key={z} value={z} />
              ))}
            </datalist>
            <p className="text-xs text-muted-foreground">{t("posters.zoneAide")}</p>
          </div>
          <div className="sm:col-span-3">
            <Button
              type="submit"
              disabled={creerRec.isPending || !recPrenom.trim() || recLangues.length === 0}
            >
              {creerRec.isPending ? t("common.saving") : t("posters.creerRecruteur")}
            </Button>
            {creerRec.isError && (
              <p className="mt-2 text-sm text-destructive">
                {(creerRec.error as Error).message}
              </p>
            )}
            {recCree && (
              <p className="mt-2 text-sm text-success">
                {t("posters.done")} — <code className="rounded bg-muted px-1">{recCree.email}</code> ·{" "}
                <code className="rounded bg-muted px-1">12345678</code>
              </p>
            )}
            {recCree?.erreurZone && (
              <p className="mt-1 text-sm text-destructive">
                {t("posters.zoneCreationErreur", { msg: recCree.erreurZone })}
              </p>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );

  const ordrePhase: Record<PhaseCreateur, number> = {
    pas_cree: 0,
    warmup: 1,
    actif: 2,
  };

  const zonesLues: ZonesPaieLues = zonesPaie.data ?? { tarifs: new Map(), zoneDuPays: new Map() };
  /** Le pays de paie d'un posteur : son plus ancien compte perso (paie_pays_posteur, 0361). */
  const paysPaieDe = (posterId: string) => paysPaie(comptesParPoster.get(posterId) ?? []);
  const perfDe = (posterId: string): PerfPosteur | null => {
    const a = activite.data?.get(posterId);
    return a ? { vues28: a.vues28, mediane28: a.vuesMediane28, posts7: a.posts7 } : null;
  };

  const rechercheNormalisee = sansAccents(recherche.trim());
  const dansZonePaie = (p: PosterProfil) => !filtreZonePaie || zoneDuPays(paysPaieDe(p.id), zonesLues) === filtreZonePaie;
  /** Tous les filtres sauf la zone de paie (les puces de zone comptent avec). */
  const matchHorsZone = (p: PosterProfil) => {
    if (filtreTag && !(tagsProfils.data?.get(p.id) ?? []).includes(filtreTag)) return false;
    if (filtreEtapes.size > 0 && !filtreEtapes.has(etatCreateur(p).etape)) return false;
    if (filtreRuul && !zonesCohorteRuul?.has(p.id)) return false;
    if (filtreInactifs && !idsInactifs.has(p.id)) return false;
    if (filtreCohorte && (cohorteDe(p.id) ?? COHORTE_PAS_DEMARRE) !== filtreCohorte) return false;
    const liste = comptesParPoster.get(p.id) ?? [];
    if (filtreLangue && !liste.some((c) => c.langue === filtreLangue)) return false;
    if (filtrePays) {
      const correspond =
        filtrePays === CLE_SANS_PAYS
          ? liste.some((c) => !c.pays)
          : liste.some((c) => c.pays === filtrePays);
      if (!correspond) return false;
    }
    if (filtreLabel) {
      const duLabel = comptesLabelFiltre.data;
      if (duLabel) {
        if (!liste.some((c) => duLabel.has(c.id))) return false;
      } else {
        const labs = liste.flatMap((c) => labelsComptes.data?.get(c.id) ?? []);
        if (!labs.some((l) => l.id === filtreLabel)) return false;
      }
    }
    if (filtreApp && filtreApp !== "tous") {
      // Ce que ses comptes PROMEUVENT (leur badge), pas ce que leurs labels
      // permettraient : un label Sophia + Unswipe sur un compte à la
      // répartition par défaut ne publie que Sophia.
      const comptesApp = liste.map((c) => ({
        parts: c.parts_applications,
        labels: labelsComptes.data ? (labelsComptes.data.get(c.id) ?? []) : null,
      }));
      if (!posterPromeutApplication(comptesApp, liensLabels.data ?? [], filtreApp, slugParId)) return false;
    }
    if (rechercheNormalisee) {
      const champs = [
        nomAffiche(p),
        p.email,
        p.manager_nom,
        p.manager_id ? emailParId.get(p.manager_id) : null,
        ...liste.flatMap((c) => {
          // Les @ sont stockés sans « @ » : « @maya » doit trouver « maya ».
          const handle = (c.handle_tiktok ?? "").replace(/^@+/, "");
          return [handle, handle ? `@${handle}` : null, c.persona_nom];
        }),
        // « Plony » trouve les posteurs dont un compte porte ce label (14/11).
        ...liste.flatMap((c) => (labelsComptes.data?.get(c.id) ?? []).map((l) => l.nom)),
      ];
      if (!champs.some((v) => v && sansAccents(v).includes(rechercheNormalisee))) return false;
    }
    return true;
  };

  const trierCreateurs = (liste: PosterProfil[]) =>
    [...liste].sort((a, b) => {
      const parNom = () => nomAffiche(a).localeCompare(nomAffiche(b), "fr");
      if (tri === "nom") return parNom();
      if (tri === "vues_desc" || tri === "vues_asc") {
        // Sans mesure (pas encore publié, ou 0962 absente) : toujours en dernier.
        const pa = perfDe(a.id);
        const pb = perfDe(b.id);
        if (!pa !== !pb) return pa ? -1 : 1;
        return (tri === "vues_desc" ? comparerPerf(pa, pb) : comparerPerf(pb, pa)) || parNom();
      }
      if (tri === "cohorte_recente" || tri === "cohorte_ancienne") {
        return comparerCohortes(cohorteDe(a.id), cohorteDe(b.id), tri === "cohorte_recente") || parNom();
      }
      const pa = phaseCreateur({
        compteId: a.compte_id,
        warmup_started_at: a.warmup_started_at,
        warmup_ends_at: a.warmup_ends_at,
      });
      const pb = phaseCreateur({
        compteId: b.compte_id,
        warmup_started_at: b.warmup_started_at,
        warmup_ends_at: b.warmup_ends_at,
      });
      const d = ordrePhase[pa] - ordrePhase[pb];
      if (d !== 0) return d;
      return nomAffiche(a).localeCompare(nomAffiche(b), "fr");
    });

  // Langue, label, application, recherche : la liste se réduit aux créateurs
  // retenus (les recruteurs sans créateur retenu sont masqués, sauf un
  // recruteur trouvé par son nom). La phase, comme avant les zones, ne filtre
  // que les créateurs : tous les recruteurs restent visibles et cliquables. Le
  // filtre de zone, lui, choisit des zones entières.
  const filtreListe =
    Boolean(filtreLangue) ||
    Boolean(filtrePays) ||
    Boolean(filtreLabel) ||
    (Boolean(filtreApp) && filtreApp !== "tous") ||
    filtreRuul ||
    filtreInactifs ||
    Boolean(filtreCohorte) ||
    Boolean(filtreZonePaie) ||
    Boolean(filtreTag) ||
    Boolean(rechercheNormalisee);
  const recruteurCherche = (r: PosterProfil) =>
    Boolean(rechercheNormalisee) &&
    [nomAffiche(r), r.email].some((v) => v && sansAccents(v).includes(rechercheNormalisee));

  // 1/12 (Max) : les compteurs des filtres (pays, cohorte, RUUL) comptent les posteurs que la liste montre :
  // actifs, hors Archive. Avant, « Mon 30 Nov (702) » comptait aussi 473 posteurs désactivés.
  const posteursEnPlace = repartirArchive(
    (posters.data ?? []).filter((p) => p.role === "poster"),
    comptes.data,
    fantomes,
  ).actifs;
  const nbParPays = new Map<string, number>();
  let nbSansPays = 0;
  for (const p of posteursEnPlace) {
    const siens = comptesParPoster.get(p.id) ?? [];
    for (const code of new Set(siens.map((c) => c.pays).filter((x): x is string => Boolean(x)))) {
      nbParPays.set(code, (nbParPays.get(code) ?? 0) + 1);
    }
    if (siens.some((c) => !c.pays)) nbSansPays += 1;
  }
  const nbRuulEnPlace = zonesCohorteRuul ? posteursEnPlace.filter((p) => zonesCohorteRuul.has(p.id)).length : 0;
  // Zones de paie proposées : A, B, C, US (et toute autre zone en base), puis « Sans zone ».
  const zonesOptions = [
    ...[...zonesLues.tarifs.keys()].sort((a, b) => {
      const ra = ORDRE_ZONES.indexOf(a);
      const rb = ORDRE_ZONES.indexOf(b);
      return (ra < 0 ? 99 : ra) - (rb < 0 ? 99 : rb) || a.localeCompare(b);
    }),
    SANS_ZONE,
  ];
  const libelleZonePaie = (z: string) =>
    z === SANS_ZONE
      ? t("posters.sansZone")
      : zonesLues.tarifs.has(z)
        ? t("posters.zonesPaie.zoneTarif", { zone: z, tarif: zonesLues.tarifs.get(z) })
        : t("posters.zonesPaie.zone", { zone: z });
  // Le filtre de tags n'apparaît que si un posteur au moins en a un.
  const tagsOptions = tagsPresents(tagsProfils.data ?? new Map<string, string[]>(), posteursEnPlace.map((p) => p.id));

  const barreFiltres = (
    <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2 lg:grid-cols-6">
      <div className="space-y-1 sm:col-span-2 lg:col-span-6">
        <Label htmlFor="recherchePosters">{t("posters.recherche")}</Label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="recherchePosters"
            type="search"
            className="pl-8"
            value={recherche}
            placeholder={t("posters.recherchePlaceholder")}
            onChange={(e) => setRecherche(e.target.value)}
          />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="filtreZonePaie">{t("posters.zonesPaie.filtre")}</Label>
        <select
          id="filtreZonePaie"
          className={selectClass}
          value={filtreZonePaie}
          onChange={(e) => majParam("zone", e.target.value)}
        >
          <option value="">{t("posters.toutesZones")}</option>
          {zonesOptions.map((z) => (
            <option key={z} value={z}>
              {libelleZonePaie(z)}
            </option>
          ))}
        </select>
      </div>
      {tagsOptions.length > 0 && (
        <div className="space-y-1">
          <Label htmlFor="filtreTag">{t("posters.zonesPaie.filtreTag")}</Label>
          <select id="filtreTag" className={selectClass} value={filtreTag} onChange={(e) => setFiltreTag(e.target.value)}>
            <option value="">{t("posters.filtreTous")}</option>
            {tagsOptions.map((tag) => (
              <option key={tag} value={tag}>
                {tag}
              </option>
            ))}
          </select>
        </div>
      )}
      <div className="space-y-1.5 sm:col-span-2 lg:col-span-6">
        <span className="flex flex-wrap items-baseline gap-2">
          <Label>{t("etapes.filtre")}</Label>
          <span className="text-[11px] text-muted-foreground">{t("etapes.filtreMultiAide")}</span>
        </span>
        <div role="group" aria-label={t("etapes.filtre")} className="flex flex-wrap gap-1.5">
          {ETAPES.map((e) => {
            const coche = filtreEtapes.has(e);
            return (
              <label
                key={e}
                className={cn(
                  "flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors",
                  coche ? "border-primary bg-primary/10 font-medium text-foreground" : "text-muted-foreground hover:bg-muted",
                )}
              >
                <input
                  type="checkbox"
                  className="size-3.5 accent-[var(--color-primary)]"
                  checked={coche}
                  onChange={() =>
                    setFiltreEtapes((avant) => {
                      const apres = new Set(avant);
                      if (apres.has(e)) apres.delete(e);
                      else apres.add(e);
                      return apres;
                    })
                  }
                />
                {t(`etapes.${e}`)}
              </label>
            );
          })}
          {/* 1/12 (Max) : « ceux qui ont créé leur compte » en un clic : toutes les étapes après « Account not created ». */}
          <button
            type="button"
            className="rounded-full border border-dashed px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted"
            onClick={() => setFiltreEtapes(new Set(ETAPES_COMPTE_CREE))}
          >
            {t("posters.filtreCompteCree")}
          </button>
          {filtreEtapes.size > 0 && (
            <button
              type="button"
              className="px-1.5 text-xs text-muted-foreground underline-offset-2 hover:underline"
              onClick={() => setFiltreEtapes(new Set())}
            >
              {t("posters.filtreTous")}
            </button>
          )}
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="filtreLangue">{t("posters.filtreLangue")}</Label>
        <select
          id="filtreLangue"
          className={selectClass}
          value={filtreLangue}
          onChange={(e) => setFiltreLangue(e.target.value)}
        >
          <option value="">{t("posters.filtreTous")}</option>
          {(langues.data ?? []).map((l) => (
            <option key={l} value={l}>
              {nomLangue(l)}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="filtrePays">{t("posters.filtrePays")}</Label>
        <select
          id="filtrePays"
          className={selectClass}
          value={filtrePays}
          onChange={(e) => setFiltrePays(e.target.value)}
        >
          <option value="">{t("posters.filtreTous")}</option>
          {paysOptions.map((p) => (
            <option key={p.code} value={p.code}>
              {drapeauPays(p.code)} {p.nom}
              {(nbParPays.get(p.code) ?? 0) > 0 ? ` (${nbParPays.get(p.code)})` : ""}
            </option>
          ))}
          {(comptesSansPays > 0 || nbSansPays > 0) && (
            <option value={CLE_SANS_PAYS}>
              {t("posters.paysARenseigner")} ({nbSansPays})
            </option>
          )}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="filtreLabel">{t("posters.filtreLabel")}</Label>
        <select
          id="filtreLabel"
          className={selectClass}
          value={filtreLabel}
          onChange={(e) => setFiltreLabel(e.target.value)}
        >
          <option value="">{t("posters.filtreTous")}</option>
          {(labels.data ?? []).map((l) => (
            <option key={l.id} value={l.id}>
              {l.nom}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="filtreApp">{t("multiAppPosts.filtreApp")}</Label>
        <SelectApplication
          id="filtreApp"
          applications={applications.data ?? []}
          value={filtreApp}
          onChange={setFiltreApp}
          allowTous
        />
      </div>
      <div className="space-y-1 lg:col-span-2">
        <Label htmlFor="filtreCohorte">{t("posters.filtreCohorte")}</Label>
        <select
          id="filtreCohorte"
          className={selectClass}
          value={filtreCohorte}
          onChange={(e) => majParam("cohorte", e.target.value)}
        >
          <option value="">{t("posters.cohorteToutes")}</option>
          {optionsCohortes(posteursEnPlace.map((p) => cohorteDe(p.id))).map(
            (o) => (
              <option key={o.cle} value={o.cle}>
                {o.cle === COHORTE_PAS_DEMARRE
                  ? t("posters.cohortePasDemarre", { n: o.n })
                  : semaineDansCohorte(o.cle, aujourdhui) < 1
                  ? t("posters.cohorteAVenir", { date: dateCourte(o.cle), n: o.n })
                  : t("posters.cohorteOption", { date: dateCourte(o.cle), semaine: semaineIso(o.cle), n: o.n })}
              </option>
            ),
          )}
        </select>
      </div>
      <div className="space-y-1">
        <Label htmlFor="triPosters">{t("posters.tri")}</Label>
        <select
          id="triPosters"
          className={selectClass}
          value={tri}
          onChange={(e) => majParam("tri", e.target.value === "vues_desc" ? "" : e.target.value)}
        >
          {TRIS_POSTERS.map((x) => (
            <option key={x} value={x}>
              {t(`posters.tris.${x}`)}
            </option>
          ))}
        </select>
      </div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2 lg:col-span-6">
        <input
          type="checkbox"
          className="size-4 accent-[var(--color-primary)]"
          checked={filtreRuul}
          onChange={(e) => setFiltreRuul(e.target.checked)}
        />
        {t("posters.filtreRuul", { n: nbRuulEnPlace })}
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2 lg:col-span-6">
        <input
          type="checkbox"
          className="size-4 accent-[var(--color-primary)]"
          checked={filtreInactifs}
          onChange={(e) => setFiltreInactifs(e.target.checked)}
        />
        {t("posters.filtreInactifs")}
        {filtreInactifs && inactifs.data && <span className="text-muted-foreground">· {inactifs.data.length}</span>}
      </label>
      <label className="flex items-center gap-2 text-sm sm:col-span-2 lg:col-span-6">
        <input
          type="checkbox"
          className="size-4 accent-[var(--color-primary)]"
          checked={seulementPostes}
          onChange={(e) => setSeulementPostes(e.target.checked)}
        />
        {t("posters.seulementPostes")}
      </label>
    </div>
  );

  const tous = posters.data ?? [];
  const admins = tous.filter((p) => p.role === "admin");
  const tousCreateurs = tous.filter((p) => p.role === "poster");
  // L'Archive (0366) : posteurs désactivés ou sans compte actif, et comptes
  // dormants. Hors des listes, compteurs, carte et équipes ; en bas de page,
  // par HM, fermée par défaut.
  const { actifs: createursEnPlace, archive } = repartirArchive(tousCreateurs, comptes.data, fantomes);
  // Prompt 25 v4 : sans la liste (pas encore lue, ou vide), personne n'est caché.
  const createursActifs =
    seulementPostes && ayantPoste.data?.size ? createursEnPlace.filter((p) => ayantPoste.data.has(p.id)) : createursEnPlace;
  const idsCreateursActifs = new Set(createursActifs.map((p) => p.id));
  const tousHorsArchive = tous.filter((p) => p.role !== "poster" || idsCreateursActifs.has(p.id));
  // Filtrer sur Dormant ou Stopped va chercher dans l'Archive.
  const avecArchive = filtreEtapes.has("dormant") || filtreEtapes.has("stopped");
  const archiveParHm = new Map<string, LigneArchive[]>();
  for (const e of archive) {
    const cle = e.posteur.manager_id ?? "";
    archiveParHm.set(cle, [
      ...(archiveParHm.get(cle) ?? []),
      {
        posteurId: e.posteur.id,
        nom: nomAffiche(e.posteur),
        desactive: !e.posteur.is_active,
        comptes: e.comptes.map((c) => ({
          id: c.id,
          handle: c.handle_tiktok,
          pays: c.pays,
          actif: compteActif(c),
        })),
      },
    ]);
  }
  const blocsArchive = [...archiveParHm.entries()]
    .map(([hmId, lignes]) => {
      const hm = tous.find((p) => p.id === hmId);
      return { hmId, titre: hm ? nomAffiche(hm) : t("posters.sansRecruteur"), lignes };
    })
    .sort((a, b) => a.titre.localeCompare(b.titre, "fr"));
  // 05/12 (Max) : zone de paie → pays → créateurs, du meilleur au pire par défaut. Plus de bloc par HM : le HM
  // reste sur la fiche, la recherche le trouve toujours (son nom, son email).
  const baseListe = avecArchive ? tousCreateurs : createursActifs;
  const candidatsHorsZone = baseListe.filter(matchHorsZone);
  const groupesPaie = regrouperParZonePaie(
    candidatsHorsZone.filter(dansZonePaie),
    (p) => paysPaieDe(p.id),
    zonesLues,
    trierCreateurs,
  );
  // Équipe d'un DM (ses créateurs + ceux de ses HM), filtres ignorés : le résumé de sa fiche.
  const equipeDm = new Map<string, EquipeDm>(equipesParDm(tousHorsArchive).map((e) => [e.dm.id, e]));

  /** Part des créateurs du recruteur en BIEN ou STAR (null s'il n'en a aucun). */
  const partBienRecruteur = (recId: string): number | null => {
    const cases = createursActifs
      .filter((c) => c.manager_id === recId && c.classement != null)
      .map((c) => c.classement as Classement);
    if (cases.length === 0) return null;
    const bien = cases.filter((c) => c === "bien" || c === "star").length;
    return bien / cases.length;
  };

  const languesRecruteur = (poster: PosterProfil) =>
    poster.langues?.length > 0 ? poster.langues : poster.nationalite ? [poster.nationalite] : [];

  /** Pays des comptes de ses créateurs directs ; les langues seulement s'il n'en a aucun. */
  const drapeauxRecruteur = (poster: PosterProfil) => {
    const pays = createursActifs
      .filter((c) => c.manager_id === poster.id)
      .flatMap((c) => (comptesParPoster.get(c.id) ?? []).filter(compteActif).map((x) => x.pays ?? ""));
    return pays.some((c) => estCodePays(c))
      ? <DrapeauxPays codes={pays} />
      : <DrapeauxLangues codes={languesRecruteur(poster)} />;
  };

  const carteRecruteur = (poster: PosterProfil) => {
    return (
      <article
        key={poster.id}
        role="button"
        tabIndex={0}
        onClick={() => ouvrirFiche(poster.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            ouvrirFiche(poster.id);
          }
        }}
        className="flex h-full cursor-pointer flex-col gap-3 rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-muted/30"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="text-sm font-semibold tracking-tight">{nomAffiche(poster)}</span> <BadgePosteur posterId={poster.id} />
            {badgeManager(poster.role) && (
              <Badge variant="outline">{badgeManager(poster.role)}</Badge>
            )}
            {!poster.is_active && <Badge variant="secondary">{t("posters.disabled")}</Badge>}
          </div>
          {drapeauxRecruteur(poster)}
        </div>
        <LangueRecruteurDropdown recruteur={poster} />
      </article>
    );
  };

  const carteCreateur = (poster: PosterProfil, rang?: number) => {
    const perf = perfDe(poster.id);
    // Les comptes dormants sont dans l'Archive, pas sur la carte (sauf un
    // posteur de l'Archive, montré par le filtre Dormant / Stopped).
    const siens = comptesParPoster.get(poster.id) ?? [];
    const liste = idsCreateursActifs.has(poster.id) ? siens.filter((c) => compteEnPlace(c, fantomes)) : siens;
    const cohorte = cohorteDe(poster.id);
    const semaine = cohorte ? semaineDansCohorte(cohorte, aujourdhui) : null;
    return (
      <article
        key={poster.id}
        role="button"
        tabIndex={0}
        onClick={() => ouvrirFiche(poster.id)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            ouvrirFiche(poster.id);
          }
        }}
        className="flex h-full cursor-pointer flex-col gap-3 rounded-lg border bg-card p-4 text-left transition-colors hover:border-primary/40 hover:bg-muted/30"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {rang !== undefined && (
                <span className="text-xs font-semibold tabular-nums text-muted-foreground" title={t("posters.zonesPaie.rang")}>
                  #{rang}
                </span>
              )}
              <span className="text-sm font-semibold tracking-tight">{nomAffiche(poster)}</span> <BadgePosteur posterId={poster.id} />
              {!poster.is_active && <Badge variant="secondary">{t("posters.disabled")}</Badge>}
              {cohorte && semaine !== null && (
                <Badge variant="outline">
                  {semaine < 1
                    ? t("posters.badgeCohorteAVenir", { date: dateCourte(cohorte) })
                    : t("posters.badgeCohorte", { date: dateCourte(cohorte), n: semaine })}
                </Badge>
              )}
            </div>
            <p className="truncate text-[11px] text-muted-foreground">{poster.email}</p>
            {perf && (
              <p className="text-[11px] tabular-nums text-muted-foreground" data-testid="perf-posteur">
                {t("posters.zonesPaie.perf", {
                  vues: vuesCourtes(perf.vues28),
                  mediane: vuesCourtes(perf.mediane28),
                  posts: perf.posts7,
                })}
              </p>
            )}
            {(tagsProfils.data?.get(poster.id) ?? []).length > 0 && (
              <div className="mt-1 flex flex-wrap gap-1">
                {tagsProfils.data!.get(poster.id)!.map((tag) => (
                  <Badge key={tag} variant="outline" className="text-[10px]">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
          <span className="shrink-0 text-[11px] text-muted-foreground">
            {t("posters.nbComptes", { n: liste.length })}
          </span>
        </div>
        {liste.length === 0 ? (
          <p className="rounded-md border border-dashed px-2.5 py-2 text-xs text-muted-foreground">
            {t("posters.aucunCompte")}
          </p>
        ) : (
          <ul className="space-y-1.5">
            {liste.map((c) => (
              <li
                key={c.id}
                className={cn("rounded-md border bg-muted/30 px-2.5 py-2", fantomes.has(c.id) && CLASSE_FANTOME)}
                data-fantome={fantomes.has(c.id) || undefined}
                onClick={(e) => {
                  e.stopPropagation();
                  ouvrirFiche(poster.id, c.id);
                }}
              >
                <EnteteCompte
                  compact
                  compte={c}
                  applications={applicationsCompte(c)}
                  labels={labelsComptes.data?.get(c.id) ?? []}
                  extra={
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      {estCompteCm(c) ? (
                        !c.is_active && <BadgeDormant />
                      ) : (
                        <>
                          <EtapeBadge etat={etatCompte(c)} />
                          <QualiteBadge qualite={qualiteAffichee(etatCompte(c), etapes.data?.get(c.id)?.qualite)} />
                        </>
                      )}
                      {!(c.classement === "inactif" && etatCompte(c).etape === "inactive") && (
                        <BadgeClassement classement={c.classement} size="sm" />
                      )}
                      {liste.length > 1 && lundiParCompte.get(c.id) && (
                        <span>{t("posters.departCompte", { date: dateCourte(lundiParCompte.get(c.id)!) })}</span>
                      )}
                    </div>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </article>
    );
  };

  const grille = (membres: PosterProfil[], type: "recruteur" | "createur", avecRang = false) =>
    membres.length === 0 ? (
      <p className="text-xs text-muted-foreground">{t("posters.aucunCreateur")}</p>
    ) : (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {membres.map((p, i) =>
          type === "recruteur"
            ? carteRecruteur(p)
            : carteCreateur(p, avecRang && (tri === "vues_desc" || tri === "vues_asc") ? i + 1 : undefined),
        )}
      </div>
    );

  const section = (
    titre: string,
    count: number,
    membres: PosterProfil[],
    type: "recruteur" | "createur",
    opts?: { badge?: string; sousTitre?: string; cle?: string },
  ) => (
    <section key={opts?.cle ?? titre} className="space-y-3">
      <div className="flex flex-wrap items-baseline gap-2 border-b pb-1.5">
        <h2 className="text-sm font-semibold">{titre}</h2>
        <span className="text-xs tabular-nums text-muted-foreground">{count}</span>
        {opts?.badge && <Badge variant="outline">{opts.badge}</Badge>}
        {opts?.sousTitre && (
          <span className="w-full text-[11px] text-muted-foreground sm:ml-auto sm:w-auto">
            {opts.sousTitre}
          </span>
        )}
      </div>
      {grille(membres, type)}
    </section>
  );

  const resumeTexte = (r: ResumeGroupe) =>
    activite.data
      ? t("posters.zonesPaie.resume", {
          n: r.n,
          actifs: r.actifs,
          vues: vuesCourtes(r.vues28),
          mediane: vuesCourtes(r.medianeVues28),
        })
      : t("posters.zonesPaie.resumeSansVues", { n: r.n });

  const nomPaysGroupe = (code: string) =>
    code === SANS_PAYS
      ? t("posters.zonesPaie.sansPays")
      : estCodePays(code)
        ? `${drapeauPays(code)} ${nomPaysIso(code)}`
        : code;

  /** Un pays d'une zone : son résumé, puis ses créateurs (du meilleur au pire par défaut), repliable. */
  const blocPays = (zone: string, gp: GroupePays<PosterProfil>) => (
    <details key={`${zone}|${gp.pays}`} open className="group/pays rounded-lg border bg-background/60" data-pays={gp.pays}>
      <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-3 py-2 select-none [&::-webkit-details-marker]:hidden">
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open/pays:rotate-90"
          aria-hidden
        />
        <h3 className="text-sm font-semibold">{nomPaysGroupe(gp.pays)}</h3>
        <span className="text-xs tabular-nums text-muted-foreground">
          {resumeTexte(resumer(gp.membres, (p) => perfDe(p.id)))}
        </span>
        {gp.pays !== SANS_PAYS && filtrePays !== gp.pays && (
          <button
            type="button"
            className="ml-auto text-[11px] text-primary underline-offset-2 hover:underline"
            onClick={(e) => {
              e.preventDefault();
              setFiltrePays(gp.pays);
            }}
          >
            {t("posters.zonesPaie.seulementPays")}
          </button>
        )}
      </summary>
      <div className="border-t p-3">{grille(gp.membres, "createur", true)}</div>
    </details>
  );

  /** Une zone de paie : son résumé, puis ses pays. */
  const sectionZonePaie = (g: GroupeZonePaie<PosterProfil>) => (
    <Replie
      key={g.zone}
      ouvert
      className="bg-card/40"
      testId={`zone-paie-${g.zone}`}
      titre={
        <span className="flex flex-wrap items-baseline gap-2">
          <h2 className="text-base font-semibold">{libelleZonePaie(g.zone)}</h2>
          <span className="text-xs font-normal tabular-nums text-muted-foreground">
            {resumeTexte(resumer(g.membres, (p) => perfDe(p.id)))}
          </span>
        </span>
      }
      aide={g.zone === SANS_ZONE ? t("posters.zonesPaie.sansZoneAide") : undefined}
    >
      {g.pays.map((gp) => blocPays(g.zone, gp))}
    </Replie>
  );

  const liste = (() => {
    if (posters.isPending) {
      return <p className="text-sm text-muted-foreground">{t("common.loading")}</p>;
    }
    if (tous.length === 0) return <EmptyState title={t("posters.empty")} />;

    // Puces : toutes les zones de paie, comptées avec les autres filtres (pas celui de zone).
    const nParZone = new Map<string, number>();
    for (const p of candidatsHorsZone) {
      const z = zoneDuPays(paysPaieDe(p.id), zonesLues);
      nParZone.set(z, (nParZone.get(z) ?? 0) + 1);
    }
    const puces = zonesOptions
      .filter((z) => z !== SANS_ZONE || (nParZone.get(SANS_ZONE) ?? 0) > 0 || filtreZonePaie === SANS_ZONE)
      .map((z) => ({ cle: z, libelle: libelleZonePaie(z), n: nParZone.get(z) ?? 0 }));

    // Recruteurs (HM, DM, Head of Ops) : plus des titres de groupe, mais leur fiche reste à un clic. Une recherche
    // les montre (par nom ou email) ; un autre filtre, qui ne porte que sur les créateurs, les replie.
    const recruteurs = tous
      .filter((p) => estRoleManager(p.role))
      .filter((r) => (rechercheNormalisee ? recruteurCherche(r) : !filtreListe))
      .sort((a, b) => Number(b.is_active) - Number(a.is_active) || nomAffiche(a).localeCompare(nomAffiche(b), "fr"));
    const adminsVisibles = filtreEtapes.size === 0 && !filtreListe && admins.length > 0;
    const rien = groupesPaie.length === 0 && recruteurs.length === 0;

    return (
      <div className="space-y-6">
        <div role="group" aria-label={t("posters.zonesPaie.filtre")} className="flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-pressed={!filtreZonePaie}
            onClick={() => majParam("zone", "")}
            className={
              !filtreZonePaie
                ? "rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
                : "rounded-full border px-2.5 py-1 text-xs hover:bg-muted"
            }
          >
            {t("posters.toutesZones")} <span className="ml-1 tabular-nums opacity-70">{candidatsHorsZone.length}</span>
          </button>
          {puces.map((puce) => {
            const actif = filtreZonePaie === puce.cle;
            return (
              <button
                key={puce.cle}
                type="button"
                aria-pressed={actif}
                onClick={() => majParam("zone", actif ? "" : puce.cle)}
                className={
                  actif
                    ? "rounded-full bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
                    : "rounded-full border px-2.5 py-1 text-xs hover:bg-muted"
                }
              >
                {puce.libelle} <span className="ml-1 tabular-nums opacity-70">{puce.n}</span>
              </button>
            );
          })}
          {filtrePays && (
            <button
              type="button"
              className="rounded-full border border-dashed px-2.5 py-1 text-xs hover:bg-muted"
              onClick={() => setFiltrePays("")}
            >
              {filtrePays === CLE_SANS_PAYS ? t("posters.paysARenseigner") : nomPaysGroupe(filtrePays)} ✕
            </button>
          )}
        </div>
        {zonesPaie.error && (
          <p className="text-xs text-destructive">
            {t("posters.zonesPaie.erreur", { msg: messageErreur(zonesPaie.error) })}
          </p>
        )}
        {activite.error && <p className="text-xs text-muted-foreground">{t("posters.zonesPaie.sansActivite")}</p>}
        {rien && <EmptyState title={t("posters.aucunResultat")} />}
        {groupesPaie.map(sectionZonePaie)}
        {recruteurs.length > 0 && (
          <Replie
            ouvert={Boolean(rechercheNormalisee)}
            titre={t("posters.zonesPaie.recruteurs", { n: recruteurs.length })}
            testId="recruteurs"
          >
            {grille(recruteurs, "recruteur")}
          </Replie>
        )}
        {adminsVisibles && section(t("nav.admin"), admins.length, admins, "createur")}
        {blocsArchive.length > 0 && (
          <section className="space-y-2">
            <div className="flex flex-wrap items-baseline gap-2 border-b pb-1.5">
              <h2 className="text-sm font-semibold">{t("archive.titre")}</h2>
              <span className="text-xs tabular-nums text-muted-foreground">
                {t("archive.resume", {
                  posteurs: archive.length,
                  comptes: archive.reduce((n, e) => n + e.comptes.length, 0),
                })}
              </span>
            </div>
            {blocsArchive.map((b) => (
              <SectionArchive
                key={b.hmId || "sans-hm"}
                titre={b.titre}
                lignes={b.lignes}
                onOuvrir={(id) => ouvrirFiche(id)}
              />
            ))}
          </section>
        )}
      </div>
    );
  })();

  const fiche = ficheId ? tous.find((p) => p.id === ficheId) : null;
  const ficheComptes = fiche ? (comptesParPoster.get(fiche.id) ?? []) : [];
  const ficheCompte = ficheComptes.find((c) => c.id === ficheCompteId);
  const ficheCreateurs =
    fiche && estRoleManager(fiche.role)
      ? tousCreateurs.filter((c) => c.manager_id === fiche.id)
      : [];
  const ficheHms = fiche?.role === "directing_manager" ? hmsDuDm(tous, fiche.id) : [];
  const ficheEquipeDm = fiche?.role === "directing_manager" ? equipeDm.get(fiche.id) : undefined;
  const fichePartBien =
    fiche && estRoleManager(fiche.role) ? partBienRecruteur(fiche.id) : null;
  const soiMeme = fiche?.id === user?.id;
  const ficheRecruteur =
    fiche?.role === "poster" && fiche.manager_id
      ? tous.find((p) => p.id === fiche.manager_id && estRoleManager(p.role))
      : undefined;
  // Changer le recruteur d'un créateur : admin et Head of Ops (RLS `is_admin`).
  const peutChangerRecruteur = role === "admin" || role === "head_of_ops";
  const recruteursPossibles = tous
    .filter((p) => estRoleManager(p.role) && (p.is_active || p.id === fiche?.manager_id))
    .sort((a, b) => nomAffiche(a).localeCompare(nomAffiche(b)));

  // Une requête en erreur ne doit pas se lire comme « ce créateur n'a aucun
  // compte » : sans ce bandeau, un 300/400 sur `comptes` affichait 0 compte
  // partout et ressemblait à une perte de données.
  const erreurChargement = comptes.error ?? posters.error;

  // 04/12 (Max) : les lignes de la vue Analyse, avec les mêmes règles que la liste (étape du compte principal,
  // cohorte du profil, applications promues, labels). Les comptes actifs d'abord ; un posteur de l'Archive garde
  // ceux qu'il avait, pour que les filtres le retrouvent. Les comptes CM n'en font pas partie.
  const lignesAnalyse: LigneBase[] = React.useMemo(() => {
    if (!vueAnalyse) return [];
    const parId = new Map((posters.data ?? []).map((p) => [p.id, p]));
    return (posters.data ?? [])
      .filter((p) => p.role === "poster")
      .map((p) => {
        const siens = (comptesParPoster.get(p.id) ?? []).filter((c) => !estCompteCm(c));
        const actifs = siens.filter(compteActif);
        const retenus = actifs.length > 0 ? actifs : siens;
        const labelsVus = new Map<string, string>();
        for (const c of retenus) for (const l of labelsComptes.data?.get(c.id) ?? []) labelsVus.set(l.id, l.nom);
        const manager = p.manager_id ? parId.get(p.manager_id) : undefined;
        return {
          id: p.id,
          nom: nomAffiche(p),
          email: p.email,
          handles: [...new Set(retenus.map((c) => (c.handle_tiktok ?? "").replace(/^@+/, "")).filter(Boolean))],
          hmId: p.manager_id,
          hmNom: manager ? nomAffiche(manager) : (p.manager_nom ?? null),
          cohorte: cohorteDe(p.id),
          etape: etatCreateur(p).etape,
          labels: [...labelsVus.entries()].map(([id, nom]) => ({ id, nom })),
          langues: [...new Set(retenus.map((c) => c.langue).filter(Boolean))],
          pays: [...new Set(retenus.map((c) => (c.pays ?? "").toUpperCase()).filter(Boolean))],
          applications: [...new Set(retenus.flatMap((c) => applicationsCompte(c).map((a) => a.slug)))],
          canal: plateformeDe(idsRuul, p.id, idsMellow),
          nbComptesActifs: actifs.length,
        };
      });
    // applicationsCompte suit labelsComptes, liensLabels et applications (listés ici).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vueAnalyse, posters.data, comptesParPoster, labelsComptes.data, liensLabels.data, applications.data, cohorteDe, etatCreateur, idsRuul, idsMellow]);
  const libellesAnalyse: Libelles = React.useMemo(
    () => ({
      etape: (e) => t(`etapes.${e}`),
      langue: (code) => nomLangue(code),
      pays: (code) => (estCodePays(code) ? `${drapeauPays(code)} ${nomPaysIso(code)}` : code),
      application: (slug) => {
        const app = (applications.data ?? []).find((a) => a.slug === slug);
        return app ? nomApplication(app) : nomApplication({ slug });
      },
      cohorte: (lundi) => `Lun ${dateCourte(lundi)} · S${semaineIso(lundi)}`,
    }),
    // dateCourte suit la langue de l'interface.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [t, applications.data, i18n.language],
  );

  return (
    <div className="space-y-6">
      {seulementPostes && ayantPoste.data?.size ? (
        <p className="text-sm text-muted-foreground" data-testid="posters-onboarding">
          {t("posters.seulementActifs", { n: createursEnPlace.length - createursActifs.length })}{" "}
          <Link className="underline" to="/admin/auto/recruits">
            {t("posters.voirOnboarding")}
          </Link>
        </p>
      ) : null}
      {erreurChargement && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <span>{t("posters.erreurChargement", { msg: messageErreur(erreurChargement) })}</span>
          {/* `refetchOnWindowFocus` est désactivé pour toute l'app : sans ce
              bouton, une requête tombée en erreur y reste jusqu'à un
              rechargement complet du navigateur, même en changeant de page. */}
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void comptes.refetch();
              void posters.refetch();
            }}
          >
            {t("posters.reessayer")}
          </Button>
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1 className="text-lg font-semibold">{t("posters.title")}</h1>
          <AidePosters />
        </div>
        {ajout === "ferme" ? (
          <div className="flex gap-2">
            <Button
              onClick={() => {
                setCree(null);
                setAjout("poster");
              }}
            >
              <Plus className="size-4" />
              {t("posters.ajouterPoster")}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setRecCree(null);
                setAjout("recruteur");
              }}
            >
              <Plus className="size-4" />
              {t("posters.ajouterRecruteur")}
            </Button>
          </div>
        ) : (
          <Button variant="ghost" onClick={() => setAjout("ferme")}>
            <X className="size-4" />
            {t("common.close")}
          </Button>
        )}
      </div>

      {ajout === "poster" && formulairePoster}
      {ajout === "recruteur" && formulaireRecruteur}

      <div className="flex gap-2" data-testid="bascule-vue-posteurs">
        <Button size="sm" variant={vueTableau || vueAnalyse ? "outline" : "default"} onClick={() => majParam("vue", "")}>Liste</Button>
        <Button size="sm" variant={vueTableau ? "default" : "outline"} onClick={() => majParam("vue", "tableau")}>Vue tableau</Button>
        <Button size="sm" variant={vueAnalyse ? "default" : "outline"} onClick={() => majParam("vue", "analyse")}>Analyse</Button>
      </div>

      {vueTableau ? <VueTableauPosteurs onFermer={() => majParam("vue", "")} /> : vueAnalyse ? (
        <VueAnalysePosteurs
          base={lignesAnalyse}
          chargement={posters.isLoading || comptes.isLoading}
          erreur={erreurChargement ? messageErreur(erreurChargement) : null}
          libelles={libellesAnalyse}
          onOuvrirFiche={(id) => ouvrirFiche(id)}
        />
      ) : (
        <>
          {barreFiltres}
          {liste}
        </>
      )}

      {fiche && (
        <ModalFiche
          titre={nomAffiche(fiche)}
          large={fiche.role === "poster"}
          onClose={() => setFicheId(null)}
        >
          <p className="text-sm text-muted-foreground">{fiche.email}</p>
          {fiche.role === "poster" && (
            <EditeurNomComplet
              key={fiche.id}
              poster={fiche}
              enCours={renommer.isPending}
              erreur={renommer.error ? messageErreur(renommer.error) : null}
              onSave={(nomComplet) => renommer.mutate({ id: fiche.id, nomComplet })}
            />
          )}

          {estRoleManager(fiche.role) && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <AvatarProfil nom={nomAffiche(fiche)} photoUrl={fiche.photo_url} className="size-10" />
                {badgeManager(fiche.role) && (
                  <Badge variant="outline">{badgeManager(fiche.role)}</Badge>
                )}
                {!fiche.is_active && <Badge variant="secondary">{t("posters.disabled")}</Badge>}
                {fichePartBien != null && (
                  <Badge variant="secondary" title={t("posters.partBienAide")}>
                    {t("posters.partBien", { pct: Math.round(fichePartBien * 100) })}
                  </Badge>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                  {t("posters.languesRecruteur")}
                </Label>
                <LangueRecruteurDropdown recruteur={fiche} />
              </div>

              <div className="space-y-1">
                <Label
                  htmlFor={`fiche-${fiche.id}-zone`}
                  className="text-[10px] uppercase tracking-wide text-muted-foreground"
                >
                  {t("posters.zone")}
                </Label>
                <EditeurZoneRecruteur
                  key={fiche.id}
                  recruteur={fiche}
                  zones={zonesExistantes}
                  idPrefixe={`fiche-${fiche.id}`}
                />
              </div>

              {fiche.role === "directing_manager" && (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {t("posters.hmsDuDm")}
                    </Label>
                    {ficheEquipeDm && (
                      <p className="text-xs tabular-nums text-muted-foreground">
                        {t("posters.equipeDmResume", {
                          hms: ficheEquipeDm.hms.length,
                          total: ficheEquipeDm.compteurs.total,
                          pasCree: ficheEquipeDm.compteurs.pasCree,
                          warmup: ficheEquipeDm.compteurs.warmup,
                          actif: ficheEquipeDm.compteurs.actif,
                        })}
                      </p>
                    )}
                    {ficheHms.length === 0 ? (
                      <p className="text-xs text-muted-foreground">{t("hiring.aucunHm")}</p>
                    ) : (
                      <ul className="space-y-2">
                        {ficheHms.map((hm) => {
                          const resume = resumeHm(hm, tous);
                          return (
                            <li key={hm.id} className="space-y-1 rounded-md border p-2">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  className="text-sm font-medium underline underline-offset-2"
                                  onClick={() => ouvrirFiche(hm.id)}
                                >
                                  {nomProfil(hm)}
                                </button>
                                <Badge variant="outline">{t("hiring.badgeHm")}</Badge>
                                <CompteursPhases compteurs={resume.compteurs} />
                              </div>
                              <ListeCreateursSuivi
                                createurs={tousCreateurs.filter((c) => c.manager_id === hm.id)}
                              />
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                      {t("posters.createursDuDm")}
                    </Label>
                    {ficheCreateurs.length === 0 ? (
                      <p className="text-xs text-muted-foreground">{t("posters.aucunCreateur")}</p>
                    ) : (
                      <ul className="space-y-1 text-sm">
                        {ficheCreateurs.map((c) => (
                          <li key={c.id} className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              className="underline underline-offset-2"
                              onClick={() => ouvrirFiche(c.id)}
                            >
                              {nomAffiche(c)}
                            </button>
                            {c.classement && (
                              <BadgeClassement classement={c.classement} size="sm" />
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {fiche.role === "hiring_manager" && (
                <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase tracking-wide text-muted-foreground">
                    {t("posters.createursDuRecruteur")}
                  </Label>
                  {ficheCreateurs.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{t("posters.aucunCreateur")}</p>
                  ) : (
                    <ul className="space-y-1 text-sm">
                      {ficheCreateurs.map((c) => (
                        <li key={c.id} className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            className="underline underline-offset-2"
                            onClick={() => ouvrirFiche(c.id)}
                          >
                            {nomAffiche(c)}
                          </button>
                          {c.classement && (
                            <BadgeClassement classement={c.classement} size="sm" />
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {!soiMeme && (
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  {fiche.role === "directing_manager" && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={changerRole.isPending}
                      onClick={() =>
                        changerRole.mutate({
                          id: fiche.id,
                          role: "hiring_manager",
                          langues: fiche.langues,
                          nationalite: fiche.nationalite ?? fiche.langues?.[0],
                        })
                      }
                    >
                      {t("hiring.repasserHm")}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={changerRole.isPending}
                    onClick={() => changerRole.mutate({ id: fiche.id, role: "poster" })}
                  >
                    {t("hiring.revoke")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      basculer.mutate({ id: fiche.id, actif: !fiche.is_active })
                    }
                  >
                    {fiche.is_active ? t("posters.disable") : t("posters.enable")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      if (window.confirm(t("posters.confirmDelete"))) retirer.mutate(fiche.id);
                    }}
                  >
                    {t("common.delete")}
                  </Button>
                </div>
              )}
            </>
          )}

          {fiche.role === "poster" && (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {!fiche.is_active && <Badge variant="secondary">{t("posters.disabled")}</Badge>}
              </div>
              <BoutonDelierSlack posterId={fiche.id} nom={nomAffiche(fiche)} />

              <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
                <span>{t("posters.recruteur")} :</span>
                {ficheRecruteur ? (
                  <button
                    type="button"
                    className="text-foreground underline underline-offset-2"
                    onClick={() => ouvrirFiche(ficheRecruteur.id)}
                  >
                    {nomAffiche(ficheRecruteur)}
                  </button>
                ) : (
                  <span>{t("posters.sansRecruteur")}</span>
                )}
                <span aria-hidden>·</span>
                <MapPin className="size-3" />
                <span>{zoneDuCreateur(fiche, tous, zonesCohorteRuul) ?? t("posters.sansZone")}</span>
              </p>
              {fiche.role === "poster" && peutChangerRecruteur && (
                <ChoixRecruteur poster={fiche} recruteurs={recruteursPossibles} />
              )}

              <CreateurContact
                key={fiche.id}
                poster={fiche}
                onSave={(valeurs) => enregistrerContact.mutate({ id: fiche.id, valeurs })}
              />

              {fiche.role === "poster" && role === "admin" && <TarifPoster key={`tarif-${fiche.id}`} posterId={fiche.id} />}

              {/* 0492 : préparer la décision du samedi (brouillon de Weekly decisions → Saturday). */}
              {fiche.role === "poster" && role === "admin" && (
                <DecisionPreparee
                  key={`decision-${fiche.id}`}
                  comptes={ficheComptes.filter((c) => c.is_active)}
                  cohorteLundi={fiche.cohorte_lundi}
                />
              )}

              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {t("posters.ficheComptes")}
                  </p>
                  <span className="text-[11px] text-muted-foreground">
                    {t("posters.nbComptes", { n: ficheComptes.length })}
                  </span>
                </div>

                {ficheComptes.length === 0 ? (
                  <div className="space-y-3 rounded-md border border-dashed p-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <p className="text-sm text-muted-foreground">{t("posters.aucunCompte")}</p>
                      <Button
                        size="sm"
                        disabled={creerCompteVide.isPending || choixAppsPremier.bloque}
                        onClick={() => {
                          if (!choixAppsPremier.verifier()) return;
                          creerCompteVide.mutate(fiche);
                        }}
                      >
                        {creerCompteVide.isPending ? t("common.saving") : t("posters.creerCompte")}
                      </Button>
                    </div>
                    <ChoixApplicationsCreation
                      etat={choixAppsPremier}
                      idPrefixe={`premier-apps-${fiche.id}`}
                    />
                    {creerCompteVide.isError && cleErreurChoixCompte(creerCompteVide.error) && (
                      <p className="text-xs text-destructive">
                        {t(cleErreurChoixCompte(creerCompteVide.error)!)}
                      </p>
                    )}
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {ficheComptes.map((c) => {
                      const ouvert = ficheCompte?.id === c.id;
                      const labs = labelsComptes.data?.get(c.id) ?? [];
                      return (
                        <li
                          key={c.id}
                          className={cn(
                            ouvert
                              ? "space-y-3 rounded-lg border border-primary/40 bg-muted/20 p-3"
                              : "space-y-2 rounded-lg border p-3",
                            fantomes.has(c.id) && !ouvert && CLASSE_FANTOME,
                          )}
                          data-fantome={fantomes.has(c.id) || undefined}
                        >
                          <div
                            className="cursor-pointer"
                            onClick={() => setFicheCompteId(ouvert ? null : c.id)}
                          >
                            <EnteteCompte
                              compte={c}
                              applications={applicationsCompte(c)}
                              extra={
                                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                  {fantomes.get(c.id) ? (
                                    <>
                                      <BadgeFantome fantome={fantomes.get(c.id)!} />
                                      {(role === "admin" || role === "head_of_ops") && <BoutonReactiverFantome compteId={c.id} />}
                                    </>
                                  ) : (
                                    !c.is_active && <BadgeDormant />
                                  )}
                                  <BadgeClassement classement={c.classement} />
                                  {c.is_active && !estCompteCm(c) && (
                                    <span onClick={(e) => e.stopPropagation()}>
                                      <WarmupBadge
                                        compteId={c.id}
                                        startedAt={c.warmup_started_at}
                                        endsAt={c.warmup_ends_at}
                                        showStart={ouvert}
                                        startPending={warmupStart.isPending}
                                        onStart={() => warmupStart.mutate(c.id)}
                                        showSkip={ouvert}
                                        skipPending={warmupSkip.isPending}
                                        onSkip={() => warmupSkip.mutate(c.id)}
                                      />
                                    </span>
                                  )}
                                </div>
                              }
                            />
                          </div>
                          {ouvert && (
                            <div className="space-y-3 border-t pt-3">
                              {!estCompteCm(c) && (
                                <div className="grid gap-3 sm:grid-cols-2">
                                  <LangueCompteSelect compte={c} />
                                  <PaysCompteSelect compte={c} />
                                  <LabelsCompteSelect compteId={c.id} actifs={labs} />
                                  <div className="sm:col-span-2">
                                    <PostsParJourCompte compte={c} />
                                  </div>
                                  {/* Un compte UGCV ne reçoit aucun slideshow : rien à répartir. */}
                                  {!c.ugcv && (
                                    <div className="sm:col-span-2">
                                      <PartsApplicationsCompte compte={c} labels={labs} />
                                    </div>
                                  )}
                                </div>
                              )}
                              <CompteEditor compte={c} />
                              <DeplacerCompte
                                compte={c}
                                source={fiche}
                                createurs={tousCreateurs}
                                queryKeys={[["posters"], ["comptes"]]}
                              />
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                <FormulaireAjouterCompte
                  posterId={fiche.id}
                  languesProposees={langues.data ?? []}
                  choixApplications={peutChoisirApps}
                />
              </div>

              {promoId === fiche.id && (
                <div className="space-y-2 rounded-md border p-3">
                  <p className="text-xs text-muted-foreground">{t("posters.languesRecruteurAide")}</p>
                  <select
                    className={selectClass}
                    value=""
                    onChange={(e) => {
                      const l = e.target.value;
                      if (l) basculerPromoLangue(l);
                    }}
                  >
                    <option value="">{t("posters.choisirLangue")}</option>
                    {(langues.data ?? [])
                      .filter((l) => !promoLangues.includes(l))
                      .map((l) => (
                        <option key={l} value={l}>
                          {nomLangue(l)}
                        </option>
                      ))}
                  </select>
                  {promoLangues.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {promoLangues.map((l) => (
                        <button
                          key={l}
                          type="button"
                          onClick={() => basculerPromoLangue(l)}
                          className="rounded-md border px-1.5 py-0.5 text-[11px]"
                        >
                          {nomLangue(l)} ×
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={changerRole.isPending || promoLangues.length === 0}
                      onClick={() =>
                        changerRole.mutate({
                          id: fiche.id,
                          role: "hiring_manager",
                          langues: promoLangues,
                          nationalite: promoLangues[0],
                        })
                      }
                    >
                      {t("hiring.valider")}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setPromoId(null);
                        setPromoLangues([]);
                      }}
                    >
                      {t("common.cancel")}
                    </Button>
                  </div>
                </div>
              )}

              {!soiMeme && (
                <div className="flex flex-wrap gap-2 border-t pt-3">
                  {promoId !== fiche.id && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPromoId(fiche.id);
                        const compteLangue = ficheCompte?.langue;
                        setPromoLangues(
                          compteLangue
                            ? [compteLangue]
                            : fiche.langues?.length
                              ? [...fiche.langues]
                              : langues.data?.[0]
                                ? [langues.data[0]]
                                : [],
                        );
                      }}
                    >
                      {t("hiring.promote")}
                    </Button>
                  )}
                  {/* Prompt 21, C2 : Deactivate = l'arrêt complet (comme un Kill), confirmé. */}
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={basculer.isPending}
                    onClick={() => {
                      if (
                        !fiche.is_active ||
                        window.confirm(t("hiring.confirmDesactiver", { nom: nomAffiche(fiche) }))
                      )
                        basculer.mutate({ id: fiche.id, actif: !fiche.is_active });
                    }}
                  >
                    {fiche.is_active ? t("posters.disable") : t("posters.enable")}
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      if (window.confirm(t("posters.confirmDelete"))) retirer.mutate(fiche.id);
                    }}
                  >
                    {t("common.delete")}
                  </Button>
                </div>
              )}
            </>
          )}

          {fiche.role === "admin" && (
            <p className="text-sm text-muted-foreground">{t("nav.admin")}</p>
          )}
        </ModalFiche>
      )}
    </div>
  );
}
