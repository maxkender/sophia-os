import { useQuery, useQueryClient } from "@tanstack/react-query";
import * as React from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ErreurChargement } from "@/components/ui/etats";

import { changerStatutRuul, libelleArret, lirePosteursRuul, type PosteurRuul } from "./api";
import { jourMois } from "./logique";

/** Ce qu'un changement de statut Ruul change ailleurs : le tableau de Paie et les deux autres listes à inviter. */
const CLES = [["ruul-posteurs"], ["ruul-tableau"], ["ruul-a-ajouter"], ["ruul-agent"]];

function useRafraichir() {
  const qc = useQueryClient();
  return () => Promise.all(CLES.map((queryKey) => qc.invalidateQueries({ queryKey })));
}

/**
 * 0574 : « À ajouter sur Ruul » (RPC ruul_posteurs). Les posteurs Ruul au statut
 * « à ajouter », email Ruul modifiable, « Ajouté sur Ruul » (ruul_statut_changer :
 * statut invité, relances remises à zéro, le posteur reçoit le message pour créer
 * son compte) ; les invités pas encore prêts (« Marquer prêt ») ; les arrêtés.
 * 30/11 (nettoyage, étape 2) : sortie de la page Paie, elle vit sur la page Ruul.
 */
export function AjouterSurRuul() {
  const q = useQuery({ queryKey: ["ruul-posteurs"], queryFn: lirePosteursRuul });
  const rafraichir = useRafraichir();
  const [message, setMessage] = React.useState<string | null>(null);
  if (q.error) return <ErreurChargement erreur={q.error} />;
  if (!q.data) return null;
  const actifs = q.data.filter((p) => p.actif);
  const aAjouter = actifs.filter((p) => p.ruul_statut === "a_ajouter");
  const invites = actifs.filter((p) => p.ruul_statut === "invite");
  // 0694 : les posteurs arrêtés (Kill du samedi, arrêt par le posteur, 14 jours inactif), le plus récent d'abord.
  const arretes = q.data.filter((p) => !p.actif && p.arret).sort((a, b) => (b.arret!.at > a.arret!.at ? 1 : -1));

  const agir = async (p: PosteurRuul, statut: "invite" | "pret" | null, email?: string) => {
    setMessage(null);
    try {
      const r = await changerStatutRuul(p.poster_id, statut, email);
      if (!r.ok) setMessage(`${p.nom} : ${r.erreur}`);
      await rafraichir();
    } catch (e) {
      setMessage((e as Error).message);
    }
  };

  return (
    <Card data-testid="ajouter-ruul">
      <CardHeader>
        <CardTitle>À ajouter sur Ruul ({aAjouter.length})</CardTitle>
        <CardDescription>
          Ajoute chaque posteur sur Ruul (Contractors → New Contractor) avec son nom légal et cet email, puis clique « Ajouté sur Ruul » :
          il reçoit le message pour créer son compte et valider son identité.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {message ? <p className="text-sm text-destructive" role="status">{message}</p> : null}
        {aAjouter.length === 0 ? <p className="text-sm text-muted-foreground">Personne à ajouter.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs text-muted-foreground">
                  {["Nom", "Nom légal", "Email Ruul", "Pays", "Cohorte", ""].map((h) => <th key={h} className="py-2 pr-3">{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {aAjouter.map((p) => <LigneAjouter key={p.poster_id} p={p} onAgir={agir} />)}
              </tbody>
            </table>
          </div>
        )}
        {invites.length > 0 ? (
          <div className="space-y-1 text-sm" data-testid="invites-ruul">
            <p className="font-medium">Invités, compte pas encore prêt ({invites.length})</p>
            {invites.map((p) => (
              <div key={p.poster_id} className="flex flex-wrap items-center gap-2">
                <span>{p.nom}</span>
                <span className="text-xs text-muted-foreground">
                  {p.ruul_email} · ajouté le {p.ajoute_at ? new Date(p.ajoute_at).toLocaleDateString("fr-FR") : "?"} · {p.relances} message(s)
                  {p.stop_at ? " · a demandé STOP" : ""}
                </span>
                <Button size="sm" variant="outline" onClick={() => void agir(p, "pret")}>Marquer prêt</Button>
              </div>
            ))}
          </div>
        ) : null}
        {arretes.length > 0 ? (
          <div className="space-y-1 text-sm" data-testid="arretes-ruul">
            <p className="font-medium">Arrêtés ({arretes.length})</p>
            {arretes.map((p) => (
              <div key={p.poster_id} className="flex flex-wrap items-center gap-2">
                <span>{p.nom}</span>
                <span className="text-xs text-muted-foreground">
                  {libelleArret(p.arret!)}
                  {p.arret!.motif ? ` · ${p.arret!.motif}` : ""}
                  {` · dernière semaine due : ${Number(p.du) > 0 ? `${p.du} $` : "0 (pas posté)"}`}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function LigneAjouter({ p, onAgir }: { p: PosteurRuul; onAgir: (p: PosteurRuul, s: "invite" | null, email?: string) => Promise<void> }) {
  const [email, setEmail] = React.useState(p.ruul_email ?? "");
  const change = email.trim() !== (p.ruul_email ?? "");
  return (
    <tr className="border-b border-border/40 align-top">
      <td className="py-1.5 pr-3 font-medium">{p.nom}</td>
      <td className="py-1.5 pr-3">{[p.prenom_legal, p.nom_legal].filter(Boolean).join(" ") || "—"}</td>
      <td className="py-1.5 pr-3">
        <Input className="h-8 min-w-[14rem]" value={email} onChange={(e) => setEmail(e.target.value)} aria-label={`Email Ruul de ${p.nom}`} />
      </td>
      <td className="py-1.5 pr-3">{p.pays ?? "?"}</td>
      <td className="py-1.5 pr-3">{p.cohorte ? jourMois(p.cohorte) : "—"}</td>
      <td className="py-1.5 pr-3">
        <Button size="sm" disabled={!email.trim()} onClick={() => void onAgir(p, "invite", change ? email.trim() : undefined)}>
          Ajouté sur Ruul
        </Button>
      </td>
    </tr>
  );
}
