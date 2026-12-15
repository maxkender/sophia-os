import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Ban, Check, Lock, Network, Pencil, Plus, SmilePlus, Trash2, Unlock, Users, X } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { formaterQuand, messageErreur } from "@/features/bleo/format";
import {
  CLE_TRIBUS,
  cleSens,
  EMOJIS_TRIBU,
  creerTribu,
  etatSens,
  fermerSens,
  listerApplications,
  listerFermetures,
  listerLabelsTribus,
  listerTribus,
  mettreLabelDansTribu,
  entreDansTribu,
  modifierTribu,
  nettoyerEmoji,
  nomAvecEmoji,
  reglerLabelTribu,
  retirerLabelDeTribu,
  rouvrirSens,
  sensOuverts,
  supprimerTribu,
  type EtatSens,
  type Fermeture,
  type LabelTribu,
  type Tribu,
} from "@/features/bleo/tribus";
import { EnteteTableau, EtatRequete, Ligne, selectClass, TD, TD_NUM, TH, TH_NUM, Tableau, TitreCarte } from "@/features/bleo/ui";
import { cn } from "@/lib/utils";

type Agir = (f: () => Promise<void>) => void;

const parComptes = (a: LabelTribu, b: LabelTribu) => b.comptes - a.comptes || a.nom.localeCompare(b.nom);

/**
 * BLEO, tribus : les groupes de labels qui se passeront leurs patates chaudes (plan patate chaude
 * complet), d'une appli ou cross-app (1100), et les sens fermés entre deux labels. On y crée, renomme, active
 * et supprime les tribus, on y range les labels, on règle qui envoie et qui reçoit, et on ferme
 * un sens (les comptes du receveur ne postent jamais les contenus de la source). Rien ne lit
 * encore ces réglages : la réservation des patates reste dans le label du contenu (migration 1098).
 */
export function AdminBleoTribusPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const tribus = useQuery({ queryKey: [...CLE_TRIBUS, "liste"], queryFn: listerTribus });
  const labels = useQuery({ queryKey: [...CLE_TRIBUS, "labels"], queryFn: listerLabelsTribus });
  const fermetures = useQuery({ queryKey: [...CLE_TRIBUS, "fermetures"], queryFn: listerFermetures });
  const applis = useQuery({ queryKey: [...CLE_TRIBUS, "applis"], queryFn: listerApplications });

  const action = useMutation({
    mutationFn: (f: () => Promise<void>) => f(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CLE_TRIBUS }),
  });
  const agir: Agir = (f) => action.mutate(f);

  const tousLabels = React.useMemo(() => labels.data ?? [], [labels.data]);
  const fermes = React.useMemo(
    () => new Set((fermetures.data ?? []).map((f) => cleSens(f.label_source_id, f.label_receveur_id))),
    [fermetures.data],
  );
  const slugAppli = React.useMemo(() => new Map((applis.data ?? []).map((a) => [a.id, a.slug])), [applis.data]);
  const applisActives = (applis.data ?? []).filter((a) => a.actif);
  const horsTribu = tousLabels.filter((l) => !l.tribu_id).sort(parComptes);

  return (
    <div className="space-y-6" data-testid="page-bleo-tribus">
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <Network className="size-6 text-muted-foreground" aria-hidden />
            {t("bleo.tribus.titre")}
          </span>
        }
        description={t("bleo.tribus.description")}
      />

      <EtatRequete
        erreur={tribus.error ?? labels.error ?? fermetures.error ?? applis.error}
        chargement={tribus.isLoading || labels.isLoading}
      />
      {action.error && (
        <p role="alert" className="text-sm text-destructive">
          {messageErreur(action.error)}
        </p>
      )}

      <NouvelleTribu applis={applisActives} agir={agir} enCours={action.isPending} />

      {(tribus.data ?? []).map((tribu) => (
        <CarteTribu
          key={tribu.id}
          tribu={tribu}
          appli={tribu.application_id ? (slugAppli.get(tribu.application_id) ?? "?") : null}
          applis={applisActives}
          membres={tousLabels.filter((l) => l.tribu_id === tribu.id).sort(parComptes)}
          tousLabels={tousLabels}
          tribus={tribus.data ?? []}
          fermes={fermes}
          agir={agir}
          enCours={action.isPending}
        />
      ))}

      <CarteHorsTribu labels={horsTribu} tribus={tribus.data ?? []} slugAppli={slugAppli} agir={agir} enCours={action.isPending} />

      <CarteFermetures fermetures={fermetures.data ?? []} labels={tousLabels} agir={agir} enCours={action.isPending} />
    </div>
  );
}

function NouvelleTribu({
  applis,
  agir,
  enCours,
}: {
  applis: Array<{ id: string; nom: string }>;
  agir: Agir;
  enCours: boolean;
}) {
  const { t } = useTranslation();
  const [nom, setNom] = React.useState("");
  const [appli, setAppli] = React.useState("");
  const [emoji, setEmoji] = React.useState<string | null>(null);
  const pret = nom.trim() !== "";

  return (
    <Card>
      <CardHeader>
        <TitreCarte icone={Plus}>{t("bleo.tribus.nouvelle.titre")}</TitreCarte>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!pret) return;
            agir(async () => {
              await creerTribu(nom, appli || null, emoji);
              setNom("");
              setEmoji(null);
            });
          }}
        >
          <ChoixEmoji valeur={emoji} onChoisir={setEmoji} aria={t("bleo.tribus.emoji.choisirNouvelle")} />
          <Input
            className="max-w-xs"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            placeholder={t("bleo.tribus.nouvelle.nom")}
            aria-label={t("bleo.tribus.nouvelle.nom")}
          />
          <select className={selectClass} value={appli} onChange={(e) => setAppli(e.target.value)} aria-label={t("bleo.tribus.appli")}>
            <option value="">{t("bleo.tribus.nouvelle.appli")}</option>
            {applis.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nom}
              </option>
            ))}
          </select>
          <Button type="submit" size="sm" disabled={!pret || enCours}>
            <Plus aria-hidden />
            {t("bleo.tribus.nouvelle.creer")}
          </Button>
          <span className="text-xs text-muted-foreground">{t("bleo.tribus.nouvelle.aide")}</span>
        </form>
      </CardContent>
    </Card>
  );
}

/**
 * L'emoji d'une tribu : un bouton qui le montre (ou propose d'en choisir un), et au clic une
 * grille d'emojis proposés, un champ pour en taper un autre et « Aucun ».
 */
function ChoixEmoji({
  valeur,
  onChoisir,
  disabled = false,
  aria,
}: {
  valeur: string | null;
  onChoisir: (emoji: string | null) => void;
  disabled?: boolean;
  aria: string;
}) {
  const { t } = useTranslation();
  const [ouvert, setOuvert] = React.useState(false);
  const [saisie, setSaisie] = React.useState("");
  const saisieValable = nettoyerEmoji(saisie) !== undefined && saisie.trim() !== "";
  const cadre = React.useRef<HTMLDivElement>(null);
  // Un clic ailleurs referme le choix.
  React.useEffect(() => {
    if (!ouvert) return;
    const dehors = (e: PointerEvent) => {
      if (cadre.current && !cadre.current.contains(e.target as Node)) setOuvert(false);
    };
    document.addEventListener("pointerdown", dehors);
    return () => document.removeEventListener("pointerdown", dehors);
  }, [ouvert]);
  const choisir = (e: string | null) => {
    onChoisir(e);
    setOuvert(false);
    setSaisie("");
  };

  return (
    <div className="relative" ref={cadre}>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className={cn("h-8 min-w-8 px-1.5", valeur && "text-lg leading-none")}
        disabled={disabled}
        aria-label={aria}
        aria-expanded={ouvert}
        title={aria}
        onClick={() => setOuvert((o) => !o)}
      >
        {valeur ?? <SmilePlus aria-hidden />}
      </Button>
      {ouvert && (
        <div
          role="dialog"
          aria-label={aria}
          className="absolute left-0 top-full z-20 mt-1 w-64 space-y-2 rounded-lg border bg-popover p-2 shadow-md"
          onKeyDown={(e) => {
            if (e.key === "Escape") setOuvert(false);
          }}
        >
          <div className="grid grid-cols-8 gap-0.5">
            {EMOJIS_TRIBU.map((e) => (
              <button
                key={e}
                type="button"
                className={cn("flex size-7 items-center justify-center rounded text-lg hover:bg-muted", e === valeur && "bg-muted")}
                onClick={() => choisir(e)}
              >
                {e}
              </button>
            ))}
          </div>
          <form
            className="flex items-center gap-1"
            onSubmit={(e) => {
              e.preventDefault();
              const propre = nettoyerEmoji(saisie);
              if (propre !== undefined && propre !== null) choisir(propre);
            }}
          >
            <Input
              size="sm"
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
              placeholder={t("bleo.tribus.emoji.autre")}
              aria-label={t("bleo.tribus.emoji.autre")}
              aria-invalid={saisie.trim() !== "" && !saisieValable}
            />
            <Button type="submit" size="xs" disabled={!saisieValable}>
              {t("bleo.tribus.emoji.ok")}
            </Button>
          </form>
          <div className="flex justify-between">
            <Button type="button" size="xs" variant="ghost" disabled={valeur == null} onClick={() => choisir(null)}>
              {t("bleo.tribus.emoji.aucun")}
            </Button>
            <Button type="button" size="xs" variant="ghost" onClick={() => setOuvert(false)}>
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function valeurRecoit(l: LabelTribu): string {
  return l.recoit == null ? "auto" : l.recoit ? "oui" : "non";
}

function CarteTribu({
  tribu,
  appli,
  applis,
  membres,
  tousLabels,
  tribus,
  fermes,
  agir,
  enCours,
}: {
  tribu: Tribu;
  /** Le slug de l'appli de la tribu ; null = cross-app. */
  appli: string | null;
  applis: Array<{ id: string; nom: string }>;
  membres: LabelTribu[];
  tousLabels: LabelTribu[];
  tribus: Tribu[];
  fermes: ReadonlySet<string>;
  agir: Agir;
  enCours: boolean;
}) {
  const { t } = useTranslation();
  const [nom, setNom] = React.useState<string | null>(null);
  const [ajout, setAjout] = React.useState("");
  const nomTribu = new Map(tribus.map((x) => [x.id, nomAvecEmoji(x)]));
  const candidats = tousLabels
    .filter((l) => l.tribu_id !== tribu.id && entreDansTribu(l, appli))
    .sort((a, b) => Number(!!a.tribu_id) - Number(!!b.tribu_id) || parComptes(a, b));
  const recoivent = membres.filter((l) => l.recoit_effectif).length;
  const horsAppli = membres.filter((l) => !entreDansTribu(l, appli));
  const ouverts = sensOuverts(membres, fermes);
  const fermesIci = membres.reduce(
    (s, src) => s + membres.filter((r) => fermes.has(cleSens(src.label_id, r.label_id))).length,
    0,
  );

  return (
    <Card data-testid={`tribu-${tribu.nom}`}>
      <CardHeader className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <ChoixEmoji
            valeur={tribu.emoji}
            disabled={enCours}
            onChoisir={(e) => agir(() => modifierTribu(tribu.id, { emoji: e }))}
            aria={t("bleo.tribus.emoji.choisir", { nom: tribu.nom })}
          />
          {nom == null ? (
            <CardTitle>{tribu.nom}</CardTitle>
          ) : (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (!nom.trim()) return;
                agir(async () => {
                  await modifierTribu(tribu.id, { nom: nom.trim() });
                  setNom(null);
                });
              }}
            >
              <Input className="w-56" value={nom} onChange={(e) => setNom(e.target.value)} aria-label={t("bleo.tribus.renommer")} autoFocus />
              <Button type="submit" size="sm" disabled={enCours || !nom.trim()}>
                {t("common.save")}
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setNom(null)}>
                {t("common.cancel")}
              </Button>
            </form>
          )}
          <select
            className={selectClass}
            value={tribu.application_id ?? ""}
            disabled={enCours}
            aria-label={t("bleo.tribus.appliDe", { nom: tribu.nom })}
            onChange={(e) => {
              const id = e.target.value || null;
              agir(() => modifierTribu(tribu.id, { application_id: id }));
            }}
          >
            <option value="">{t("bleo.tribus.crossApp")}</option>
            {applis.map((a) => (
              <option key={a.id} value={a.id}>
                {a.nom}
              </option>
            ))}
          </select>
          <Badge variant={tribu.active ? "success" : "secondary"}>
            {tribu.active ? t("bleo.tribus.active") : t("bleo.tribus.proposee")}
          </Badge>
          <div className="ms-auto flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={tribu.active}
                disabled={enCours}
                onCheckedChange={(v) => agir(() => modifierTribu(tribu.id, { active: v === true }))}
                aria-label={t("bleo.tribus.activer", { nom: tribu.nom })}
              />
              {t("bleo.tribus.activerCourt")}
            </label>
            {nom == null && (
              <Button type="button" size="sm" variant="outline" onClick={() => setNom(tribu.nom)}>
                <Pencil aria-hidden />
                {t("bleo.tribus.renommer")}
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              variant="destructive-outline"
              disabled={enCours}
              onClick={() => {
                if (window.confirm(t("bleo.tribus.confirmSupprimer", { nom: tribu.nom, n: membres.length })))
                  agir(() => supprimerTribu(tribu.id));
              }}
            >
              <Trash2 aria-hidden />
              {t("bleo.tribus.supprimer")}
            </Button>
          </div>
        </div>
        {appli && horsAppli.length > 0 && (
          <p role="alert" className="text-sm text-destructive">
            {t("bleo.tribus.horsAppli", { n: horsAppli.length, appli, noms: horsAppli.map((l) => l.nom).join(", ") })}
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          {t("bleo.tribus.resume", { labels: membres.length, recoivent, ouverts, fermes: fermesIci })}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {membres.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("bleo.tribus.vide")}</p>
        ) : (
          <Tableau minWidth="44rem">
            <EnteteTableau>
              <th className={TH}>{t("bleo.tribus.colonnes.label")}</th>
              <th className={TH}>{t("bleo.tribus.appli")}</th>
              <th className={TH}>{t("bleo.tribus.colonnes.genre")}</th>
              <th className={TH_NUM}>{t("bleo.tribus.colonnes.comptes")}</th>
              <th className={TH_NUM}>{t("bleo.tribus.colonnes.langues")}</th>
              <th className={TH}>{t("bleo.tribus.colonnes.podz")}</th>
              <th className={TH}>{t("bleo.tribus.colonnes.envoie")}</th>
              <th className={TH}>{t("bleo.tribus.colonnes.recoit")}</th>
              <th className={TH} />
            </EnteteTableau>
            <tbody>
              {membres.map((l) => (
                <Ligne key={l.label_id}>
                  <td className={cn(TD, "font-medium")}>{l.nom}</td>
                  <td className={cn(TD, !entreDansTribu(l, appli) && "text-destructive")}>{l.applications.join(" + ") || "—"}</td>
                  <td className={TD}>{l.genre ? t(`bleo.tribus.genres.${l.genre}`, { defaultValue: l.genre }) : "—"}</td>
                  <td className={TD_NUM}>{l.comptes}</td>
                  <td className={TD_NUM}>{l.langues}</td>
                  <td className={TD}>
                    <BadgePodz label={l} />
                  </td>
                  <td className={TD}>
                    <Switch
                      checked={l.envoie}
                      disabled={enCours}
                      onCheckedChange={(v) => agir(() => reglerLabelTribu(l.label_id, { envoie: v === true }))}
                      aria-label={t("bleo.tribus.envoieAria", { nom: l.nom })}
                    />
                  </td>
                  <td className={TD}>
                    <select
                      className={selectClass}
                      value={valeurRecoit(l)}
                      disabled={enCours}
                      aria-label={t("bleo.tribus.recoitAria", { nom: l.nom })}
                      onChange={(e) => {
                        const v = e.target.value;
                        agir(() => reglerLabelTribu(l.label_id, { recoit: v === "auto" ? null : v === "oui" }));
                      }}
                    >
                      <option value="auto">
                        {t(l.podz_100 ? "bleo.tribus.recoitAutoPodz" : "bleo.tribus.recoitAutoOui")}
                      </option>
                      <option value="oui">{t("bleo.tribus.oui")}</option>
                      <option value="non">{t("bleo.tribus.non")}</option>
                    </select>
                  </td>
                  <td className={cn(TD, "text-right")}>
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      disabled={enCours}
                      onClick={() => agir(() => retirerLabelDeTribu(l.label_id))}
                      aria-label={t("bleo.tribus.retirerAria", { nom: l.nom })}
                    >
                      <X aria-hidden />
                      {t("bleo.tribus.retirer")}
                    </Button>
                  </td>
                </Ligne>
              ))}
            </tbody>
          </Tableau>
        )}

        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!ajout) return;
            agir(async () => {
              await mettreLabelDansTribu(ajout, tribu.id);
              setAjout("");
            });
          }}
        >
          <select
            className={cn(selectClass, "max-w-sm")}
            value={ajout}
            onChange={(e) => setAjout(e.target.value)}
            aria-label={t("bleo.tribus.ajouterAria", { nom: tribu.nom })}
          >
            <option value="">{appli ? t("bleo.tribus.ajouterChoix", { appli }) : t("bleo.tribus.ajouterChoixCross")}</option>
            {candidats.map((l) => (
              <option key={l.label_id} value={l.label_id}>
                {l.tribu_id
                  ? t("bleo.tribus.optionDeplacer", { nom: l.nom, comptes: l.comptes, tribu: nomTribu.get(l.tribu_id) ?? "?" })
                  : t("bleo.tribus.optionLabel", { nom: l.nom, comptes: l.comptes })}
              </option>
            ))}
          </select>
          <Button type="submit" size="sm" variant="outline" disabled={!ajout || enCours}>
            <Plus aria-hidden />
            {t("bleo.tribus.ajouter")}
          </Button>
        </form>

        {membres.length > 1 && <MatriceSens membres={membres} fermes={fermes} agir={agir} enCours={enCours} />}
      </CardContent>
    </Card>
  );
}

function BadgePodz({ label }: { label: LabelTribu }) {
  const { t } = useTranslation();
  if (!label.podz_100) return <span className="text-muted-foreground">—</span>;
  return (
    <Badge variant="info">
      {label.palier_podz ? t("bleo.tribus.podzPalier", { p: label.palier_podz }) : t("bleo.tribus.podz")}
    </Badge>
  );
}

const STYLE_SENS: Record<EtatSens, string> = {
  meme: "bg-muted/60 text-muted-foreground",
  ouvert: "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-400",
  ferme: "bg-destructive/15 text-destructive hover:bg-destructive/25",
  pas_envoie: "text-muted-foreground hover:bg-muted",
  pas_recoit: "text-muted-foreground hover:bg-muted",
};

/**
 * Qui poste quoi dans la tribu : une ligne par label d'origine du contenu, une colonne par label
 * dont les comptes postent. Un clic ferme le sens (ou le rouvre) ; l'autre sens ne bouge pas.
 */
function MatriceSens({
  membres,
  fermes,
  agir,
  enCours,
}: {
  membres: LabelTribu[];
  fermes: ReadonlySet<string>;
  agir: Agir;
  enCours: boolean;
}) {
  const { t } = useTranslation();
  return (
    <details className="rounded-md border p-3">
      <summary className="cursor-pointer text-sm font-medium">{t("bleo.tribus.matrice.titre")}</summary>
      <p className="mt-2 text-xs text-muted-foreground">{t("bleo.tribus.matrice.aide")}</p>
      <div className="mt-3 overflow-x-auto">
        <table className="border-collapse text-xs">
          <thead>
            <tr>
              <th className="px-2 py-1 text-left align-bottom font-normal text-muted-foreground">
                {t("bleo.tribus.matrice.coin")}
              </th>
              {membres.map((r) => (
                <th key={r.label_id} className="h-28 w-7 px-0.5 align-bottom font-normal">
                  <span className="inline-block max-h-28 truncate [writing-mode:vertical-rl] rotate-180" title={r.nom}>
                    {r.nom}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {membres.map((s) => (
              <tr key={s.label_id}>
                <th className="whitespace-nowrap px-2 py-0.5 text-left font-normal">{s.nom}</th>
                {membres.map((r) => {
                  const etat = etatSens(s, r, fermes);
                  const titre = t(`bleo.tribus.matrice.etats.${etat}`, { source: s.nom, receveur: r.nom });
                  return (
                    <td key={r.label_id} className="p-0.5">
                      <button
                        type="button"
                        className={cn("flex size-6 items-center justify-center rounded-sm", STYLE_SENS[etat])}
                        disabled={etat === "meme" || enCours}
                        title={titre}
                        aria-label={titre}
                        onClick={() =>
                          agir(() =>
                            etat === "ferme" ? rouvrirSens(s.label_id, r.label_id) : fermerSens(s.label_id, r.label_id, null),
                          )
                        }
                      >
                        {etat === "ouvert" && <Check className="size-3.5" aria-hidden />}
                        {etat === "ferme" && <Ban className="size-3.5" aria-hidden />}
                        {(etat === "pas_envoie" || etat === "pas_recoit") && <span aria-hidden>–</span>}
                        {etat === "meme" && <span aria-hidden>·</span>}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Check className="size-3.5 text-emerald-600" aria-hidden /> {t("bleo.tribus.matrice.legendeOuvert")}
        </span>
        <span className="flex items-center gap-1">
          <Ban className="size-3.5 text-destructive" aria-hidden /> {t("bleo.tribus.matrice.legendeFerme")}
        </span>
        <span>– {t("bleo.tribus.matrice.legendeReglage")}</span>
      </p>
    </details>
  );
}

function CarteHorsTribu({
  labels,
  tribus,
  slugAppli,
  agir,
  enCours,
}: {
  labels: LabelTribu[];
  tribus: Tribu[];
  slugAppli: ReadonlyMap<string, string>;
  agir: Agir;
  enCours: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <TitreCarte icone={Users}>{t("bleo.tribus.hors.titre", { n: labels.length })}</TitreCarte>
      </CardHeader>
      <CardContent>
        {labels.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("bleo.tribus.hors.aucun")}</p>
        ) : (
          <Tableau minWidth="36rem">
            <EnteteTableau>
              <th className={TH}>{t("bleo.tribus.colonnes.label")}</th>
              <th className={TH}>{t("bleo.tribus.appli")}</th>
              <th className={TH_NUM}>{t("bleo.tribus.colonnes.comptes")}</th>
              <th className={TH_NUM}>{t("bleo.tribus.colonnes.langues")}</th>
              <th className={TH}>{t("bleo.tribus.colonnes.podz")}</th>
              <th className={TH}>{t("bleo.tribus.hors.mettre")}</th>
            </EnteteTableau>
            <tbody>
              {labels.map((l) => {
                const possibles = tribus.filter((x) =>
                  entreDansTribu(l, x.application_id ? (slugAppli.get(x.application_id) ?? "?") : null),
                );
                return (
                  <Ligne key={l.label_id}>
                    <td className={cn(TD, "font-medium")}>{l.nom}</td>
                    <td className={TD}>{l.applications.join(" + ") || "—"}</td>
                    <td className={TD_NUM}>{l.comptes}</td>
                    <td className={TD_NUM}>{l.langues}</td>
                    <td className={TD}>
                      <BadgePodz label={l} />
                    </td>
                    <td className={TD}>
                      {possibles.length === 0 ? (
                        <span className="text-muted-foreground">{t("bleo.tribus.hors.aucuneTribu")}</span>
                      ) : (
                        <select
                          className={selectClass}
                          value=""
                          disabled={enCours}
                          aria-label={t("bleo.tribus.hors.mettreAria", { nom: l.nom })}
                          onChange={(e) => {
                            const id = e.target.value;
                            if (id) agir(() => mettreLabelDansTribu(l.label_id, id));
                          }}
                        >
                          <option value="">{t("bleo.tribus.hors.choisir")}</option>
                          {possibles.map((x) => (
                            <option key={x.id} value={x.id}>
                              {nomAvecEmoji(x)}
                            </option>
                          ))}
                        </select>
                      )}
                    </td>
                  </Ligne>
                );
              })}
            </tbody>
          </Tableau>
        )}
      </CardContent>
    </Card>
  );
}

function CarteFermetures({
  fermetures,
  labels,
  agir,
  enCours,
}: {
  fermetures: Fermeture[];
  labels: LabelTribu[];
  agir: Agir;
  enCours: boolean;
}) {
  const { t, i18n } = useTranslation();
  const [source, setSource] = React.useState("");
  const [receveur, setReceveur] = React.useState("");
  const [raison, setRaison] = React.useState("");
  const nom = new Map(labels.map((l) => [l.label_id, l.nom]));
  const tries = [...labels].sort((a, b) => a.nom.localeCompare(b.nom));
  const pret = source !== "" && receveur !== "" && source !== receveur;

  return (
    <Card>
      <CardHeader className="space-y-1">
        <TitreCarte icone={Lock}>{t("bleo.tribus.fermetures.titre", { n: fermetures.length })}</TitreCarte>
        <p className="text-sm text-muted-foreground">{t("bleo.tribus.fermetures.aide")}</p>
      </CardHeader>
      <CardContent className="space-y-4">
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!pret) return;
            agir(async () => {
              await fermerSens(source, receveur, raison);
              setRaison("");
            });
          }}
        >
          <select className={selectClass} value={receveur} onChange={(e) => setReceveur(e.target.value)} aria-label={t("bleo.tribus.fermetures.receveur")}>
            <option value="">{t("bleo.tribus.fermetures.receveur")}</option>
            {tries.map((l) => (
              <option key={l.label_id} value={l.label_id}>
                {l.nom}
              </option>
            ))}
          </select>
          <span className="text-sm">{t("bleo.tribus.fermetures.nePostePas")}</span>
          <select className={selectClass} value={source} onChange={(e) => setSource(e.target.value)} aria-label={t("bleo.tribus.fermetures.source")}>
            <option value="">{t("bleo.tribus.fermetures.source")}</option>
            {tries.map((l) => (
              <option key={l.label_id} value={l.label_id}>
                {l.nom}
              </option>
            ))}
          </select>
          <Input
            className="max-w-xs"
            value={raison}
            onChange={(e) => setRaison(e.target.value)}
            placeholder={t("bleo.tribus.fermetures.raison")}
            aria-label={t("bleo.tribus.fermetures.raison")}
          />
          <Button type="submit" size="sm" variant="destructive-outline" disabled={!pret || enCours}>
            <Lock aria-hidden />
            {t("bleo.tribus.fermetures.fermer")}
          </Button>
        </form>

        {fermetures.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("bleo.tribus.fermetures.aucune")}</p>
        ) : (
          <Tableau minWidth="36rem">
            <EnteteTableau>
              <th className={TH}>{t("bleo.tribus.fermetures.colReceveur")}</th>
              <th className={TH}>{t("bleo.tribus.fermetures.colSource")}</th>
              <th className={TH}>{t("bleo.tribus.fermetures.colRaison")}</th>
              <th className={TH}>{t("bleo.tribus.fermetures.depuis")}</th>
              <th className={TH} />
            </EnteteTableau>
            <tbody>
              {fermetures.map((f) => (
                <Ligne key={cleSens(f.label_source_id, f.label_receveur_id)}>
                  <td className={cn(TD, "font-medium")}>{nom.get(f.label_receveur_id) ?? "?"}</td>
                  <td className={TD}>{nom.get(f.label_source_id) ?? "?"}</td>
                  <td className={TD}>{f.raison ?? "—"}</td>
                  <td className={TD}>{formaterQuand(f.cree_le, i18n.language)}</td>
                  <td className={cn(TD, "text-right")}>
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      disabled={enCours}
                      onClick={() => agir(() => rouvrirSens(f.label_source_id, f.label_receveur_id))}
                    >
                      <Unlock aria-hidden />
                      {t("bleo.tribus.fermetures.rouvrir")}
                    </Button>
                  </td>
                </Ligne>
              ))}
            </tbody>
          </Tableau>
        )}
      </CardContent>
    </Card>
  );
}
