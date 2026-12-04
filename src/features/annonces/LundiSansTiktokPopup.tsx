import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { Dialog, DialogFooter, DialogHeader, DialogPanel, DialogPopup, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/features/auth/AuthContext";
import { aujourdhuiParis } from "@/features/moteur/cohortes";
import { lireMaPremiereSemaine, lireMonWarmup } from "@/features/onboarding/cinqEtapesApi";

import { dateAnglaise, marquerDebutPopupVu } from "./debut";
import { doitReporterLundi, type ReportLundi, reporterLundiSansTiktok } from "./lundiSansTiktok";

/**
 * 04/12 (Max) : connecté le lundi de sa cohorte sans compte TikTok installé :
 * « Create your TikTok account; you'll start next Monday », et le report au
 * lundi suivant (chemin Postpone, fait par la base). Une fois par session.
 */
export function LundiSansTiktokPopup({ maintenant }: { maintenant?: Date }) {
  const { roleReel } = useAuth();
  if (roleReel !== "poster") return null;
  return <LundiSansTiktok maintenant={maintenant} />;
}

function LundiSansTiktok({ maintenant }: { maintenant?: Date }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const profil = useQuery({ queryKey: ["ma-premiere-semaine"], queryFn: lireMaPremiereSemaine });
  const warmup = useQuery({ queryKey: ["mon-warmup"], queryFn: lireMonWarmup });
  const [report, setReport] = React.useState<ReportLundi | null>(null);
  const appele = React.useRef(false);

  const pret = profil.isSuccess && warmup.isSuccess;
  const aReporter =
    pret &&
    doitReporterLundi(
      {
        cohorteLundi: profil.data.cohorteLundi,
        canalPaie: profil.data.canalPaie ?? null,
        aPublie: Boolean(profil.data.premierPostLienAt),
        pays: warmup.data?.pays ?? null,
        warmupStartedAt: warmup.data?.warmup_started_at ?? null,
      },
      maintenant ?? new Date(),
    );

  React.useEffect(() => {
    if (!aReporter || appele.current) return;
    appele.current = true;
    reporterLundiSansTiktok()
      .then((r) => {
        if (!r.reporte) return;
        // Le pop-up « Your start has moved » dirait la même chose aujourd'hui : un seul pop-up.
        marquerDebutPopupVu("reporter", aujourdhuiParis(maintenant ?? new Date()));
        setReport(r);
      })
      .catch(() => undefined);
  }, [aReporter, maintenant]);

  if (!report?.reporte) return null;
  const date = report.nouveau_lundi ? dateAnglaise(report.nouveau_lundi) : "";
  const fermer = () => {
    setReport(null);
    for (const k of ["ma-premiere-semaine", "mon-warmup", "mon-debut", "mes-posts", "accueil-cohorte"]) void qc.invalidateQueries({ queryKey: [k] });
  };
  return (
    <Dialog open onOpenChange={(o) => !o && fermer()}>
      <DialogPopup data-testid="lundi-sans-tiktok">
        <DialogHeader>
          <DialogTitle>{t("posts.lundiSansTiktok.titre")}</DialogTitle>
        </DialogHeader>
        <DialogPanel>
          <p className="text-sm leading-relaxed">
            {t(report.compte_existe ? "posts.lundiSansTiktok.finir" : "posts.lundiSansTiktok.creer", { date })}
          </p>
        </DialogPanel>
        <DialogFooter>
          <Button onClick={fermer}>{t("posts.lundiSansTiktok.bouton")}</Button>
        </DialogFooter>
      </DialogPopup>
    </Dialog>
  );
}
