/**
 * 18/11 (Max) : kills, partie 3. Le rapport du samedi (le même que dans #a-os-tickets) : combien de posteurs et de
 * comptes killés, par HM et par pays ; chaque étape du kill OK / en échec avec les noms ; les milestones à corriger ;
 * et les incohérences de toute la base. « Recalculer » relit tout maintenant, sans rien envoyer sur Slack.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ChevronDown, RefreshCw, TriangleAlert } from "lucide-react";
import * as React from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { StatGroup, StatTile } from "@/components/ui/stat";

import { ErreurChargement } from "@/components/ui/etats";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";
import { invoke } from "@/features/moteur/api";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

import { type Inactifs, ligneInactifs } from "./inactifs";

export interface EtapeRapport { etape: string; libelle: string; ok: number; echec: number; a_faire: number; noms: { nom: string; statut: string; detail: string | null }[] }
export interface RapportKills {
  samedi: string;
  complets: number;
  comptes_partiels: number;
  par_hm: { hm: string; complets: number; partiels: number }[];
  par_pays: { pays: string; complets: number; partiels: number }[];
  etapes_complets: EtapeRapport[];
  etapes_partiels: EtapeRapport[];
  milestones_a_corriger: { nom: string; detail: string }[];
  controle: { type: string; libelle: string; nb: number; lignes: { poster_id: string; nom: string; detail: string | null }[] }[];
  /** 0797 : les inactifs arrêtés automatiquement (sans validation) ce samedi. */
  inactifs?: Inactifs;
}
interface Lu { samedi: string; contenu: RapportKills; cree_at: string; slack_at: string | null }

async function lire(): Promise<Lu | null> {
  const { data, error } = await supabase.rpc("samedi_rapport_lire", { p_samedi: null });
  if (error) throw new Error(error.message);
  return (data ?? null) as Lu | null;
}

const STATUT: Record<string, { libelle: string; variante: "error" | "warning" | "info" }> = {
  echec: { libelle: "échec", variante: "error" },
  a_faire: { libelle: "à faire", variante: "warning" },
  main: { libelle: "à la main", variante: "info" },
};

export function PageRapportKills() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["rapport-kills"], queryFn: lire });
  const recalculer = useMutation({
    mutationFn: () => invoke("support", { action: "rapport_samedi", envoyer: false }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["rapport-kills"] }),
  });
  const r = q.data?.contenu;
  return (
    <div className="space-y-6" data-testid="rapport-kills">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {q.data ? <>Rapport du samedi {jour(q.data.samedi)} · calculé {heure(q.data.cree_at)}{q.data.slack_at ? " · envoyé dans #a-os-tickets" : ""}</> : "Pas encore de rapport."}
        </p>
        <Button variant="outline" size="sm" onClick={() => recalculer.mutate()} disabled={recalculer.isPending}>
          <RefreshCw className={cn("size-3.5", recalculer.isPending && "animate-spin")} /> Recalculer maintenant
        </Button>
      </div>
      <ErreurChargement erreur={q.error} />
      {r && (
        <>
          <StatGroup>
            <StatTile label="Posteurs killés" value={r.complets} detail="tous leurs comptes" />
            <StatTile label="Comptes killés" value={r.comptes_partiels} detail="posteurs à 2 comptes" />
            <StatTile label="Milestones à corriger" value={r.milestones_a_corriger.length} detail="passage à 1 compte" tone={r.milestones_a_corriger.length > 0 ? "attention" : "neutre"} />
            <StatTile label="Incohérences" value={r.controle.reduce((t, c) => t + c.nb, 0)} detail="dans toute la base" tone={r.controle.length > 0 ? "attention" : "neutre"} />
          </StatGroup>
          {r.inactifs && <LigneInactifs i={r.inactifs} />}
          <div className="grid gap-4 lg:grid-cols-2">
            <Repartition titre="Par HM" lignes={r.par_hm.map((h) => ({ cle: h.hm, c: h.complets, p: h.partiels }))} />
            <Repartition titre="Par pays" lignes={r.par_pays.map((p) => ({ cle: p.pays, c: p.complets, p: p.partiels }))} />
          </div>
          <Etapes titre="Kills complets : les 8 étapes" etapes={r.etapes_complets} />
          <Etapes titre="Un compte sur deux" etapes={r.etapes_partiels} />
          {r.milestones_a_corriger.length > 0 && (
            <Bloc titre="Milestones à corriger (passage à 1 compte)" alerte>
              <ul className="divide-y text-sm">{r.milestones_a_corriger.map((m) => <li key={m.nom + m.detail} className="flex justify-between gap-3 px-4 py-2"><span>{m.nom}</span><span className="text-muted-foreground">{m.detail}</span></li>)}</ul>
            </Bloc>
          )}
          <section className="space-y-2">
            <h2 className="text-base font-semibold">Contrôle de toute la base</h2>
            {!r.controle.length && <p className="flex items-center gap-2 text-sm text-success-foreground"><CheckCircle2 className="size-4" /> Aucune incohérence.</p>}
            {r.controle.map((c) => <Controle key={c.type} c={c} />)}
          </section>
        </>
      )}
    </div>
  );
}

const jour = (j: string) => new Date(`${j}T12:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
const heure = (iso: string) => new Date(iso).toLocaleString("fr-FR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });


function Bloc({ titre, alerte, children }: { titre: string; alerte?: boolean; children: React.ReactNode }) {
  return (
    <section className={cn("overflow-hidden rounded-xl border bg-card shadow-sm", alerte && "border-warning/40")}>
      <h2 className="border-b bg-muted/40 px-4 py-2 text-sm font-semibold">{titre}</h2>
      {children}
    </section>
  );
}

function Repartition({ titre, lignes }: { titre: string; lignes: { cle: string; c: number; p: number }[] }) {
  return (
    <Bloc titre={titre}>
      <Table>
        <THead><TRow><TH className="px-4"> </TH><TH align="droite" className="px-4">Posteurs</TH><TH align="droite" className="px-4">Comptes (2 comptes)</TH></TRow></THead>
        <TBody>
          {lignes.map((l) => <TRow key={l.cle}><TCell className="px-4">{l.cle}</TCell><TCell align="droite" className="px-4">{l.c}</TCell><TCell align="droite" className="px-4">{l.p || "—"}</TCell></TRow>)}
          {!lignes.length && <TRow><TCell colSpan={3} className="px-4 text-center text-xs text-muted-foreground">Aucun kill ce samedi.</TCell></TRow>}
        </TBody>
      </Table>
    </Bloc>
  );
}

function Etapes({ titre, etapes }: { titre: string; etapes: EtapeRapport[] }) {
  if (!etapes.length) return null;
  return (
    <Bloc titre={titre}>
      <ul className="divide-y">{etapes.map((e) => <LigneEtape key={e.etape} e={e} />)}</ul>
    </Bloc>
  );
}

const CATEGORIE: Record<Inactifs["liste"][number]["categorie"], string> = {
  A: "jamais connecté",
  B: "jamais posté",
  alerte: "bug d'assignation",
};

function LigneInactifs({ i }: { i: Inactifs }) {
  const [ouvert, setOuvert] = React.useState(false);
  return (
    <section className="rounded-xl border shadow-sm" data-testid="inactifs-auto">
      <button type="button" className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-muted/40 disabled:cursor-default disabled:hover:bg-transparent"
        onClick={() => setOuvert(!ouvert)} disabled={!i.liste.length}>
        <span className="flex-1">{ligneInactifs(i)}</span>
        {i.liste.length > 0 && <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", ouvert && "rotate-180")} />}
      </button>
      {ouvert && (
        <ul className="space-y-1 border-t bg-muted/20 px-6 py-2 text-xs">
          {i.liste.map((n) => (
            <li key={n.nom + n.categorie} className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{n.nom}</span>
              <span className="text-muted-foreground">{CATEGORIE[n.categorie]} · {n.canal === "ruul" ? "Ruul" : "Upwork"}</span>
              {n.categorie !== "alerte" && <span className="text-muted-foreground">message de fin : {n.message_fin ? "oui" : "non"}</span>}
              {n.erreur && <span className="text-destructive-foreground">{n.erreur}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function LigneEtape({ e }: { e: EtapeRapport }) {
  const [ouvert, setOuvert] = React.useState(false);
  const ko = e.echec + e.a_faire;
  return (
    <li>
      <button type="button" className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-muted/40 disabled:cursor-default disabled:hover:bg-transparent" onClick={() => setOuvert(!ouvert)} disabled={!ko}>
        {ko ? <TriangleAlert className="size-4 shrink-0 text-warning" /> : <CheckCircle2 className="size-4 shrink-0 text-success" />}
        <span className="w-5 font-mono text-xs text-muted-foreground">{e.etape})</span>
        <span className="flex-1">{e.libelle}</span>
        <span className="tabular-nums text-success-foreground">{e.ok} OK</span>
        {e.echec > 0 && <span className="tabular-nums text-destructive-foreground">{e.echec} échec</span>}
        {e.a_faire > 0 && <span className="tabular-nums text-warning-foreground">{e.a_faire} à faire</span>}
        {ko > 0 && <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", ouvert && "rotate-180")} />}
      </button>
      {ouvert && (
        <ul className="space-y-1 border-t bg-muted/20 px-12 py-2 text-xs">
          {e.noms.map((n) => (
            <li key={n.nom} className="flex flex-wrap items-center gap-2">
              <Badge size="sm" variant={STATUT[n.statut]?.variante ?? "neutral"}>{STATUT[n.statut]?.libelle ?? n.statut}</Badge>
              <span className="font-medium">{n.nom}</span>
              {n.detail && <span className="text-muted-foreground">{n.detail}</span>}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function Controle({ c }: { c: RapportKills["controle"][number] }) {
  const [ouvert, setOuvert] = React.useState(false);
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <button type="button" className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-sm hover:bg-muted/40" onClick={() => setOuvert(!ouvert)}>
        <Badge size="lg" variant="warning" className="min-w-9 font-semibold tabular-nums">{c.nb}</Badge>
        <span className="flex-1">{c.libelle}</span>
        <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", ouvert && "rotate-180")} />
      </button>
      {ouvert && (
        <ul className="divide-y border-t text-xs">
          {c.lignes.map((l) => <li key={l.poster_id + (l.detail ?? "")} className="flex justify-between gap-3 px-4 py-1.5"><span className="font-medium">{l.nom}</span><span className="text-muted-foreground">{l.detail}</span></li>)}
        </ul>
      )}
    </div>
  );
}
