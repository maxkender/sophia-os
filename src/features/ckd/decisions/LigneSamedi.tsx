import * as React from "react";
import { TriangleAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { TCell, TRow } from "@/components/ui/tableau";
import { localeDate } from "@/locales/localeDate";
import { conversationDe } from "@/features/upwork/conversation";
import { LienConversation } from "@/features/upwork/LienConversation";
import { cn } from "@/lib/utils";
import { BadgeProblemesPosteur } from "@/features/problemes/BadgeProblemesPosteur";
import { alerteMemoire, texteMemoire } from "@/features/doubles/memoire";
import { BadgePosteur } from "@/features/ruul/BadgePlateforme";
import { CLASSE_FANTOME, useFantomes } from "@/features/fantomes/api";

import { CelluleAway, CelluleContexte } from "./ColonnesContexte";
import { FicheSamedi } from "./FicheSamedi";
import { BadgesForces } from "./SectionsSamedi";
import { LigneHandle } from "./LigneHandle";
import { BadgesPosteur, CellulesEtapes, StatutCompte } from "./LigneStatut";
import {
  attendusJusquIci,
  type ChoixSamedi,
  type CompteSemaine,
  decideDansProblemes,
  decisionSamedi,
} from "./semaineComptes";
import { CelluleCompte, CellulesJours, CelluleVues, Choix, TD } from "./TableauComptes";
import { InfosCarteRuul } from "./InfosCarteRuul";
import { AUTRES, CHOIX } from "./samediChoix";
import {
  BadgeDemande,
  BadgePreparee,
  BadgeProblemes,
  CelluleReports,
  RaisonSansPaieSaisie,
} from "./BadgesSamedi";
import type { EtatSamedi } from "./useSamedi";

// 30/11 (nettoyage /admin/auto, étape 3) : tableau dense ; les petites lignes sous un compte
// restent en text-[11px] (text-xs les ferait passer à la ligne). Ailleurs, text-xs.

/** Une ligne de la liste du samedi : le choix, le statut, les reports, le compte, les jours, et sa fiche dépliée. */
export function LigneSamedi({ c, s }: { c: CompteSemaine; s: EtatSamedi }) {
  const {
    maintenant, t, admin, aujourdhui, lundi, jusqu, priorites, contexte, etats, postsDepuisJeudi, brouillons, resumes,
    memoire, reportsDe, setRaisons, raisons, enregistrer, choisir, ouverts, setOuverts, idsRuul, cartesRuul, aVenir, x,
    e, demandeCompte, forcesDe, choixDe, force, preparee, prioritaire, conv, jours, nbCol,
  } = s;
  const ev = e(c);
  const ex = x(c);
  const prise = decisionSamedi(c);
  const k = choixDe(c);
  const np = !prise && k === "kill_np";
  const ouvert = ouverts[c.compte_id];
  const autre = AUTRES.includes(k);
  const contratUrl = ex?.contrat_id ? `https://www.upwork.com/nx/wm/workroom/${ex.contrat_id}/overview` : null;
  // 1132 : un fantôme (1129) : ligne grisée, l'icône fantôme est à côté du @ (CelluleCompte).
  const fantome = useFantomes().has(c.compte_id);
  return (
    <React.Fragment key={c.compte_id}>
      <TRow
        className={cn("border-b border-border/40", ev.statut === "rouge" && "bg-destructive/5", fantome && CLASSE_FANTOME)}
        data-compte={c.handle ?? c.compte_id}
        data-fantome={fantome || undefined}
      >
        <TCell className={TD}>
          <Choix
            valeur={autre ? "keep" : k}
            options={CHOIX}
            libelle={(o) => t(`autoOnglets.decisions.liste.samedi.choix.${o}`)}
            // Pas de contrat : Kill bloqué, sauf un posteur toujours montré (No channel…) : le Kill le désactive dans l'OS.
            desactives={[...(ex?.sans_contrat && !force(c) ? (["kill", "kill_np"] as const) : []), ...(ev.recrue ? (["double"] as const) : [])]}
            lecture={!admin || prise !== null || aVenir(c)}
            onChange={(o) => {
              choisir(c.compte_id, o);
              if (o === "repondre" && contratUrl) window.open(contratUrl, "_blank", "noopener");
            }}
          />
          <select
            className={cn("mt-1 block h-7 rounded-md border bg-background px-1 text-xs", autre && "border-primary")}
            aria-label={t("autoOnglets.decisions.liste.samedi.autre")}
            disabled={!admin || prise !== null || aVenir(c)}
            value={autre ? k : ""}
            onChange={(ev2) => choisir(c.compte_id, (ev2.target.value || "keep") as ChoixSamedi)}
          >
            <option value="">{t("autoOnglets.decisions.liste.samedi.autre")}</option>
            {AUTRES.map((o) => <option key={o} value={o}>{t(`autoOnglets.decisions.liste.samedi.choix.${o}`)}</option>)}
          </select>
          {prise && <p className="mt-1 text-[11px] text-muted-foreground">{t("autoOnglets.decisions.liste.samedi.dejaDecide")}</p>}
          {!prise && aVenir(c) && (
            <p className="mt-1 max-w-48 text-[11px] text-muted-foreground" data-testid="a-venir">{t("autoOnglets.decisions.liste.samedi.aVenir")}</p>
          )}
        </TCell>
        <TCell className={TD}>
          <BadgePosteur posterId={c.poster_id} className="mr-1" />
          {demandeCompte(c) && !prise ? <BadgeDemande d={demandeCompte(c)!} /> : <StatutCompte e={ev} x={ex} />}
          {idsRuul.has(c.poster_id) && <InfosCarteRuul c={cartesRuul.data?.get(c.poster_id)} lundi={lundi} />}
          {decideDansProblemes(brouillons.data?.get(c.compte_id)) ? (
            <BadgeProblemes b={brouillons.data!.get(c.compte_id)!} choix={choixDe(c)} />
          ) : preparee(c) && <BadgePreparee b={brouillons.data!.get(c.compte_id)!} />}
          <BadgeProblemesPosteur r={resumes.data?.get(c.poster_id)} />
          {memoire.data?.get(c.poster_id) && (
            <p className="mt-1 max-w-64 text-[11px] text-muted-foreground" data-testid="memoire-samedi">
              {texteMemoire(memoire.data.get(c.poster_id)!)}
              {alerteMemoire(memoire.data.get(c.poster_id), aujourdhui) && (
                <span className="flex items-center gap-1 font-medium text-warning-foreground"><TriangleAlert className="size-3.5 shrink-0" aria-hidden />{alerteMemoire(memoire.data.get(c.poster_id), aujourdhui)!.texte}</span>
              )}
            </p>
          )}
          {prioritaire(c) && (
            <p className="mt-1 max-w-56 text-[11px] font-medium text-warning-foreground" data-testid="priorite-samedi">
              {t("autoOnglets.decisions.liste.samedi.priorite")} {priorites.data!.get(c.poster_id)}
            </p>
          )}
          {!prise && forcesDe(c.poster_id).some((f) => f.raison === "reporte_2" || f.raison === "sans_canal") && (
            <BadgesForces forces={forcesDe(c.poster_id).filter((f) => f.raison === "reporte_2" || f.raison === "sans_canal")} />
          )}
          {etats.data?.get(c.compte_id)?.kill_jeudi_at && (
            <p className="mt-1 max-w-56 text-[11px]" data-testid="kill-jeudi">
              {t("autoOnglets.decisions.liste.handle.killJeudi", {
                date: new Intl.DateTimeFormat(localeDate(), { day: "numeric", month: "short", timeZone: "Europe/Paris" }).format(new Date(etats.data.get(c.compte_id)!.kill_jeudi_at!)),
                phrase: etats.data.get(c.compte_id)!.kill_jeudi_phrase ?? "—",
              })}
              {postsDepuisJeudi(c) > 0 && (
                <Badge variant="warning" className="ml-1">{t("autoOnglets.decisions.liste.handle.postesDepuis", { n: postsDepuisJeudi(c) })}</Badge>
              )}
            </p>
          )}
        </TCell>
        <TCell className={TD}>
          <CelluleReports r={reportsDe(c.poster_id)} />
        </TCell>
        <TCell className={TD}>
          <CelluleCompte c={c} />
          <BadgesPosteur e={ev} x={ex} />
          <LigneHandle compteId={c.compte_id} e={etats.data?.get(c.compte_id)} admin={admin} />
          <LienConversation className="mt-1" c={conversationDe(conv.data, { posteur: c.poster_id })} />
          <button
            type="button"
            className="mt-1 block text-[11px] text-primary underline"
            onClick={() => setOuverts((v) => ({ ...v, [c.compte_id]: v[c.compte_id] ? undefined : true }))}
          >
            {t(ouvert ? "autoOnglets.decisions.liste.samedi.fiche.masquer" : "autoOnglets.decisions.liste.samedi.fiche.voir")}
          </button>
        </TCell>
        {ev.recrue ? (
          <CellulesEtapes x={ex} colonnes={jours.length + 1} />
        ) : (
          <>
            <CellulesJours c={c} aujourdhui={jusqu} onJour={(j) => setOuverts((v) => ({ ...v, [c.compte_id]: j }))} />
            <TCell className={`${TD} text-right tabular-nums`}>{c.lien_total}/{attendusJusquIci(c)}</TCell>
          </>
        )}
        <TCell className={TD}>
          <CelluleVues c={c} />
        </TCell>
        <TCell className={`${TD} text-xs`}>
          {c.nudge_envoye_at ? <Badge variant="warning">{t("autoOnglets.decisions.liste.samedi.nudge")}</Badge> : <span className="text-muted-foreground">—</span>}
        </TCell>
        <CelluleContexte c={contexte.data?.get(c.poster_id)} maintenant={maintenant} />
        <CelluleAway c={contexte.data?.get(c.poster_id)} />
      </TRow>
      {(np || ouvert) && (
        <TRow className="bg-muted/20" data-fiche={c.handle ?? c.compte_id}>
          <TCell className={TD} colSpan={nbCol}>
            <div className="space-y-2">
              {np && (
                <RaisonSansPaieSaisie
                  posterId={c.poster_id}
                  lundi={lundi}
                  valeur={raisons[c.compte_id] ?? { code: "", detail: "" }}
                  onChange={(r) => {
                    setRaisons((v) => ({ ...v, [c.compte_id]: r }));
                    enregistrer(c.compte_id, "kill_np", r);
                  }}
                />
              )}
              {ouvert && <FicheSamedi posterId={c.poster_id} lundi={lundi} jour={typeof ouvert === "string" ? ouvert : null} />}
            </div>
          </TCell>
        </TRow>
      )}
    </React.Fragment>
  );
}
