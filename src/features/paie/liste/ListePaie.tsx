import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { ChevronDown, Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { BarreChargement } from "@/components/ui/progress";
import { ErreurChargement } from "@/components/ui/etats";
import { Alert, AlertTitle } from "@/components/ui/alert";
import { lireReglagesBonus } from "@/features/bonus/api";
import { prochainLundiBonus } from "@/features/bonus/logique";
import { ajouterJours } from "@/features/onboarding/datesRuul";
import { dollars } from "@/features/paie/logique";
import { telechargerCsv } from "@/lib/csv";
import { cn } from "@/lib/utils";
import { BoutonPayer } from "@/features/paie/api-upwork/DialogPaiement";
import { lireEtatPaiementsApi, type EtatPaiementApi } from "@/features/paie/api-upwork/api";
import { useAuth } from "@/features/auth/AuthContext";

import {
  lireJalonsPaie,
  lireListePaie,
  lireSourcesDecisions,
  lireTarifsPaie,
  type LigneListePaie,
  type TarifPaie,
} from "./api";
import { ContratsATerminer } from "./ContratsATerminer";
import { PaieAuto } from "./PaieAuto";
import { SimulationPaie } from "./SimulationPaie";
import { besoinPaye, csvListe, differentDeZone, parEquipe, resteAFaire, totauxPaie } from "./logique";
import { slug } from "./slug";
import { useTexteAction } from "./useTexteAction";
import { Tableau } from "./Tableau";
import { ContratsACompleter } from "./ContratsACompleter";
import { BoutonJalons } from "./BoutonJalons";
import { BlocCommentMasters } from "./BlocCommentMasters";

/**
 * La liste de paie du lundi (0380), pour l'admin et le Head of Ops : une
 * seule liste pour la semaine `semaine` (son lundi), un bloc repliable par
 * équipe avec son total, le total général en haut, et le bloc Comment Masters
 * le lundi bonus. `simulation` : la liste calculée avec les règles v3 sur les
 * données d'aujourd'hui, sans rien enregistrer ni rien cocher.
 */
export function ListePaie({ semaine, simulation = false }: { semaine: string; simulation?: boolean }) {
  const { t, i18n } = useTranslation();
  const langue = i18n.resolvedLanguage ?? "fr";
  const liste = useQuery({
    queryKey: ["paie", "liste", semaine, simulation],
    queryFn: () => lireListePaie(semaine, simulation),
  });
  const reglagesBonus = useQuery({ queryKey: ["reglages", "bonus"], queryFn: lireReglagesBonus });
  // 0530 : les décisions (Kill samedi…) et leur source, sur chaque ligne touchée.
  const sources = useQuery({ queryKey: ["paie", "sources", semaine], queryFn: () => lireSourcesDecisions(semaine) });
  const lundiPaie = ajouterJours(semaine, 7);
  const lundiBonus =
    reglagesBonus.data && prochainLundiBonus(lundiPaie, reglagesBonus.data.premier_lundi) === lundiPaie;
  const { role } = useAuth();
  // Les paiements par l'API de la semaine (prompt 14, point 3, 0399).
  const etatsApi = useQuery({
    queryKey: ["paie", "api-etat", semaine],
    queryFn: () => lireEtatPaiementsApi(semaine),
    enabled: !simulation,
  });
  const etats = etatsApi.data ?? new Map<string, EtatPaiementApi>();
  // La milestone à approuver de chaque posteur, relue chez Upwork (F1, 0398).
  const posterIds = (liste.data ?? []).map((l) => l.poster_id);
  const jalons = useQuery({
    queryKey: ["paie", "jalons", posterIds],
    queryFn: () => lireJalonsPaie(posterIds),
    enabled: !simulation && posterIds.length > 0,
  });
  const lignes = React.useMemo(
    () => (liste.data ?? []).map((l) => ({ ...l, jalon: jalons.data?.get(l.poster_id) ?? null })),
    [liste.data, jalons.data],
  );
  // Prompt 21, S : le tarif du contrat et celui de la zone.
  const tarifsQ = useQuery({
    queryKey: ["paie", "tarifs", posterIds],
    queryFn: () => lireTarifsPaie(posterIds),
    enabled: posterIds.length > 0,
  });
  const tarifs = tarifsQ.data ?? new Map<string, TarifPaie>();
  const nbDifferents = lignes.filter((l) => differentDeZone(tarifs.get(l.poster_id))).length;
  // « À faire » par défaut : cache « Nothing to pay », les lignes terminées et les retirées.
  const [toutVoir, setToutVoir] = React.useState(false);
  const [seulementDifferents, setSeulementDifferents] = React.useState(false);
  const visibles = (toutVoir ? lignes : lignes.filter(resteAFaire)).filter(
    (l) => !seulementDifferents || differentDeZone(tarifs.get(l.poster_id)),
  );
  // Les totaux d'une équipe restent ceux de toute l'équipe, même filtrée.
  const totauxEquipe = new Map(parEquipe(lignes).map((e) => [e.equipe, e.totaux]));
  const equipes = parEquipe(visibles).map((e) => ({ ...e, totaux: totauxEquipe.get(e.equipe) ?? e.totaux }));
  const tot = totauxPaie(lignes);
  const texteAction = useTexteAction();
  const exporter = (ls: LigneListePaie[], nom: string) =>
    telechargerCsv(`paie_${simulation ? "simulation_" : ""}${nom}_${semaine}.csv`, csvListe(ls, texteAction, semaine));

  return (
    <div className="space-y-4" data-testid="liste-paie">
      {simulation && (
        <Alert variant="info" data-testid="paie-simulation">
          <AlertTitle>{t("paie.liste.simulationBandeau")}</AlertTitle>
        </Alert>
      )}
      {!simulation && <PaieAuto semaine={semaine} />}
      {/* Prompt 26 : la paie du lundi, simulée (rien n'est payé). */}
      {!simulation && <SimulationPaie />}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-muted/30 px-4 py-3">
        <p className="text-sm font-medium tabular-nums">
          {t("paie.liste.totalGeneral", {
            total: dollars(tot.total, langue),
            reste: dollars(tot.reste, langue),
            payees: tot.payees,
            lignes: tot.lignes,
          })}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-md border p-0.5 text-sm" role="group" aria-label={t("paie.liste.filtre.label")}>
            {([false, true] as const).map((tout) => (
              <button
                key={String(tout)}
                type="button"
                aria-pressed={toutVoir === tout}
                className={cn(
                  "rounded px-2.5 py-1",
                  toutVoir === tout ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted",
                )}
                onClick={() => setToutVoir(tout)}
              >
                {tout ? t("paie.liste.filtre.tout", { n: lignes.length }) : t("paie.liste.filtre.aFaire", { n: lignes.filter(resteAFaire).length })}
              </button>
            ))}
          </div>
          <Button
            variant={seulementDifferents ? "default" : "outline"}
            size="sm"
            aria-pressed={seulementDifferents}
            data-testid="filtre-different-zone"
            onClick={() => setSeulementDifferents((v) => !v)}
          >
            {t("paie.liste.tarifs.filtre", { n: nbDifferents })}
          </Button>
          {!simulation && <BoutonJalons />}
          <Button variant="outline" size="sm" disabled={lignes.length === 0} onClick={() => exporter(lignes, "tout")}>
            <Download />
            {t("paie.liste.exporter")}
          </Button>
        </div>
      </div>

      <ContratsACompleter lignes={lignes} />
      {!simulation && <ContratsATerminer lundi={semaine} />}

      {liste.isLoading && <BarreChargement actif />}
      <ErreurChargement erreur={liste.error} />
      {liste.data && lignes.length === 0 && <p className="text-sm text-muted-foreground">{t("paie.liste.vide")}</p>}
      {liste.data && lignes.length > 0 && visibles.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("paie.liste.toutFait")}</p>
      )}

      {equipes.map((e) => (
        <details key={e.equipe ?? "aucune"} open className="group rounded-xl border bg-card" data-equipe={e.equipe ?? ""}>
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-4 py-3">
            <ChevronDown className="size-4 transition-transform group-[:not([open])]:-rotate-90" aria-hidden />
            <span className="font-medium">{e.equipe ?? t("paie.liste.sansEquipe")}</span>
            <span className="text-sm tabular-nums text-muted-foreground">
              {t("paie.liste.totalEquipe", { total: dollars(e.totaux.total, langue), reste: dollars(e.totaux.reste, langue) })}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="ml-auto h-7"
              onClick={(ev) => {
                ev.preventDefault();
                exporter(
                  lignes.filter((l) => l.equipe === e.equipe),
                  slug(e.equipe ?? "sans-equipe"),
                );
              }}
            >
              <Download />
              {t("paie.liste.exporterEquipe")}
            </Button>
            {!simulation && (
              <BoutonPayer
                semaine={semaine}
                ids={e.lignes.filter((l) => !l.exclu && !l.paye_at && besoinPaye(l) && !etats.has(l.id)).map((l) => l.id)}
                titre={t("paie.api.titreEquipe", { equipe: e.equipe ?? t("paie.liste.sansEquipe") })}
                libelle={t("paie.api.payerEquipe")}
              />
            )}
          </summary>
          <div className="px-4 pb-4">
            <Tableau lignes={e.lignes} semaine={semaine} simulation={simulation} etatsApi={etats} admin={role === "admin"} tarifs={tarifs} sources={sources.data} />
          </div>
        </details>
      ))}

      {lundiBonus && !simulation && <BlocCommentMasters lundi={lundiPaie} />}
    </div>
  );
}
