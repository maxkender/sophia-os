import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Chargement, ErreurChargement } from "@/components/ui/etats";
import { Table, TBody, TH, THead, TRow } from "@/components/ui/tableau";
import { OngletsAuto } from "@/features/auto/OngletsAuto";
import { conversationDe } from "@/features/upwork/conversation";
import { LienConversation } from "@/features/upwork/LienConversation";
import { BilanSamedi } from "@/features/doubles/BilanSamedi";

import { BadgesForces, CompteurCouverture, ContratsSansPosteur, ResultatSimulation } from "./SectionsSamedi";
import { csvMasterlist } from "./statutCompte";
import { BarreFiltres, Choix, EnTetesJours } from "./TableauComptes";
import { type FiltreDecision, FILTRES_DECISION, ONGLETS, raisonComplete } from "./samediChoix";
import { useSamedi } from "./useSamedi";
import { useValiderSamedi } from "./useValiderSamedi";
import { LigneSamedi } from "./LigneSamedi";

export { BadgeDemande } from "./BadgesSamedi";

/**
 * Prompts 12 et 14 : Weekly decisions → Saturday, la masterlist v2. Chaque
 * compte reçoit un statut calculé en direct (rouge « À traiter », orange « À
 * surveiller », vert « De confiance », sinon « Rien à signaler »), le problème
 * en une phrase et la proposition de l'OS avec sa raison. Onglets : la cohorte
 * qui arrive, la 1re semaine, les anciens, tous ; « À traiter » d'abord ; les
 * comptes de confiance regroupés en bas, fermés, sur Keep d'office. Un clic
 * sur la ligne (ou une case jour) ouvre le détail. Boutons : Kill & pay, Kill
 * & don't pay, Double, Keep, Je réponds, Autre (Recreate, pause) ; jamais de report ;
 * pas de contrat : Kill bloqué. Rien sans le récap et Validate.
 */
export function ListeSamedi({ maintenant = new Date() }: { maintenant?: Date }) {
  const s = useSamedi(maintenant);
  const {
    t, admin, lundi, lu, extras, couverture, forces, modeArret, simulation, contexte, relire, brouillons, jamais,
    erreurBrouillon, raisons, filtres, setFiltres, tri, setTri, onglet, setOnglet, tous, setTous, bilan, liste, e,
    choixDe, duOnglet, preparee, aTraiter, filtreDecision, setFiltreDecision, visibles, principaux, confiance, conv,
    cover, jours, compteurs, sansPaie, forcesSansCompte, setChoixForces, choixForceDe, recap,
  } = s;
  const valider = useValiderSamedi(s);

  const exporter = () => {
    const lignes = visibles.map((c) => ({ c, e: e(c), choix: choixDe(c), phrase: e(c).signaux.map((s) => s.cle).join(" + ") || "ok" }));
    const blob = new Blob([csvMasterlist(lignes)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `masterlist_${lundi}_${onglet}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const entetes = (
    <THead>
      <TRow>
        <TH>{t("autoOnglets.decisions.liste.colonnes.choix")}</TH>
        <TH>{t("autoOnglets.decisions.liste.colonnes.statut")}</TH>
        <TH>{t("autoOnglets.decisions.liste.samedi.reports.titre")}</TH>
        <TH>{t("autoOnglets.decisions.liste.colonnes.compte")}</TH>
        <EnTetesJours jours={jours} />
        <TH align="droite">{t("autoOnglets.decisions.liste.colonnes.total")}</TH>
        <TH>{t("autoOnglets.decisions.liste.colonnes.vues")}</TH>
        <TH>{t("autoOnglets.decisions.liste.colonnes.jeudi")}</TH>
        <TH>{t("autoOnglets.decisions.liste.contexte.titre")}</TH>
        <TH>{t("autoOnglets.decisions.liste.contexte.awayTitre")}</TH>
      </TRow>
    </THead>
  );

  return (
    <div className="space-y-4">
      <Card data-testid="liste-samedi">
        <CardHeader>
          <CardTitle>{t("autoOnglets.decisions.liste.samedi.titre", { n: liste.length })}</CardTitle>
          <CardDescription>{t("autoOnglets.decisions.liste.samedi.aide")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <BilanSamedi />
          {cover && <CompteurCouverture c={cover} />}
          <ErreurChargement erreur={couverture.error ?? forces.error} />
          <ErreurChargement erreur={lu.error} />
          {(erreurBrouillon || brouillons.error) && (
            <p className="text-sm text-destructive" data-testid="erreur-brouillon">
              {t("autoOnglets.decisions.liste.samedi.brouillonErreur", { erreur: erreurBrouillon ?? (brouillons.error as Error).message })}
            </p>
          )}
          <ErreurChargement erreur={extras.error} />
          {lu.isPending && <Chargement />}
          <OngletsAuto
            id="samedi"
            libelle={t("autoOnglets.decisions.liste.samedi.ongletsAria")}
            onglets={ONGLETS.map((o) => ({ cle: o, titre: t(`autoOnglets.decisions.liste.samedi.onglets.${o}`, { n: duOnglet(o).filter(aTraiter).length }) }))}
            actif={onglet}
            onChange={setOnglet}
          />
          <p className="text-sm font-medium" data-testid="compteurs-statut">
            {t("autoOnglets.decisions.liste.statut.compteurs", compteurs)}
          </p>
          <BarreFiltres liste={liste} filtres={filtres} setFiltres={setFiltres} tri={tri} setTri={setTri} />
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setTous((v) => !v)} data-testid="tous-les-comptes">
              {tous ? t("autoOnglets.decisions.liste.samedi.aTraiterSeulement") : t("autoOnglets.decisions.liste.samedi.tousLesComptes", { n: visibles.length })}
            </Button>
            <select
              className="h-8 rounded-md border bg-background px-2 text-sm"
              aria-label={t("autoOnglets.decisions.liste.samedi.filtreDecision.titre")}
              data-testid="filtre-decision"
              value={filtreDecision}
              onChange={(ev) => setFiltreDecision(ev.target.value as FiltreDecision)}
            >
              <option value="">{t("autoOnglets.decisions.liste.samedi.filtreDecision.toutes")}</option>
              <option value="preparee">{t("autoOnglets.decisions.liste.samedi.filtreDecision.preparees", { n: visibles.filter(preparee).length })}</option>
              <option value="jamais">{t("autoOnglets.decisions.liste.samedi.reports.filtre", { n: visibles.filter(jamais).length })}</option>
              {FILTRES_DECISION.map((k) => (
                <option key={k} value={k}>
                  {t(`autoOnglets.decisions.liste.samedi.choix.${k}`)} ({visibles.filter((c) => choixDe(c) === k).length})
                </option>
              ))}
            </select>
            <Button size="sm" variant="ghost" onClick={exporter}>{t("autoOnglets.decisions.liste.samedi.csv")}</Button>
            {admin && (
              <Button size="sm" variant="ghost" loading={relire.isPending} onClick={() => relire.mutate()} data-testid="relire-upwork">
                {t("autoOnglets.decisions.liste.contexte.relire")}
              </Button>
            )}
            {relire.data && (
              <span className="text-xs text-muted-foreground">{t("autoOnglets.decisions.liste.contexte.relu", { n: relire.data.lus, erreurs: relire.data.erreurs })}</span>
            )}
            {(contexte.error || relire.error) && <span className="text-xs text-destructive">{((contexte.error ?? relire.error) as Error).message}</span>}
          </div>
          <div className="relative overflow-x-auto">
            <Table>
              {entetes}
              <TBody>{principaux.map((c) => <LigneSamedi key={c.compte_id} c={c} s={s} />)}</TBody>
            </Table>
            {principaux.length === 0 && <p className="py-3 text-sm text-muted-foreground">{t("autoOnglets.decisions.liste.samedi.rienATraiter")}</p>}
          </div>
          {!tous && confiance.length > 0 && (
            <details className="rounded-md border" data-testid="section-confiance">
              <summary className="cursor-pointer px-3 py-2 text-sm font-medium">
                {t("autoOnglets.decisions.liste.samedi.confiance", { n: confiance.length })}
              </summary>
                <Table>
                  {entetes}
                  <TBody>{confiance.map((c) => <LigneSamedi key={c.compte_id} c={c} s={s} />)}</TBody>
                </Table>
            </details>
          )}
        </CardContent>
      </Card>

      {forcesSansCompte.length > 0 && (
        <Card data-testid="forces-sans-compte">
          <CardHeader>
            <CardTitle>{t("autoOnglets.decisions.liste.samedi.forces.titre", { n: forcesSansCompte.length })}</CardTitle>
            <CardDescription>{t("autoOnglets.decisions.liste.samedi.forces.aide")}</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="divide-y rounded-md border text-sm">
              {forcesSansCompte.map((f) => (
                <li key={f.poster_id} className="flex flex-wrap items-center gap-3 p-2" data-force-poster={f.poster_id}>
                  <Choix
                    valeur={choixForceDe(f.poster_id)}
                    options={["kill", "rien"] as const}
                    libelle={(o) => t(`autoOnglets.decisions.liste.recrues.choix.${o}`)}
                    lecture={!admin}
                    onChange={(o) => setChoixForces((v) => ({ ...v, [f.poster_id]: o }))}
                  />
                  <span className="font-medium">{f.nom ?? "—"}</span>
                  <BadgesForces forces={f.forces} />
                  <LienConversation c={conversationDe(conv.data, { posteur: f.poster_id })} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <ContratsSansPosteur admin={admin} />

      {simulation && <ResultatSimulation lignes={simulation.lignes} autres={simulation.autres} />}

      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t bg-background py-3">
        {modeArret.data === "test" && (
          <Badge variant="warning" data-testid="validate-test">{t("autoOnglets.decisions.liste.samedi.simulation.bandeau")}</Badge>
        )}
        <Badge variant="info" data-testid="recap-samedi">{t("autoOnglets.decisions.liste.samedi.recap.titre", { recap: recap() })}</Badge>
        {admin && sansPaie.some((c) => !raisonComplete(raisons[c.compte_id])) && (
          <span className="text-xs text-destructive">{t("autoOnglets.decisions.liste.samedi.sansPaie.manque")}</span>
        )}
        {admin && (
          <Button
            data-action="valider-samedi"
            loading={valider.isPending}
            disabled={sansPaie.some((c) => !raisonComplete(raisons[c.compte_id]))}
            onClick={() => {
              if (modeArret.data === "test" || window.confirm(t("autoOnglets.decisions.liste.samedi.recap.confirm", { recap: recap() }))) valider.mutate();
            }}
          >
            {t("autoOnglets.decisions.liste.samedi.valider")}
          </Button>
        )}
        <span className="text-xs text-muted-foreground">{t("autoOnglets.decisions.liste.samedi.quand")}</span>
      </div>
      {bilan && <p className="text-sm">{bilan}</p>}
      <ErreurChargement erreur={valider.error} />
    </div>
  );
}
