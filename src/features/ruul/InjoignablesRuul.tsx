/**
 * 19/11 (Max) : « Injoignable par email ». Les posteurs Ruul actifs sans aucune vraie adresse qui marche (hors login
 * @sophia.com, et hors adresses revenues : hard bounce, bloquée, plainte). Leur relance part en bandeau sur leur
 * dashboard ; leur HM les contacte autrement (WhatsApp, Slack, Upwork).
 */
import { useQuery } from "@tanstack/react-query";
import { MailX } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Chargement, ErreurChargement } from "@/components/ui/etats";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import { lireInjoignables, raisonLisible } from "./injoignables";

const jjmm = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : "—");

export function InjoignablesRuul() {
  const q = useQuery({ queryKey: ["ruul-injoignables"], queryFn: lireInjoignables, staleTime: 5 * 60_000 });
  const liste = q.data ?? [];
  return (
    <Card data-testid="injoignables-ruul">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <MailX className="size-4" aria-hidden /> Pas d'email valide
          {!!liste.length && <Badge variant="destructive">{liste.length}</Badge>}
        </CardTitle>
        <CardDescription>
          Posteurs Ruul sans vraie adresse qui marche. Leur relance est sur leur dashboard (bandeau en haut) ; leur HM les
          contacte autrement.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {q.isLoading ? (
          <Chargement />
        ) : q.error ? (
          <ErreurChargement erreur={q.error} />
        ) : !liste.length ? (
          <p className="text-sm text-muted-foreground" data-testid="injoignables-vide">
            Personne : chaque posteur Ruul a une vraie adresse qui marche.
          </p>
        ) : (
            <Table>
              <THead>
                <TRow>
                  <TH>Posteur</TH>
                  <TH>HM</TH>
                  <TH>Adresses essayées</TH>
                  <TH>Bandeau</TH>
                </TRow>
              </THead>
              <TBody>
                {liste.map((p) => (
                  <TRow key={p.poster_id} className="align-top" data-testid="injoignable">
                    <TCell>
                      <div className="font-medium">{p.nom ?? "—"}</div>
                      <div className="text-xs text-muted-foreground">
                        {p.handle ? `@${p.handle}` : "sans @"}{p.pays ? ` · ${p.pays}` : ""}{p.onboarding ? ` · ${p.onboarding}` : ""}
                      </div>
                    </TCell>
                    <TCell data-testid="injoignable-hm">{p.hm_nom ?? "sans HM"}</TCell>
                    <TCell className="text-xs">
                      {p.adresses.length ? (
                        p.adresses.map((a) => (
                          <div key={a.adresse}>
                            {a.adresse} · <span className="text-destructive">{raisonLisible(a)}</span>{a.at ? ` (${jjmm(a.at)})` : ""}
                          </div>
                        ))
                      ) : (
                        <span className="text-muted-foreground">aucune adresse perso</span>
                      )}
                    </TCell>
                    <TCell className="text-xs">
                      {p.bandeau_at ? `posé le ${jjmm(p.bandeau_at)}${p.bandeau_vu_at ? ", vu" : ", pas encore vu"}` : "pas encore"}
                    </TCell>
                  </TRow>
                ))}
              </TBody>
            </Table>
        )}
      </CardContent>
    </Card>
  );
}
