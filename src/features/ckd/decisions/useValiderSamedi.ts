import { useMutation } from "@tanstack/react-query";

import { deciderCkd, recreerShadowban } from "@/features/ckd/api";
import { arreterRecrueSamedi } from "@/features/cohortes/api";
import { invoke } from "@/features/moteur/api";

import { marquerRituelFait } from "./rituelsFaits";
import {
  choisirSamedi,
  garderMalgreDemande,
  lireFicheSamedi,
  noterKillSansPaie,
  planSamedi,
} from "./semaineComptes";
import { noterPause } from "./statutCompte";
import { texteRaison } from "./samediChoix";
import type { EtatSamedi } from "./useSamedi";

/** Validate : enregistre les choix du samedi (ou les simule quand Full stop est sur Test). */
export function useValiderSamedi(s: EtatSamedi) {
  const {
    t, qc, lundi, modeArret, setSimulation, setChoix, setRaisons, raisons, setBilan, demandeCompte, choixDe, aDecider,
    sansPaie, libelleRaison, forcesSansCompte, choixForceDe, simuler,
  } = s;
  return useMutation({
    mutationFn: async () => {
      if (modeArret.data === "test") return await simuler();
      setSimulation(null);
      const erreurs: string[] = [];
      let decides = 0;
      const montants = new Map<string, number | null>();
      for (const c of sansPaie) {
        const f = await qc.fetchQuery({ queryKey: ["samedi-fiche", c.poster_id, lundi], queryFn: () => lireFicheSamedi(c.poster_id, lundi) });
        montants.set(c.compte_id, f.semaine?.montant ?? null);
      }
      if (sansPaie.length > 0) {
        const total = [...montants.values()].reduce<number>((s, m) => s + Number(m ?? 0), 0);
        if (!window.confirm(t("autoOnglets.decisions.liste.samedi.sansPaie.confirm", { n: sansPaie.length, total }))) {
          return { decides: 0, kills: 0, reports: 0, erreurs: [t("autoOnglets.decisions.liste.samedi.sansPaie.annule")], simulation: false };
        }
      }
      for (const c of aDecider) {
        const k = choixDe(c);
        const etapes = planSamedi(c, k);
        try {
          for (const et of etapes) {
            if (et.op === "decider") await deciderCkd(et.id, et.decision, null);
            else await deciderCkd(await choisirSamedi(c.compte_id, et.action), et.action, null);
          }
          if (k === "kill_np") await noterKillSansPaie(c.poster_id, lundi, texteRaison(raisons[c.compte_id], libelleRaison), montants.get(c.compte_id) ?? null);
          if (k === "recreate") await recreerShadowban(c.compte_id);
          if (k === "pause") await noterPause(c.poster_id, 7, t("autoOnglets.decisions.liste.samedi.pauseRaison"));
          if (etapes.length || ["recreate", "pause"].includes(k)) decides++;
        } catch (err) {
          erreurs.push(`@${c.handle ?? "?"} : ${(err as Error).message}`);
        }
      }
      const forcesKill = forcesSansCompte.filter((x) => choixForceDe(x.poster_id) === "kill");
      for (const f of forcesKill) {
        try {
          await arreterRecrueSamedi(f.poster_id);
        } catch (err) {
          erreurs.push(`${f.nom ?? "?"} : ${(err as Error).message}`);
        }
      }
      // Décisions finales : une demande d'arrêt pas suivie d'un Kill est classée « garder » (les relances reprennent).
      const gardes = new Set(aDecider.filter((c) => demandeCompte(c) && !["kill", "kill_np"].includes(choixDe(c))).map((c) => c.poster_id));
      for (const p of gardes) {
        try {
          await garderMalgreDemande(p);
        } catch (err) {
          erreurs.push((err as Error).message);
        }
      }
      if (decides > 0 || forcesKill.length > 0) await invoke("upwork", { action: "arrets" }).catch(() => undefined);
      // 0540 : le samedi est fait jusqu'au samedi suivant.
      // 19/11 : une erreur d'enregistrement du rituel est montrée (avant, elle passait en silence).
      await marquerRituelFait("samedi", lundi, { decides, kills: forcesKill.length, erreurs: erreurs.length })
        .catch((err: Error) => { erreurs.push(`Samedi non enregistré (rituels_faits) : ${err.message}`); });
      void qc.invalidateQueries({ queryKey: ["rituels-faits"] });
      return { decides, kills: forcesKill.length, reports: 0, erreurs, simulation: false };
    },
    onSuccess: (r) => {
      if (r.simulation) {
        setBilan(t("autoOnglets.decisions.liste.samedi.simulation.bilan"));
        return;
      }
      setChoix({});
      setRaisons({});
      void qc.invalidateQueries({ queryKey: ["samedi-brouillons"] });
      setBilan(t("autoOnglets.decisions.liste.samedi.bilan", r) + (r.erreurs.length ? ` · ${r.erreurs.join(" · ")}` : ""));
      for (const k of ["semaine-comptes", "semaine-extras", "ckd-fantomes", "comptes-fantomes", "demandes-arret", "ckd", "samedi-forces", "samedi-couverture"]) {
        void qc.invalidateQueries({ queryKey: [k] });
      }
    },
  });
}
