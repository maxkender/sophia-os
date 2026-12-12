/**
 * 04/12 (Max) : « Vendredi : ce qui part samedi ». Chaque compte qui poste, avec la décision du moteur unique
 * (fonction `vendredi`), sa raison, l'historique du posteur, la preuve (relevé TikTok d'un zéro post) et la réponse
 * du posteur au pop-up du vendredi. Max change une décision (Kill & pay, Kill & don't pay, Recréer, Garder) ;
 * samedi 18 h (Paris), ce qui reste part tout seul si le réglage `samedi_auto` est sur « on ».
 */
import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Chargement, ErreurChargement } from "@/components/ui/etats";
import { aujourdhuiParis } from "@/features/moteur/cohortes";
import { cn } from "@/lib/utils";

import { lundiDeLaSemaine } from "../decisions/logique";
import {
  calculerVendredi, deciderVendredi, garderEtChangerLabel, labelsPossibles, type DecisionVendredi, type LigneVendredi, lireVendredi, resumeVendredi, simulerSamedi,
} from "./api";
import {
  compterVendredi, filtrerVendredi, type FiltreVendredi, LIBELLE_CATEGORIE, LIBELLE_CLASSE, LIBELLE_DECISION, LIBELLE_DRAPEAU,
  resumeHistorique, resumePreuve,
} from "./logique";

const DECISIONS: DecisionVendredi[] = ["kill_pay", "kill_np", "recreate", "keep"];
const FILTRES: { f: FiltreVendredi; libelle: string }[] = [
  { f: "a_voir", libelle: "À voir" },
  { f: "kills", libelle: "Kills" },
  { f: "pas_sur", libelle: "Pas sûr" },
  { f: "us", libelle: "🇺🇸 Américains" },
  { f: "rentabilite", libelle: "💸 Pas rentables" },
  { f: "tout", libelle: "Tout" },
];

const VARIANTE: Record<DecisionVendredi, "error" | "warning" | "info" | "neutral"> = {
  kill_np: "error",
  kill_pay: "warning",
  recreate: "info",
  keep: "neutral",
};

export function PageVendredi({ maintenant }: { maintenant?: Date }) {
  const [params] = useSearchParams();
  const lundi = lundiDeLaSemaine(aujourdhuiParis(maintenant ?? new Date()));
  const qc = useQueryClient();
  const lu = useQuery({ queryKey: ["vendredi", lundi], queryFn: () => lireVendredi(lundi) });
  const [filtre, setFiltre] = React.useState<FiltreVendredi>("a_voir");
  const [message, setMessage] = React.useState<string | null>(null);
  const rafraichir = () => void qc.invalidateQueries({ queryKey: ["vendredi", lundi] });
  // 11/12 (Max) : « quand je clique, ça doit se mettre en noir direct » : la carte change tout de suite, sans relire la liste.
  const patcher = (id: string, max: DecisionVendredi | null) => {
    void qc.cancelQueries({ queryKey: ["vendredi", lundi] });
    qc.setQueryData<LigneVendredi[]>(["vendredi", lundi], (old) =>
      old?.map((x) => (x.id === id ? { ...x, decision_max: max, decision_finale: max ?? x.decision_proposee } : x)));
  };
  const calcul = useMutation({
    mutationFn: () => calculerVendredi(lundi),
    onSuccess: (r) => {
      setMessage(r.ok
        ? `Recalculé : ${r.comptes} comptes, ${r.apify} profils relevés${r.apify_restants ? `, ${r.apify_restants} restants (relancer)` : ""}${r.erreurs.length ? ` · ${r.erreurs.join(" · ")}` : ""}`
        : `Erreur : ${r.error ?? "?"}`);
      rafraichir();
    },
    onError: (e: Error) => setMessage(`Erreur : ${e.message}`),
  });
  const simulation = useMutation({
    mutationFn: () => simulerSamedi(lundi),
    onSuccess: (r) => setMessage(`Samedi ferait : ${r.a_faire.length ? r.a_faire.map((x) => `@${x.handle ?? "?"} ${LIBELLE_DECISION[x.decision]}`).join(", ") : "rien"}`),
    onError: (e: Error) => setMessage(`Erreur : ${e.message}`),
  });
  const resume = useMutation({
    mutationFn: () => resumeVendredi(lundi),
    onSuccess: async (r) => {
      try {
        await navigator.clipboard.writeText(r.texte);
        setMessage("Résumé copié.");
      } catch {
        setMessage(r.texte);
      }
    },
    onError: (e: Error) => setMessage(`Erreur : ${e.message}`),
  });

  const lignes = lu.data ?? [];
  const n = compterVendredi(lignes);
  const montres = filtrerVendredi(lignes, filtre);
  return (
    <section className="space-y-3" data-testid="page-vendredi" id={params.get("vue") === "vendredi" ? "vendredi" : undefined}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">Vendredi : ce qui part samedi (semaine du {lundi})</h2>
          <p className="text-sm text-muted-foreground">
            Kill & pay {n.kill_pay} · Kill & don't pay {n.kill_np} · Recréer {n.recreate} · Pas sûr {n.pas_sur} (gardés sans décision) · 🇺🇸 Américains {n.us}, {n.us_sans_decision} sans ta décision · 💸 Pas rentables {n.rentabilite}, {n.rentabilite_sans_decision} sans ta décision (jamais exécutés sans toi)
{n.executes ? ` · Exécutés ${n.executes}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" loading={calcul.isPending} onClick={() => calcul.mutate()}>Recalculer</Button>
          <Button size="sm" variant="outline" loading={simulation.isPending} onClick={() => simulation.mutate()}>Simuler samedi</Button>
          <Button size="sm" variant="outline" loading={resume.isPending} onClick={() => resume.mutate()}>Copier le résumé</Button>
        </div>
      </div>
      {message && <p className="whitespace-pre-wrap rounded-md border p-2 text-xs" data-testid="vendredi-message">{message}</p>}
      <div className="flex gap-1">
        {FILTRES.map(({ f, libelle }) => (
          <Button key={f} size="sm" variant={filtre === f ? "default" : "ghost"} onClick={() => setFiltre(f)}>{libelle}</Button>
        ))}
      </div>
      {lu.isLoading && <Chargement />}
      <ErreurChargement erreur={lu.error} />
      {!lu.isLoading && !lu.error && lignes.length === 0 && (
        <p className="text-sm text-muted-foreground">Pas encore calculé cette semaine (vendredi matin, ou « Recalculer »).</p>
      )}
      <div className="space-y-2">
        {montres.map((l) => <LigneVendrediCarte key={l.id} l={l} onChange={rafraichir} onPatch={patcher} />)}
      </div>
    </section>
  );
}

const LIBELLE_SIGNAL: Record<string, string> = {
  ticket: "Ticket / message non résolu",
  absence: "Absence déclarée",
  pause: "En pause",
  whatsapp: "WhatsApp sans réponse",
  contestation: "Contestation de paie ouverte",
};

function LigneVendrediCarte({ l, onChange, onPatch }: {
  l: LigneVendredi;
  onChange: () => void;
  onPatch: (id: string, max: DecisionVendredi | null) => void;
}) {
  const [erreur, setErreur] = React.useState<string | null>(null);
  const [noteLabel, setNoteLabel] = React.useState<string | null>(l.note?.startsWith("Label changé") ? l.note : null);
  const decider = useMutation({
    mutationFn: (d: DecisionVendredi | null) => deciderVendredi(l.id, d, null),
    onSuccess: () => setErreur(null),
    // Refusé par la base : on relit la liste pour remettre le vrai choix.
    onError: (e: Error) => {
      setErreur(e.message);
      onChange();
    },
  });
  const choisir = (d: DecisionVendredi) => {
    const max = d === l.decision_proposee || (!l.executable && l.decision_max === d) ? null : d;
    onPatch(l.id, max);
    decider.mutate(max);
  };
  const preuve = resumePreuve(l.preuve);
  const derniers = (l.donnees.derniers ?? []).slice(0, 4).map((p) => p.vues).join(", ");
  // 11/12 (Max) : un STOP du posteur ne se change pas.
  const bloque = l.execution_statut !== null || (l.origines ?? []).some((o) => o.type === "stop");
  // Un inactif : seulement « Garder » (0949 : il n'est alors pas arrêté à 19:07).
  const choix = l.executable ? DECISIONS : (["keep"] as DecisionVendredi[]);
  return (
    <div className="rounded-lg border p-3 text-sm" data-testid="ligne-vendredi" data-decision={l.decision_finale}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-0.5">
          <p className="font-medium">
            {l.handle
              ? <a href={`https://www.tiktok.com/@${l.handle}`} target="_blank" rel="noreferrer" className="underline hover:text-primary">@{l.handle}</a>
              : "@?"}{" "}<span className="font-normal text-muted-foreground">· {l.posteur_nom ?? "?"} · {l.pays ?? "?"} · {l.canal_paie ?? "upwork"}{l.hm_nom ? ` · HM ${l.hm_nom}` : ""}</span>
          </p>
          <p className="flex flex-wrap items-center gap-1.5">
            <Badge variant="neutral">{LIBELLE_CATEGORIE[l.categorie] ?? l.categorie}</Badge>
            <Badge variant={VARIANTE[l.decision_finale]}>{LIBELLE_DECISION[l.decision_finale]}</Badge>
            {l.decision_max && <span className="text-xs text-muted-foreground">(choix de Max ; moteur : {LIBELLE_DECISION[l.decision_proposee]})</span>}
            {(l.drapeaux ?? []).map((d) => <Badge key={d} variant="warning">{LIBELLE_DRAPEAU[d] ?? d}</Badge>)}
          </p>
          <p>{l.raison}</p>
          {(l.signaux ?? []).length > 0 && (
            <div className="rounded-md border-2 border-destructive bg-destructive/5 p-2 text-xs" data-testid="signaux">
              <p className="font-semibold text-destructive">⚠️ À lire avant de décider</p>
              {(l.signaux ?? []).map((x, i) => (
                <p key={i}>
                  <span className="font-medium">{LIBELLE_SIGNAL[x.type] ?? x.type}{x.source ? ` (${x.source})` : ""}</span>
                  {x.quand ? ` · ${x.quand.slice(0, 10)}` : ""}{x.texte ? ` : « ${x.texte} »` : ""}
                </p>
              ))}
            </div>
          )}
          {(l.origines ?? []).map((o, i) => (
            <p key={i} className={cn("text-xs font-medium", o.type === "stop" ? "text-destructive" : "text-warning")} data-testid="origine">
              {o.type === "stop" ? "STOP demandé par le posteur" : o.type === "fiche" ? "Arrêt décidé sur sa fiche" : "Kill sans paie décidé"}
              {o.quand ? ` le ${o.quand.slice(0, 10)}` : ""}{o.par ? ` par ${o.par}` : ""}{o.motif ? ` : « ${o.motif} »` : ""}
              {o.type === "stop" ? " (ne peut pas être changé)" : ""}
            </p>
          ))}
          <p className="text-xs text-muted-foreground">
            Semaine : {l.donnees.faits ?? 0}/{l.donnees.echus ?? 0} posts faits{derniers ? ` · 4 derniers : ${derniers} vues` : ""}
            {l.donnees.med28 != null ? ` · médiane 28 j ${l.donnees.med28} (réf. ${l.donnees.med_ref ?? "?"})` : ""}
          </p>
          <p className="text-xs text-muted-foreground">Historique : {resumeHistorique(l.historique ?? {})}</p>
          {preuve && <p className="text-xs" data-testid="preuve">Preuve : {preuve}</p>}
          {l.reponse && (
            <p className="text-xs" data-testid="reponse-popup">
              Réponse au pop-up{l.reponse.classe ? ` (${LIBELLE_CLASSE[l.reponse.classe] ?? l.reponse.classe})` : ""} : « {l.reponse.texte} »
            </p>
          )}
          {l.execution_statut && (
            <p className={cn("text-xs", l.execution_statut === "fait" ? "text-success" : "text-destructive")}>
              Samedi : {l.execution_statut}{l.execution_detail ? ` (${l.execution_detail})` : ""}
            </p>
          )}
          {erreur && <p className="text-xs text-destructive">{erreur}</p>}
        </div>
        {!bloque && (
          <div className="flex flex-wrap gap-1" role="group" aria-label="Décision">
            {choix.map((d) => (
              <Button
                key={d}
                size="sm"
                variant={l.decision_finale === d ? "default" : "outline"}
                onClick={() => choisir(d)}
              >
                {LIBELLE_DECISION[d]}
              </Button>
            ))}
            {l.compte_id && l.executable && <ChangerLabel l={l} onFait={(note) => { onPatch(l.id, "keep"); setNoteLabel(note); onChange(); }} />}
          </div>
        )}
        {noteLabel && <p className="text-xs text-success" data-testid="label-change">{noteLabel}</p>}
        {!l.executable && <p className="text-xs text-muted-foreground">Arrêté par les inactifs automatiques (19:07), sauf si gardé.</p>}
      </div>
    </div>
  );
}

/** 11/12 (Max) : « garder mais changer le label » : un bouton, puis la liste des labels qui servent l'application du compte. */
function ChangerLabel({ l, onFait }: { l: LigneVendredi; onFait: (note: string) => void }) {
  const [ouvert, setOuvert] = React.useState(false);
  const [erreur, setErreur] = React.useState<string | null>(null);
  const labels = useQuery({
    queryKey: ["vendredi-labels", l.compte_id],
    queryFn: () => labelsPossibles(l.compte_id!),
    enabled: ouvert,
  });
  const changer = useMutation({
    mutationFn: (versId: string) => {
      const de = labels.data?.actuels[0] ?? null;
      const vers = labels.data?.possibles.find((x) => x.id === versId);
      if (!vers) throw new Error("label inconnu");
      return garderEtChangerLabel(l, de, vers).then(() => `Label changé : ${de?.nom ?? "aucun"} → ${vers.nom}`);
    },
    onSuccess: (note) => {
      setOuvert(false);
      setErreur(null);
      onFait(note);
    },
    onError: (e: Error) => setErreur(e.message),
  });
  if (!ouvert) {
    return <Button size="sm" variant="outline" onClick={() => setOuvert(true)}>Garder + changer le label</Button>;
  }
  return (
    <span className="flex flex-wrap items-center gap-1 text-xs">
      {labels.isLoading && "…"}
      {labels.data && (
        <>
          <span className="text-muted-foreground">Actuel : {labels.data.actuels.map((x) => x.nom).join(", ") || "aucun"} →</span>
          <select
            className="rounded-md border px-2 py-1 text-xs"
            defaultValue=""
            disabled={changer.isPending}
            onChange={(e) => e.target.value && changer.mutate(e.target.value)}
            aria-label="Nouveau label"
          >
            <option value="">Choisir le nouveau label</option>
            {labels.data.possibles.map((x) => <option key={x.id} value={x.id}>{x.nom}</option>)}
          </select>
        </>
      )}
      <Button size="sm" variant="ghost" onClick={() => setOuvert(false)}>Annuler</Button>
      {(erreur ?? labels.error?.message) && <span className="text-destructive">{erreur ?? labels.error?.message}</span>}
    </span>
  );
}
