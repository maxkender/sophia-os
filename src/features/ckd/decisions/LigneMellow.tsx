/**
 * 03/12 (Max) : sur une ligne de Décisions, un posteur MELLOW (hors US, depuis le 03/12) : son contrat (la signature sur
 * le Hub), ses pastilles Mellow (invité, inscrit, profil, moyen de paiement, prêt) et son contexte (derniers emails,
 * relances Mellow, ses réponses, ses demandes au support). Jamais de contrat Upwork. Les étapes viennent de
 * mellow_posteurs (RPC decisions_mellow, 0937).
 */
import { Check, Mail, MessageSquare, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { supabase } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

import { emailRevenu, enPause, type InfoRuul, jjmm } from "./ruulDecisions";

export interface InfoMellow extends Pick<InfoRuul, "poster_id" | "signe_at" | "emails" | "relances" | "reponses" | "demandes" | "dernier_nudge"> {
  invite_at: string | null;
  inscrit: boolean;
  profil_complet: boolean;
  moyen_paiement: boolean;
  pret: boolean;
  erreur: string | null;
}

export async function lireDecisionsMellow(posteurs: string[]): Promise<Map<string, InfoMellow>> {
  if (!posteurs.length) return new Map();
  const { data, error } = await supabase.rpc("decisions_mellow" as never, { p_posteurs: posteurs } as never);
  if (error) throw new Error(error.message);
  return new Map(((data ?? []) as InfoMellow[]).map((r) => [r.poster_id, r]));
}

function Pastille({ ok, libelle }: { ok: boolean; libelle: string }) {
  return (
    <Badge size="sm" variant={ok ? "success" : "error"} className="gap-0.5 rounded-full">
      {ok ? <Check className="size-2.5" aria-hidden /> : <X className="size-2.5" aria-hidden />}
      {libelle}
    </Badge>
  );
}

const ilYa = (iso: string, maintenant: Date) => {
  const j = Math.floor((maintenant.getTime() - new Date(iso).getTime()) / 86_400_000);
  return j <= 0 ? "aujourd'hui" : j === 1 ? "hier" : `il y a ${j} j`;
};

export function LigneMellow({ i, maintenant = new Date() }: { i: InfoMellow | undefined; maintenant?: Date }) {
  if (!i) return <p className="mt-1 text-[11px] text-muted-foreground">Mellow : chargement…</p>;
  const email = i.emails[0];
  const relance = i.relances[0];
  const reponse = i.reponses[0];
  const demande = i.demandes[0];
  return (
    <div className="mt-1 max-w-80 space-y-1 text-[11px]" data-testid="ligne-mellow">
      <p className={cn("font-medium", i.signe_at ? "text-foreground" : "text-warning-foreground")}>
        {i.signe_at ? `Contrat signé le ${jjmm(i.signe_at)} (Hub)` : "Contrat Hub : signature introuvable"}
      </p>
      <div className="flex flex-wrap gap-1" data-testid="pastilles-mellow">
        <Pastille ok={!!i.invite_at} libelle={i.invite_at ? `Invité le ${jjmm(i.invite_at)}` : "Pas encore invité"} />
        <Pastille ok={i.inscrit} libelle="Inscrit sur Mellow" />
        <Pastille ok={i.profil_complet} libelle="Profil" />
        <Pastille ok={i.moyen_paiement} libelle="Moyen de paiement" />
        <Pastille ok={i.pret} libelle={`Payable lundi : ${i.pret ? "oui" : "non"}`} />
      </div>
      {i.erreur && <p className="font-medium text-destructive">Mellow : {i.erreur}</p>}
      <div className="space-y-0.5 text-muted-foreground">
        {email ? (
          <p className="flex items-start gap-1">
            <Mail className="mt-px size-3 shrink-0" aria-hidden />
            <span>
              <span className="text-foreground">{email.objet ?? "Email"}</span> · {ilYa(email.at, maintenant)}
              {emailRevenu(email.statut) && <span className="ml-1 font-medium text-destructive">· email revenu ({email.statut})</span>}
            </span>
          </p>
        ) : (
          <p className="flex items-center gap-1"><Mail className="size-3" aria-hidden /> Aucun email envoyé</p>
        )}
        {relance && (
          <p>
            Relance Mellow « {relance.etape ?? "?"} » · {ilYa(relance.at, maintenant)}
            {(relance.canaux ?? []).length ? ` · par ${(relance.canaux ?? []).join(" + ")}` : ""}
            {relance.erreur ? (enPause(relance.erreur) ? " · en pause" : ` · ${relance.erreur}`) : ""}
          </p>
        )}
        {reponse ? (
          <p className="flex items-start gap-1">
            <MessageSquare className="mt-px size-3 shrink-0" aria-hidden />
            <span className="line-clamp-2">Sa réponse ({reponse.canal ?? "?"}, {ilYa(reponse.at, maintenant)}) : « {reponse.texte ?? ""} »</span>
          </p>
        ) : (
          <p>Pas de réponse de sa part</p>
        )}
        {demande && (
          <p className="line-clamp-2">
            <Badge size="sm" variant="secondary" className="mr-1">Support</Badge>
            {demande.categorie ?? "demande"} · {demande.statut ?? "?"} · {ilYa(demande.at, maintenant)}{demande.texte ? ` : ${demande.texte}` : ""}
          </p>
        )}
        {i.dernier_nudge?.at && (
          <p>
            Nudge {jjmm(i.dernier_nudge.at)} :{" "}
            {(i.dernier_nudge.canaux ?? []).length ? `parti par ${(i.dernier_nudge.canaux ?? []).join(" + ")}` : "pas encore parti"}
          </p>
        )}
      </div>
    </div>
  );
}
