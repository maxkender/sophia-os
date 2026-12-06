import { useQuery } from "@tanstack/react-query";
import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { ErreurChargement } from "@/components/ui/etats";
import { StatGroup, StatTile } from "@/components/ui/stat";
import { Button } from "@/components/ui/button";

import { lireQualite, type QualiteSemaine } from "./api";

/** « 42 s », « 12 min », « 3,5 h ». */
export function dureeCourte(min: number | null): string {
  if (min === null || !Number.isFinite(min)) return "—";
  if (min < 1) return `${Math.round(min * 60)} s`;
  if (min < 90) return `${Math.round(min)} min`;
  return `${(Math.round(min / 6) / 10).toString().replace(".", ",")} h`;
}

/** Le lundi de la semaine qui vient de finir, ou d'une semaine avant (décalage en semaines). */
export function lundiPrecedent(decalage: number, maintenant = new Date()): string {
  const d = new Date(Date.UTC(maintenant.getUTCFullYear(), maintenant.getUTCMonth(), maintenant.getUTCDate()));
  const jour = (d.getUTCDay() + 6) % 7; // lundi = 0
  d.setUTCDate(d.getUTCDate() - jour - 7 * (1 + decalage));
  return d.toISOString().slice(0, 10);
}

/**
 * 21/11 (Max, point 10) : le rapport qualité du support, semaine par semaine (le DM du lundi en est le résumé) :
 * % réglé sans humain (objectif 70 %), délai de 1re réponse, rouverts, cas pour Max par sujet, emails, emails reçus
 * sans posteur relié, et 10 réponses du bot tirées au hasard à relire.
 */
export function PageQualite() {
  const [decalage, setDecalage] = React.useState(0);
  const lundi = lundiPrecedent(decalage);
  const q = useQuery({ queryKey: ["aujourdhui", "qualite", lundi], queryFn: () => lireQualite(lundi) });
  return (
    <div className="mx-auto max-w-3xl space-y-3" data-testid="page-qualite">
      <div className="flex items-center gap-2 text-sm">
        <Button variant="outline" size="icon-sm" aria-label="Semaine précédente" onClick={() => setDecalage(decalage + 1)}><ChevronLeft /></Button>
        <span className="font-medium">Semaine du {lundi.split("-").reverse().join("/")}</span>
        <Button variant="outline" size="icon-sm" aria-label="Semaine suivante" disabled={decalage === 0} onClick={() => setDecalage(decalage - 1)}><ChevronRight /></Button>

      </div>
      <ErreurChargement erreur={q.error} />
      {q.data && <VueQualite q={q.data} />}
    </div>
  );
}

export function VueQualite({ q }: { q: QualiteSemaine }) {
  const atteint = q.pct_sans_humain !== null && q.pct_sans_humain >= q.objectif;
  const sujets = Object.entries(q.niveau2_par_sujet ?? {}).sort((a, b) => b[1] - a[1]);
  return (
    <div className="space-y-3">
      <StatGroup grilleClassName="sm:grid-cols-3 lg:grid-cols-3">
        <StatTile label="Réglé sans humain" value={q.pct_sans_humain === null ? "—" : `${q.pct_sans_humain} %`}
          detail={`objectif ${q.objectif} % · ${q.sans_humain} sur ${q.demandes}`} tone={atteint ? "succes" : "attention"} />
        <StatTile label="1re réponse (médiane)" value={dureeCourte(q.delai_premiere_reponse_min)} detail={`humain : ${dureeCourte(q.delai_reponse_humaine_min)}`} />
        <StatTile label="Rouverts" value={q.rouverts} />
        <StatTile label="Emails délivrés" value={q.emails.delivres} detail={`${q.emails.refuses} refusés sur ${q.emails.envoyes}`} tone={q.emails.refuses > 0 ? "attention" : "neutre"} />
        <StatTile label="Emails reçus sans posteur" value={q.emails_entrants_non_relies} tone={q.emails_entrants_non_relies > 0 ? "attention" : "neutre"} />
        <StatTile label="Demandes" value={q.demandes} />
      </StatGroup>
      <Card>
        <CardContent className="space-y-2 p-4">
          <h2 className="text-base font-semibold">Cas pour toi (niveau 2) par sujet</h2>
          {sujets.length === 0 && <p className="text-sm text-muted-foreground">Aucun.</p>}
          {sujets.map(([s, n]) => (
            <div key={s} className="flex items-center gap-2 text-sm">
              <span className="w-28 shrink-0 truncate sm:w-36">{s}</span>
              <div className="h-2 flex-1 rounded bg-muted">
                <div className="h-2 rounded bg-warning" style={{ width: `${Math.round((100 * n) / Math.max(...sujets.map((x) => x[1])))}%` }} />
              </div>
              <span className="w-8 text-right tabular-nums">{n}</span>
            </div>
          ))}
        </CardContent>
      </Card>
      <Card>
        <CardContent className="space-y-3 p-4">
          <h2 className="text-base font-semibold">10 réponses du bot à relire (au hasard)</h2>
          {q.a_relire.length === 0 && <p className="text-sm text-muted-foreground">Aucune réponse cette semaine.</p>}
          {q.a_relire.map((r) => (
            <div key={r.id} className="space-y-1 border-t pt-2 text-sm first:border-t-0 first:pt-0" data-testid="a-relire">
              <div className="text-xs text-muted-foreground">{r.categorie ?? "—"}{r.langue ? ` · ${r.langue}` : ""}</div>
              <p className="whitespace-pre-wrap rounded bg-muted/40 px-2 py-1">{r.demande}</p>
              <p className="whitespace-pre-wrap rounded bg-primary/10 px-2 py-1">{r.reponse}</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}


