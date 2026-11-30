import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ErreurChargement } from "@/components/ui/etats";
import { Table, TBody, TCell, TH, THead, TRow } from "@/components/ui/tableau";

import {
  deciderCandidatureRuul,
  lireAjoutsRuul,
  lireCandidaturesRuul,
  marquerAjoutesRuul,
  type CandidatureRuul,
} from "./api";
import { jourMois } from "./logique";

const LIBELLE_DECISION: Record<string, string> = {
  auto: "Acceptée automatiquement",
  acceptee: "Acceptée par le HM",
  refusee: "Refusée",
  a_traiter: "À traiter",
};

/**
 * Candidats Ruul (0577) : les candidatures du site, copiées toutes les 15 min.
 * « À traiter » : ce qui manque pour l'acceptation automatique, et le HM du
 * pays qui décide. Referrals d'abord. La décision part vers le site, qui
 * envoie le lien de signature (lundi de cohorte = lundi suivant).
 */
export function PageCandidatsRuul() {
  const q = useQuery({ queryKey: ["ruul-candidatures"], queryFn: lireCandidaturesRuul });
  const qc = useQueryClient();
  const [onglet, setOnglet] = React.useState<"a_traiter" | "acceptees" | "signees" | "autres">("a_traiter");
  const [message, setMessage] = React.useState<string | null>(null);
  if (q.error) return <ErreurChargement erreur={q.error} />;
  if (!q.data) return null;
  const groupes = {
    a_traiter: q.data.filter((c) => c.decision === "a_traiter" && c.statut_site === "pending"),
    acceptees: q.data.filter((c) => (c.decision === "auto" || c.decision === "acceptee" || c.statut_site === "accepted") && !c.signe_at),
    signees: q.data.filter((c) => c.signe_at),
    autres: q.data.filter((c) => c.decision === "refusee" || ["rejected", "expired", "dropped"].includes(c.statut_site ?? "")),
  };
  const libelles = { a_traiter: "À traiter", acceptees: "Acceptées, pas signées", signees: "Signées", autres: "Refusées / expirées" };

  const decider = async (c: CandidatureRuul, d: "acceptee" | "refusee") => {
    setMessage(null);
    const raison = d === "refusee" ? (window.prompt("Raison du refus (gardée dans l'OS) :") ?? "") : undefined;
    try {
      const r = await deciderCandidatureRuul(c.site_id, d, raison);
      setMessage(r.ok ? `${c.nom ?? "Candidature"} : ${LIBELLE_DECISION[d]}.` : `Impossible : ${r.erreur}`);
      await qc.invalidateQueries({ queryKey: ["ruul-candidatures"] });
    } catch (e) {
      setMessage((e as Error).message);
    }
  };

  const liste = groupes[onglet];
  return (
    <Card data-testid="candidats-ruul">
      <CardHeader>
        <CardTitle>Candidats Ruul</CardTitle>
        <CardDescription>
          {groupes.a_traiter.length} à traiter · {groupes.acceptees.length} acceptées pas signées · {groupes.signees.length} signées. Referrals d'abord.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {(Object.keys(libelles) as (keyof typeof libelles)[]).map((k) => (
            <Button key={k} size="sm" variant={onglet === k ? "default" : "outline"} onClick={() => setOnglet(k)}>
              {libelles[k]} ({groupes[k].length})
            </Button>
          ))}
        </div>
        {message ? <p className="text-sm" role="status">{message}</p> : null}
        {liste.length === 0 ? <p className="text-sm text-muted-foreground">Rien ici.</p> : (
            <Table>
              <THead>
                <TRow>
                  {["Nom", "Pays", "Reçue", "Statut", "Ce qui manque", "HM", ""].map((h) => <TH key={h}>{h}</TH>)}
                </TRow>
              </THead>
              <TBody>
                {liste.map((c) => (
                  <TRow key={c.site_id} className="align-top">
                    <TCell className="font-medium">
                      {c.nom ?? "?"}{c.referral ? <span className="ml-1 text-xs text-success-foreground">referral{c.parrain_nom ? ` (${c.parrain_nom})` : ""}</span> : null}
                    </TCell>
                    <TCell>{c.pays ?? c.pays_brut ?? "?"}</TCell>
                    <TCell className="text-xs">{c.cree_at ? new Date(c.cree_at).toLocaleDateString("fr-FR") : "—"}</TCell>
                    <TCell className="text-xs">
                      {c.decision ? LIBELLE_DECISION[c.decision] : c.statut_site}
                      {c.envoi === "a_envoyer" ? " · en attente d'envoi" : c.envoi === "erreur" ? ` · erreur : ${c.envoi_erreur ?? "?"}` : ""}
                      {c.start_monday ? ` · cohorte ${jourMois(c.start_monday)}` : ""}
                      {c.relances_signature ? ` · ${c.relances_signature} relance(s)` : ""}
                      {c.desinscrit_at ? " · désinscrit" : ""}
                    </TCell>
                    <TCell className="text-xs">{(c.manques ?? []).join(" · ") || "—"}</TCell>
                    <TCell className="text-xs">{c.hm_nom ?? "—"}</TCell>
                    <TCell>
                      {c.decision === "a_traiter" && c.statut_site === "pending" ? (
                        <div className="flex gap-1">
                          <Button size="sm" onClick={() => void decider(c, "acceptee")}>Accepter</Button>
                          <Button size="sm" variant="outline" onClick={() => void decider(c, "refusee")}>Refuser</Button>
                        </div>
                      ) : null}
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

/**
 * Ruul (0591) : les posteurs qui ont donné leur email Ruul et ne sont pas
 * encore ajoutés dans Ruul. Max les ajoute dans Ruul, puis les marque ici,
 * un par un ou tous ensemble (la même liste lui arrive par email le dimanche).
 */
export function PageAjoutRuul() {
  const q = useQuery({ queryKey: ["ruul-a-ajouter"], queryFn: lireAjoutsRuul });
  const qc = useQueryClient();
  const [coches, setCoches] = React.useState<Set<string>>(new Set());
  const [message, setMessage] = React.useState<string | null>(null);
  const [occupe, setOccupe] = React.useState(false);
  if (q.error) return <ErreurChargement erreur={q.error} />;
  if (!q.data) return null;

  const lignes = q.data;
  const choisis = lignes.filter((l) => coches.has(l.poster_id)).map((l) => l.poster_id);
  const toutCoche = lignes.length > 0 && choisis.length === lignes.length;
  const cocher = (id: string, oui: boolean) =>
    setCoches((c) => {
      const n = new Set(c);
      if (oui) n.add(id);
      else n.delete(id);
      return n;
    });

  const marquer = async (ids: string[]) => {
    if (ids.length === 0) return;
    setOccupe(true);
    setMessage(null);
    try {
      const n = await marquerAjoutesRuul(ids);
      setMessage(`${n} posteur${n > 1 ? "s" : ""} marqué${n > 1 ? "s" : ""} ajouté${n > 1 ? "s" : ""} dans Ruul.`);
      setCoches((c) => new Set([...c].filter((id) => !ids.includes(id))));
      await qc.invalidateQueries({ queryKey: ["ruul-a-ajouter"] });
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      setOccupe(false);
    }
  };

  return (
    <Card data-testid="ajout-ruul">
      <CardHeader>
        <CardTitle>À ajouter dans Ruul</CardTitle>
        <CardDescription>
          {lignes.length} posteur{lignes.length > 1 ? "s" : ""} avec un email Ruul, pas encore ajouté{lignes.length > 1 ? "s" : ""} dans Ruul.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {lignes.length === 0 ? <p className="text-sm text-muted-foreground">Personne à ajouter.</p> : (
          <>
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={toutCoche}
                  onChange={(e) => setCoches(e.target.checked ? new Set(lignes.map((l) => l.poster_id)) : new Set())}
                />
                Tout cocher
              </label>
              <Button size="sm" disabled={occupe || choisis.length === 0} onClick={() => void marquer(choisis)}>
                Marquer ajouté dans Ruul ({choisis.length})
              </Button>
            </div>
              <Table>
                <THead>
                  <TRow>
                    <TH aria-label="Cocher" />
                    <TH>Nom</TH>
                    <TH>Email Ruul</TH>
                    <TH>Pays</TH>
                    <TH>Zone</TH>
                    <TH>Tarif / semaine</TH>
                    <TH />
                  </TRow>
                </THead>
                <TBody>
                  {lignes.map((l) => (
                    <TRow key={l.poster_id} data-testid={`ajout-ruul-${l.poster_id}`}>
                      <TCell>
                        <input
                          type="checkbox"
                          aria-label={`Cocher ${l.nom}`}
                          checked={coches.has(l.poster_id)}
                          onChange={(e) => cocher(l.poster_id, e.target.checked)}
                        />
                      </TCell>
                      <TCell className="font-medium">{l.nom}</TCell>
                      <TCell>{l.ruul_email}</TCell>
                      <TCell>{l.pays ?? "?"}</TCell>
                      <TCell>{l.zone ?? "?"}</TCell>
                      <TCell>{l.tarif != null ? `${l.tarif} $` : "?"}</TCell>
                      <TCell>
                        <Button size="sm" variant="outline" disabled={occupe} onClick={() => void marquer([l.poster_id])}>
                          Marquer ajouté
                        </Button>
                      </TCell>
                    </TRow>
                  ))}
                </TBody>
              </Table>
          </>
        )}
        {message ? <p className="text-sm" role="status">{message}</p> : null}
      </CardContent>
    </Card>
  );
}
