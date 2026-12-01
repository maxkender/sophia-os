import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Layers, Play, RotateCw, ShieldCheck, Shuffle } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { EditeurPrompt } from "@/features/chaine/EditeurPrompt";
import { cn } from "@/lib/utils";
import { lancerContenusABlanc, listerApplications, listerLabels, listerSlideshowsLabelABlanc } from "./api";
import { creerAnglePlacement, listerAnglesPlacement, modifierTexteAngle, type AnglePlacement } from "./apiAngles";
import { listerLiensLabels } from "./apiMultiApp";
import { clePromptPlacement } from "./applications";
import { iaBloqueeParLaNuit, type AssignationABlancLog } from "./assignationABlanc";
import { MiniatureSlide, ResultatContenus } from "./ContenusABlancCard";
import { ordonnerLabels, tirerAuHasard, type SlideshowABlanc } from "./contenusABlanc";
import {
  actionAngle,
  basculerLabel,
  bornerParLabel,
  creerFile,
  type FileLabels,
  MAX_PAR_LABEL,
  PAR_LABEL_DEFAUT,
} from "./iterationLabels";
import { LANGUES_CIBLES, nomLangue } from "./langues";
import { applicationsDuLabel } from "./multiApp";

const selectClass =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

/**
 * 30/11 (Max) : « Tester plusieurs labels et itérer ». Comme « Tester la
 * notation et le placement », mais plusieurs labels d'une application en même
 * temps (quelques slideshows au hasard par label, un appel serveur par label),
 * et sur la même page : l'angle de chaque label et le placement de toute
 * l'application, modifiables puis relancés. Les tests n'écrivent rien ; les
 * angles et le placement enregistrés ici sont les vrais (toute l'OS, la nuit
 * comprise).
 */
export function IterationLabelsCard() {
  const { t } = useTranslation();
  const applications = useQuery({ queryKey: ["applications"], queryFn: listerApplications });
  const apps = applications.data ?? [];
  const [applicationChoisie, setApplicationChoisie] = React.useState("");
  const app = apps.find((a) => a.id === applicationChoisie) ?? apps[0];
  const applicationId = app?.id ?? "";

  const labels = useQuery({ queryKey: ["labels"], queryFn: () => listerLabels(), staleTime: 60_000 });
  const liens = useQuery({ queryKey: ["label-applications"], queryFn: listerLiensLabels, retry: false });
  const labelsOrdonnes = React.useMemo(() => {
    const liste = labels.data ?? [];
    const servis = new Set(
      liens.data ? liste.filter((l) => applicationsDuLabel(l.id, liens.data).includes(applicationId)).map((l) => l.id) : [],
    );
    return ordonnerLabels(liste, servis);
  }, [labels.data, liens.data, applicationId]);

  const [labelIds, setLabelIds] = React.useState<string[]>([]);
  const [parLabel, setParLabel] = React.useState(PAR_LABEL_DEFAUT);
  const [langue, setLangue] = React.useState("");
  const [tousLesLabels, setTousLesLabels] = React.useState(false);
  // Chaque clic sur « Tout lancer » / « Tout relancer » relance les sections.
  const [lancement, setLancement] = React.useState(0);
  const nuit = iaBloqueeParLaNuit();

  const visibles = tousLesLabels ? labelsOrdonnes : labelsOrdonnes.filter((l) => l.sert || labelIds.includes(l.id));
  const choisis = labelIds.map((id) => labelsOrdonnes.find((l) => l.id === id)).filter((l): l is NonNullable<typeof l> => !!l);
  // Une seule file pour toute la page : les labels lancés ensemble passent chacun leur tour.
  const file = React.useRef<FileLabels>(creerFile()).current;

  return (
    <div className="space-y-4">
      <Card className="border-primary/30">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Layers className="size-4 text-primary" />
            {t("iterationLabels.title")}
          </CardTitle>
          <CardDescription>{t("iterationLabels.subtitle")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-start gap-2 rounded-md bg-success/10 p-3 text-sm text-success">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            <span>{t("iterationLabels.garantie")}</span>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-2">
              <Label htmlFor="itApplication">{t("contenusABlanc.application")}</Label>
              <select
                id="itApplication"
                className={selectClass}
                value={applicationId}
                onChange={(e) => {
                  setApplicationChoisie(e.target.value);
                  setLabelIds([]);
                }}
              >
                {apps.length === 0 && <option value="">{t("contenusABlanc.aucuneApplication")}</option>}
                {apps.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nom || a.slug}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="itParLabel">{t("iterationLabels.parLabel", { max: MAX_PAR_LABEL })}</Label>
              <Input
                id="itParLabel"
                type="number"
                min={1}
                max={MAX_PAR_LABEL}
                value={parLabel}
                onChange={(e) => setParLabel(bornerParLabel(Number(e.target.value)))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="itLangue">{t("contenusABlanc.langue")}</Label>
              <select id="itLangue" className={selectClass} value={langue} onChange={(e) => setLangue(e.target.value)}>
                <option value="">{t("contenusABlanc.langueSource")}</option>
                {LANGUES_CIBLES.map((l) => (
                  <option key={l} value={l}>
                    {nomLangue(l)} ({l})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Label>{t("iterationLabels.labels", { n: labelIds.length })}</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2 text-xs"
                  disabled={visibles.length === 0}
                  onClick={() => setLabelIds((prev) => [...prev, ...visibles.map((l) => l.id).filter((id) => !prev.includes(id))])}
                >
                  {t("iterationLabels.toutCocher")}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="h-7 px-2 text-xs"
                  disabled={labelIds.length === 0}
                  onClick={() => setLabelIds([])}
                >
                  {t("iterationLabels.toutDecocher")}
                </Button>
              </div>
              <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <input type="checkbox" checked={tousLesLabels} onChange={(e) => setTousLesLabels(e.target.checked)} />
                {t("iterationLabels.tousLesLabels")}
              </label>
            </div>
            <div className="flex flex-wrap gap-1.5" data-testid="labels-iteration">
              {visibles.map((l) => {
                const coche = labelIds.includes(l.id);
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLabelIds((prev) => basculerLabel(prev, l.id))}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs transition-colors",
                      coche ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted",
                    )}
                  >
                    {l.nom}
                  </button>
                );
              })}
              {visibles.length === 0 && (
                <p className="text-xs text-muted-foreground">{t("iterationLabels.aucunLabel")}</p>
              )}
            </div>
          </div>

          {nuit && <p className="text-xs text-warning">{t("contenusABlanc.nuit")}</p>}
          <Button
            type="button"
            disabled={!applicationId || choisis.length === 0 || nuit}
            onClick={() => setLancement((n) => n + 1)}
          >
            {lancement > 0 ? <RotateCw className="size-4" /> : <Play className="size-4" />}
            {lancement > 0 ? t("iterationLabels.toutRelancer") : t("iterationLabels.toutLancer")}
          </Button>
        </CardContent>
      </Card>

      {app && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("iterationLabels.placementTitre", { app: app.nom || app.slug })}</CardTitle>
            <CardDescription>{t("iterationLabels.placementDesc")}</CardDescription>
          </CardHeader>
          <CardContent>
            <details className="rounded-md border p-3">
              <summary className="cursor-pointer text-sm font-medium">{t("iterationLabels.placementOuvrir")}</summary>
              <div className="mt-3">
                <EditeurPrompt key={clePromptPlacement(app.slug)} cle={clePromptPlacement(app.slug)} rows={16} nu />
              </div>
            </details>
          </CardContent>
        </Card>
      )}

      {choisis.map((l) => (
        <SectionLabel
          key={`${applicationId}-${l.id}`}
          applicationId={applicationId}
          labelId={l.id}
          labelNom={l.nom}
          sert={l.sert}
          parLabel={parLabel}
          langue={langue || null}
          lancement={lancement}
          nuit={nuit}
          file={file}
        />
      ))}
    </div>
  );
}

function SectionLabel({
  applicationId,
  labelId,
  labelNom,
  sert,
  parLabel,
  langue,
  lancement,
  nuit,
  file,
}: {
  applicationId: string;
  labelId: string;
  labelNom: string;
  sert: boolean;
  parLabel: number;
  langue: string | null;
  lancement: number;
  nuit: boolean;
  file: FileLabels;
}) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const slideshows = useQuery({
    queryKey: ["slideshows-a-blanc", labelId, ""],
    queryFn: () => listerSlideshowsLabelABlanc(labelId, ""),
  });
  const liste = React.useMemo(() => slideshows.data ?? [], [slideshows.data]);
  const [choisis, setChoisis] = React.useState<SlideshowABlanc[]>([]);
  // Le premier tirage dès que la liste arrive, puis à chaque changement du nombre par label.
  React.useEffect(() => {
    if (liste.length > 0) setChoisis(tirerAuHasard(liste, parLabel));
  }, [liste, parLabel]);

  const angles = useQuery({ queryKey: ["angles-placement"], queryFn: listerAnglesPlacement, retry: false });
  const anglesPaire = (angles.data ?? []).filter((a) => a.label_id === labelId && a.application_id === applicationId);
  const actif = anglesPaire.find((a) => a.statut === "actif") ?? null;
  const nbTest = anglesPaire.filter((a) => a.statut === "test").length;

  const [logs, setLogs] = React.useState<AssignationABlancLog[]>([]);
  const tester = useMutation({
    mutationFn: () => {
      setLogs([]);
      const ids = choisis.map((c) => c.id);
      const log = (ligne: AssignationABlancLog) => setLogs((prev) => [...prev, ligne]);
      return file(
        () => lancerContenusABlanc(applicationId, ids, langue, log),
        () => log({ at: new Date().toISOString(), detail: t("iterationLabels.enFile") }),
      );
    },
  });

  // « Tout lancer » sur la carte du haut : chaque section se lance avec ses slideshows.
  const dernierLancement = React.useRef(0);
  React.useEffect(() => {
    if (lancement === 0 || lancement === dernierLancement.current || choisis.length === 0 || nuit) return;
    dernierLancement.current = lancement;
    tester.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lancement, choisis.length, nuit]);

  return (
    <Card data-testid={`section-label-${labelId}`}>
      <CardHeader className="pb-2">
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          {labelNom}
          {!sert && <Badge variant="neutral">{t("iterationLabels.neSertPas")}</Badge>}
          {tester.isSuccess && <Badge variant="secondary">{t("iterationLabels.teste")}</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {slideshows.isLoading && <p className="text-xs text-muted-foreground">{t("contenusABlanc.chargement")}</p>}
            {!slideshows.isLoading && liste.length === 0 && (
              <p className="text-xs text-muted-foreground">{t("contenusABlanc.aucunSlideshow")}</p>
            )}
            {choisis.map((s) => (
              <div key={s.id} className="flex w-28 flex-col items-start gap-1">
                <div className="[&_img]:w-28 [&_span]:w-28">
                  <MiniatureSlide url={s.slides?.[0]} titre={s.titre} />
                </div>
                <p className="w-full truncate text-[11px] text-muted-foreground" title={s.titre ?? ""}>
                  {s.titre || "—"}
                </p>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={liste.length === 0 || tester.isPending}
              onClick={() => setChoisis(tirerAuHasard(liste, parLabel))}
            >
              <Shuffle className="size-4" />
              {t("iterationLabels.retirer")}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={choisis.length === 0 || tester.isPending || nuit}
              onClick={() => tester.mutate()}
            >
              {tester.isSuccess || tester.isError ? <RotateCw className="size-4" /> : <Play className="size-4" />}
              {tester.isPending
                ? t("contenusABlanc.enCours")
                : tester.isSuccess || tester.isError
                  ? t("iterationLabels.relancer")
                  : t("iterationLabels.lancer")}
            </Button>
          </div>
        </div>

        {sert ? (
          <EditeurAngle
            key={`${angles.isSuccess}-${actif?.id ?? "aucun"}`}
            actif={actif}
            nbTest={nbTest}
            charge={angles.isSuccess}
            onEnregistrer={async (texte) => {
              const action = actionAngle(actif, texte);
              if (action.type === "modifier") await modifierTexteAngle(action.id, texte);
              else if (action.type === "creer") await creerAnglePlacement(labelId, applicationId, texte, "actif");
              await queryClient.invalidateQueries({ queryKey: ["angles-placement"] });
            }}
          />
        ) : (
          <p className="text-xs text-muted-foreground">{t("iterationLabels.angleNeSertPas")}</p>
        )}

        {(tester.isPending || logs.length > 0) && (
          <details className="rounded-md border bg-muted/20 p-2 text-[11px]" open={tester.isPending}>
            <summary className="cursor-pointer text-xs text-muted-foreground">
              {t("aBlanc.logs")}
              {tester.isPending ? ` — ${t("contenusABlanc.enCours")}` : ""}
            </summary>
            <div className="mt-1 max-h-40 overflow-y-auto font-mono leading-relaxed">
              {logs.map((l, i) => (
                <p key={`${l.at}-${i}`} className={cn(l.statut === "echec" && "text-destructive")}>
                  <span className="text-muted-foreground">{new Date(l.at).toLocaleTimeString()}</span> {l.detail}
                </p>
              ))}
            </div>
          </details>
        )}
        {tester.isError && <p className="text-sm text-destructive">{(tester.error as Error).message}</p>}
        {tester.isSuccess && (
          <ResultatContenus r={tester.data} slidesParContenu={new Map(choisis.map((c) => [c.id, c.slides ?? []]))} />
        )}
      </CardContent>
    </Card>
  );
}

function EditeurAngle({
  actif,
  nbTest,
  charge,
  onEnregistrer,
}: {
  actif: AnglePlacement | null;
  nbTest: number;
  charge: boolean;
  onEnregistrer: (texte: string) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [texte, setTexte] = React.useState(actif?.texte ?? "");
  const enregistrer = useMutation({ mutationFn: () => onEnregistrer(texte) });
  const action = actionAngle(actif, texte);
  return (
    <div className="space-y-2 rounded-md border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-sm">{actif ? t("iterationLabels.angleActif") : t("iterationLabels.angleAucun")}</Label>
        {nbTest > 0 && (
          <span className="text-xs text-muted-foreground">{t("iterationLabels.anglesEnTest", { count: nbTest })}</span>
        )}
      </div>
      <textarea
        aria-label={t("iterationLabels.angleActif")}
        className="min-h-32 w-full rounded-md border border-input bg-background p-2 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        value={texte}
        disabled={!charge || enregistrer.isPending}
        onChange={(e) => setTexte(e.target.value)}
      />
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          disabled={action.type === "rien" || enregistrer.isPending}
          onClick={() => enregistrer.mutate()}
        >
          {enregistrer.isPending ? t("iterationLabels.enregistrement") : t("iterationLabels.angleEnregistrer")}
        </Button>
        <span className="text-xs text-muted-foreground">{t("iterationLabels.angleNote")}</span>
      </div>
      {enregistrer.isSuccess && action.type === "rien" && (
        <p className="text-xs text-success">{t("iterationLabels.angleEnregistre")}</p>
      )}
      {enregistrer.isError && <p className="text-xs text-destructive">{(enregistrer.error as Error).message}</p>}
    </div>
  );
}
