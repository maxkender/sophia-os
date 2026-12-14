/**
 * 03/12 (Max) : le bloc « Get paid » des posteurs payés par MELLOW (le pendant de BlocGetPaid, qui reste pour les
 * posteurs Ruul, c'est-à-dire les US). En haut du dashboard, impossible à fermer : les 3 étapes Mellow cochées toutes
 * seules (mellow_posteurs : compte créé, profil complet, prêt), le bouton « Open Mellow » (le lien de l'invitation),
 * la ligne du numéro fiscal de son pays, et « I have a problem with Mellow » (Help prérempli). Prêt : « ✅ You're all
 * set » 3 jours, puis plus rien. Les anciens posteurs Ruul voient une fois la ligne d'excuse du changement.
 * 03/12 : comme le bloc Ruul, les textes viennent du serveur, traduits dans la langue du posteur (lireTextesMellow) ;
 * pas traduits (anglais, erreur) : les textes du dashboard (EN / FR).
 */
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import {
  ETAPES_MELLOW,
  etapeMellowBloquee,
  etapesMellowFaites,
  etatBlocMellow,
  lienInscriptionMellow,
  lireTextesMellow,
  type MonMellow,
  numeroFiscal,
  renvoyerMonInvitationMellow,
  type TextesMellowSetup,
  useMonMellow,
} from "./setup";

export function BlocGetPaidMellow() {
  const q = useMonMellow();
  const visible = !!q.data && etatBlocMellow(q.data) !== "rien";
  const textes = useQuery({ queryKey: ["mellow-setup-textes"], queryFn: lireTextesMellow, enabled: visible, staleTime: Infinity });
  if (!q.data || !visible) return null;
  return <VueGetPaidMellow m={q.data} textes={textes.data ?? null} />;
}

/** La vue seule (pour les tests et l'aperçu). `textes` : traduits par le serveur ; null : ceux du dashboard. */
export function VueGetPaidMellow({ m, maintenant, textes: tr = null }: { m: MonMellow; maintenant?: number; textes?: TextesMellowSetup | null }) {
  const { t: ti } = useTranslation();
  // Une clé du bloc : la version traduite du serveur ({email}, {ligne}), sinon celle du dashboard ({{email}}, {{ligne}}).
  const t = (cle: string, vars: Record<string, string> = {}) => {
    const court = cle.replace(/^mellow\.(bloc\.)?/, "") as keyof TextesMellowSetup;
    const brut = tr?.[court];
    if (!brut) return ti(cle, vars);
    return Object.entries(vars).reduce((s, [k, v]) => s.split(`{${k}}`).join(v), brut);
  };
  const etat = etatBlocMellow(m, maintenant);
  if (etat === "rien") return null;
  if (etat === "pret") {
    return (
      <section className="rounded-xl border border-success/40 bg-success/10 px-4 py-3 text-sm font-medium" data-testid="bloc-get-paid-mellow-pret">
        {t("mellow.bloc.pret")}
      </section>
    );
  }
  const f = etapesMellowFaites(m.suivi);
  const lien = lienInscriptionMellow(m.companyId, m.suivi?.freelancer_uuid);
  // La ligne de son pays : traduite par le serveur quand elle l'est, sinon la liste du dashboard (anglais).
  const fiscal = tr?.fiscal ?? numeroFiscal(m.pays);
  const bloquee = etapeMellowBloquee(m.suivi) ?? "invitation";
  const textes = {
    invitation: m.email ? t("mellow.bloc.invitation", { email: m.email }) : t("mellow.bloc.invitationSansEmail"),
    profil: t("mellow.bloc.profil"),
    carte: t("mellow.bloc.carte"),
  };
  return (
    <section className="space-y-3 rounded-xl border-2 border-violet-300 bg-violet-50/60 p-4 shadow-sm dark:border-violet-800 dark:bg-violet-950/30" data-testid="bloc-get-paid-mellow">
      {m.ancienRuul && <p className="text-sm text-muted-foreground" data-testid="mellow-excuse">{t("mellow.excuse")}</p>}
      <p className="font-semibold">{t("mellow.bloc.titre")}</p>
      <ol className="space-y-2">
        {ETAPES_MELLOW.map((e, i) => (
          <li key={e} className="flex flex-wrap items-start gap-2 text-sm" data-testid={`mellow-etape-${e}`} data-fait={f[e]}>
            <span className={cn("mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border text-[11px] font-semibold", f[e] ? "border-success bg-success text-white" : "border-muted-foreground/50 bg-background")}>
              {f[e] ? <Check className="size-3.5" /> : i + 1}
            </span>
            <div className={cn("min-w-0 flex-1 space-y-1", f[e] && "text-muted-foreground line-through")}>
              <p>{textes[e]}</p>
              {e === "invitation" && !f[e] && <p className="text-xs text-muted-foreground no-underline">{t("mellow.bloc.pasDEmail")}</p>}
              {/* 10/12 (Max, cohorte du 14/12) : le renvoi de l'invitation en un clic (une fois par heure). */}
              {e === "invitation" && !f[e] && <BoutonRenvoiMellow />}
              {e === "profil" && !f[e] && fiscal && (
                <p className="text-xs font-medium" data-testid="mellow-fiscal">{t("mellow.bloc.fiscalPays", { ligne: fiscal })}</p>
              )}
              {/* 10/12 : un nouveau posteur (jamais passé par Ruul) : ce que Mellow demande, en clair (Hongrie à part). */}
              {e === "profil" && !f[e] && !m.ancienRuul && (
                <p className="text-xs" data-testid="mellow-demande">
                  {ti(String(m.pays ?? "").toUpperCase() === "HU" ? "mellow.bloc.fiscalNouveauHU" : "mellow.bloc.fiscalNouveau")}
                </p>
              )}
            </div>
          </li>
        ))}
      </ol>
      <Button asChild size="sm" className="h-8">
        <a href={lien} target="_blank" rel="noreferrer" data-testid="ouvrir-mellow">{t("mellow.bloc.ouvrir")}</a>
      </Button>
      <p className="text-sm">{t("mellow.bloc.paie")}</p>
      {/* 10/12 (Max) : un nouveau posteur n'a jamais été payé ailleurs (pas de « semaines déjà faites ») et n'a qu'une
          consigne de contact : Help (le lien ci-dessous). Les anciens posteurs gardent ces deux lignes. */}
      {m.ancienRuul && <p className="text-sm font-medium">{t("mellow.bloc.limite")}</p>}
      {m.ancienRuul && <p className="text-xs text-muted-foreground" data-testid="mellow-support">{t("mellow.bloc.support")}</p>}
      <Link className="text-xs text-primary underline" to={`/createur/help?mellow=${bloquee}`} data-testid="probleme-mellow">
        {t("mellow.bloc.probleme")}
      </Link>
    </section>
  );
}

/** 10/12 (Max, cohorte du 14/12) : « Resend my Mellow invitation » : un clic, puis la réponse (une fois par heure). */
export function BoutonRenvoiMellow({ renvoyer = renvoyerMonInvitationMellow }: { renvoyer?: typeof renvoyerMonInvitationMellow }) {
  const { t } = useTranslation();
  const m = useMutation({ mutationFn: renvoyer });
  return (
    <div className="space-y-1 no-underline" data-testid="renvoi-mellow">
      <Button type="button" size="sm" variant="outline" className="h-8" disabled={m.isPending || !!m.data} onClick={() => m.mutate()} data-testid="renvoyer-invitation-mellow">
        {m.isPending ? t("mellow.bloc.renvoi.envoi") : t("mellow.bloc.renvoi.bouton")}
      </Button>
      {m.data && (
        <p className="text-xs" data-testid="renvoi-mellow-resultat" data-etat={m.data.etat}>
          {t(`mellow.bloc.renvoi.${m.data.etat}`, { email: m.data.email ?? "" })}
        </p>
      )}
    </div>
  );
}
