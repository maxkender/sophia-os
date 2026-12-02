import * as React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, ChevronUp, Link2, Loader2, PlayCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LOOM_EMBED } from "@/features/onboarding/contenu";

import { lireMediasGuide, lireTextesGuide, noterGuide, validerLienServeur, type VerdictLien } from "./api";
import { avecHandle, mediaPour, TEXTES_GUIDE, validerLienTiktok, type ModeGuide, type TextesGuide } from "./logique";

export interface DonneesGuide {
  compteId: string;
  handle: string;
}

/**
 * 1/12 (Max) : le guide du premier post, version courte : au moment de poster, le Loom « How to Post TikTok Slide
 * Shows » (ou la vidéo envoyée pour la langue), puis le rappel de copier le lien du post une fois publié, avec la
 * vérification du lien. (La frise de 7 étapes a été retirée à sa demande.)
 * EN TEST : monté seulement par la page de test ; `test` vrai : le suivi est celui de l'admin, à part.
 */
export function GuidePremierPost({
  donnees,
  langue,
  mode,
  test,
}: {
  donnees: DonneesGuide;
  langue: string;
  mode: Exclude<ModeGuide, "aucun">;
  test: boolean;
}) {
  const textes = useQuery({ queryKey: ["guide-pp-textes", langue], queryFn: () => lireTextesGuide(langue), staleTime: Infinity });
  const medias = useQuery({ queryKey: ["guide-pp-medias"], queryFn: lireMediasGuide, staleTime: 60_000 });
  const T: TextesGuide = textes.data ?? { ...TEXTES_GUIDE };
  const [ouvert, setOuvert] = React.useState(mode === "complet");

  // L'ouverture du guide, une fois par affichage.
  React.useEffect(() => {
    void noterGuide(test);
  }, [test]);

  const video = mediaPour(medias.data ?? [], langue, 0);

  return (
    <div className="space-y-3">
      {ouvert ? (
        <section className="space-y-3 rounded-xl border bg-card p-3 sm:p-4" data-testid="guide-pp">
          <header className="space-y-1">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-base font-semibold leading-tight">{T.titre}</h2>
              <button type="button" className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground" onClick={() => setOuvert(false)}>
                {T.replier}
                <ChevronUp className="size-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">{T.intro}</p>
          </header>
          <figure className="overflow-hidden rounded-lg border bg-black">
            {video?.video_url ? (
              <video controls playsInline preload="metadata" className="max-h-[75vh] w-full object-contain" src={video.video_url}>
                {video.sous_titres_url ? <track kind="subtitles" src={video.sous_titres_url} srcLang={langue} default /> : null}
              </video>
            ) : (
              // Tant qu'aucune vidéo n'est envoyée : le Loom de l'accueil des posteurs.
              <iframe
                src={LOOM_EMBED}
                title={T.video_complete}
                className="aspect-video w-full border-0"
                allow="fullscreen; picture-in-picture"
                allowFullScreen
                data-testid="guide-pp-loom"
              />
            )}
          </figure>
        </section>
      ) : (
        <button
          type="button"
          className="flex w-full items-center justify-between gap-2 rounded-xl border bg-card p-3 text-left"
          onClick={() => setOuvert(true)}
          data-testid="guide-pp-compact"
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            <PlayCircle className="size-4 text-primary" />
            {T.compact}
          </span>
          <span className="flex items-center gap-1 text-xs text-primary">
            {T.rouvrir}
            <ChevronDown className="size-4" />
          </span>
        </button>
      )}

      <RappelLien donnees={donnees} T={T} langue={langue} test={test} />
    </div>
  );
}

/** Une fois le post publié : copier SON lien et le coller ici. Vérifié à l'écran, puis au serveur. */
function RappelLien({ donnees, T, langue, test }: { donnees: DonneesGuide; T: TextesGuide; langue: string; test: boolean }) {
  const [saisi, setSaisi] = React.useState("");
  const [verdict, setVerdict] = React.useState<VerdictLien | null>(null);
  const verifier = useMutation({
    mutationFn: async (): Promise<VerdictLien> => {
      const local = validerLienTiktok(saisi, donnees.handle);
      if (!local.ok && local.raison !== "court") {
        const message = avecHandle(T[`refus_${local.raison}` as keyof TextesGuide] ?? T.refus_format, donnees.handle);
        // Le refus est aussi compté côté serveur (taux de liens refusés).
        void validerLienServeur({ compteId: donnees.compteId, url: saisi, test, langue }).catch(() => undefined);
        return { ok: false, raison: local.raison, message };
      }
      return validerLienServeur({ compteId: donnees.compteId, url: saisi, test, langue });
    },
    onSuccess: setVerdict,
    onError: (e) => setVerdict({ ok: false, raison: "erreur", message: (e as Error).message }),
  });
  return (
    <section className="space-y-2 rounded-xl border-2 border-destructive/50 bg-destructive/5 p-3" data-testid="guide-pp-rappel-lien">
      <p className="flex items-start gap-2 text-sm font-bold text-destructive">
        <Link2 className="mt-0.5 size-4 shrink-0" />
        {T.rappel_lien}
      </p>
      <Input
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder={avecHandle(T.lien_placeholder, donnees.handle)}
        value={saisi}
        onChange={(e) => {
          setSaisi(e.target.value);
          setVerdict(null);
        }}
        aria-label={T.lien_titre}
      />
      <Button size="sm" onClick={() => verifier.mutate()} disabled={verifier.isPending}>
        {verifier.isPending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
        {T.lien_bouton}
      </Button>
      {verdict?.ok ? (
        <p className="rounded-md bg-success/10 p-2 text-sm text-success" data-testid="guide-pp-lien-ok">
          {T.lien_ok}
          {test ? <span className="block break-all text-xs opacity-80">{verdict.url}</span> : null}
        </p>
      ) : verdict ? (
        <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive" data-testid="guide-pp-lien-refus">
          {verdict.message}
        </p>
      ) : null}
    </section>
  );
}
