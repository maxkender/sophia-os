import * as React from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, ChevronUp, Copy, Download, ExternalLink, Film, Loader2, Music } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { recupererFichier, telechargerChacun } from "@/features/moteur/telechargement";
import { LOOM_EMBED } from "@/features/onboarding/contenu";
import { cn } from "@/lib/utils";

import { lireMediasGuide, lireTextesGuide, noterGuide, validerLienServeur, type VerdictLien } from "./api";
import {
  avecHandle,
  ETAPES_GUIDE,
  mediaPour,
  TEXTES_GUIDE,
  validerLienTiktok,
  type EtapeGuide,
  type MediaGuide,
  type ModeGuide,
  type TextesGuide,
} from "./logique";

export interface DonneesGuide {
  compteId: string;
  handle: string;
  hashtags: string | null;
  musiqueUrl: string | null;
  musiqueTitre: string | null;
  slides: { position: number; url: string | null; texte: string | null }[];
}

/**
 * 1/12 (Max) : le « mode guidé premier post » : une frise de 7 étapes (titre, une phrase dans la langue du posteur,
 * un clip muet en boucle, une case « fait »), la vidéo complète épinglée en haut, et le lien vérifié à l'étape 7.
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
  const [faites, setFaites] = React.useState<ReadonlySet<EtapeGuide>>(() => new Set());

  // L'ouverture du guide, une fois par affichage.
  React.useEffect(() => {
    void noterGuide(test);
  }, [test]);

  const basculer = (e: EtapeGuide) => {
    setFaites((avant) => {
      const apres = new Set(avant);
      if (apres.has(e)) apres.delete(e);
      else apres.add(e);
      void noterGuide(test, [...apres]);
      return apres;
    });
  };

  const video = mediaPour(medias.data ?? [], langue, 0);
  const total = ETAPES_GUIDE.length;

  if (!ouvert) {
    return (
      <div className="rounded-xl border bg-card p-3" data-testid="guide-pp-compact">
        <button type="button" className="flex w-full items-center justify-between gap-2 text-left" onClick={() => setOuvert(true)}>
          <span className="text-sm font-semibold">{T.compact}</span>
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            {faites.size}/{total}
            <ChevronDown className="size-4" />
          </span>
        </button>
        <ol className="mt-2 grid grid-cols-7 gap-1" aria-hidden>
          {ETAPES_GUIDE.map((e) => (
            <li key={e} className={cn("h-1.5 rounded-full", faites.has(e) ? "bg-primary" : "bg-muted")} />
          ))}
        </ol>
        <button type="button" className="mt-2 text-xs text-primary underline" onClick={() => setOuvert(true)}>
          {T.rouvrir}
        </button>
      </div>
    );
  }

  return (
    <section className="space-y-4 rounded-xl border bg-card p-3 sm:p-4" data-testid="guide-pp">
      <header className="space-y-1">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-base font-semibold leading-tight">{T.titre}</h2>
          <button type="button" className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground" onClick={() => setOuvert(false)}>
            {T.replier}
            <ChevronUp className="size-4" />
          </button>
        </div>
        <p className="text-sm text-muted-foreground">{T.intro}</p>
        <div className="flex items-center gap-2 pt-1" aria-label={`${faites.size}/${total}`}>
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(faites.size / total) * 100}%` }} />
          </div>
          <span className="text-xs tabular-nums text-muted-foreground">
            {faites.size}/{total}
          </span>
        </div>
      </header>

      {/* La vidéo complète (≈ 1 min), épinglée en haut. */}
      <figure className="overflow-hidden rounded-lg border bg-muted/40" data-testid="guide-pp-video">
        {video?.video_url ? (
          <video controls playsInline preload="metadata" className="aspect-[9/16] max-h-[70vh] w-full bg-black object-contain" src={video.video_url}>
            {video.sous_titres_url ? <track kind="subtitles" src={video.sous_titres_url} srcLang={langue} default /> : null}
          </video>
        ) : (
          // Tant qu'aucune vidéo n'est envoyée : le Loom « How to Post TikTok Slide Shows » de l'accueil des posteurs.
          <iframe
            src={LOOM_EMBED}
            title={T.video_complete}
            className="aspect-video w-full border-0"
            allow="fullscreen; picture-in-picture"
            allowFullScreen
            data-testid="guide-pp-loom"
          />
        )}
        <figcaption className="px-3 py-2 text-xs font-medium">{T.video_complete}</figcaption>
      </figure>

      <ol className="relative space-y-4 border-l-2 border-muted pl-5">
        {ETAPES_GUIDE.map((e) => (
          <Etape
            key={e}
            numero={e}
            titre={T[`etape${e}_titre` as keyof TextesGuide]}
            texte={avecHandle(T[`etape${e}_texte` as keyof TextesGuide], donnees.handle)}
            clip={mediaPour(medias.data ?? [], langue, e)}
            fait={faites.has(e)}
            libelleFait={T.fait}
            onFait={() => basculer(e)}
          >
            <ContenuEtape etape={e} donnees={donnees} T={T} langue={langue} test={test} onLienAccepte={() => !faites.has(7) && basculer(7)} />
          </Etape>
        ))}
      </ol>
    </section>
  );
}

function EmplacementVideo({ libelle, grand = false }: { libelle: string; grand?: boolean }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-1 text-muted-foreground", grand ? "aspect-video" : "aspect-[9/16] w-28")}>
      <Film className="size-5" />
      <span className="px-2 text-center text-[10px]">{libelle}</span>
    </div>
  );
}

function Etape({
  numero,
  titre,
  texte,
  clip,
  fait,
  libelleFait,
  onFait,
  children,
}: {
  numero: EtapeGuide;
  titre: string;
  texte: string;
  clip: MediaGuide | null;
  fait: boolean;
  libelleFait: string;
  onFait: () => void;
  children?: React.ReactNode;
}) {
  return (
    <li className="relative" data-testid={`guide-pp-etape-${numero}`}>
      <span
        className={cn(
          "absolute -left-[31px] top-0 flex size-6 items-center justify-center rounded-full border-2 bg-background text-xs font-semibold",
          fait ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40",
        )}
        aria-hidden
      >
        {fait ? <Check className="size-3.5" /> : numero}
      </span>
      <div className={cn("space-y-2 rounded-lg border p-3", fait && "border-primary/40 bg-primary/5")}>
        <h3 className="text-sm font-semibold leading-tight">{titre}</h3>
        <div className="flex gap-3">
          {clip?.video_url ? (
            <video
              className="aspect-[9/16] w-28 shrink-0 rounded-md bg-black object-cover"
              src={clip.video_url}
              muted
              loop
              autoPlay
              playsInline
              preload="metadata"
              aria-label={titre}
            />
          ) : (
            <div className="shrink-0 rounded-md border border-dashed">
              <EmplacementVideo libelle="clip" />
            </div>
          )}
          <p className="text-sm text-muted-foreground">{texte}</p>
        </div>
        {children}
        <label className="flex cursor-pointer items-center gap-2 pt-1 text-sm font-medium">
          <input type="checkbox" className="size-5 accent-[var(--color-primary)]" checked={fait} onChange={onFait} />
          {libelleFait}
        </label>
      </div>
    </li>
  );
}

function ContenuEtape({
  etape,
  donnees,
  T,
  langue,
  test,
  onLienAccepte,
}: {
  etape: EtapeGuide;
  donnees: DonneesGuide;
  T: TextesGuide;
  langue: string;
  test: boolean;
  onLienAccepte: () => void;
}) {
  if (etape === 1) return <EtapeImages donnees={donnees} libelle={T.etape1_bouton} />;
  if (etape === 3 || etape === 4) {
    return (
      <ol className="flex gap-2 overflow-x-auto pb-1">
        {donnees.slides.map((s) => (
          <li key={s.position} className="w-20 shrink-0 space-y-1">
            <div className="relative aspect-[9/16] overflow-hidden rounded-md bg-muted">
              {s.url ? <img src={s.url} alt="" className="size-full object-cover" loading="lazy" /> : null}
              <span className="absolute left-1 top-1 rounded bg-black/70 px-1 text-[10px] font-semibold text-white">{s.position}</span>
            </div>
            {etape === 4 && s.texte ? <p className="line-clamp-4 text-[10px] leading-tight">{s.texte}</p> : null}
          </li>
        ))}
      </ol>
    );
  }
  if (etape === 5 && donnees.musiqueUrl) {
    return (
      <Button asChild variant="outline" size="sm">
        <a href={donnees.musiqueUrl} target="_blank" rel="noreferrer">
          <Music className="size-4" />
          {T.etape5_bouton}
          {donnees.musiqueTitre ? ` · ${donnees.musiqueTitre}` : ""}
          <ExternalLink className="size-3.5" />
        </a>
      </Button>
    );
  }
  if (etape === 6 && donnees.hashtags) return <EtapeLegende texte={donnees.hashtags} T={T} />;
  if (etape === 7) return <EtapeLien donnees={donnees} T={T} langue={langue} test={test} onAccepte={onLienAccepte} />;
  return null;
}

function EtapeImages({ donnees, libelle }: { donnees: DonneesGuide; libelle: string }) {
  const telecharger = useMutation({
    mutationFn: async () => {
      const fichiers: File[] = [];
      for (const s of donnees.slides) {
        if (s.url) fichiers.push(await recupererFichier(s.url, `${String(s.position).padStart(2, "0")}.jpg`));
      }
      await telechargerChacun(fichiers);
    },
  });
  return (
    <div className="space-y-2">
      <Button size="sm" onClick={() => telecharger.mutate()} disabled={telecharger.isPending || donnees.slides.length === 0}>
        {telecharger.isPending ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}
        {libelle} ({donnees.slides.length})
      </Button>
      {telecharger.isError ? <p className="text-xs text-destructive">{(telecharger.error as Error).message}</p> : null}
    </div>
  );
}

function EtapeLegende({ texte, T }: { texte: string; T: TextesGuide }) {
  const [copie, setCopie] = React.useState(false);
  return (
    <div className="space-y-2">
      <p className="whitespace-pre-wrap rounded-md bg-muted/50 p-2 text-xs">{texte}</p>
      <Button
        size="sm"
        variant="outline"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(texte);
            setCopie(true);
            window.setTimeout(() => setCopie(false), 2000);
          } catch {
            /* le texte reste sélectionnable */
          }
        }}
      >
        {copie ? <Check className="size-4" /> : <Copy className="size-4" />}
        {copie ? T.etape6_copie : T.etape6_bouton}
      </Button>
    </div>
  );
}

function EtapeLien({
  donnees,
  T,
  langue,
  test,
  onAccepte,
}: {
  donnees: DonneesGuide;
  T: TextesGuide;
  langue: string;
  test: boolean;
  onAccepte: () => void;
}) {
  const [saisi, setSaisi] = React.useState("");
  const [verdict, setVerdict] = React.useState<VerdictLien | null>(null);
  const verifier = useMutation({
    mutationFn: async (): Promise<VerdictLien> => {
      // D'abord à l'écran (réponse immédiate), puis toujours au serveur (la même règle, et le suivi des refus).
      const local = validerLienTiktok(saisi, donnees.handle);
      if (!local.ok && local.raison !== "court") {
        const message = avecHandle(T[`refus_${local.raison}` as keyof TextesGuide] ?? T.refus_format, donnees.handle);
        // Le refus est aussi compté côté serveur (taux de liens refusés).
        void validerLienServeur({ compteId: donnees.compteId, url: saisi, test, langue }).catch(() => undefined);
        return { ok: false, raison: local.raison, message };
      }
      return validerLienServeur({ compteId: donnees.compteId, url: saisi, test, langue });
    },
    onSuccess: (v) => {
      setVerdict(v);
      if (v.ok) onAccepte();
    },
    onError: (e) => setVerdict({ ok: false, raison: "erreur", message: (e as Error).message }),
  });
  return (
    <div className="space-y-2">
      <Input
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        placeholder={avecHandle(T.etape7_placeholder, donnees.handle)}
        value={saisi}
        onChange={(e) => {
          setSaisi(e.target.value);
          setVerdict(null);
        }}
        aria-label={T.etape7_titre}
      />
      <Button size="sm" onClick={() => verifier.mutate()} disabled={verifier.isPending}>
        {verifier.isPending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
        {T.etape7_bouton}
      </Button>
      {verdict?.ok ? (
        <p className="rounded-md bg-success/10 p-2 text-sm text-success" data-testid="guide-pp-lien-ok">
          {T.etape7_ok}
          {test ? <span className="block break-all text-xs opacity-80">{verdict.url}</span> : null}
        </p>
      ) : verdict ? (
        <p className="rounded-md bg-destructive/10 p-2 text-sm text-destructive" data-testid="guide-pp-lien-refus">
          {verdict.message}
        </p>
      ) : null}
    </div>
  );
}
