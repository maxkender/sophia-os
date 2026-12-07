import * as React from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { PackageOpen } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Replie } from "@/components/ui/replie";
import { cn } from "@/lib/utils";

import { lireImportsManquants, type LabelImportsManquants } from "./api";
import { formaterJour, formaterJourCourt, formaterNombre, formaterPart, formaterQuand } from "./format";
import {
  bilanImports,
  dureeTests,
  enListe,
  fourchetteSemaines,
  grouperImports,
  motifPrincipal,
  type GroupeImports,
  type GroupesImports,
} from "./importsManquants";
import { EnteteTableau, EtatRequete, Ligne, TD, TD_NUM, TH, TH_NUM, Tableau, TitreCarte } from "./ui";

const P = "bleo.tableau.importsManquants";
const nombre = (n: number | null | undefined) => formaterNombre(n, 0);

/** Une clé au pluriel : `count` choisit la forme, `n` est le nombre écrit (avec ses espaces). */
function useCompte() {
  const { t } = useTranslation();
  return (cle: string, n: number, extra?: Record<string, string | number>) =>
    t(`${P}.${cle}`, { count: n, n: nombre(n), ...extra });
}

const PASTILLES: Record<GroupeImports, string> = { aSec: "bg-destructive", bientot: "bg-warning", autres: "bg-success" };
const BADGES: Record<GroupeImports, "error" | "warning" | "neutral"> = { aSec: "error", bientot: "warning", autres: "neutral" };

function useDuree() {
  const { t } = useTranslation();
  return (jours: number) => {
    const d = dureeTests(jours);
    return t(`${P}.duree.${d.unite}`, { count: d.n });
  };
}

function Section({ groupe, titre, children }: { groupe: GroupeImports; titre: string; children: React.ReactNode }) {
  return (
    <section className="space-y-1.5" data-testid={`imports-manquants-${groupe}`}>
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <span className={cn("size-2 shrink-0 rounded-full", PASTILLES[groupe])} aria-hidden />
        {titre}
      </h3>
      <div className="space-y-1 pl-4 text-sm">{children}</div>
    </section>
  );
}

/** À sec : ce qu'il leur reste, les places qui partent ailleurs, et pourquoi les sources ne donnent plus rien. */
function BlocASec({ labels, jour }: { labels: LabelImportsManquants[]; jour: string }) {
  const { t, i18n } = useTranslation();
  const compte = useCompte();
  const et = t(`${P}.et`);
  if (labels.length === 0) {
    return (
      <Section groupe="aSec" titre={t(`${P}.aSec.titre`)}>
        <p className="text-muted-foreground">{t(`${P}.aSec.aucun`)}</p>
      </Section>
    );
  }
  const sansImport = labels.filter((l) => l.imports === 0).map((l) => l.label);
  const peu = labels.filter((l) => l.imports > 0).map((l) => t(`${P}.aSec.peuLabel`, { label: l.label, count: l.imports }));
  const b = bilanImports(labels);
  const motifs = enListe(
    b.motifs.slice(0, 3).map((m) => t(`${P}.motif`, { motif: t(`${P}.motifs.${m.motif}`), n: nombre(m.n) })),
    et,
  );
  return (
    <Section groupe="aSec" titre={t(`${P}.aSec.titre`)}>
      {sansImport.length > 0 && <p>{t(`${P}.aSec.sansImport`, { labels: enListe(sansImport, et) })}</p>}
      {peu.length > 0 && <p>{t(`${P}.aSec.peu`, { labels: enListe(peu, et) })}</p>}
      <p>
        {t(`${P}.aSec.places`, {
          count: b.labels,
          places: compte("aSec.placesJour", b.places),
          utilisees: nombre(b.utilisees),
          jour: formaterJour(jour, i18n.language),
        })}
      </p>
      <p className="text-muted-foreground">
        {t(`${P}.aSec.ailleurs`, { count: b.labels, recolte: nombre(b.recolte), gagnants: nombre(b.gagnantServi) })}
      </p>
      <p>
        {b.recus > 0
          ? t(`${P}.aSec.refus`, {
              count: b.labels,
              sources: compte("aSec.sourcesActives", b.sourcesActives),
              part: formaterPart(b.partRefusee),
              recus: nombre(b.recus),
              motifs,
            })
          : t(`${P}.aSec.refusAucun`, { count: b.labels, sources: compte("aSec.sourcesActives", b.sourcesActives) })}
      </p>
      <p className="font-medium">
        {t(`${P}.aSec.conclusion`, { count: b.labels })}
        {b.candidats > 0 && (
          <>
            {" "}
            <Link to="/admin/bible" className="font-normal underline underline-offset-2">
              {t(`${P}.aSec.candidats`, { count: b.candidats })}
            </Link>
          </>
        )}
      </p>
    </Section>
  );
}

function BlocBientot({ labels }: { labels: LabelImportsManquants[] }) {
  const { t } = useTranslation();
  const duree = useDuree();
  return (
    <Section groupe="bientot" titre={t(`${P}.bientot.titre`)}>
      {labels.length === 0 ? (
        <p className="text-muted-foreground">{t(`${P}.bientot.aucun`)}</p>
      ) : (
        <p>
          {enListe(
            labels.map((l) => t(`${P}.bientot.label`, { label: l.label, duree: duree(l.jours) })),
            t(`${P}.et`),
          )}
          .
        </p>
      )}
    </Section>
  );
}

function BlocAutres({ labels }: { labels: LabelImportsManquants[] }) {
  const { t } = useTranslation();
  const duree = useDuree();
  const f = fourchetteSemaines(labels);
  if (!f) return null;
  let texte: string;
  if (labels.length === 1) texte = t(`${P}.autres.resumeUn`, { duree: duree(labels[0].jours) });
  else if (f.min === f.max) texte = t(`${P}.autres.resumeEgal`, { n: labels.length, duree: t(`${P}.duree.semaines`, { count: f.max }) });
  else texte = t(`${P}.autres.resume`, { n: labels.length, min: f.min, max: f.max });
  return (
    <Section groupe="autres" titre={t(`${P}.autres.titre`)}>
      <p>{texte}</p>
    </Section>
  );
}

function LigneImports({ l, groupe }: { l: LabelImportsManquants; groupe: GroupeImports }) {
  const { t, i18n } = useTranslation();
  const compte = useCompte();
  const motif = motifPrincipal(l);
  const perdus = l.tests_restants - l.tests_servis;
  return (
    <Ligne>
      <td className={TD}>
        <div className="font-medium">{l.label}</div>
        <Badge variant={BADGES[groupe]} size="sm">
          {t(`${P}.groupes.${groupe}`)}
        </Badge>
      </td>
      <td className={TD}>
        <div className="tabular-nums">{compte("imports", l.imports, { frais: nombre(l.imports_frais) })}</div>
        {l.podz > 0 && <div className="text-muted-foreground tabular-nums">{compte("podz", l.podz)}</div>}
      </td>
      <td className={TD_NUM}>
        <div className={cn("font-medium", groupe === "aSec" && "text-destructive", groupe === "bientot" && "text-warning-foreground")}>
          {t(`${P}.jours`, { n: formaterNombre(l.jours, 1) })}
        </div>
        <div className="text-muted-foreground">{compte("tests", l.tests_restants)}</div>
        {perdus > 0 && <div className="text-muted-foreground">{compte("perdus", perdus, { age: l.age_max })}</div>}
      </td>
      <td className={TD}>
        <div className="tabular-nums">{compte("places", l.utilise, { capacite: nombre(l.capacite) })}</div>
        <div className="text-muted-foreground tabular-nums">{compte("testsPlan", l.tests)}</div>
      </td>
      <td className={cn(TD, "tabular-nums text-muted-foreground")}>
        <div>{compte("recoltes", l.recolte)}</div>
        <div>{compte("resservis", l.gagnant_servi)}</div>
        <div>{compte("nonGagnants", l.non_gagnant)}</div>
      </td>
      <td className={TD}>
        <div className="tabular-nums">
          {compte("recus", l.recus_14j)} ·{" "}
          {compte("refuses", l.refuses_14j, { part: formaterPart(l.recus_14j > 0 ? l.refuses_14j / l.recus_14j : null) })}
        </div>
        {motif && <div className="text-muted-foreground">{t(`${P}.surtout`, { motif: t(`${P}.motifs.${motif.motif}`) })}</div>}
      </td>
      <td className={TD}>
        <div className="tabular-nums">{compte("sources", l.sources_actives)}</div>
        {l.candidats > 0 && (
          <div>
            <Link to="/admin/bible" className="underline underline-offset-2">
              {t(`${P}.candidats`, { count: l.candidats })}
            </Link>
          </div>
        )}
        <div className="text-muted-foreground">
          {l.dernier_import
            ? t(`${P}.dernier`, { jour: formaterJourCourt(l.dernier_import, i18n.language) })
            : t(`${P}.aucunDernier`)}
        </div>
      </td>
    </Ligne>
  );
}

function TableauImports({ groupes }: { groupes: GroupesImports }) {
  const { t } = useTranslation();
  const lignes: Array<{ l: LabelImportsManquants; groupe: GroupeImports }> = [
    ...groupes.aSec.map((l) => ({ l, groupe: "aSec" as const })),
    ...groupes.bientot.map((l) => ({ l, groupe: "bientot" as const })),
    ...groupes.autres.map((l) => ({ l, groupe: "autres" as const })),
  ];
  return (
    <Tableau minWidth="52rem">
      <EnteteTableau>
        <th className={TH}>{t(`${P}.colonnes.label`)}</th>
        <th className={TH}>{t(`${P}.colonnes.aTester`)}</th>
        <th className={TH_NUM}>{t(`${P}.colonnes.jours`)}</th>
        <th className={TH}>{t(`${P}.colonnes.places`)}</th>
        <th className={TH}>{t(`${P}.colonnes.plan`)}</th>
        <th className={TH}>{t(`${P}.colonnes.imports`)}</th>
        <th className={TH}>{t(`${P}.colonnes.sources`)}</th>
      </EnteteTableau>
      <tbody>
        {lignes.map(({ l, groupe }) => (
          <LigneImports key={l.label_id} l={l} groupe={groupe} />
        ))}
      </tbody>
    </Tableau>
  );
}

/**
 * BLEO, où il manque des imports neufs (0997, demande de Max du 7/12 après P104) : pour chaque label mixte ou
 * d'import du dernier plan, les tests qui lui restent à partir de demain, et pourquoi ses sources ne donnent
 * plus rien. Lecture seule : il faut de nouveaux comptes, que l'admin ajoute dans la Bible.
 */
export function CarteImportsManquants() {
  const { t, i18n } = useTranslation();
  const requete = useQuery({ queryKey: ["bleo", "imports-manquants"], queryFn: lireImportsManquants, staleTime: 60_000 });
  const d = requete.data;
  const groupes = React.useMemo(() => (d ? grouperImports(d.labels ?? []) : null), [d]);

  return (
    <Card data-testid="carte-imports-manquants">
      <CardHeader>
        <TitreCarte icone={PackageOpen}>{t(`${P}.titre`)}</TitreCarte>
        <CardDescription>
          {d?.jour
            ? t(`${P}.description`, { jour: formaterJour(d.jour, i18n.language), quand: formaterQuand(d.tirage_le, i18n.language) })
            : t(`${P}.descriptionCourte`)}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <EtatRequete erreur={requete.error} chargement={requete.isLoading} />
        {d && !d.jour && <p className="text-sm text-muted-foreground">{t(`${P}.aucunPlan`)}</p>}
        {d?.jour && groupes && d.labels.length === 0 && <p className="text-sm text-muted-foreground">{t(`${P}.aucunLabel`)}</p>}
        {d?.jour && groupes && d.labels.length > 0 && (
          <>
            <BlocASec labels={groupes.aSec} jour={d.jour} />
            <BlocBientot labels={groupes.bientot} />
            <BlocAutres labels={groupes.autres} />
            <Replie titre={t(`${P}.detail`, { count: d.labels.length })}>
              <TableauImports groupes={groupes} />
            </Replie>
          </>
        )}
      </CardContent>
    </Card>
  );
}
