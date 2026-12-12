import * as React from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ArrowLeft, ExternalLink, ImageOff } from "lucide-react";

import { trierApplications } from "@/components/brand/identiteApplications";
import { LogoApplication } from "@/components/brand/LogoApplication";
import { BarChart, type PointBarre } from "@/components/charts/BarChart";
import { abrege, exact } from "@/components/charts/echelle";
import { InlineBar } from "@/components/charts/InlineBar";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Segments } from "@/components/ui/segments";
import { StatGroup, StatTile } from "@/components/ui/stat";
import { listerLabels, majLabel } from "@/features/moteur/api";
import { listerLabels100Podz } from "@/features/moteur/apiAngles";
import { useApplication } from "@/features/moteur/ApplicationContext";
import { nomApplication } from "@/features/moteur/applications";
import { AnglesDuLabel } from "@/features/moteur/labels/AnglesDuLabel";
import { DetailLabel } from "@/features/moteur/labels/DetailLabel";
import { FormeLabel } from "@/features/moteur/labels/GrilleLabels";
import {
  aTester,
  FENETRE_EXEMPLES_JOURS,
  FENETRE_JOURS,
  jourDeParis,
  languesDesExemples,
  LANGUES_PRIORITAIRES,
  dureeRemakes,
  lirePageLabel,
  lireRemakesLabels,
  lireStocksLabels,
  languesDuStock,
  recoltesRestantes,
  serieJours,
  type ExempleLabel,
  type PageLabel,
  type RemakesLabel,
} from "@/features/moteur/labels/pageLabel";
import { ReferencesLabel } from "@/features/moteur/labels/ReferencesLabel";
import { drapeauLangue, nomLangue } from "@/features/moteur/langues";
import { applicationsDuLabel } from "@/features/moteur/multiApp";
import { estLabelNeuf } from "@/features/moteur/multiapp/angles";
import { LabelApplications } from "@/features/moteur/multiapp/LabelApplications";
import { useLabelsApplications } from "@/features/moteur/multiapp/useLabelsApplications";
import { SEUIL_STOCK_JOURS } from "@/features/moteur/pilotage";
import { Aide, BarreReserve } from "@/features/moteur/repartition/graphes";
import type { Label as LabelMoteur, LabelGenre } from "@/features/moteur/types";
import { cn } from "@/lib/utils";
import { localeDate } from "@/locales/localeDate";

const TH = "pb-2 pr-4 text-left text-[11px] font-medium uppercase tracking-wide text-muted-foreground last:pr-0";
const TD = "py-1.5 pr-4 align-middle last:pr-0";

type ApplicationListee = ReturnType<typeof useApplication>["applications"][number];
type Mesure = "vues" | "mediane" | "posts";
/** Un post de moins de 3 jours n'a pas fini de monter : ses jours sont dessinés en provisoire. */
const JOURS_PROVISOIRES = 3;

function Evolution({ page }: { page: PageLabel }) {
  const { t, i18n } = useTranslation();
  const langue = localeDate(i18n.language);
  const [mesure, setMesure] = React.useState<Mesure>("vues");
  const jours = React.useMemo(() => serieJours(page.jours, jourDeParis()), [page.jours]);
  const points: PointBarre[] = jours.map((j, i) => {
    const date = new Date(`${j.jour}T12:00:00Z`);
    return {
      key: j.jour,
      axisLabel: date.toLocaleDateString(langue, { day: "numeric", month: "short", timeZone: "UTC" }),
      tooltipTitle: date.toLocaleDateString(langue, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }),
      value: mesure === "vues" ? j.vues : mesure === "posts" ? j.posts : j.mediane,
      provisional: i >= jours.length - JOURS_PROVISOIRES,
      detail: t("labelsPage.page.evolutionDetail", {
        posts: exact(j.posts, langue),
        vues: exact(j.vues, langue),
        mediane: j.mediane === null ? "—" : exact(j.mediane, langue),
      }),
    };
  });
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1.5">
            <CardTitle>{t("labelsPage.page.evolutionTitre")}</CardTitle>
            <CardDescription>{t("labelsPage.page.evolutionDesc", { jours: FENETRE_JOURS })}</CardDescription>
          </div>
          <Segments
            libelle={t("labelsPage.page.mesure")}
            actif={mesure}
            onChange={setMesure}
            options={(["vues", "mediane", "posts"] as const).map((cle) => ({ cle, contenu: t(`labelsPage.page.mesures.${cle}`) }))}
          />
        </div>
      </CardHeader>
      <CardContent>
        {page.jours.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("labelsPage.page.aucunPost", { jours: FENETRE_JOURS })}</p>
        ) : (
          <BarChart
            points={points}
            valueLabel={t(`labelsPage.page.mesures.${mesure}`)}
            provisionalLabel={t("labelsPage.page.provisoire")}
            formatTick={(n) => abrege(n, langue)}
            formatValue={(n) => exact(n, langue)}
            ariaLabel={t("labelsPage.page.evolutionTitre")}
          />
        )}
      </CardContent>
    </Card>
  );
}

/** Un post en entier : toutes ses slides dans l'ordre, la slide de l'application encadrée. */
function Exemple({ exemple, applications }: { exemple: ExempleLabel; applications: readonly ApplicationListee[] }) {
  const { t, i18n } = useTranslation();
  const langue = localeDate(i18n.language);
  const app = applications.find((a) => a.id === exemple.applicationId) ?? null;
  const nomApp = app ? nomApplication(app) : t("labelsPage.page.appli");
  const slideAppli = exemple.slides.find((s) => s.appli);
  return (
    <article className="space-y-2 rounded-lg border bg-background p-3" data-testid={`exemple-${exemple.id}`}>
      <header className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
        <span className="text-sm font-semibold tabular-nums">{t("labelsPage.page.exempleVues", { vues: abrege(exemple.vues, langue) })}</span>
        {exemple.handle && <span className="text-muted-foreground">@{exemple.handle}</span>}
        {exemple.publieAt && (
          <span className="text-muted-foreground">
            {new Date(exemple.publieAt).toLocaleDateString(langue, { day: "numeric", month: "short" })}
          </span>
        )}
        {app && (
          <span className="inline-flex items-center gap-1 text-muted-foreground">
            <LogoApplication slug={app.slug} taille="xs" decoratif />
            {slideAppli
              ? t("labelsPage.page.slideAppliEn", { app: nomApp, n: slideAppli.position, total: exemple.slides.length })
              : nomApp}
          </span>
        )}
        {exemple.publieUrl && (
          <a
            href={exemple.publieUrl}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline"
          >
            {t("labelsPage.page.voirTikTok")}
            <ExternalLink className="size-3" aria-hidden />
          </a>
        )}
      </header>
      {slideAppli?.texte && (
        <p className="text-xs text-muted-foreground" data-testid={`texte-appli-${exemple.id}`}>
          <span className="font-medium text-foreground">{t("labelsPage.page.slideAppli", { app: nomApp })} : </span>
          <span dir="auto">« {slideAppli.texte} »</span>
        </p>
      )}
      {exemple.slides.length === 0 ? (
        <p className="text-xs text-muted-foreground">{t("labelsPage.page.sansSlide")}</p>
      ) : (
        <ol className="flex gap-2 overflow-x-auto p-1">
          {exemple.slides.map((s) => (
            <li
              key={s.position}
              data-appli={s.appli || undefined}
              className={cn(
                "relative aspect-[9/16] w-36 shrink-0 overflow-hidden rounded-md bg-muted",
                s.appli && "ring-2 ring-primary ring-offset-2 ring-offset-background",
              )}
            >
              {s.url ? (
                <img src={s.url} alt="" loading="lazy" className="size-full object-cover" />
              ) : (
                <div className="flex size-full items-center justify-center text-muted-foreground">
                  <ImageOff className="size-4" aria-hidden />
                </div>
              )}
              {s.texte && (
                <p
                  dir="auto"
                  className="absolute inset-x-1.5 top-1/2 max-h-[80%] -translate-y-1/2 overflow-hidden whitespace-pre-line break-words text-center text-[10px] font-semibold leading-snug text-white [text-shadow:0_0_3px_rgb(0_0_0),0_1px_2px_rgb(0_0_0)]"
                >
                  {s.texte}
                </p>
              )}
              <span className="absolute left-1 top-1 rounded bg-black/60 px-1 text-[10px] tabular-nums text-white">{s.position}</span>
              {s.appli && (
                <Badge size="sm" className="absolute bottom-1 left-1">
                  {t("labelsPage.page.slideAppli", { app: nomApp })}
                </Badge>
              )}
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}

function Exemples({ page, applications }: { page: PageLabel; applications: readonly ApplicationListee[] }) {
  const { t } = useTranslation();
  const disponibles = React.useMemo(() => languesDesExemples(page.exemples), [page.exemples]);
  // L'anglais et le français sont toujours proposés, même sans post : on voit qu'il n'y en a pas.
  const langues = React.useMemo(
    () => [...LANGUES_PRIORITAIRES, ...disponibles.filter((l) => !(LANGUES_PRIORITAIRES as readonly string[]).includes(l))],
    [disponibles],
  );
  const [choisie, setChoisie] = React.useState<string | null>(null);
  const langue = choisie ?? disponibles[0] ?? LANGUES_PRIORITAIRES[0];
  const exemples = page.exemples.filter((e) => e.langue === langue);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("labelsPage.page.exemplesTitre")}</CardTitle>
        <CardDescription>{t("labelsPage.page.exemplesDesc", { jours: FENETRE_EXEMPLES_JOURS })}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Segments
          libelle={t("labelsPage.page.exemplesLangue")}
          actif={langue}
          onChange={setChoisie}
          options={langues.map((l) => ({
            cle: l,
            contenu: (
              <span className={cn(!disponibles.includes(l) && "opacity-50")}>
                {drapeauLangue(l)} {nomLangue(l)}
              </span>
            ),
          }))}
        />
        {exemples.length === 0 ? (
          <p className="text-sm text-muted-foreground" data-testid="exemples-vide">
            {t("labelsPage.page.exemplesAucun", { langue: nomLangue(langue), jours: FENETRE_EXEMPLES_JOURS })}
          </p>
        ) : (
          exemples.map((e) => <Exemple key={e.id} exemple={e} applications={applications} />)
        )}
      </CardContent>
    </Card>
  );
}

function Langues({ page }: { page: PageLabel }) {
  const { t, i18n } = useTranslation();
  const langue = localeDate(i18n.language);
  const max = Math.max(0, ...page.langues.map((l) => l.vues));
  // L'anglais et le français d'abord, puis par vues (l'ordre de la base).
  const lignes = [
    ...LANGUES_PRIORITAIRES.flatMap((p) => page.langues.filter((l) => l.langue === p)),
    ...page.langues.filter((l) => !(LANGUES_PRIORITAIRES as readonly string[]).includes(l.langue)),
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("labelsPage.page.languesTitre")}</CardTitle>
        <CardDescription>{t("labelsPage.page.languesDesc", { jours: FENETRE_JOURS })}</CardDescription>
      </CardHeader>
      <CardContent>
        {lignes.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("labelsPage.page.aucunPost", { jours: FENETRE_JOURS })}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] border-collapse text-sm">
              <thead>
                <tr className="border-b">
                  <th scope="col" className={TH}>{t("labelsPage.page.colLangue")}</th>
                  <th scope="col" className={cn(TH, "text-right")}>{t("labelsPage.page.colPosts")}</th>
                  <th scope="col" className={cn(TH, "text-right")}>{t("labelsPage.page.colComptes")}</th>
                  <th scope="col" className={cn(TH, "text-right")}>{t("labelsPage.page.colMediane")}</th>
                  <th scope="col" className={cn(TH, "text-right")}>{t("labelsPage.page.colPercees")}</th>
                  <th scope="col" className={cn(TH, "text-right")}>{t("labelsPage.page.colVues")}</th>
                  <th scope="col" className={cn(TH, "w-[28%]")}><span className="sr-only">{t("labelsPage.page.colVues")}</span></th>
                </tr>
              </thead>
              <tbody>
                {lignes.map((l) => (
                  <tr key={l.langue} className="border-b border-border/40" data-testid={`langue-${l.langue}`}>
                    <td className={TD}>{drapeauLangue(l.langue)} {nomLangue(l.langue)}</td>
                    <td className={cn(TD, "text-right tabular-nums")}>{exact(l.posts, langue)}</td>
                    <td className={cn(TD, "text-right tabular-nums")}>{exact(l.comptes, langue)}</td>
                    <td className={cn(TD, "text-right tabular-nums")}>{l.mediane === null ? "—" : exact(l.mediane, langue)}</td>
                    <td className={cn(TD, "text-right tabular-nums")}>{exact(l.percees, langue)}</td>
                    <td className={cn(TD, "text-right tabular-nums")}>{abrege(l.vues, langue)}</td>
                    <td className={TD}><InlineBar value={l.vues} max={max} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/** Un seuil de vues en clair : 10 000 → « 10 k ». */
const seuilCourt = (v: number, langue: string) => (v % 1000 === 0 ? `${v / 1000} k` : exact(v, langue));

/**
 * 1017 (Adrien, 08/12) : pour un label 100 % podz, les remakes qu'il reste à son podz (« 770, dont 128 récents ;
 * les 36 à 3 k tout au bout ; à un par jour, environ 2 ans »), ses gagnants à décliner, et « à agir » quand il n'a
 * plus assez des deux.
 */
function RemakesDuLabel({ labelId }: { labelId: string }) {
  const { t, i18n } = useTranslation();
  const langue = localeDate(i18n.language);
  const remakes = useQuery({ queryKey: ["labels-remakes"], queryFn: lireRemakesLabels, staleTime: 5 * 60_000, retry: false });
  const n = (v: number) => exact(v, langue);
  // « 10 k+ : 508 · 5–10 k : 226 · 3–5 k : 36 » : les posts à refaire par palier, du plus haut au plus bas.
  const paliersEnClair = (r: RemakesLabel) =>
    r.paliers
      .map((p, i) =>
        i === 0
          ? t("labelsPage.page.remakesPalierHaut", { seuil: seuilCourt(p.seuil, langue), n: n(p.restants) })
          : t("labelsPage.page.remakesPalier", {
              bas: seuilCourt(p.seuil, langue).replace(" k", ""),
              haut: seuilCourt(r.paliers[i - 1].seuil, langue),
              n: n(p.restants),
            }),
      )
      .join(" · ");
  const titre = (
    <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
      {t("labelsPage.page.remakesTitre")}
      <Aide libelle={t("labelsPage.page.remakesTitre")}>{t("labelsPage.page.remakesAide")}</Aide>
    </p>
  );
  if (remakes.isPending)
    return (
      <div className="space-y-1 bg-card px-4 py-3" data-testid="stock-remakes">
        {titre}
        <p className="text-sm text-muted-foreground">{t("common.loading")}</p>
      </div>
    );
  if (remakes.isError)
    return (
      <div className="space-y-1 bg-card px-4 py-3" data-testid="stock-remakes">
        {titre}
        <p className="text-xs text-destructive">{(remakes.error as Error).message}</p>
      </div>
    );
  const r = remakes.data.find((x) => x.labelId === labelId);
  if (!r) return null;
  const duree = r.joursRestants === null ? null : dureeRemakes(r.joursRestants);
  const parJour = r.parJour.toLocaleString(langue === "fr" ? "fr-FR" : "en-US", { maximumFractionDigits: 1 });
  const semaines = r.semainesGagnants?.toLocaleString(langue === "fr" ? "fr-FR" : "en-US", { maximumFractionDigits: 1 });
  return (
    <div className={cn("space-y-1 bg-card px-4 py-3", r.aAgir && "bg-destructive/5")} data-testid="stock-remakes">
      <div className="flex items-center justify-between gap-2">
        {titre}
        {r.aAgir && (
          <Badge variant="destructive" size="sm" data-testid="remakes-a-agir">
            {t("labelsPage.aAgir")}
          </Badge>
        )}
      </div>
      <p className={cn("text-2xl font-semibold tabular-nums", r.restants === 0 && "text-destructive")}>{n(r.restants)}</p>
      {r.etat === "sans_modele" ? (
        <p className="text-xs text-muted-foreground">{t("labelsPage.page.remakesSansModele")}</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          {[t("labelsPage.page.remakesRecents", { count: r.recents, n: n(r.recents) }), r.restants > 0 ? paliersEnClair(r) : null].filter(Boolean).join(" · ")}
        </p>
      )}
      <p className="text-xs text-muted-foreground" data-testid="remakes-rythme">
        {r.parJour > 0 && duree && r.restants > 0
          ? t("labelsPage.page.remakesRythme", {
              parJour,
              duree: t(`labelsPage.page.duree.${duree.unite}`, {
                count: duree.n,
                n: duree.n.toLocaleString(langue === "fr" ? "fr-FR" : "en-US", { maximumFractionDigits: 1 }),
              }),
              jours: n(r.joursRestants ?? 0),
            })
          : r.parJour > 0
            ? t("labelsPage.page.remakesRythmeSeul", { parJour })
            : t("labelsPage.page.remakesSansRythme")}
      </p>
      <p className="text-xs text-muted-foreground">
        {t("labelsPage.page.remakesGagnants", { count: r.famillesEnBoite, n: n(r.famillesEnBoite) })}
        {semaines !== undefined && r.famillesEnBoite > 0 && ` · ${t("labelsPage.page.remakesSemaines", { n: semaines })}`}
      </p>
      {r.aAgir && r.aAgirRaison && (
        <p className="text-xs font-medium text-destructive" data-testid="remakes-a-agir-raison">
          {r.aAgirRaison}
        </p>
      )}
    </div>
  );
}

/**
 * Ce qu'il reste au label, aux règles du tirage : les posts encore à tester (imports, ou remakes et full tests
 * pour un label de podz), pour un label 100 % podz les remakes qu'il reste à son podz (1017) et, par langue, les
 * récoltes qu'il reste (gagnants jamais postés dans la langue).
 */
function StockTirage({ labelId, centPodz }: { labelId: string; centPodz: boolean }) {
  const { t, i18n } = useTranslation();
  const langue = localeDate(i18n.language);
  const stocks = useQuery({ queryKey: ["labels-stock", labelId], queryFn: () => lireStocksLabels(labelId), staleTime: 5 * 60_000 });
  if (stocks.isPending) return <p className="text-sm text-muted-foreground">{t("common.loading")}</p>;
  if (stocks.isError) return <p className="text-sm text-destructive">{(stocks.error as Error).message}</p>;
  const s = stocks.data.get(labelId);
  if (!s) return null;
  const n = (v: number) => exact(v, langue);
  const total = aTester(s);
  const recoltes = recoltesRestantes(s);
  const langues = languesDuStock(s);
  const max = Math.max(0, ...langues.map((l) => l.aPrendre));
  // Un label 100 % podz n'a pas d'import : on détaille ses contenus de podz. Un label mixte montre les deux.
  const detail = [
    !centPodz || s.imports > 0 ? t("labelsPage.page.stockImports", { n: n(s.imports), frais: n(s.importsFrais) }) : null,
    centPodz || s.remakes > 0 ? t("labelsPage.page.stockRemakes", { n: n(s.remakes) }) : null,
    centPodz || s.fullTests > 0 ? t("labelsPage.page.stockFullTests", { n: n(s.fullTests) }) : null,
    s.autresPodz > 0 ? t("labelsPage.page.stockAutresPodz", { n: n(s.autresPodz) }) : null,
  ].filter(Boolean);
  return (
    <div className="space-y-4">
      <div className={cn("grid gap-px overflow-hidden rounded-lg border bg-border/70 sm:grid-cols-2", centPodz && "lg:grid-cols-3")}>
        <div className="space-y-1 bg-card px-4 py-3" data-testid="stock-a-tester">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t("labelsPage.page.stockATester")}</p>
          <p className={cn("text-2xl font-semibold tabular-nums", total === 0 && "text-destructive")}>{n(total)}</p>
          <p className="text-xs text-muted-foreground">{detail.join(" · ")}</p>
          <p className="text-xs text-muted-foreground">
            {t("labelsPage.page.stockTestsRestants", { n: n(s.testsRestants) })}
            {s.importsTropVieux > 0 && ` · ${t("labelsPage.page.stockTropVieux", { n: n(s.importsTropVieux) })}`}
          </p>
        </div>
        {centPodz && <RemakesDuLabel labelId={labelId} />}
        <div className="space-y-1 bg-card px-4 py-3" data-testid="stock-recoltes">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{t("labelsPage.page.stockRecoltes")}</p>
          <p className={cn("text-2xl font-semibold tabular-nums", recoltes === 0 && "text-destructive")}>{n(recoltes)}</p>
          <p className="text-xs text-muted-foreground">{t("labelsPage.page.stockRecoltesDetail", { langues: langues.length })}</p>
        </div>
      </div>
      {langues.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("labelsPage.page.stockSansCompte")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-sm">
            <thead>
              <tr className="border-b">
                <th scope="col" className={TH}>{t("labelsPage.page.colLangue")}</th>
                <th scope="col" className={cn(TH, "text-right")}>{t("labelsPage.page.colComptes")}</th>
                <th scope="col" className={cn(TH, "text-right")}>{t("labelsPage.page.colGagnants")}</th>
                <th scope="col" className={cn(TH, "text-right")}>{t("labelsPage.page.colRecoltes")}</th>
                <th scope="col" className={cn(TH, "w-[36%]")}><span className="sr-only">{t("labelsPage.page.colRecoltes")}</span></th>
              </tr>
            </thead>
            <tbody>
              {langues.map((l) => (
                <tr key={l.langue} className="border-b border-border/40" data-testid={`recolte-${l.langue}`}>
                  <td className={TD}>{drapeauLangue(l.langue)} {nomLangue(l.langue)}</td>
                  <td className={cn(TD, "text-right tabular-nums")}>{n(l.comptes)}</td>
                  <td className={cn(TD, "text-right tabular-nums text-muted-foreground")}>{n(l.gagnants)}</td>
                  <td className={cn(TD, "text-right font-medium tabular-nums", l.aPrendre === 0 && "text-destructive")}>{n(l.aPrendre)}</td>
                  <td className={TD}><InlineBar value={l.aPrendre} max={max} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stock({ label, servies, applications, centPodz }: { label: LabelMoteur; servies: ApplicationListee[]; applications: ApplicationListee[]; centPodz: boolean }) {
  const { t, i18n } = useTranslation();
  const langue = localeDate(i18n.language);
  const multi = useLabelsApplications(null);
  const reserves = multi.reservesParLabel?.get(label.id);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {t("labelsPage.page.stockTitre")}
          <Aide libelle={t("labelsPage.page.stockTitre")}>{t("labelsPage.page.stockAide", { seuil: SEUIL_STOCK_JOURS })}</Aide>
        </CardTitle>
        <CardDescription>{t("labelsPage.page.stockDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <StockTirage labelId={label.id} centPodz={centPodz} />
        <p className="border-t pt-3 text-[11px] font-medium text-muted-foreground">{t("labelsPage.page.stockJoursTitre")}</p>
        {servies.length === 0 && <p className="text-sm text-warning-foreground">{t("labelsPage.aucuneAppli")}</p>}
        {servies.map((a) => {
          const r = reserves?.get(a.id);
          const jours = r?.reserve_jours;
          return (
            <div key={a.id} className="flex flex-wrap items-center gap-x-6 gap-y-2" data-testid={`stock-${a.slug}`}>
              <span className="flex w-32 shrink-0 items-center gap-2 text-sm font-medium">
                <LogoApplication slug={a.slug} taille="sm" decoratif />
                {nomApplication(a)}
              </span>
              {typeof jours === "number" ? (
                <>
                  <span className={cn("w-24 shrink-0 text-xl font-semibold tabular-nums", jours < SEUIL_STOCK_JOURS && "text-destructive")}>
                    {t("labelsPage.grille.jours", { n: jours.toLocaleString(langue, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })}
                  </span>
                  <span className="w-40 shrink-0">
                    <BarreReserve jours={jours} seuil={SEUIL_STOCK_JOURS} libelleSeuil={t("pilotage.seuilStock", { n: SEUIL_STOCK_JOURS })} />
                  </span>
                </>
              ) : (
                <span className="text-sm text-muted-foreground">{r ? t("labels.reserveAucunCompte") : "—"}</span>
              )}
              {r && (
                <span className="text-xs text-muted-foreground">
                  {t("labelsPage.page.stockDetail", {
                    prets: exact(Number(r.contenus_prets), langue),
                    restants: exact(Math.round(Number(r.passages_restants)), langue),
                    demande: Number(r.demande_jour).toLocaleString(langue, { maximumFractionDigits: 1 }),
                    comptes: exact(Number(r.comptes), langue),
                  })}
                </span>
              )}
            </div>
          );
        })}
        {multi.multiDispo && multi.liens && (
          <div className="space-y-1.5 border-t pt-3">
            <p className="text-[11px] font-medium text-muted-foreground">{t("labelsPage.applisServies")}</p>
            <LabelApplications
              labelId={label.id}
              labelNom={label.nom}
              applications={applications}
              liens={multi.liens}
              reserves={reserves}
              applicationSelectionneeId={null}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * 08/12 : la page d'un label, ouverte depuis sa carte de la grille. Ce qu'il fait (vues, médiane, forme), son
 * évolution sur 30 jours, ses posts les plus vus par langue avec la slide où l'application est placée (anglais et
 * français d'abord), ses angles par application, son stock en jours, ses langues, ses comptes et ses références.
 */
export function AdminLabelPage() {
  const { id } = useParams<{ id: string }>();
  const { t } = useTranslation();
  const retour = (
    <Link to="/admin/labels" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-3.5" aria-hidden />
      {t("labelsPage.page.retour")}
    </Link>
  );
  return <FicheLabel id={id} retour={retour} />;
}

/**
 * La fiche d'un label, telle que sa page la montre. 11/12 (Max) : la Bible l'ouvre aussi dans un panneau, depuis le
 * titre d'un label des propositions ; on la ferme et on retrouve la Bible où on l'avait laissée. `retour` : le lien
 * de la page (rien dans le panneau, qui a sa croix).
 */
export function FicheLabel({ id, retour = null }: { id: string | undefined; retour?: React.ReactNode }) {
  const { t, i18n } = useTranslation();
  const langue = localeDate(i18n.language);
  const qc = useQueryClient();
  const { applications: applicationsBrutes } = useApplication();
  const applications = React.useMemo(() => trierApplications(applicationsBrutes, (a) => a.slug), [applicationsBrutes]);
  const labels = useQuery({ queryKey: ["labels", "tous"], queryFn: () => listerLabels() });
  const multi = useLabelsApplications(null);
  const page = useQuery({ queryKey: ["label-page", id], queryFn: () => lirePageLabel(id!), enabled: Boolean(id), staleTime: 5 * 60_000 });
  const podz = useQuery({ queryKey: ["labels-100-podz"], queryFn: listerLabels100Podz });
  const changerGenre = useMutation({
    mutationFn: (genre: LabelGenre) => majLabel(id!, { genre }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["labels"] }),
  });

  const label = labels.data?.find((l) => l.id === id);
  if (labels.isPending) return <p className="text-sm text-muted-foreground">{t("common.loading")}</p>;
  if (labels.isError) return <p className="text-sm text-destructive">{(labels.error as Error).message}</p>;
  if (!label) {
    return (
      <div className="space-y-3">
        {retour}
        <p className="text-sm text-destructive">{t("labelsPage.page.introuvable")}</p>
      </div>
    );
  }

  const idsServies = multi.liens ? applicationsDuLabel(label.id, multi.liens) : [];
  const servies = applications.filter((a) => idsServies.includes(a.id));
  const ligne100Podz = podz.data?.find((l) => l.label_id === label.id);
  const d = page.data;
  const recents = d ? serieJours(d.jours, jourDeParis()) : [];
  const posts = recents.reduce((s, j) => s + j.posts, 0);
  const vues = recents.reduce((s, j) => s + j.vues, 0);
  const percees = d ? d.langues.reduce((s, l) => s + l.percees, 0) : 0;
  const comptes = d ? d.langues.reduce((s, l) => s + l.comptes, 0) : 0;

  return (
    <div className="space-y-6">
      {retour}
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: label.couleur ?? "#888" }} aria-hidden />
            <span className="font-mono">{label.nom}</span>
            {estLabelNeuf(label.created_at) && <Badge variant="destructive" size="sm">{t("labelsPage.neuf")}</Badge>}
            {ligne100Podz && <Badge variant="info" size="sm" title={t("labelsPage.centPodzAide")}>{t("labelsPage.centPodz")}</Badge>}
            <span className="flex items-center gap-1">
              {servies.map((a) => (
                <LogoApplication key={a.id} slug={a.slug} taille="sm" />
              ))}
            </span>
          </span>
        }
        actions={
          <>
            <label className="flex items-center gap-1.5 text-xs text-muted-foreground">
              {t("labels.genre")}
              <select
                className="h-8 rounded-md border border-input bg-background px-2 text-xs"
                value={label.genre === "homme" || label.genre === "femme" ? label.genre : ""}
                disabled={changerGenre.isPending}
                onChange={(e) => changerGenre.mutate(e.target.value as LabelGenre)}
              >
                {label.genre !== "homme" && label.genre !== "femme" && <option value="" disabled>{t("labels.genreAChoisir")}</option>}
                <option value="femme">{t("labels.genreFemme")}</option>
                <option value="homme">{t("labels.genreHomme")}</option>
              </select>
            </label>
            <Button size="sm" variant="outline" render={<Link to={`/admin/creation?label=${label.id}`} />}>
              {t("labels.creerPost")}
            </Button>
          </>
        }
      />
      {changerGenre.isError && <p className="text-xs text-destructive">{(changerGenre.error as Error).message}</p>}

      {page.isPending && <p className="text-sm text-muted-foreground">{t("common.loading")}</p>}
      {page.isError && <p className="text-sm text-destructive">{(page.error as Error).message}</p>}
      {d && (
        <>
          <StatGroup data-testid="chiffres-label">
            <StatTile
              label={t("labelsPage.page.vues", { jours: FENETRE_JOURS })}
              value={abrege(vues, langue)}
              detail={t("labelsPage.page.vuesDetail", { posts: exact(posts, langue) })}
              trend={recents.slice(0, recents.length - JOURS_PROVISOIRES).map((j) => j.vues)}
            />
            <StatTile
              label={t("labelsPage.page.forme")}
              aide={<Aide libelle={t("labelsPage.page.forme")}>{t("labelsPage.forme.aide")}</Aide>}
              value={<FormeLabel forme={d.forme} />}
              detail={
                d.forme.recente !== null && d.forme.avant !== null
                  ? t("labelsPage.page.formeDetail", { recente: exact(d.forme.recente, langue), avant: exact(d.forme.avant, langue) })
                  : t("labelsPage.forme.sansAide")
              }
            />
            <StatTile
              label={t("labelsPage.page.percees")}
              value={exact(percees, langue)}
              detail={t("labelsPage.page.perceesDetail")}
              tone={percees > 0 ? "succes" : "neutre"}
            />
            <StatTile
              label={t("labelsPage.page.comptes")}
              value={exact(comptes, langue)}
              detail={t("labelsPage.page.comptesDetail", { langues: d.langues.length })}
            />
          </StatGroup>
        </>
      )}

      <Stock label={label} servies={servies} applications={applications} centPodz={Boolean(ligne100Podz)} />

      {d && (
        <>
          <Evolution page={d} />
          <Exemples page={d} applications={applications} />
        </>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("labelsPage.page.anglesTitre")}</CardTitle>
          <CardDescription>{t("labelsPage.page.anglesDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {servies.length === 0 && <p className="text-sm text-muted-foreground">{t("labelsPage.anglesSansApp")}</p>}
          {servies.map((a) => (
            <div key={a.id} className="space-y-1.5" data-testid={`angles-${a.slug}`}>
              <p className="flex items-center gap-2 text-sm font-medium">
                <LogoApplication slug={a.slug} taille="sm" decoratif />
                {nomApplication(a)}
              </p>
              <AnglesDuLabel label={label} applicationId={a.id} nomApp={nomApplication(a)} sert aBlanc={false} />
            </div>
          ))}
        </CardContent>
      </Card>

      {d && <Langues page={d} />}

      <Card>
        <CardHeader>
          <CardTitle>{t("labelsPage.detail.titre")}</CardTitle>
        </CardHeader>
        <CardContent>
          <DetailLabel labelId={label.id} nom={label.nom} applicationIds={idsServies} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("labelsPage.daTitre")}</CardTitle>
        </CardHeader>
        <CardContent>
          <ReferencesLabel labelId={label.id} />
        </CardContent>
      </Card>
    </div>
  );
}
