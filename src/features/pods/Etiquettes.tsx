// Les petites marques d'un podz : son format, son état, son compte modèle, ses remakes.
import { useTranslation } from "react-i18next";
import { Film, Images, Type } from "lucide-react";

import { cn } from "@/lib/utils";

import type { EtatRemakes } from "./api";
import type { FormatPodz } from "./identite";
import { ETIQUETTE_REMAKES, type TonRemakes } from "./remakes";

const ICONE_FORMAT = { texte_banque: Type, images_finies: Images, video: Film } as const;

/** Le format d'un podz : ce qu'il livre (voir `pods/GLOSSAIRE.md`). */
export function EtiquetteFormat({ format, className }: { format: FormatPodz; className?: string }) {
  const { t } = useTranslation();
  const Icone = ICONE_FORMAT[format];
  return (
    <span
      title={t(`pods.format.${format}Aide`)}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium text-foreground/80",
        className,
      )}
    >
      <Icone className="size-3" aria-hidden />
      {t(`pods.format.${format}`)}
    </span>
  );
}

/** Actif, en pause, ou actif sans aucun compte pour poster. */
export function EtiquetteEtat({ actif, comptes }: { actif: boolean; comptes: number | null }) {
  const { t } = useTranslation();
  const cle = !actif ? "pause" : comptes === 0 ? "sansCompte" : "actif";
  const point = { pause: "bg-muted-foreground", sansCompte: "bg-warning", actif: "bg-success" }[cle];
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
      <span className={cn("size-1.5 rounded-full", point)} aria-hidden />
      {t(`pods.etat.${cle}`)}
    </span>
  );
}

/** Ce qui doit se voir (alerte, full tests) est encadré et teinté ; le reste reste discret. */
const TON_REMAKES: Record<TonRemakes, { cadre: string; point: string }> = {
  alerte: { cadre: "rounded-full border border-warning/40 bg-warning/10 px-2 py-0.5 font-medium text-warning-foreground", point: "bg-warning" },
  info: { cadre: "rounded-full border border-info/30 bg-info/8 px-2 py-0.5 font-medium text-info-foreground", point: "bg-info" },
  calme: { cadre: "text-muted-foreground", point: "bg-success" },
  muet: { cadre: "text-muted-foreground", point: "bg-muted-foreground/60" },
};

/** L'état des remakes d'un podz (0986) ; la phrase de l'OS en bulle. */
export function EtiquetteRemakes({ etat, message, className }: { etat: EtatRemakes; message?: string | null; className?: string }) {
  const { libelle, ton } = ETIQUETTE_REMAKES[etat];
  return (
    <span
      title={message ?? undefined}
      data-etat-remakes={etat}
      className={cn("inline-flex shrink-0 items-center gap-1.5 text-[11px]", TON_REMAKES[ton].cadre, className)}
    >
      <span className={cn("size-1.5 rounded-full", TON_REMAKES[ton].point)} aria-hidden />
      {libelle}
    </span>
  );
}

/** 1017 : le podz n'a plus assez de remakes à faire ni de gagnants à décliner ; la phrase de l'OS en bulle. */
export function EtiquetteAAgir({ raison, className }: { raison?: string | null; className?: string }) {
  return (
    <span
      title={raison || undefined}
      data-a-agir
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-destructive/40 bg-destructive/10 px-2 py-0.5 text-[11px] font-semibold text-destructive",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-destructive" aria-hidden />
      À agir
    </span>
  );
}

/** Un compte TikTok, en lien. */
export function LienCompte({ handle, className }: { handle: string; className?: string }) {
  return (
    <a
      href={`https://www.tiktok.com/@${handle}`}
      target="_blank"
      rel="noreferrer"
      className={cn("underline-offset-2 hover:underline", className)}
    >
      @{handle}
    </a>
  );
}
