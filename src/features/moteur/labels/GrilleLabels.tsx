import * as React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, ImageOff, Lock, Pause } from "lucide-react";

import { LogoApplication } from "@/components/brand/LogoApplication";
import { abrege, exact } from "@/components/charts/echelle";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Segments } from "@/components/ui/segments";
import { listerAnglesPlacement, listerLabels100Podz, listerPodzDesLabels } from "@/features/moteur/apiAngles";
import { nomApplication } from "@/features/moteur/applications";
import { applicationsDuLabel } from "@/features/moteur/multiApp";
import { anglesManquants, estLabelNeuf } from "@/features/moteur/multiapp/angles";
import type { LabelsApplications } from "@/features/moteur/multiapp/useLabelsApplications";
import { SEUIL_STOCK_JOURS } from "@/features/moteur/pilotage";
import { lireReglagesRepartition } from "@/features/moteur/repartition/apiRepartition";
import type { MotifFermeture } from "@/features/moteur/repartition/scoreLabel";
import type { Label as LabelMoteur } from "@/features/moteur/types";
import { cn } from "@/lib/utils";
import { localeDate } from "@/locales/localeDate";

import {
  aTester,
  estLabelInactif,
  FENETRE_JOURS,
  labelsEnPause,
  labelsFermes,
  lireForme,
  lireGrilleLabels,
  lireRemakesLabels,
  lireStocksLabels,
  recoltesRestantes,
  type CarteLabel,
  type Forme,
  type RemakesLabel,
  type StockLabel,
  type Tendance,
} from "./pageLabel";

interface ApplicationGrille {
  id: string;
  slug: string;
  nom?: string | null;
  actif?: boolean;
}

const TON_TENDANCE: Record<Tendance, string> = {
  hausse: "text-success-foreground",
  stable: "text-muted-foreground",
  baisse: "text-destructive",
};
const ICONE_TENDANCE = { hausse: ArrowUpRight, stable: ArrowRight, baisse: ArrowDownRight } as const;

/** La forme d'un label : une flèche, le mot et l'écart. Sans assez de posts, un tiret. */
export function FormeLabel({ forme, className }: { forme: Forme | null | undefined; className?: string }) {
  const { t, i18n } = useTranslation();
  const { tendance, ecart } = lireForme(forme);
  if (!tendance) {
    return (
      <span className={cn("text-muted-foreground", className)} title={t("labelsPage.forme.sansAide")}>
        {t("labelsPage.forme.sans")}
      </span>
    );
  }
  const Icone = ICONE_TENDANCE[tendance];
  const pct =
    ecart === null
      ? null
      : new Intl.NumberFormat(localeDate(i18n.language), { style: "percent", maximumFractionDigits: 0, signDisplay: "exceptZero" }).format(ecart);
  return (
    <span className={cn("inline-flex items-center gap-0.5 font-medium", TON_TENDANCE[tendance], className)} title={t("labelsPage.forme.aide")}>
      <Icone className="size-3.5 shrink-0" aria-hidden />
      {t(`labelsPage.forme.${tendance}`)}
      {pct && <span className="tabular-nums">{pct}</span>}
    </span>
  );
}

type Tri = "vues" | "mediane" | "forme" | "stock" | "aTester" | "remakes" | "nom";

/** Le stock le plus bas du label parmi les applications qu'il sert ; `null` : aucun stock connu. */
function stockMin(labelId: string, servies: readonly string[], multi: LabelsApplications): number | null {
  const parApp = multi.reservesParLabel?.get(labelId);
  const jours = servies.map((a) => parApp?.get(a)?.reserve_jours).filter((j): j is number => typeof j === "number");
  return jours.length ? Math.min(...jours) : null;
}

function CarteDuLabel({
  label,
  carte,
  stock,
  remakes,
  centPodz,
  servies,
  applications,
  multi,
  sansAngle,
  inactif,
  enPause,
  ferme,
}: {
  label: LabelMoteur;
  carte: CarteLabel | undefined;
  stock: StockLabel | undefined;
  /** 1017 : les remakes de son podz (rien pour un label sans podz actif). */
  remakes: RemakesLabel | undefined;
  /** Un label 100 % podz : ses remakes à faire s'affichent avec son stock. */
  centPodz: boolean;
  servies: string[];
  applications: readonly ApplicationGrille[];
  multi: LabelsApplications;
  sansAngle: boolean;
  /** Ni post sur 30 jours ni compte actif : la carte est grisée et passe en fin de grille. */
  inactif: boolean;
  /** 10/12 : les podz arrêtés d'un label en pause (100 % podz, aucun podz actif) ; nul sinon. Grisée comme inactive. */
  enPause: string[] | null;
  /** 17/12 : fermé dans les réglages pour toutes ses applications (`labelsFermes`) ; nul sinon. Grisée comme inactive. */
  ferme: MotifFermeture | null;
}) {
  const { t, i18n } = useTranslation();
  const langue = localeDate(i18n.language);
  const appsServies = applications.filter((a) => servies.includes(a.id));
  const parApp = multi.reservesParLabel?.get(label.id);
  // 08/12 (Adrien : « mets-le davantage en avant ») : une carte à agir est surlignée en rouge, un bandeau en tête
  // et la phrase de l'OS lisible sur la carte, pas seulement un badge.
  const aAgir = Boolean(remakes?.aAgir);
  const raison = remakes?.aAgirRaison ?? t("labelsPage.aAgirAide");
  return (
    <Link
      to={`/admin/labels/${label.id}`}
      data-testid={`carte-label-${label.nom}`}
      data-a-agir={aAgir ? "" : undefined}
      data-inactif={inactif ? "" : undefined}
      data-en-pause={enPause ? "" : undefined}
      data-ferme={ferme ? "" : undefined}
      className={cn(
        "group flex flex-col overflow-hidden rounded-lg border bg-card transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        aAgir && "border-2 border-destructive bg-destructive/5 shadow-md ring-4 ring-destructive/20",
        (inactif || enPause || ferme) && "border-dashed bg-muted/40 opacity-60 grayscale transition-opacity hover:opacity-100",
      )}
    >
      {aAgir && (
        <div
          className="flex items-center gap-1.5 bg-destructive px-2.5 py-1.5 text-xs font-bold uppercase tracking-wide text-white"
          title={raison}
          data-testid={`a-agir-${label.nom}`}
        >
          <AlertTriangle className="size-3.5 shrink-0" aria-hidden />
          {t("labelsPage.aAgir")}
        </div>
      )}
      <div className="relative aspect-[4/5] w-full shrink-0 overflow-hidden bg-muted">
        {carte?.couverture ? (
          <img src={carte.couverture} alt="" loading="lazy" className="absolute inset-0 size-full object-cover transition-transform group-hover:scale-[1.02]" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1 text-muted-foreground">
            <ImageOff className="size-5" aria-hidden />
            <span className="text-[11px]">{t("labelsPage.grille.sansPost", { jours: FENETRE_JOURS })}</span>
            <span className="text-[10px]">{t("labelsPage.grille.bibliothequeVide")}</span>
          </div>
        )}
        {/* 1021 : sans post en 30 jours, l'image vient de la bibliothèque du label ; le badge le dit. */}
        {carte?.couverture && carte.couvertureSource && carte.couvertureSource !== "post" && (
          <span
            className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white"
            title={t("labelsPage.grille.bibliothequeAide", { jours: FENETRE_JOURS })}
            data-testid={`couverture-bibliotheque-${label.nom}`}
          >
            {t(carte.couvertureSource === "banque" ? "labelsPage.grille.banque" : "labelsPage.grille.bibliotheque")}
          </span>
        )}
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {/* La fermeture, puis la pause, disent déjà pourquoi le label ne poste plus : pas de badge « inactif » en plus. */}
          {ferme ? (
            <Badge
              variant="neutral"
              size="sm"
              className="bg-foreground text-background"
              title={t(ferme === "auto" ? "labelsPage.fermeNuitAide" : "labelsPage.fermeAide")}
              data-testid={`ferme-${label.nom}`}
            >
              <Lock aria-hidden />
              {t("labelsPage.ferme")}
            </Badge>
          ) : enPause ? (
            <Badge
              variant="neutral"
              size="sm"
              className="bg-foreground text-background"
              title={t("labelsPage.enPauseAide", { podz: enPause.join(", ") })}
              data-testid={`en-pause-${label.nom}`}
            >
              <Pause aria-hidden />
              {t("labelsPage.enPause")}
            </Badge>
          ) : inactif && (
            <Badge variant="neutral" size="sm" title={t("labelsPage.grille.inactifAide", { jours: FENETRE_JOURS })} data-testid={`inactif-${label.nom}`}>
              {t("labelsPage.grille.inactif")}
            </Badge>
          )}
          {estLabelNeuf(label.created_at) && <Badge variant="destructive" size="sm">{t("labelsPage.neuf")}</Badge>}
          {sansAngle && <Badge variant="destructive" size="sm" title={t("labelsPage.anglesManquantsAide")}>{t("labelsPage.anglesManquants")}</Badge>}
        </div>
        {carte?.couvertureLangue && (
          <span className="absolute bottom-2 right-2 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium uppercase text-white">
            {carte.couvertureLangue}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="flex items-center gap-2">
          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: label.couleur ?? "#888" }} aria-hidden />
          <span className="min-w-0 flex-1 truncate font-mono text-xs font-medium" title={label.nom}>{label.nom}</span>
          <span className="flex shrink-0 items-center gap-1">
            {appsServies.map((a) => (
              <LogoApplication key={a.id} slug={a.slug} taille="xs" />
            ))}
          </span>
        </div>
        {aAgir && (
          <p className="line-clamp-4 text-[11px] font-medium leading-snug text-destructive" title={raison} data-testid={`a-agir-raison-${label.nom}`}>
            {raison}
          </p>
        )}
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          <div>
            <p className="text-base font-semibold leading-tight tabular-nums">{carte ? abrege(carte.vues, langue) : "—"}</p>
            <p className="text-[11px] text-muted-foreground">{t("labelsPage.grille.vues", { jours: FENETRE_JOURS })}</p>
          </div>
          <div>
            <p className="text-base font-semibold leading-tight tabular-nums">{carte?.mediane != null ? abrege(carte.mediane, langue) : "—"}</p>
            <p className="text-[11px] text-muted-foreground">{t("labelsPage.grille.mediane")}</p>
          </div>
        </div>
        <div className="space-y-0.5 text-xs">
          <FormeLabel forme={carte?.forme} className="whitespace-nowrap" />
          <span className="block text-[11px] text-muted-foreground">
            {t("labelsPage.grille.postsComptes", { posts: carte?.posts ?? 0, comptes: carte?.comptes ?? 0 })}
          </span>
        </div>
        <div className={cn("mt-auto grid gap-x-3 border-t pt-2 text-xs", centPodz && remakes ? "grid-cols-3" : "grid-cols-2")} data-testid={`stock-carte-${label.nom}`}>
          <div>
            <p className={cn("font-semibold tabular-nums", stock && recoltesRestantes(stock) === 0 && "text-destructive")}>
              {stock ? abrege(recoltesRestantes(stock), langue) : "—"}
            </p>
            <p className="text-[11px] text-muted-foreground">{t("labelsPage.grille.recoltes")}</p>
          </div>
          <div>
            <p className={cn("font-semibold tabular-nums", stock && aTester(stock) === 0 && "text-destructive")}>
              {stock ? abrege(aTester(stock), langue) : "—"}
            </p>
            <p className="text-[11px] text-muted-foreground">{t("labelsPage.grille.aTester")}</p>
          </div>
          {centPodz && remakes && (
            <div title={remakes.aAgirRaison ?? undefined}>
              <p className={cn("font-semibold tabular-nums", (remakes.aAgir || remakes.restants === 0) && "text-destructive")}>
                {abrege(remakes.restants, langue)}
              </p>
              <p className="text-[11px] text-muted-foreground">{t("labelsPage.grille.remakes")}</p>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="text-[11px] text-muted-foreground" title={t("labelsPage.grille.stockAide")}>
            {t("labelsPage.grille.stock")}
          </span>
          {appsServies.length === 0 && <span className="text-[11px] text-warning-foreground">{t("labelsPage.aucuneAppli")}</span>}
          {appsServies.map((a) => {
            const reserve = parApp?.get(a.id);
            const jours = reserve?.reserve_jours;
            const bas = typeof jours === "number" && jours < SEUIL_STOCK_JOURS;
            // 08/12 : ce que le stock compte, en clair (Fathomly : 379 récoltes, 190 remakes à faire, et 0,0 j).
            const aide =
              reserve && typeof jours === "number"
                ? t(a.slug === "sophia" ? "labelsPage.grille.stockDetailSophia" : "labelsPage.grille.stockDetail", {
                    app: nomApplication(a),
                    n: exact(reserve.passages_restants, langue),
                    demande: reserve.demande_jour.toLocaleString(langue, { maximumFractionDigits: 1 }),
                    jours: jours.toLocaleString(langue, { minimumFractionDigits: 1, maximumFractionDigits: 1 }),
                  })
                : nomApplication(a);
            return (
              <span key={a.id} className="inline-flex items-center gap-1" title={aide} data-testid={`stock-${label.nom}-${a.slug}`}>
                <LogoApplication slug={a.slug} taille="xs" decoratif />
                <span className={cn("tabular-nums", bas && "font-semibold text-destructive")}>
                  {typeof jours === "number"
                    ? t("labelsPage.grille.jours", { n: jours.toLocaleString(langue, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) })
                    : "—"}
                </span>
              </span>
            );
          })}
        </div>
      </div>
    </Link>
  );
}

/**
 * 08/12 : les labels en grille, une carte par label (couverture de son post le plus vu, vues, forme, stock,
 * applications, angle manquant). Une carte ouvre la page du label. Un label qui sert deux applications n'a
 * qu'une carte, avec le stock de chacune.
 */
export function GrilleLabels({
  labels,
  multi,
  applications,
}: {
  labels: readonly LabelMoteur[];
  multi: LabelsApplications;
  applications: readonly ApplicationGrille[];
}) {
  const { t } = useTranslation();
  const cartes = useQuery({ queryKey: ["labels-grille"], queryFn: lireGrilleLabels, staleTime: 5 * 60_000 });
  const angles = useQuery({ queryKey: ["angles-placement"], queryFn: listerAnglesPlacement });
  const podz = useQuery({ queryKey: ["labels-100-podz"], queryFn: listerLabels100Podz });
  // 10/12 : les podz de chaque label (même clé que le tableau), pour dire quels labels sont en pause.
  const tousPodz = useQuery({ queryKey: ["labels-podz"], queryFn: listerPodzDesLabels });
  const enPause = React.useMemo(
    () => (podz.data && tousPodz.data ? labelsEnPause(tousPodz.data, podz.data) : new Map<string, string[]>()),
    [podz.data, tousPodz.data],
  );
  // 17/12 : les labels fermés dans les réglages (même clé que la page Répartition). Un label fermé n'est pas « en pause ».
  const reglages = useQuery({ queryKey: ["repartition-reglages"], queryFn: lireReglagesRepartition, retry: false });
  const fermes = React.useMemo(
    () => (reglages.data && multi.liens ? labelsFermes(labels, multi.liens, reglages.data) : new Map<string, MotifFermeture>()),
    [labels, multi.liens, reglages.data],
  );
  const stocks = useQuery({ queryKey: ["labels-stock"], queryFn: () => lireStocksLabels(), staleTime: 5 * 60_000 });
  // 1017 : les remakes des podz, lus à part (une seconde ou deux) ; sans eux, la grille reste telle quelle.
  const remakes = useQuery({ queryKey: ["labels-remakes"], queryFn: lireRemakesLabels, staleTime: 5 * 60_000, retry: false });
  const [filtre, setFiltre] = React.useState<string>("toutes");
  const [tri, setTri] = React.useState<Tri>("vues");
  const [recherche, setRecherche] = React.useState("");

  const lignes = React.useMemo(() => {
    const r = recherche.trim().toLowerCase();
    const liste = labels
      .map((label) => {
        const servies = multi.liens ? applicationsDuLabel(label.id, multi.liens) : [];
        const fini = podz.data?.find((l) => l.label_id === label.id)?.voie === 2;
        const sansAngle =
          Boolean(angles.data && podz.data) &&
          servies.some((applicationId) =>
            anglesManquants({ labelId: label.id, applicationId, sert: true, manuel: label.manuel, slidesFinies: fini, angles: angles.data ?? [] }),
          );
        const centPodz = Boolean(podz.data?.some((l) => l.label_id === label.id));
        const rm = remakes.data?.find((x) => x.labelId === label.id);
        const carte = cartes.data?.get(label.id);
        const inactif = estLabelInactif(carte, label.created_at);
        const ferme = fermes.get(label.id) ?? null;
        const pause = ferme ? null : (enPause.get(label.id) ?? null);
        return { label, servies, sansAngle, centPodz, carte, inactif, pause, ferme, stock: stocks.data?.get(label.id), remakes: rm };
      })
      .filter((l) =>
        filtre === "toutes"
          ? true
          : filtre === "sans"
            ? l.servies.length === 0
            : filtre === "pause"
              ? l.pause !== null
              : filtre === "fermes"
                ? l.ferme !== null
                : l.servies.includes(filtre),
      )
      .filter((l) => !r || l.label.nom.toLowerCase().includes(r));
    const forme = (c: CarteLabel | undefined) => lireForme(c?.forme).ecart ?? -Infinity;
    const stock = (l: (typeof liste)[number]) => stockMin(l.label.id, l.servies, multi) ?? Infinity;
    // Les labels fermés, en pause ou inactifs à la fin, quel que soit le tri (sauf par nom).
    const enFin = (l: (typeof liste)[number]) => l.inactif || l.pause !== null || l.ferme !== null;
    return liste.sort((a, b) => {
      const parNom = a.label.nom.localeCompare(b.label.nom);
      if (tri === "nom") return parNom;
      if (enFin(a) !== enFin(b)) return enFin(a) ? 1 : -1;
      if (tri === "stock") return stock(a) - stock(b) || parNom;
      if (tri === "aTester") return (a.stock ? aTester(a.stock) : Infinity) - (b.stock ? aTester(b.stock) : Infinity) || parNom;
      // Les podz à agir d'abord, puis les moins de remakes ; les labels sans podz à la fin.
      if (tri === "remakes")
        return (
          Number(Boolean(b.remakes?.aAgir)) - Number(Boolean(a.remakes?.aAgir)) ||
          (a.remakes ? a.remakes.restants : Infinity) - (b.remakes ? b.remakes.restants : Infinity) ||
          parNom
        );
      if (tri === "forme") return forme(b.carte) - forme(a.carte) || parNom;
      if (tri === "mediane") return (b.carte?.mediane ?? -1) - (a.carte?.mediane ?? -1) || parNom;
      return (b.carte?.vues ?? -1) - (a.carte?.vues ?? -1) || parNom;
    });
  }, [labels, multi, podz.data, angles.data, cartes.data, stocks.data, remakes.data, enPause, fermes, filtre, tri, recherche]);

  const sansAppli = multi.liens ? labels.some((l) => applicationsDuLabel(l.id, multi.liens!).length === 0) : false;
  const nbEnPause = labels.filter((l) => enPause.has(l.id) && !fermes.has(l.id)).length;
  const nbFermes = labels.filter((l) => fermes.has(l.id)).length;

  return (
    <div className="space-y-4" data-testid="grille-labels">
      <div className="flex flex-wrap items-center gap-2">
        {multi.liens && applications.length > 0 && (
          <Segments
            libelle={t("labelsPage.grille.filtreApp")}
            actif={filtre}
            onChange={setFiltre}
            options={[
              { cle: "toutes", contenu: t("labelsPage.grille.toutes") },
              ...applications.map((a) => ({
                cle: a.id,
                contenu: (
                  <>
                    <LogoApplication slug={a.slug} taille="xs" decoratif />
                    {nomApplication(a)}
                  </>
                ),
              })),
              ...(sansAppli ? [{ cle: "sans", contenu: t("labelsPage.grille.sansAppli") }] : []),
              ...(nbEnPause > 0 ? [{ cle: "pause", contenu: t("labelsPage.grille.enPauseFiltre", { n: nbEnPause }) }] : []),
              ...(nbFermes > 0 ? [{ cle: "fermes", contenu: t("labelsPage.grille.fermesFiltre", { n: nbFermes }) }] : []),
            ]}
          />
        )}
        <Segments
          libelle={t("labelsPage.grille.tri")}
          actif={tri}
          onChange={setTri}
          options={(["vues", "mediane", "forme", "stock", "aTester", "remakes", "nom"] as const).map((cle) => ({ cle, contenu: t(`labelsPage.grille.tris.${cle}`) }))}
        />
        <Input
          type="search"
          className="h-8 w-44 text-xs"
          placeholder={t("labelsPage.grille.chercher")}
          aria-label={t("labelsPage.grille.chercher")}
          value={recherche}
          onChange={(e) => setRecherche(e.target.value)}
        />
      </div>
      {cartes.isError && <p className="text-xs text-destructive">{(cartes.error as Error).message}</p>}
      {stocks.isError && <p className="text-xs text-destructive">{(stocks.error as Error).message}</p>}
      {lignes.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("labelsPage.grille.aucun")}</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {lignes.map((l) => (
            <CarteDuLabel
              key={l.label.id}
              label={l.label}
              carte={l.carte}
              stock={l.stock}
              remakes={l.remakes}
              centPodz={l.centPodz}
              servies={l.servies}
              applications={applications}
              multi={multi}
              sansAngle={l.sansAngle}
              inactif={l.inactif}
              enPause={l.pause}
              ferme={l.ferme}
            />
          ))}
        </div>
      )}
      <p className="text-[11px] text-muted-foreground">{t("labelsPage.grille.aide", { jours: FENETRE_JOURS })}</p>
    </div>
  );
}
