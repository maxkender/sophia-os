// BLEO — les graphes du tableau de bord (/admin/bleo/tableau). Noir et gris comme
// le reste de l'admin (components/charts) : la série principale en noir, la
// seconde en gris, le repère en pointillés. Survol = chiffres exacts ; un tableau
// caché donne les mêmes chiffres aux lecteurs d'écran.

import * as React from "react";

import { graduations, indexEtiquettes } from "@/components/charts/echelle";
import { useLargeur } from "@/components/charts/useLargeur";
import { cn } from "@/lib/utils";

export interface SerieEmpilee {
  cle: string;
  libelle: string;
  /** Remplissage SVG (« fill-foreground »). */
  remplissage: string;
  /** Pastille de la légende (« bg-foreground »). */
  pastille: string;
}

export interface PointEmpile {
  cle: string;
  /** Étiquette courte sous l'axe. */
  axe: string;
  /** Titre de l'infobulle. */
  titre: string;
  valeurs: Record<string, number>;
  /** Le repère du point (le quota du jour) ; `null` ou absent = pas de repère. */
  repere?: number | null;
  /** Une ligne de plus dans l'infobulle. */
  detail?: string;
}

/** La légende au-dessus d'un graphe : une pastille par série, un trait pour le repère. */
export function Legende({ series, repere }: { series: ReadonlyArray<Pick<SerieEmpilee, "cle" | "libelle" | "pastille">>; repere?: string }) {
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {series.map((s) => (
        <li key={s.cle} className="flex items-center gap-1.5">
          <span className={cn("inline-block size-2.5 rounded-[2px]", s.pastille)} aria-hidden />
          {s.libelle}
        </li>
      ))}
      {repere && (
        <li className="flex items-center gap-1.5">
          <span className="inline-block w-3.5 border-t-2 border-dashed border-foreground" aria-hidden />
          {repere}
        </li>
      )}
    </ul>
  );
}

/** Un rectangle aux coins du haut arrondis (le bout de la barre), le bas carré sur l'axe. */
function cheminBarre(x: number, yHaut: number, yBas: number, larg: number, rayon: number): string {
  const h = Math.max(0, yBas - yHaut);
  const r = Math.min(rayon, h, larg / 2);
  return `M${x},${yBas} V${yHaut + r} Q${x},${yHaut} ${x + r},${yHaut} H${x + larg - r} Q${x + larg},${yHaut} ${x + larg},${yHaut + r} V${yBas} Z`;
}

/**
 * Barres empilées par point (un jour, une semaine), avec un repère en escalier
 * (le quota du jour). La série du haut porte le bout arrondi ; 1 px de fond
 * sépare les segments.
 */
export function BarresEmpilees({
  points,
  series,
  repereLibelle,
  hauteur = 150,
  ariaLabel,
  formatValeur = (n: number) => String(n),
  totalLibelle,
}: {
  points: PointEmpile[];
  series: SerieEmpilee[];
  repereLibelle?: string;
  hauteur?: number;
  ariaLabel: string;
  formatValeur?: (n: number) => string;
  totalLibelle?: string;
}) {
  const [ref, largeur] = useLargeur<HTMLDivElement>();
  const [survol, setSurvol] = React.useState<number | null>(null);

  const totaux = points.map((p) => series.reduce((s, x) => s + (p.valeurs[x.cle] ?? 0), 0));
  const reperes = points.map((p) => (p.repere == null ? null : p.repere));
  const { min, max, ticks } = graduations([...totaux, ...reperes], 3);
  const plusLong = Math.max(...ticks.map((t) => formatValeur(t).length));
  const padL = 8 + plusLong * 6.5;
  const padR = 4;
  const padT = 8;
  const padB = 20;
  const iw = Math.max(1, largeur - padL - padR);
  const ih = hauteur - padT - padB;
  const y = (v: number) => padT + ih - ((v - min) / (max - min || 1)) * ih;
  const bande = iw / Math.max(1, points.length);
  const larg = Math.max(1, Math.min(24, bande - (bande > 6 ? 3 : 0.5)));
  const xBande = (i: number) => padL + i * bande;
  const xBarre = (i: number) => xBande(i) + (bande - larg) / 2;
  const xCentre = (i: number) => xBande(i) + bande / 2;
  const dernier = points.length - 1;

  // Le repère en escalier : un palier par point qui en a un, coupé là où il n'y en a pas.
  const escalier = reperes
    .reduce<string[]>((segs, v, i) => {
      if (v === null) return segs;
      const yv = y(v).toFixed(1);
      const debut = i === 0 || reperes[i - 1] === null;
      segs.push(`${debut ? "M" : "L"}${xBande(i).toFixed(1)},${yv} L${(xBande(i) + bande).toFixed(1)},${yv}`);
      return segs;
    }, [])
    .join(" ");

  const actif = survol !== null ? points[survol] : null;

  return (
    <div ref={ref} className="relative w-full">
      <svg width={largeur} height={hauteur} role="img" aria-label={ariaLabel} className="block overflow-visible">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={largeur - padR} y1={y(t)} y2={y(t)} className={t === 0 ? "stroke-border" : "stroke-border/50"} strokeWidth={1} />
            <text x={padL - 8} y={y(t) + 3.5} textAnchor="end" className="fill-muted-foreground text-[10.5px] tabular-nums">
              {formatValeur(t)}
            </text>
          </g>
        ))}

        {points.map((p, i) => {
          let base = 0;
          const presentes = series.filter((s) => (p.valeurs[s.cle] ?? 0) > 0);
          return (
            <g key={p.cle} className={cn(survol !== null && survol !== i && "opacity-60")}>
              {presentes.map((s, k) => {
                const v = p.valeurs[s.cle] ?? 0;
                const yBas = y(base);
                const yHaut = y(base + v);
                base += v;
                const haut = k === presentes.length - 1;
                return haut ? (
                  <path key={s.cle} d={cheminBarre(xBarre(i), yHaut, yBas, larg, 3)} className={cn(s.remplissage, "stroke-background")} strokeWidth={1} />
                ) : (
                  <rect
                    key={s.cle}
                    x={xBarre(i)}
                    y={yHaut}
                    width={larg}
                    height={Math.max(0, yBas - yHaut)}
                    className={cn(s.remplissage, "stroke-background")}
                    strokeWidth={1}
                  />
                );
              })}
            </g>
          );
        })}

        {escalier && (
          <path d={escalier} fill="none" className="stroke-foreground" strokeWidth={1.5} strokeDasharray="4 3" pointerEvents="none" />
        )}

        {indexEtiquettes(points.length, Math.max(2, Math.min(6, Math.floor(iw / 64)))).map((i) => (
          <text
            key={points[i]!.cle}
            x={i === dernier ? padL + iw : i === 0 ? padL : xCentre(i)}
            y={hauteur - 5}
            textAnchor={i === dernier ? "end" : i === 0 ? "start" : "middle"}
            className="fill-muted-foreground text-[10.5px]"
          >
            {points[i]!.axe}
          </text>
        ))}

        {/* Zones de survol : toute la hauteur de la bande. */}
        {points.map((p, i) => (
          <rect
            key={`zone-${p.cle}`}
            x={xBande(i)}
            y={padT}
            width={bande}
            height={ih}
            fill="transparent"
            onMouseEnter={() => setSurvol(i)}
            onMouseLeave={() => setSurvol((s) => (s === i ? null : s))}
          />
        ))}
      </svg>

      {actif && survol !== null && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md/5"
          style={{ left: Math.min(Math.max(xCentre(survol), 80), largeur - 80), top: Math.min(y(totaux[survol] ?? 0), y(actif.repere ?? 0)) - 8 }}
        >
          <p className="font-medium">{actif.titre}</p>
          {series.map((s) => (
            <p key={s.cle} className="flex items-center gap-1.5 tabular-nums text-muted-foreground">
              <span className={cn("inline-block size-2 rounded-[2px]", s.pastille)} aria-hidden />
              {s.libelle} : {formatValeur(actif.valeurs[s.cle] ?? 0)}
            </p>
          ))}
          {totalLibelle && series.length > 1 && (
            <p className="tabular-nums text-muted-foreground">
              {totalLibelle} : {formatValeur(totaux[survol] ?? 0)}
            </p>
          )}
          {repereLibelle && actif.repere != null && (
            <p className="tabular-nums text-muted-foreground">
              {repereLibelle} : {formatValeur(actif.repere)}
            </p>
          )}
          {actif.detail && <p className="tabular-nums text-muted-foreground">{actif.detail}</p>}
        </div>
      )}

      <div className="sr-only">
        <table>
          <caption>{ariaLabel}</caption>
          <thead>
            <tr>
              <th scope="col" />
              {series.map((s) => (
                <th key={s.cle} scope="col">
                  {s.libelle}
                </th>
              ))}
              {repereLibelle ? <th scope="col">{repereLibelle}</th> : null}
            </tr>
          </thead>
          <tbody>
            {points.map((p) => (
              <tr key={p.cle}>
                <th scope="row">{p.titre}</th>
                {series.map((s) => (
                  <td key={s.cle}>{formatValeur(p.valeurs[s.cle] ?? 0)}</td>
                ))}
                {repereLibelle ? <td>{p.repere == null ? "—" : formatValeur(p.repere)}</td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export interface LigneJours {
  cle: string;
  libelle: string;
  /** La valeur tracée (des jours de stock) ; `null` = pas de créneau, pas de barre. */
  valeur: number | null;
  /** Barre foncée (langue de test) ou claire. */
  forte: boolean;
  /** Lignes de l'infobulle. */
  infobulle: string[];
}

/**
 * Barres horizontales (une par langue) avec une ligne de seuil verticale : les
 * jours de récolte qu'il reste, contre le seuil sous lequel la langue teste.
 * Au-delà de `plafond`, la barre s'arrête au bord et le chiffre le dit.
 */
export function BarresJours({
  lignes,
  seuil,
  seuilLibelle,
  plafond = 120,
  ariaLabel,
  formatValeur = (n: number) => String(Math.round(n)),
}: {
  lignes: LigneJours[];
  seuil: number | null;
  seuilLibelle?: string;
  plafond?: number;
  ariaLabel: string;
  formatValeur?: (n: number) => string;
}) {
  const [survol, setSurvol] = React.useState<string | null>(null);
  const max = Math.min(plafond, Math.max(seuil ?? 0, ...lignes.map((l) => l.valeur ?? 0), 1));
  const pos = (v: number) => `${(Math.min(v, max) / max) * 100}%`;
  return (
    <div className="space-y-1" role="img" aria-label={ariaLabel}>
      {seuil != null && seuilLibelle && (
        <div className="relative ml-16 mr-12 h-4 text-[10.5px] text-muted-foreground" aria-hidden>
          <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: pos(seuil) }}>
            {seuilLibelle}
          </span>
        </div>
      )}
      {lignes.map((l) => (
        <div
          key={l.cle}
          className="relative flex items-center gap-2 text-xs"
          onMouseEnter={() => setSurvol(l.cle)}
          onMouseLeave={() => setSurvol((s) => (s === l.cle ? null : s))}
        >
          <span className="w-14 shrink-0 truncate text-right font-mono text-[11px] text-muted-foreground">{l.libelle}</span>
          <div className="relative h-3.5 flex-1">
            {l.valeur != null && l.valeur > 0 && (
              <div
                className={cn(
                  "absolute inset-y-0 left-0 rounded-r-[4px]",
                  l.forte ? "bg-foreground/80" : "bg-muted-foreground/30",
                  survol === l.cle && "ring-2 ring-foreground/20",
                )}
                style={{ width: `max(3px, ${pos(l.valeur)})` }}
              />
            )}
            {seuil != null && (
              <div className="absolute inset-y-[-3px] border-l-2 border-dashed border-foreground/70" style={{ left: pos(seuil) }} aria-hidden />
            )}
          </div>
          <span className="w-10 shrink-0 text-right tabular-nums">
            {l.valeur == null ? "—" : `${l.valeur > max ? "›" : ""}${formatValeur(l.valeur)}`}
          </span>
          {survol === l.cle && l.infobulle.length > 0 && (
            <div className="pointer-events-none absolute left-16 top-0 z-10 -translate-y-full whitespace-nowrap rounded-md border bg-popover px-2.5 py-1.5 text-xs shadow-md/5">
              {l.infobulle.map((t, i) => (
                <p key={i} className={i === 0 ? "font-medium" : "tabular-nums text-muted-foreground"}>
                  {t}
                </p>
              ))}
            </div>
          )}
        </div>
      ))}
      <div className="sr-only">
        <table>
          <caption>{ariaLabel}</caption>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.cle}>
                <th scope="row">{l.libelle}</th>
                <td>{l.valeur == null ? "—" : formatValeur(l.valeur)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** Une barre fine découpée en tranches (la force des imports), de la plus forte (foncée) à la plus faible. */
export function BarreTranches({ tranches, titre }: { tranches: Array<{ cle: string; valeur: number; classe: string }>; titre?: string }) {
  const total = tranches.reduce((s, t) => s + t.valeur, 0);
  return (
    <div className="flex h-2.5 w-full min-w-20 overflow-hidden rounded-[3px] bg-muted" title={titre} aria-hidden>
      {total > 0 &&
        tranches
          .filter((t) => t.valeur > 0)
          .map((t) => <div key={t.cle} className={cn("h-full border-r border-background last:border-r-0", t.classe)} style={{ width: `${(t.valeur / total) * 100}%` }} />)}
    </div>
  );
}
