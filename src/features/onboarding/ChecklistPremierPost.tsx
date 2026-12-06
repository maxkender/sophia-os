import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Ban, ShieldAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/AuthContext";
import { aDejaPublie, etatOnboarding, mesNudges, mesReviewsNonVues } from "@/features/moteur/api";
import { cn } from "@/lib/utils";

import { type ManqueSetup, manqueSetup, texteAvantPremierPost } from "./avantPremierPost";
import { lireMonWarmup } from "./cinqEtapesApi";
import {
  checklistFaite,
  manquants,
  marquerChecklistFaite,
  QUESTIONS_PREMIER_POST,
  sansLesNon,
  TEXTES_PREMIER_POST as T,
  toutRepondu,
  type Reponse,
  type Reponses,
} from "./premierPost";

/**
 * Checklist bloquante avant le tout premier post (voir `premierPost.ts`).
 * Montée par la page du post : elle passe avant les boutons d'enregistrement.
 *
 * Réservée au VRAI poster qui n'a jamais publié : l'admin qui ouvre un post ne
 * la voit pas. Un pop-up à la fois : elle attend l'onboarding, les retours et
 * les messages, montés par `PosterLayout`. Une lecture ratée ne bloque
 * personne : c'est un garde-fou, pas un contrôle.
 */
export function ChecklistPremierPost() {
  const { roleReel, user } = useAuth();
  if (roleReel !== "poster" || !user) return null;
  return <ChecklistSiNouveau uid={user.id} />;
}

function ChecklistSiNouveau({ uid }: { uid: string }) {
  const [faite, setFaite] = React.useState(() => checklistFaite(uid));
  // 04/12 : l'avertissement « Before starting » (installation pas finie) passe avant la checklist, une fois par ouverture,
  // même si la checklist a déjà été remplie sur ce navigateur (les follows réels comptent, pas les réponses).
  const [averti, setAverti] = React.useState(false);
  const publie = useQuery({ queryKey: ["a-deja-publie"], queryFn: aDejaPublie });
  const nouveau = publie.data === false;
  const onboarding = useQuery({ queryKey: ["onboarding-etat"], queryFn: etatOnboarding, enabled: nouveau });
  const reviews = useQuery({ queryKey: ["mes-reviews"], queryFn: mesReviewsNonVues, enabled: nouveau });
  const nudges = useQuery({ queryKey: ["mes-nudges"], queryFn: mesNudges, enabled: nouveau });
  const warmup = useQuery({ queryKey: ["mon-warmup"], queryFn: lireMonWarmup, enabled: nouveau });

  if (!nouveau) return null;
  const apres =
    onboarding.isPending ||
    onboarding.data?.vu === false ||
    reviews.isPending ||
    (reviews.data?.length ?? 0) > 0 ||
    nudges.isPending ||
    (nudges.data?.length ?? 0) > 0;
  if (apres) return null;

  if (!averti) {
    // Une lecture ratée n'avertit pas : c'est un garde-fou, pas un contrôle.
    if (warmup.isPending) return null;
    const manque = manqueSetup(warmup.data);
    if (manque) return <AvertissementPremierPost manque={manque} onVu={() => setAverti(true)} />;
  }
  if (faite) return null;

  return (
    <ChecklistPremierPostDialog
      onTermine={() => {
        marquerChecklistFaite(uid);
        setFaite(true);
      }}
    />
  );
}

/** 04/12 (Max) : « Before starting » : ce qui manque encore, puis « Got it, continue ». Ni minuteur ni blocage. */
export function AvertissementPremierPost({ manque, onVu }: { manque: ManqueSetup; onVu: () => void }) {
  const { t } = useTranslation();
  return (
    <Dialog open onOpenChange={(o) => !o && onVu()}>
      <DialogPopup className="max-w-lg" data-testid="avant-premier-post">
        <DialogPanel className="space-y-4 p-6">
          <div className="flex items-start gap-3">
            <ShieldAlert className="size-7 shrink-0 text-warning" />
            <DialogTitle className="font-extrabold text-xl leading-tight">{t("posts.avantPremierPost.titre")}</DialogTitle>
          </div>
          <p className="font-semibold text-base leading-relaxed">{texteAvantPremierPost(manque, t)}</p>
          <Button size="lg" className="w-full" onClick={onVu}>
            {t("posts.avantPremierPost.bouton")}
          </Button>
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}

/**
 * Le pop-up lui-même. `simulation` (page Tests) : bandeau « aperçu », la croix
 * revient, et rien n'est retenu. 30/11 (Max) : la niche n'est plus nommée dans
 * la question des commentaires (elle peut changer au dernier moment).
 */
export function ChecklistPremierPostDialog({
  simulation = false,
  onTermine,
}: {
  simulation?: boolean;
  onTermine: () => void;
}) {
  const [reponses, setReponses] = React.useState<Reponses>({});
  const [stop, setStop] = React.useState(false);
  const questions = QUESTIONS_PREMIER_POST;
  const aFaire = manquants(reponses, questions);

  const repondre = (cle: keyof Reponses, r: Reponse) => setReponses((avant) => ({ ...avant, [cle]: r }));
  const continuer = () => {
    if (aFaire.length > 0) setStop(true);
    else onTermine();
  };
  const recommencer = () => {
    setReponses(sansLesNon(reponses));
    setStop(false);
  };

  return (
    <Dialog open disablePointerDismissal={!simulation}>
      <DialogPopup
        showCloseButton={simulation}
        closeProps={simulation ? { onClick: onTermine } : undefined}
        className="max-w-lg"
        onKeyDown={simulation ? undefined : (e) => {
          if (e.key === "Escape") e.preventDefault();
        }}
      >
        <DialogPanel className="space-y-5 p-6">
          {simulation && (
            <span className="inline-block rounded-md bg-warning/20 px-2 py-0.5 font-medium text-warning-foreground text-xs">
              {T.apercu}
            </span>
          )}

          {stop ? (
            <div className="space-y-5 rounded-xl border-2 border-destructive bg-destructive/10 p-5 text-destructive">
              <div className="flex items-start gap-3">
                <Ban className="size-8 shrink-0" />
                <DialogTitle className="font-extrabold text-2xl leading-tight">{T.stopTitre}</DialogTitle>
              </div>
              <ul className="list-disc space-y-2 pl-6 font-bold text-lg">
                {aFaire.map((q) => (
                  <li key={q.cle}>{q.action}</li>
                ))}
              </ul>
              <p className="font-extrabold text-lg uppercase">{T.stopRisque}</p>
              <Button size="lg" variant="destructive" className="w-full" onClick={recommencer}>
                {T.stopRetour}
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <ShieldAlert className="size-8 shrink-0 text-destructive" />
                <div className="space-y-1">
                  <DialogTitle className="font-extrabold text-2xl leading-tight">{T.titre}</DialogTitle>
                  <p className="font-semibold text-muted-foreground">{T.intro}</p>
                </div>
              </div>
              <ol className="space-y-3">
                {questions.map((q, i) => (
                  <li key={q.cle} className="space-y-2 rounded-lg border p-3">
                    <p className="font-bold">
                      {i + 1}. {q.question}
                    </p>
                    <div className="flex gap-2" role="radiogroup" aria-label={q.question}>
                      {(["oui", "non"] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          role="radio"
                          aria-checked={reponses[q.cle] === r}
                          onClick={() => repondre(q.cle, r)}
                          className={cn(
                            "flex-1 rounded-md border-2 px-3 py-2 font-bold",
                            reponses[q.cle] === r
                              ? r === "oui"
                                ? "border-success bg-success/15 text-success"
                                : "border-destructive bg-destructive/15 text-destructive"
                              : "border-border",
                          )}
                        >
                          {r === "oui" ? T.oui : T.non}
                        </button>
                      ))}
                    </div>
                  </li>
                ))}
              </ol>
              <Button size="lg" className="w-full" disabled={!toutRepondu(reponses)} onClick={continuer}>
                {T.continuer}
              </Button>
            </>
          )}
        </DialogPanel>
      </DialogPopup>
    </Dialog>
  );
}
