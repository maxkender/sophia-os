/**
 * 03/12 (Max) : le suivi Mellow par posteur (RPC mellow_suivi, 0937). Tous les posteurs canal_paie = 'mellow' (hors US
 * depuis le 03/12) avec leur étape chez Mellow : pas invité → invité → inscrit → profil → moyen de paiement → prêt
 * (payable le lundi). Lecture seule : rien n'est envoyé d'ici. Les posteurs US restent sur Ruul (page Ruul).
 */
import * as React from "react";
import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Chargement, ErreurChargement } from "@/components/ui/etats";
import { MICRO_LABEL } from "@/components/ui/micro-label";
import { supabase } from "@/lib/supabase/client";

export type EtapeMellow = "pas_invite" | "invite" | "inscrit" | "profil" | "moyen" | "pret";

export interface PosteurSuiviMellow {
  poster_id: string;
  nom: string | null;
  pays: string | null;
  email: string | null;
  invite_at: string | null;
  pret_at: string | null;
  erreur: string | null;
  blocages: unknown;
  etape: EtapeMellow;
  relances: number | null;
  derniere_relance: string | null;
}

export interface SuiviMellowData {
  chiffres: { total: number; pas_invites: number; invites: number; inscrits: number; profil_complet: number; moyen_paiement: number; prets: number; erreurs: number };
  posteurs: PosteurSuiviMellow[];
}

export const LIBELLE_ETAPE: Record<EtapeMellow, string> = {
  pas_invite: "Pas encore invité",
  invite: "Invité, pas inscrit",
  inscrit: "Inscrit, profil à finir",
  profil: "Sans moyen de paiement",
  moyen: "Vérification en cours",
  pret: "Prêt (payable lundi)",
};

const VARIANTE: Record<EtapeMellow, "error" | "warning" | "info" | "success"> = {
  pas_invite: "error",
  invite: "warning",
  inscrit: "warning",
  profil: "warning",
  moyen: "info",
  pret: "success",
};

export async function lireSuiviMellow(): Promise<SuiviMellowData> {
  const { data, error } = await supabase.rpc("mellow_suivi" as never);
  if (error) throw new Error(error.message);
  return data as unknown as SuiviMellowData;
}

const jjmm = (iso: string | null) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : "—");

export function SuiviMellow() {
  const q = useQuery({ queryKey: ["mellow", "suivi"], queryFn: lireSuiviMellow, staleTime: 60_000 });
  const [etape, setEtape] = React.useState<EtapeMellow | "">("");
  if (q.isLoading) return <Chargement />;
  if (q.error) return <ErreurChargement erreur={q.error} />;
  const d = q.data;
  if (!d) return null;
  const c = d.chiffres;
  const liste = etape ? d.posteurs.filter((p) => p.etape === etape) : d.posteurs;
  const parEtape = (e: EtapeMellow) => d.posteurs.filter((p) => p.etape === e).length;
  return (
    <Card className="space-y-3 px-5 py-4" data-testid="suivi-mellow">
      <div className="space-y-1">
        <p className={MICRO_LABEL}>Suivi Mellow des posteurs (hors US)</p>
        <p className="text-xs text-muted-foreground">
          {c.total} posteurs payés par Mellow · {c.invites} invités · {c.inscrits} inscrits · {c.profil_complet} profils complets ·{" "}
          {c.moyen_paiement} avec un moyen de paiement · {c.prets} prêts · {c.erreurs} en erreur. Les posteurs US restent sur Ruul.
        </p>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Étape Mellow">
        <button type="button" onClick={() => setEtape("")} aria-pressed={etape === ""}>
          <Badge variant={etape === "" ? "info" : "neutral"}>Tous · {d.posteurs.length}</Badge>
        </button>
        {(Object.keys(LIBELLE_ETAPE) as EtapeMellow[]).map((e) => (
          <button key={e} type="button" onClick={() => setEtape(e)} aria-pressed={etape === e} data-testid={`etape-${e}`}>
            <Badge variant={etape === e ? VARIANTE[e] : "neutral"}>{LIBELLE_ETAPE[e]} · {parEtape(e)}</Badge>
          </button>
        ))}
      </div>
      <div className="max-h-[28rem] overflow-auto rounded-md border">
        <table className="w-full text-xs">
          <thead className="sticky top-0 bg-muted text-left">
            <tr>
              <th className="px-2 py-1.5 font-medium">Posteur</th>
              <th className="px-2 py-1.5 font-medium">Pays</th>
              <th className="px-2 py-1.5 font-medium">Étape Mellow</th>
              <th className="px-2 py-1.5 font-medium">Invité</th>
              <th className="px-2 py-1.5 font-medium">Relances</th>
            </tr>
          </thead>
          <tbody>
            {liste.map((p) => (
              <tr key={p.poster_id} className="border-t">
                <td className="px-2 py-1">{p.nom ?? p.email ?? p.poster_id.slice(0, 8)}</td>
                <td className="px-2 py-1">{p.pays ?? "—"}</td>
                <td className="px-2 py-1">
                  <Badge size="sm" variant={VARIANTE[p.etape]}>{LIBELLE_ETAPE[p.etape]}</Badge>
                  {p.erreur && <span className="ml-1 text-destructive">{p.erreur}</span>}
                </td>
                <td className="px-2 py-1 tabular-nums">{jjmm(p.invite_at)}</td>
                <td className="px-2 py-1 tabular-nums">{p.relances ? `${p.relances} (dernière ${jjmm(p.derniere_relance)})` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
