import * as React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AlertCircle, AlertTriangle, Boxes, CalendarRange, FlaskConical, Gauge, Info, Languages, RefreshCw, Shuffle } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { InlineBar } from "@/components/charts/InlineBar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { StatGroup, StatTile } from "@/components/ui/stat";
import {
  lireTableauBleo,
  type LabelTableauBleo,
  type LangueTableauBleo,
  type PodzTableauBleo,
  type TableauBleo,
} from "@/features/bleo/api";
import { CATEGORIES_PLAN, formaterJour, formaterNombre, formaterPart, formaterQuand, part } from "@/features/bleo/format";
import { BarresEmpilees, BarresJours, BarreTranches, Legende, type LigneJours, type SerieEmpilee } from "@/features/bleo/GraphesTableau";
import { CarteImportsManquants } from "@/features/bleo/CarteImportsManquants";
import { CarteTenue } from "@/features/bleo/CarteTenue";
import { EnteteTableau, EtatRequete, Ligne, TD, TD_NUM, TH, TH_NUM, Tableau, TitreCarte, selectClass } from "@/features/bleo/ui";
import { cn } from "@/lib/utils";

type T = ReturnType<typeof useTranslation>["t"];
const P = "bleo.tableau";

const nombre = (n: number | null | undefined) => formaterNombre(n, 0);

/** « 2026-12-05 » → « 5/12 », pour l'axe des graphes. */
function jourCourt(jour: string): string {
  const [, m, d] = jour.split("-").map(Number);
  return m && d ? `${d}/${m}` : jour;
}

/** Les jours de récolte d'une langue : ceux du tirage quand il les donne (c'est eux qui décident). */
function joursStock(l: LangueTableauBleo): number | null {
  return l.test?.jours ?? l.jours;
}

function estFrein(p: PodzTableauBleo): boolean {
  return (p.raison ?? "").toLowerCase().startsWith("frein");
}

// ---------------------------------------------------------------------------------------
// Alertes : ce qui demande une décision, du plus urgent au plus doux.

type Ton = "alerte" | "attention" | "info";
interface Alerte {
  cle: string;
  ton: Ton;
  texte: string;
}
const ORDRE_TON: Record<Ton, number> = { alerte: 0, attention: 1, info: 2 };

function calculerAlertes(d: TableauBleo, t: T): Alerte[] {
  const out: Alerte[] = [];
  const seuil = d.stock_max_jours;
  for (const lb of d.labels) {
    // Récolte courte dans une langue de test, et plus rien à tester : le label va manquer.
    if (seuil != null && (lb.a_juger.testables ?? 0) === 0) {
      const courtes = d.langues
        .filter((lg) => lg.label_id === lb.label_id && !lg.sans_test && lg.creneaux > 0)
        .filter((lg) => {
          const j = joursStock(lg);
          return j != null && j < seuil;
        })
        .map((lg) => lg.langue);
      if (courtes.length > 0)
        out.push({
          cle: `courte-${lb.label_id}`,
          ton: "alerte",
          texte: t(`${P}.alertes.recolteCourte`, { label: lb.label, jours: seuil, langues: courtes.join(", ") }),
        });
    }
    // Aucun test demain alors que le label a de la place pour en faire.
    if (lb.tests_plan === 0 && (lb.file_juger?.capacite ?? 0) > 0)
      out.push({
        cle: `sans-test-${lb.label_id}`,
        ton: "info",
        texte: t(`${P}.alertes.sansTest`, {
          label: lb.label,
          vieux: nombre(lb.a_juger.imports_trop_vieux ?? 0),
          age: lb.age_max_import_jours ?? d.age_max_import_jours ?? 30,
          recolte: nombre(lb.recolte_a_prendre),
        }),
      });
  }
  for (const p of d.podz) {
    if (estFrein(p))
      out.push({ cle: `frein-${p.pod}`, ton: "attention", texte: t(`${P}.alertes.frein`, { pod: t(`${P}.podz.nom`, { label: p.label }), raison: p.raison }) });
    if (p.mixte && p.places_boite === 0)
      out.push({
        cle: `boite-${p.pod}`,
        ton: "attention",
        texte: t(`${P}.alertes.boiteVide`, { pod: t(`${P}.podz.nom`, { label: p.label }), quota: p.quota ?? 0 }),
      });
  }
  return out.sort((a, b) => ORDRE_TON[a.ton] - ORDRE_TON[b.ton]);
}

const ICONES_TON = { alerte: AlertTriangle, attention: AlertCircle, info: Info } as const;
const COULEURS_TON: Record<Ton, string> = { alerte: "text-destructive", attention: "text-warning-foreground", info: "text-muted-foreground" };

function CarteAlertes({ alertes }: { alertes: Alerte[] }) {
  const { t } = useTranslation();
  return (
    <Card>
      <CardHeader>
        <TitreCarte icone={AlertTriangle}>{t(`${P}.alertes.titre`)}</TitreCarte>
      </CardHeader>
      <CardContent>
        {alertes.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t(`${P}.alertes.aucune`)}</p>
        ) : (
          <ul className="grid gap-2 text-sm">
            {alertes.map((a) => {
              const Icone = ICONES_TON[a.ton];
              return (
                <li key={a.cle} className="flex items-start gap-2">
                  <Icone className={cn("mt-0.5 size-4 shrink-0", COULEURS_TON[a.ton])} aria-label={t(`${P}.alertes.tons.${a.ton}`)} />
                  <span>{a.texte}</span>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------------------
// Le plan de demain, par catégorie.

function CartePlan({ d }: { d: TableauBleo }) {
  const { t, i18n } = useTranslation();
  const plan = d.plan;
  if (!plan)
    return (
      <Card>
        <CardHeader>
          <TitreCarte icone={Shuffle}>{t(`${P}.plan.titre`)}</TitreCarte>
          <CardDescription>{t(`${P}.plan.aucun`)}</CardDescription>
        </CardHeader>
      </Card>
    );
  const cats = plan.par_categorie ?? {};
  const total = plan.creneaux ?? Object.values(cats).reduce((s, n) => s + n, 0);
  const max = Math.max(1, ...CATEGORIES_PLAN.map((c) => cats[c] ?? 0));
  return (
    <Card>
      <CardHeader>
        <TitreCarte icone={Shuffle}>{t(`${P}.plan.titre`)}</TitreCarte>
        <CardDescription>
          {t(`${P}.plan.description`, { n: nombre(total), jour: formaterJour(plan.jour_vise, i18n.language) })}{" "}
          <Link to={`/admin/bleo/plan?run=${plan.run_id}`} className="underline underline-offset-2">
            {t(`${P}.plan.voir`)}
          </Link>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <ul className="grid gap-2 text-sm">
          {CATEGORIES_PLAN.map((c) => (
            <li key={c} className="grid grid-cols-[minmax(0,15rem)_1fr_3.5rem_3rem] items-center gap-3">
              <span className="truncate" title={t(`bleo.categoriesAide.${c}`)}>
                {t(`bleo.categories.${c}`)}
              </span>
              <InlineBar value={cats[c] ?? 0} max={max} />
              <span className="text-right tabular-nums">{nombre(cats[c] ?? 0)}</span>
              <span className="text-right tabular-nums text-muted-foreground">{formaterPart(part(cats[c] ?? 0, total))}</span>
            </li>
          ))}
        </ul>
        <p className="text-xs text-muted-foreground">
          {t(`${P}.plan.v2`, {
            archives: nombre(d.v2.archives),
            familles: nombre(d.v2.familles_recalculees),
            contenus: nombre(d.v2.contenus_recalcules),
          })}
        </p>
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------------------
// Les podz : quota de full tests, boîte, livraisons par jour contre le quota.

function CartePodz({ p, series }: { p: PodzTableauBleo; series: SerieEmpilee[] }) {
  const { t, i18n } = useTranslation();
  const nom = t(`${P}.podz.nom`, { label: p.label });
  const points = (p.jours ?? []).map((j) => ({
    cle: j.jour,
    axe: jourCourt(j.jour),
    titre: formaterJour(j.jour, i18n.language),
    valeurs: { ft: j.ft, decl: j.decl, autres: j.autres },
    repere: j.quota,
  }));
  return (
    <Card data-testid={`podz-${p.pod}`}>
      <CardHeader className="space-y-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <TitreCarte icone={Boxes}>{nom}</TitreCarte>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline">{p.mixte ? t(`${P}.podz.mixte`) : t(`${P}.podz.centPodz`)}</Badge>
            <Badge variant={p.quota == null ? "secondary" : estFrein(p) ? "warning" : "neutral"}>
              {p.quota == null ? t(`${P}.podz.sansQuota`) : t(`${P}.podz.quota`, { n: p.quota })}
            </Badge>
          </div>
        </div>
        {p.raison && <CardDescription>{p.raison}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-3">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <div>
            <dt className="text-muted-foreground">{t(`${P}.podz.ftAttente`)}</dt>
            <dd className="tabular-nums">{nombre(p.ft_attente)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t(`${P}.podz.ft10k`)}</dt>
            <dd className="tabular-nums">
              {p.ft_passages == null ? "—" : t(`${P}.podz.ft10kValeur`, { n: nombre(p.ft_10k ?? 0), total: nombre(p.ft_passages) })}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t(`${P}.podz.boite`)}</dt>
            <dd className={cn("tabular-nums", p.mixte && p.places_boite === 0 && "text-warning-foreground")}>
              {t(`${P}.podz.boiteValeur`, { familles: nombre(p.familles_en_boite ?? 0), places: nombre(p.places_boite) })}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">{t(`${P}.podz.rythme`)}</dt>
            <dd className="tabular-nums">
              {t(`${P}.podz.rythmeValeur`, {
                reference: p.par_jour_reference == null ? "—" : formaterNombre(p.par_jour_reference, 1),
                mesure: p.par_jour_mesure == null ? "—" : formaterNombre(p.par_jour_mesure, 1),
              })}
            </dd>
          </div>
        </dl>
        {points.length > 0 && (
          <div className="space-y-2">
            <Legende series={series} repere={t(`${P}.podz.quotaJour`)} />
            <BarresEmpilees
              points={points}
              series={series}
              repereLibelle={t(`${P}.podz.quotaJour`)}
              totalLibelle={t(`${P}.podz.total`)}
              hauteur={120}
              ariaLabel={t(`${P}.podz.graphe`, { pod: nom })}
              formatValeur={(n) => formaterNombre(n, 1)}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------------------
// Ce qu'il reste à juger, par label, et sa force.

const TRANCHES_FORCE = [
  { cle: "source_1m", classe: "bg-foreground" },
  { cle: "source_100k", classe: "bg-foreground/65" },
  { cle: "source_10k", classe: "bg-foreground/40" },
  { cle: "source_moins_10k", classe: "bg-muted-foreground/25" },
  { cle: "source_inconnue", classe: "bg-muted-foreground/10" },
] as const;

function CarteLabels({ d }: { d: TableauBleo }) {
  const { t } = useTranslation();
  const lignes = [...d.labels].sort((a, b) => b.creneaux - a.creneaux || a.label.localeCompare(b.label));
  const age = d.age_max_import_jours ?? 30;
  return (
    <Card>
      <CardHeader>
        <TitreCarte icone={FlaskConical}>{t(`${P}.labels.titre`)}</TitreCarte>
        <CardDescription>{t(`${P}.labels.description`, { age, frais: d.import_frais_jours })}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Legende series={TRANCHES_FORCE.map((x) => ({ cle: x.cle, libelle: t(`${P}.labels.tranches.${x.cle}`), pastille: x.classe }))} />
        <Tableau minWidth="64rem">
          <EnteteTableau>
            <th className={TH}>{t(`${P}.labels.colonnes.label`)}</th>
            <th className={TH_NUM}>{t(`${P}.labels.colonnes.creneaux`)}</th>
            <th className={TH_NUM}>{t(`${P}.labels.colonnes.tests`)}</th>
            <th className={TH_NUM}>{t(`${P}.labels.colonnes.testables`)}</th>
            <th className={TH_NUM}>{t(`${P}.labels.colonnes.frais`)}</th>
            <th className={TH_NUM}>{t(`${P}.labels.colonnes.vieux`)}</th>
            <th className={TH_NUM}>{t(`${P}.labels.colonnes.ft`)}</th>
            <th className={TH_NUM}>{t(`${P}.labels.colonnes.autresPodz`)}</th>
            <th className={TH}>{t(`${P}.labels.colonnes.force`)}</th>
            <th className={TH_NUM}>{t(`${P}.labels.colonnes.tropVieux`)}</th>
            <th className={TH_NUM}>{t(`${P}.labels.colonnes.enMesure`)}</th>
            <th className={TH_NUM}>{t(`${P}.labels.colonnes.recolte`)}</th>
            <th className={cn(TH_NUM, "whitespace-nowrap")}>{t(`${P}.labels.colonnes.recolte10k`)}</th>
          </EnteteTableau>
          <tbody>
            {lignes.map((lb) => (
              <LigneLabel key={lb.label_id} lb={lb} />
            ))}
          </tbody>
        </Tableau>
      </CardContent>
    </Card>
  );
}

function LigneLabel({ lb }: { lb: LabelTableauBleo }) {
  const { t } = useTranslation();
  const a = lb.a_juger;
  const imports = (a.imports_frais ?? 0) + (a.imports_plus_vieux ?? 0);
  const forts = (a.source_1m ?? 0) + (a.source_100k ?? 0) + (a.source_10k ?? 0);
  const capacite = lb.file_juger?.capacite;
  const titreForce = TRANCHES_FORCE.map((x) => `${t(`${P}.labels.tranches.${x.cle}`)} : ${nombre(a[x.cle] ?? 0)}`).join(" · ");
  return (
    <Ligne>
      <td className={TD}>
        <span className="font-medium">{lb.label}</span>
        {lb.cent_podz && <span className="ml-1.5 text-muted-foreground">{t(`${P}.labels.centPodz`)}</span>}
      </td>
      <td className={TD_NUM}>{nombre(lb.creneaux)}</td>
      <td className={cn(TD_NUM, lb.tests_plan === 0 && (capacite ?? 0) > 0 && "text-muted-foreground")}>
        {capacite == null ? nombre(lb.tests_plan) : t(`${P}.labels.sur`, { n: nombre(lb.tests_plan), max: nombre(capacite) })}
      </td>
      <td className={cn(TD_NUM, "font-medium")}>{nombre(a.testables ?? 0)}</td>
      <td className={TD_NUM}>{nombre(a.imports_frais ?? 0)}</td>
      <td className={TD_NUM}>{nombre(a.imports_plus_vieux ?? 0)}</td>
      <td className={TD_NUM}>{nombre(a.full_tests ?? 0)}</td>
      <td className={TD_NUM}>{nombre(a.autres_podz ?? 0)}</td>
      <td className={TD}>
        {imports > 0 ? (
          <div className="flex min-w-36 items-center gap-2" title={titreForce}>
            <BarreTranches tranches={TRANCHES_FORCE.map((x) => ({ cle: x.cle, valeur: a[x.cle] ?? 0, classe: x.classe }))} />
            <span className="whitespace-nowrap tabular-nums">{t(`${P}.labels.force10k`, { n: nombre(forts) })}</span>
          </div>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </td>
      <td
        className={cn(TD_NUM, "text-muted-foreground")}
        title={lb.age_max_import_jours == null ? undefined : t(`${P}.labels.tropVieuxAide`, { age: lb.age_max_import_jours })}
      >
        {nombre(a.imports_trop_vieux ?? 0)}
      </td>
      <td className={cn(TD_NUM, "whitespace-nowrap")}>
        {nombre(a.en_mesure ?? 0)}
        {(a.en_mesure_10k ?? 0) > 0 && (
          <span className="ml-1 text-muted-foreground">{t(`${P}.labels.dont10k`, { n: nombre(a.en_mesure_10k) })}</span>
        )}
      </td>
      <td className={TD_NUM}>{nombre(lb.recolte_a_prendre)}</td>
      <td className={cn(TD_NUM, "text-muted-foreground")}>{nombre(lb.recolte_a_prendre_10k)}</td>
    </Ligne>
  );
}

// ---------------------------------------------------------------------------------------
// Les 10 k par semaine, en test et en récolte.

function CarteSemaines({ d }: { d: TableauBleo }) {
  const { t, i18n } = useTranslation();
  const [labelId, setLabelId] = React.useState("");
  const labels = React.useMemo(() => [...d.labels].sort((a, b) => a.label.localeCompare(b.label)), [d.labels]);
  const series: SerieEmpilee[] = [
    { cle: "tests_10k", libelle: t(`${P}.semaines.serieTests`), remplissage: "fill-foreground", pastille: "bg-foreground" },
    { cle: "recolte_10k", libelle: t(`${P}.semaines.serieRecolte`), remplissage: "fill-muted-foreground/55", pastille: "bg-muted-foreground/55" },
    { cle: "autres_10k", libelle: t(`${P}.semaines.serieAutres`), remplissage: "fill-muted-foreground/30", pastille: "bg-muted-foreground/30" },
  ];
  const semaines = React.useMemo(() => {
    const parSemaine = new Map<string, { passages: number; dix_k: number; tests: number; tests_10k: number; recolte: number; recolte_10k: number }>();
    for (const lb of labels) {
      if (labelId && lb.label_id !== labelId) continue;
      for (const s of lb.semaines ?? []) {
        const cumul = parSemaine.get(s.semaine) ?? { passages: 0, dix_k: 0, tests: 0, tests_10k: 0, recolte: 0, recolte_10k: 0 };
        cumul.passages += s.passages;
        cumul.dix_k += s.dix_k;
        cumul.tests += s.tests;
        cumul.tests_10k += s.tests_10k;
        cumul.recolte += s.recolte;
        cumul.recolte_10k += s.recolte_10k;
        parSemaine.set(s.semaine, cumul);
      }
    }
    return [...parSemaine.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [labels, labelId]);
  const nomLabel = labels.find((l) => l.label_id === labelId)?.label ?? t("bleo.tousLabels");
  const points = semaines.map(([semaine, s]) => ({
    cle: semaine,
    axe: jourCourt(semaine),
    titre: t(`${P}.semaines.semaineDu`, { jour: formaterJour(semaine, i18n.language) }),
    valeurs: { tests_10k: s.tests_10k, recolte_10k: s.recolte_10k, autres_10k: Math.max(0, s.dix_k - s.tests_10k - s.recolte_10k) },
    detail: t(`${P}.semaines.detail`, {
      passages: nombre(s.passages),
      tests: nombre(s.tests),
      partTests: formaterPart(part(s.tests_10k, s.tests)),
      partRecolte: formaterPart(part(s.recolte_10k, s.recolte)),
    }),
  }));
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1.5">
            <TitreCarte icone={CalendarRange}>{t(`${P}.semaines.titre`)}</TitreCarte>
            <CardDescription>{t(`${P}.semaines.description`)}</CardDescription>
          </div>
          <select aria-label={t("bleo.colonnes.label")} className={selectClass} value={labelId} onChange={(e) => setLabelId(e.target.value)}>
            <option value="">{t("bleo.tousLabels")}</option>
            {labels.map((l) => (
              <option key={l.label_id} value={l.label_id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        <Legende series={series} />
        {points.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("common.empty")}</p>
        ) : (
          <BarresEmpilees
            points={points}
            series={series}
            totalLibelle={t(`${P}.semaines.total`)}
            hauteur={160}
            ariaLabel={t(`${P}.semaines.graphe`, { label: nomLabel })}
            formatValeur={(n) => nombre(n)}
          />
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------------------
// Les langues : la récolte encore à prendre, et en combien de jours de posts.

interface LigneLangue {
  langue: string;
  creneaux: number;
  tests: number;
  a_prendre: number;
  a_prendre_10k: number;
  jours: number | null;
  /** Langue de test du label (un label) ; le nombre de labels qui y testent (tous). */
  test: boolean | null;
  labelsTest: number;
  sansTest: boolean;
}

function lignesLangues(d: TableauBleo, labelId: string): LigneLangue[] {
  if (labelId) {
    return d.langues
      .filter((l) => l.label_id === labelId)
      .map((l) => ({
        langue: l.langue,
        creneaux: l.creneaux,
        tests: l.tests,
        a_prendre: l.a_prendre,
        a_prendre_10k: l.a_prendre_10k,
        jours: joursStock(l),
        test: l.test ? l.test.ok === true : null,
        labelsTest: l.test?.ok ? 1 : 0,
        sansTest: l.sans_test,
      }));
  }
  const parLangue = new Map<string, LigneLangue>();
  for (const l of d.langues) {
    const x = parLangue.get(l.langue) ?? {
      langue: l.langue,
      creneaux: 0,
      tests: 0,
      a_prendre: 0,
      a_prendre_10k: 0,
      jours: null,
      test: null,
      labelsTest: 0,
      sansTest: false,
    };
    x.creneaux += l.creneaux;
    x.tests += l.tests;
    x.a_prendre += l.a_prendre;
    x.a_prendre_10k += l.a_prendre_10k;
    x.labelsTest += l.test?.ok ? 1 : 0;
    x.sansTest = x.sansTest || l.sans_test;
    parLangue.set(l.langue, x);
  }
  return [...parLangue.values()].map((x) => ({ ...x, jours: x.creneaux > 0 ? Math.round((x.a_prendre / x.creneaux) * 10) / 10 : null }));
}

function CarteLangues({ d }: { d: TableauBleo }) {
  const { t } = useTranslation();
  const labels = React.useMemo(() => [...d.labels].sort((a, b) => a.label.localeCompare(b.label)), [d.labels]);
  const [labelId, setLabelId] = React.useState("");
  const lignes = React.useMemo(
    () => lignesLangues(d, labelId).sort((a, b) => (a.jours ?? Infinity) - (b.jours ?? Infinity) || a.langue.localeCompare(b.langue)),
    [d, labelId],
  );
  const nomLabel = labels.find((l) => l.label_id === labelId)?.label ?? t("bleo.tousLabels");
  const seuil = d.stock_max_jours;
  const forte = (l: LigneLangue) => (labelId ? l.test === true : l.labelsTest > 0);
  const lignesGraphe: LigneJours[] = lignes.map((l) => ({
    cle: l.langue,
    libelle: l.langue,
    valeur: l.jours,
    forte: forte(l),
    infobulle: [
      l.langue,
      t(`${P}.langues.infobulle`, { a_prendre: nombre(l.a_prendre), dix_k: nombre(l.a_prendre_10k) }),
      t(`${P}.langues.infobulleCreneaux`, { creneaux: nombre(l.creneaux), tests: nombre(l.tests) }),
    ],
  }));
  const texteTest = (l: LigneLangue) => {
    if (l.sansTest) return t(`${P}.langues.sansTest`);
    if (!labelId) return l.labelsTest > 0 ? t(`${P}.langues.nLabels`, { n: l.labelsTest }) : t(`${P}.langues.non`);
    return l.test == null ? "—" : l.test ? t(`${P}.langues.oui`) : t(`${P}.langues.non`);
  };
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1.5">
            <TitreCarte icone={Languages}>{t(`${P}.langues.titre`)}</TitreCarte>
            <CardDescription>{t(`${P}.langues.description`, { jours: seuil ?? 21 })}</CardDescription>
          </div>
          <select aria-label={t("bleo.colonnes.label")} className={selectClass} value={labelId} onChange={(e) => setLabelId(e.target.value)}>
            <option value="">{t("bleo.tousLabels")}</option>
            {labels.map((l) => (
              <option key={l.label_id} value={l.label_id}>
                {l.label}
              </option>
            ))}
          </select>
        </div>
      </CardHeader>
      <CardContent>
        {lignes.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("common.empty")}</p>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <div className="space-y-2">
              <Legende
                series={[
                  { cle: "test", libelle: t(`${P}.langues.legendeTest`), pastille: "bg-foreground/80" },
                  { cle: "recolte", libelle: t(`${P}.langues.legendeSansTest`), pastille: "bg-muted-foreground/30" },
                ]}
                repere={seuil != null ? t(`${P}.langues.seuil`, { n: seuil }) : undefined}
              />
              <BarresJours
                lignes={lignesGraphe}
                seuil={seuil}
                seuilLibelle={seuil != null ? t(`${P}.langues.seuil`, { n: seuil }) : undefined}
                plafond={90}
                ariaLabel={t(`${P}.langues.graphe`, { label: nomLabel })}
                formatValeur={(n) => formaterNombre(n, 0)}
              />
            </div>
            <Tableau minWidth="34rem">
              <EnteteTableau>
                <th className={TH}>{t(`${P}.langues.colonnes.langue`)}</th>
                <th className={TH_NUM}>{t(`${P}.langues.colonnes.creneaux`)}</th>
                <th className={TH_NUM}>{t(`${P}.langues.colonnes.tests`)}</th>
                <th className={TH_NUM}>{t(`${P}.langues.colonnes.aPrendre`)}</th>
                <th className={TH_NUM}>{t(`${P}.langues.colonnes.dont10k`)}</th>
                <th className={TH_NUM}>{t(`${P}.langues.colonnes.jours`)}</th>
                <th className={TH}>{t(`${P}.langues.colonnes.test`)}</th>
              </EnteteTableau>
              <tbody>
                {lignes.map((l) => (
                  <Ligne key={l.langue}>
                    <td className={cn(TD, "font-mono")}>{l.langue}</td>
                    <td className={TD_NUM}>{nombre(l.creneaux)}</td>
                    <td className={TD_NUM}>{nombre(l.tests)}</td>
                    <td className={TD_NUM}>{nombre(l.a_prendre)}</td>
                    <td className={TD_NUM}>{nombre(l.a_prendre_10k)}</td>
                    <td className={cn(TD_NUM, !l.sansTest && seuil != null && l.jours != null && l.jours < seuil && "font-medium text-warning-foreground")}>
                      {l.jours == null ? "—" : formaterNombre(l.jours, 0)}
                    </td>
                    <td className={TD}>{texteTest(l)}</td>
                  </Ligne>
                ))}
              </tbody>
            </Tableau>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ---------------------------------------------------------------------------------------

/**
 * BLEO, tableau de bord : le plan de demain, ce qu'il reste à tester et sa force, la récolte
 * encore à prendre par langue, et les podz (quota de full tests, boîte, livraisons). Lecture seule.
 */
export function AdminBleoTableauPage() {
  const { t, i18n } = useTranslation();
  const tableau = useQuery({ queryKey: ["bleo", "tableau"], queryFn: () => lireTableauBleo(21), staleTime: 60_000 });
  const d = tableau.data;

  const seriesPodz: SerieEmpilee[] = [
    { cle: "ft", libelle: t(`${P}.podz.series.ft`), remplissage: "fill-foreground", pastille: "bg-foreground" },
    { cle: "decl", libelle: t(`${P}.podz.series.decl`), remplissage: "fill-muted-foreground/55", pastille: "bg-muted-foreground/55" },
    { cle: "autres", libelle: t(`${P}.podz.series.autres`), remplissage: "fill-muted-foreground/30", pastille: "bg-muted-foreground/30" },
  ];

  const alertes = React.useMemo(() => (d ? calculerAlertes(d, t) : []), [d, t]);
  const totaux = React.useMemo(() => {
    if (!d) return null;
    const somme = (f: (l: LabelTableauBleo) => number) => d.labels.reduce((s, l) => s + f(l), 0);
    const cats = d.plan?.par_categorie ?? {};
    return {
      tests: cats.juger ?? d.plan?.tests_places ?? 0,
      gagnants: (cats.recolte ?? 0) + (cats.gagnant_servi ?? 0),
      recoltePlan: cats.recolte ?? 0,
      creneaux: d.plan?.creneaux ?? 0,
      testables: somme((l) => l.a_juger.testables ?? 0),
      frais: somme((l) => l.a_juger.imports_frais ?? 0),
      aPrendre: somme((l) => l.recolte_a_prendre),
      aPrendre10k: somme((l) => l.recolte_a_prendre_10k),
    };
  }, [d]);

  return (
    <div className="space-y-6" data-testid="page-bleo-tableau">
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <Gauge className="size-6 text-muted-foreground" aria-hidden />
            {t(`${P}.titre`)}
          </span>
        }
        description={t(`${P}.description`)}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {d && <span className="text-xs text-muted-foreground">{t(`${P}.luA`, { quand: formaterQuand(d.genere_le, i18n.language) })}</span>}
            <Button size="sm" variant="outline" onClick={() => void tableau.refetch()} disabled={tableau.isFetching}>
              <RefreshCw className={cn("size-4", tableau.isFetching && "animate-spin")} aria-hidden />
              {t("common.refresh")}
            </Button>
            <Button size="sm" variant="outline" asChild>
              <Link to="/admin/bleo">{t(`${P}.vueEnsemble`)}</Link>
            </Button>
          </div>
        }
      />

      <EtatRequete erreur={tableau.error} chargement={tableau.isLoading} />

      {d && totaux && (
        <>
          <StatGroup>
            <StatTile
              label={t(`${P}.stats.tests`)}
              value={nombre(totaux.tests)}
              detail={t(`${P}.stats.testsDetail`, { n: nombre(totaux.creneaux), part: formaterPart(part(totaux.tests, totaux.creneaux)) })}
            />
            <StatTile
              label={t(`${P}.stats.gagnants`)}
              value={nombre(totaux.gagnants)}
              detail={t(`${P}.stats.gagnantsDetail`, { n: nombre(totaux.recoltePlan), part: formaterPart(part(totaux.gagnants, totaux.creneaux)) })}
            />
            <StatTile
              label={t(`${P}.stats.aTester`)}
              value={nombre(totaux.testables)}
              detail={t(`${P}.stats.aTesterDetail`, { n: nombre(totaux.frais), jours: d.import_frais_jours })}
            />
            <StatTile
              label={t(`${P}.stats.recolte`)}
              value={nombre(totaux.aPrendre)}
              detail={t(`${P}.stats.recolteDetail`, { n: nombre(totaux.aPrendre10k) })}
            />
          </StatGroup>

          <CarteImportsManquants />

          <div className="grid gap-6 lg:grid-cols-2">
            <CarteAlertes alertes={alertes} />
            <CartePlan d={d} />
          </div>

          <CarteTenue />

          <section className="space-y-3" aria-labelledby="bleo-tableau-podz">
            <div className="space-y-1">
              <h2 id="bleo-tableau-podz" className="text-base font-semibold">
                {t(`${P}.podz.titre`)}
              </h2>
              <p className="text-sm text-muted-foreground">{t(`${P}.podz.description`, { n: d.podz[0]?.jours?.length ?? 21 })}</p>
            </div>
            {d.podz.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("common.empty")}</p>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {d.podz.map((p) => (
                  <CartePodz key={p.pod} p={p} series={seriesPodz} />
                ))}
              </div>
            )}
          </section>

          <CarteLabels d={d} />
          <CarteSemaines d={d} />
          <CarteLangues d={d} />
        </>
      )}
    </div>
  );
}
