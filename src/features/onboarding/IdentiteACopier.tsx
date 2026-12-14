/**
 * 10/12 (Max, cohorte du 14/12) : « dashboard empty », « can't find the pictures and the bio ». La photo, le nom, le @
 * et la bio du compte TikTok à créer, en haut de l'étape : la photo se télécharge en un clic, le nom, le @ et la bio
 * se copient en un clic (« Copied » ✓ pendant 2 s). Le bouton « Start warmup » vient juste en dessous (l'écran qui
 * l'utilise le place).
 */
import { Check, Copy, Download } from "lucide-react";
import * as React from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";

import { copierTexte, type Identite, telechargerPhoto } from "./identiteTiktok";

function BoutonCopier({ texte, libelle }: { texte: string; libelle: string }) {
  const { t } = useTranslation();
  const [copie, setCopie] = React.useState(false);
  React.useEffect(() => {
    if (!copie) return;
    const id = window.setTimeout(() => setCopie(false), 2000);
    return () => window.clearTimeout(id);
  }, [copie]);
  return (
    <Button
      type="button"
      size="sm"
      variant={copie ? "secondary" : "outline"}
      className="shrink-0"
      aria-label={`${t("identite.copier")} · ${libelle}`}
      onClick={() => {
        void copierTexte(texte).then(() => setCopie(true));
      }}
    >
      {copie ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
      {copie ? t("identite.copie") : t("identite.copier")}
    </Button>
  );
}

function Ligne({
  libelle,
  valeur,
  copie,
  aide,
  testId,
  grand = false,
}: {
  libelle: string;
  valeur: string;
  copie: string;
  aide?: string | null;
  testId: string;
  grand?: boolean;
}) {
  return (
    <div className="space-y-1" data-testid={testId}>
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{libelle}</p>
      <div className="flex items-start justify-between gap-3">
        <p className={grand ? "min-w-0 break-all text-xl font-bold" : "min-w-0 whitespace-pre-wrap break-words text-base font-medium"}>
          {valeur}
        </p>
        <BoutonCopier texte={copie} libelle={libelle} />
      </div>
      {aide && <p className="text-xs text-muted-foreground">{aide}</p>}
    </div>
  );
}

export function IdentiteACopier({
  compte,
  avecPseudo = true,
  aidePseudo,
}: {
  compte: Identite;
  /** Le @ à créer (non : l'écran le montre déjà ailleurs). */
  avecPseudo?: boolean;
  /** Une ligne sous le @ (« Same letters, same dots… »). */
  aidePseudo?: string | null;
}) {
  const { t } = useTranslation();
  const handle = (compte.handle_tiktok ?? "").replace(/^@/, "").trim();
  const nom = compte.persona_nom?.trim() ?? "";
  const bio = compte.persona_bio?.trim() ?? "";
  const [enCours, setEnCours] = React.useState(false);

  return (
    <div className="space-y-4 rounded-lg border bg-muted/30 p-4" data-testid="identite-a-copier">
      {compte.avatar_url && (
        <div className="flex flex-wrap items-center gap-4" data-testid="identite-photo">
          <img src={compte.avatar_url} alt="" className="size-24 shrink-0 rounded-full border object-cover" />
          <Button
            type="button"
            variant="outline"
            loading={enCours}
            onClick={() => {
              setEnCours(true);
              void telechargerPhoto(compte.avatar_url!, handle || "photo").finally(() => setEnCours(false));
            }}
          >
            <Download className="size-4" />
            {t("identite.avatar")}
          </Button>
        </div>
      )}
      {nom && <Ligne libelle={t("identite.nom")} valeur={nom} copie={nom} testId="identite-nom" />}
      {avecPseudo && handle && (
        <Ligne libelle={t("identite.pseudo")} valeur={`@${handle}`} copie={handle} aide={aidePseudo} testId="identite-pseudo" grand />
      )}
      {bio && <Ligne libelle={t("identite.bio")} valeur={bio} copie={bio} testId="identite-bio" />}
    </div>
  );
}
