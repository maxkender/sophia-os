import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ChevronDown, ExternalLink, Search, X } from "lucide-react";
import { useSearchParams } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Segments } from "@/components/ui/segments";
import { StatGroup, StatTile } from "@/components/ui/stat";
import { TBody, TCell, TH, THead, TRow, Table } from "@/components/ui/tableau";
import { LIBELLE_CATEGORIE } from "@/features/ckd/vendredi/logique";
import { BadgePlateforme } from "@/features/ruul/BadgePlateforme";
import { cn } from "@/lib/utils";

import {
  AUCUN,
  DIMENSIONS,
  DIMENSIONS_ACTIVITE,
  FENETRES,
  LIBELLE_DECISION_VENDREDI,
  basculer,
  ecrireFiltres,
  filtrerLignes,
  lireFiltres,
  nbFiltresActifs,
  optionsDimension,
  postsFenetre,
  resumer,
  sansFiltres,
  trierLignes,
  trierPar,
  type Dimension,
  type FenetreJours,
  type FiltresAnalyse,
  type Libelles,
  type LignePosteur,
  type Option,
  type TriColonne,
} from "./analyse";
import { lireActivitePosteurs } from "./analyseApi";
import { TRANCHES, tranche } from "./tranchesVues";

/**
 * 04/12 (Max) : la vue « Analyse » de la page Posteurs. Une ligne par posteur (Archive comprise : les étapes Dormant
 * et Stopped la retrouvent), des filtres à choix multiple combinables (ET entre filtres, OU dans un filtre) avec le
 * nombre de posteurs de chaque option compte tenu des autres filtres, la barre des filtres actifs, la recherche, le
 * tri par colonne, les totaux du lot filtré, et tout l'état dans l'adresse. Logique pure : analyse.ts.
 */

export type LigneBase = Omit<LignePosteur, "activite">;

const TITRE: Record<Dimension, string> = {
  etape: "Étape",
  poste: "Poste",
  cohorte: "Cohorte",
  label: "Label",
  langue: "Langue",
  pays: "Pays",
  application: "Application",
  hm: "HM",
  canal: "Paie",
  typeCompte: "Comptes",
  vues: "Vues (médiane 28 j)",
  vendrediCategorie: "Vendredi · catégorie",
  vendrediDecision: "Vendredi · décision",
  mellow: "Mellow",
};

/** Les listes longues ont une petite recherche dans leur menu. */
const AVEC_RECHERCHE: ReadonlySet<Dimension> = new Set(["cohorte", "label", "langue", "pays", "hm", "application"]);

const PAGE_LIGNES = 200;

/** Les mêmes mots que la page du vendredi. */
const libelleCategorie = (c: string) => LIBELLE_CATEGORIE[c] ?? c;

const nombre = (n: number | null | undefined) => (n == null ? "—" : n.toLocaleString("fr-FR"));
const vuesCourtes = (n: number | null | undefined) =>
  n == null ? "—" : n >= 1000 ? `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1).replace(/\.0$/, "").replace(".", ",")}k` : String(n);
const jourCourt = (jour: string | null | undefined) => (jour ? `${jour.slice(8, 10)}/${jour.slice(5, 7)}` : "—");

/** Un filtre : un bouton qui ouvre la liste de ses options, à cocher, avec leur compteur. */
function MenuFiltre({
  dimension,
  options,
  choisis,
  desactive,
  onBasculer,
  onVider,
}: {
  dimension: Dimension;
  options: Option[];
  choisis: readonly string[];
  desactive?: string;
  onBasculer: (v: string) => void;
  onVider: () => void;
}) {
  const [ouvert, setOuvert] = React.useState(false);
  const [q, setQ] = React.useState("");
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    if (!ouvert) return;
    const dehors = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOuvert(false);
    };
    const echap = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuvert(false);
    };
    document.addEventListener("mousedown", dehors);
    document.addEventListener("keydown", echap);
    return () => {
      document.removeEventListener("mousedown", dehors);
      document.removeEventListener("keydown", echap);
    };
  }, [ouvert]);
  const titre = TITRE[dimension];
  const filtre = q.trim().toLowerCase();
  const visibles = filtre ? options.filter((o) => o.libelle.toLowerCase().includes(filtre)) : options;
  return (
    <div ref={ref} className="relative" data-testid={`filtre-${dimension}`}>
      <button
        type="button"
        aria-expanded={ouvert}
        aria-haspopup="true"
        disabled={Boolean(desactive)}
        title={desactive}
        onClick={() => setOuvert(!ouvert)}
        className={cn(
          "inline-flex h-8 items-center gap-1 rounded-md border px-2.5 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50",
          choisis.length ? "border-primary bg-primary/10 font-medium" : "bg-background hover:bg-muted",
        )}
      >
        {titre}
        {choisis.length > 0 && <span className="rounded bg-primary px-1 text-[10px] text-primary-foreground">{choisis.length}</span>}
        <ChevronDown className="size-3.5 opacity-60" />
      </button>
      {ouvert && (
        <div
          role="dialog"
          aria-label={titre}
          className="absolute left-0 top-full z-30 mt-1 w-64 rounded-md border bg-card p-2 shadow-lifted"
        >
          {AVEC_RECHERCHE.has(dimension) && options.length > 8 && (
            <Input
              autoFocus
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Chercher…"
              aria-label={`Chercher dans ${titre}`}
              className="mb-2 h-7 text-xs"
            />
          )}
          <ul className="max-h-72 space-y-0.5 overflow-y-auto">
            {visibles.map((o) => {
              const coche = choisis.includes(o.valeur);
              return (
                <li key={o.valeur}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-xs hover:bg-muted",
                      o.n === 0 && !coche && "text-muted-foreground opacity-60",
                      o.valeur === AUCUN && "italic",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="size-3.5 accent-[var(--color-primary)]"
                      checked={coche}
                      onChange={() => onBasculer(o.valeur)}
                    />
                    <span className="min-w-0 flex-1 truncate">{o.libelle}</span>
                    <span className="tabular-nums text-muted-foreground">{o.n}</span>
                  </label>
                </li>
              );
            })}
            {visibles.length === 0 && <li className="px-1.5 py-1 text-xs text-muted-foreground">Aucune option</li>}
          </ul>
          {choisis.length > 0 && (
            <button type="button" className="mt-1 px-1.5 text-xs text-muted-foreground underline" onClick={onVider}>
              Effacer ce filtre
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function EnteteTri({
  col,
  f,
  onTri,
  droite,
  children,
}: {
  col: TriColonne;
  f: FiltresAnalyse;
  onTri: (c: TriColonne) => void;
  droite?: boolean;
  children: React.ReactNode;
}) {
  const actif = f.tri === col;
  return (
    <TH align={droite ? "droite" : "gauche"} aria-sort={actif ? (f.sens === "asc" ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        onClick={() => onTri(col)}
        className={cn("inline-flex items-center gap-0.5 uppercase hover:text-foreground", actif && "text-foreground")}
      >
        {children}
        {actif && (f.sens === "asc" ? <ArrowUp className="size-3" /> : <ArrowDown className="size-3" />)}
      </button>
    </TH>
  );
}

export function VueAnalysePosteurs({
  base,
  chargement,
  erreur,
  libelles,
  onOuvrirFiche,
}: {
  base: readonly LigneBase[];
  chargement?: boolean;
  erreur?: string | null;
  libelles: Libelles;
  onOuvrirFiche: (id: string) => void;
}) {
  const [params, setParams] = useSearchParams();
  const f = React.useMemo(() => lireFiltres(params), [params]);
  const majFiltres = React.useCallback(
    (suite: FiltresAnalyse) => setParams((avant) => ecrireFiltres(suite, avant), { replace: true }),
    [setParams],
  );

  // La recherche se tape au clavier : l'adresse suit sans réécrire à chaque lettre une liste de 2 000 lignes.
  const [saisie, setSaisie] = React.useState(f.recherche);
  React.useEffect(() => setSaisie(f.recherche), [f.recherche]);
  React.useEffect(() => {
    if (saisie === f.recherche) return;
    const t = window.setTimeout(() => majFiltres({ ...f, recherche: saisie }), 200);
    return () => window.clearTimeout(t);
  }, [saisie, f, majFiltres]);

  const activite = useQuery({ queryKey: ["posteurs-analyse"], queryFn: lireActivitePosteurs, retry: false, staleTime: 60_000 });
  const lignes = React.useMemo<LignePosteur[]>(
    () => base.map((l) => ({ ...l, activite: activite.data?.get(l.id) ?? null })),
    [base, activite.data],
  );
  const sansActivite = activite.isError
    ? "Activité indisponible (fonction posteurs_analyse, migration 0962, pas encore en base)"
    : activite.isLoading
      ? "Chargement de l'activité…"
      : undefined;

  const filtrees = React.useMemo(() => filtrerLignes(lignes, f), [lignes, f]);
  const triees = React.useMemo(() => trierLignes(filtrees, f), [filtrees, f]);
  const resume = React.useMemo(() => resumer(filtrees, f.jours), [filtrees, f.jours]);
  const options = React.useMemo(
    () =>
      Object.fromEntries(DIMENSIONS.map((d) => [d, optionsDimension(lignes, f, d, libelles, libelleCategorie)])) as Record<
        Dimension,
        Option[]
      >,
    [lignes, f, libelles],
  );

  const [limite, setLimite] = React.useState(PAGE_LIGNES);
  React.useEffect(() => setLimite(PAGE_LIGNES), [f]);

  const actifs = nbFiltresActifs(f);
  const puces = DIMENSIONS.flatMap((d) =>
    f.choix[d].map((v) => ({
      d,
      v,
      libelle: options[d].find((o) => o.valeur === v)?.libelle ?? v,
    })),
  );

  return (
    <div className="space-y-3" data-testid="vue-analyse-posteurs">
      <div className="space-y-2 rounded-lg border bg-muted/20 p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[14rem] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Rechercher un posteur"
              placeholder="Nom, @handle, email ou HM"
              className="h-8 pl-8 text-sm"
              value={saisie}
              onChange={(e) => setSaisie(e.target.value)}
            />
          </div>
          <span className="text-xs text-muted-foreground">Fenêtre « poste » :</span>
          <Segments<string>
            libelle="Fenêtre en jours"
            options={FENETRES.map((j) => ({ cle: String(j), contenu: `${j} j` }))}
            actif={String(f.jours)}
            onChange={(j) => majFiltres({ ...f, jours: Number(j) as FenetreJours })}
            disabled={Boolean(sansActivite)}
          />
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtres">
          {DIMENSIONS.map((d) => (
            <MenuFiltre
              key={d}
              dimension={d}
              options={options[d]}
              choisis={f.choix[d]}
              desactive={DIMENSIONS_ACTIVITE.has(d) && !activite.data ? sansActivite : undefined}
              onBasculer={(v) => majFiltres(basculer(f, d, v))}
              onVider={() => majFiltres({ ...f, choix: { ...f.choix, [d]: [] } })}
            />
          ))}
        </div>
        {actifs > 0 && (
          <div className="flex flex-wrap items-center gap-1.5" data-testid="filtres-actifs">
            <span className="text-xs text-muted-foreground">Filtres actifs :</span>
            {f.recherche.trim() && (
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-full border bg-background px-2 py-0.5 text-xs hover:bg-muted"
                onClick={() => majFiltres({ ...f, recherche: "" })}
                aria-label={`Retirer la recherche ${f.recherche}`}
              >
                « {f.recherche} » <X className="size-3" />
              </button>
            )}
            {puces.map((p) => (
              <button
                key={`${p.d}:${p.v}`}
                type="button"
                className="inline-flex items-center gap-1 rounded-full border bg-background px-2 py-0.5 text-xs hover:bg-muted"
                onClick={() => majFiltres(basculer(f, p.d, p.v))}
                aria-label={`Retirer ${TITRE[p.d]} : ${p.libelle}`}
              >
                <span className="text-muted-foreground">{TITRE[p.d]} :</span> {p.libelle} <X className="size-3" />
              </button>
            ))}
            <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => majFiltres(sansFiltres(f))}>
              Tout effacer
            </Button>
          </div>
        )}
      </div>

      <StatGroup grilleClassName="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6" data-testid="resume-analyse">
        <StatTile compact label="Posteurs" value={nombre(resume.posteurs)} detail={`sur ${nombre(lignes.length)}`} />
        <StatTile
          compact
          label={`Postent (${f.jours} j)`}
          value={nombre(resume.postent)}
          detail={resume.postent != null && resume.posteurs ? `${Math.round((resume.postent * 100) / resume.posteurs)} %` : undefined}
        />
        <StatTile compact label={`Posts (${f.jours} j)`} value={nombre(resume.posts)} />
        <StatTile compact label="Vues médianes (28 j)" value={vuesCourtes(resume.medianeVues)} detail="médiane des médianes par posteur" />
        <StatTile compact label="Vues (28 j)" value={vuesCourtes(resume.vues28)} />
        <StatTile compact label="Comptes actifs" value={nombre(resume.comptesActifs)} />
      </StatGroup>

      {erreur ? (
        <p className="text-sm text-destructive">{erreur}</p>
      ) : chargement ? (
        <p className="text-sm text-muted-foreground">Chargement des posteurs…</p>
      ) : triees.length === 0 ? (
        <p className="rounded-lg border p-4 text-sm text-muted-foreground">Aucun posteur pour ces filtres.</p>
      ) : (
        <div className="rounded-lg border px-3">
          <Table className="text-xs">
            <THead>
              <tr>
                <EnteteTri col="nom" f={f} onTri={(c) => majFiltres(trierPar(f, c))}>Posteur</EnteteTri>
                <EnteteTri col="hm" f={f} onTri={(c) => majFiltres(trierPar(f, c))}>HM</EnteteTri>
                <EnteteTri col="cohorte" f={f} onTri={(c) => majFiltres(trierPar(f, c))}>Cohorte</EnteteTri>
                <EnteteTri col="etape" f={f} onTri={(c) => majFiltres(trierPar(f, c))}>Étape</EnteteTri>
                <EnteteTri col="canal" f={f} onTri={(c) => majFiltres(trierPar(f, c))}>Paie</EnteteTri>
                <EnteteTri col="comptes" f={f} onTri={(c) => majFiltres(trierPar(f, c))} droite>Comptes</EnteteTri>
                <TH>Labels</TH>
                <TH>Langue · pays</TH>
                <EnteteTri col="posts" f={f} onTri={(c) => majFiltres(trierPar(f, c))} droite>Posts {f.jours} j</EnteteTri>
                <EnteteTri col="dernier" f={f} onTri={(c) => majFiltres(trierPar(f, c))} droite>Dernier post</EnteteTri>
                <EnteteTri col="mediane" f={f} onTri={(c) => majFiltres(trierPar(f, c))} droite>Médiane 28 j</EnteteTri>
                <EnteteTri col="vues" f={f} onTri={(c) => majFiltres(trierPar(f, c))} droite>Vues 28 j</EnteteTri>
                <TH>Vendredi</TH>
              </tr>
            </THead>
            <TBody>
              {triees.slice(0, limite).map((l) => {
                const tr = tranche(l.activite?.vuesMediane28 ?? null);
                return (
                  <TRow key={l.id} data-posteur={l.id}>
                    <TCell className="max-w-[14rem]">
                      <button
                        type="button"
                        className="block max-w-full truncate text-left font-medium hover:underline"
                        onClick={() => onOuvrirFiche(l.id)}
                      >
                        {l.nom}
                      </button>
                      {l.handles.length > 0 && (
                        <span className="flex flex-wrap gap-x-1.5 text-[11px] text-muted-foreground">
                          {l.handles.map((h) => (
                            <a key={h} href={`https://www.tiktok.com/@${h}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 hover:underline">
                              @{h}
                              <ExternalLink className="size-2.5" />
                            </a>
                          ))}
                        </span>
                      )}
                    </TCell>
                    <TCell className="whitespace-nowrap">{l.hmNom ?? "—"}</TCell>
                    <TCell className="whitespace-nowrap">{l.cohorte ? libelles.cohorte(l.cohorte) : "—"}</TCell>
                    <TCell className="whitespace-nowrap">{libelles.etape(l.etape)}</TCell>
                    <TCell>
                      <BadgePlateforme plateforme={l.canal} />
                    </TCell>
                    <TCell align="droite">{l.nbComptesActifs}</TCell>
                    <TCell className="max-w-[12rem] truncate" title={l.labels.map((x) => x.nom).join(", ")}>
                      {l.labels.map((x) => x.nom).join(", ") || "—"}
                    </TCell>
                    <TCell className="whitespace-nowrap">
                      {[...l.langues].join(", ") || "—"} · {l.pays.join(", ") || "—"}
                    </TCell>
                    <TCell align="droite">{nombre(postsFenetre(l, f.jours))}</TCell>
                    <TCell align="droite">{jourCourt(l.activite?.dernierPublie)}</TCell>
                    <TCell align="droite">
                      {tr >= 0 ? (
                        <span className={cn("rounded px-1.5 py-0.5", TRANCHES[tr]!.classe)}>{vuesCourtes(l.activite?.vuesMediane28)}</span>
                      ) : (
                        "—"
                      )}
                    </TCell>
                    <TCell align="droite">{vuesCourtes(l.activite ? l.activite.vues28 : null)}</TCell>
                    <TCell className="whitespace-nowrap text-[11px]">
                      {l.activite?.vendrediDecisions.length
                        ? l.activite.vendrediDecisions.map((d) => LIBELLE_DECISION_VENDREDI[d] ?? d).join(", ")
                        : "—"}
                      {l.activite?.vendrediCategories.some((c) => c !== "ok") && (
                        <span className="block text-muted-foreground">
                          {l.activite.vendrediCategories.filter((c) => c !== "ok").map(libelleCategorie).join(", ")}
                        </span>
                      )}
                    </TCell>
                  </TRow>
                );
              })}
            </TBody>
            <tfoot className="border-t font-medium" data-testid="totaux-analyse">
              <tr>
                <TCell colSpan={5}>Total · {nombre(resume.posteurs)} posteurs</TCell>
                <TCell align="droite">{nombre(resume.comptesActifs)}</TCell>
                <TCell colSpan={2} />
                <TCell align="droite">{nombre(resume.posts)}</TCell>
                <TCell />
                <TCell align="droite">{vuesCourtes(resume.medianeVues)}</TCell>
                <TCell align="droite">{vuesCourtes(resume.vues28)}</TCell>
                <TCell />
              </tr>
            </tfoot>
          </Table>
          {triees.length > limite && (
            <div className="flex items-center justify-center gap-2 border-t py-2 text-xs text-muted-foreground">
              {limite} sur {triees.length} affichés
              <Button size="sm" variant="outline" className="h-7" onClick={() => setLimite(limite + PAGE_LIGNES)}>
                Afficher {Math.min(PAGE_LIGNES, triees.length - limite)} de plus
              </Button>
              <Button size="sm" variant="ghost" className="h-7" onClick={() => setLimite(triees.length)}>
                Tout afficher
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
