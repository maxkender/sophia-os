import * as React from "react";
import { useQuery } from "@tanstack/react-query";

import {
  apercuHmCkd,
  apercuNudgeCkd,
  type PropositionCkd,
  type PersonnalisationNudge,
  type TexteNudge,
} from "@/features/ckd/api";

import { CLE } from "./constantes";

/**
 * Ce qu'un Nudge enverra, pré-rempli et modifiable pour ce posteur : le pop-up
 * (Réglages, 0338), la consigne au HM (fonction `ckd`) et son suivi dans
 * #managers-hq, désactivable (0339). Rien de modifié : tout part par défaut.
 */
export function usePersonnalisationNudge(p: PropositionCkd, actif: boolean) {
  const [popup, setPopup] = React.useState<TexteNudge | null>(null);
  const [hm, setHm] = React.useState<string | null>(null);
  // Prompt 15, point 3 : plus rien dans #managers-hq, le suivi HM est désactivé par défaut.
  const [suiviHm, setSuiviHm] = React.useState(false);
  const apercuPopup = useQuery({
    queryKey: [...CLE, "apercu-nudge", p.id],
    queryFn: () => apercuNudgeCkd(p.id),
    enabled: actif && !p.decision,
    staleTime: Infinity,
  });
  const apercuHm = useQuery({
    queryKey: [...CLE, "apercu-hm", p.id],
    queryFn: () => apercuHmCkd(p.id),
    enabled: actif && !p.decision && suiviHm,
    staleTime: Infinity,
  });
  const popupAffiche = popup ?? apercuPopup.data ?? null;
  const hmAffiche = hm ?? apercuHm.data ?? null;
  const popupModifie =
    popup !== null && (!apercuPopup.data || popup.titre !== apercuPopup.data.titre || popup.corps !== apercuPopup.data.corps);
  const hmModifie = hm !== null && hm !== apercuHm.data;
  const popupVide = actif && popupAffiche !== null && (!popupAffiche.titre.trim() || !popupAffiche.corps.trim());
  const hmVide = actif && suiviHm && hmAffiche !== null && !hmAffiche.trim();
  return {
    apercuPopup,
    popupAffiche,
    setPopup,
    popupModifie,
    popupVide,
    apercuHm,
    hmAffiche,
    setHm,
    hmModifie,
    hmVide,
    suiviHm,
    setSuiviHm,
    bloquant: popupVide || hmVide || apercuPopup.isLoading || (suiviHm && apercuHm.isLoading),
    /** Ce qui a changé ; `null` : rien, la décision part par défaut. */
    personnalisation: (): PersonnalisationNudge | null => {
      const pop = popupModifie && popup ? { titre: popup.titre.trim(), corps: popup.corps.trim() } : null;
      const consigne = suiviHm && hmModifie && hm ? hm.trim() : null;
      return pop || consigne || !suiviHm ? { popup: pop, hm: consigne, suiviHm } : null;
    },
    reinitialiser: () => {
      setPopup(null);
      setHm(null);
      setSuiviHm(false);
    },
  };
}

export type Personnalisation = ReturnType<typeof usePersonnalisationNudge>;
