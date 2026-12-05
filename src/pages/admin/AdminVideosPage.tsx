import * as React from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Check, Clapperboard, ExternalLink, Film, Plus, Search, Upload, X } from "lucide-react";

import { PageHeader } from "@/components/layout/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Replie } from "@/components/ui/replie";
import { Textarea } from "@/components/ui/textarea";
import { EtatRequete } from "@/features/bleo/ui";
import {
  chercherImagesBanque,
  choisirFond,
  CLE_VIDEOS,
  creerLabelVideo,
  enregistrerTexteVideo,
  fournirMp4,
  lancerMontage,
  lireEtatVideos,
  rejeterVideo,
  suivreFond,
  validerVideo,
} from "@/features/videos/api";
import { ImportVideoForm } from "@/features/videos/ImportVideoForm";
import {
  basculerImage,
  type ContenuVideo,
  dureeLisible,
  estMp4,
  etapeContenu,
  type FondVideo,
  fondsEnCours,
  type ImageBanque,
  selectionInitiale,
  trierContenus,
} from "@/features/videos/logique";
import { cn, messageErreur } from "@/lib/utils";

/** Un montage chez Fal prend d'ordinaire moins d'une minute : on regarde toutes les 4 s. */
const INTERVALLE_SUIVI_MS = 4000;

/**
 * Vidéos « fond + texte » (0951) : une vidéo TikTok importée dont on ne garde
 * que le texte, un fond monté depuis la banque d'ambiance (Fal) ou fourni, puis
 * la validation qui fait entrer le contenu dans BLEO, sur un label vidéo.
 */
export function AdminVideosPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const etat = useQuery({ queryKey: CLE_VIDEOS, queryFn: lireEtatVideos });
  const contenus = trierContenus(etat.data?.contenus ?? []);
  const labels = etat.data?.labels ?? [];
  const enCours = fondsEnCours(etat.data?.contenus ?? [], etat.data?.fondsLibres ?? []);
  const cleEnCours = enCours.map((f) => f.id).join(",");

  // Suivi des montages : un coup d'œil chez Fal par fond en cours, puis relecture.
  React.useEffect(() => {
    if (!cleEnCours) return;
    const ids = cleEnCours.split(",");
    const minuteur = window.setInterval(() => {
      void Promise.allSettled(ids.map((id) => suivreFond(id))).then(() =>
        queryClient.invalidateQueries({ queryKey: CLE_VIDEOS }),
      );
    }, INTERVALLE_SUIVI_MS);
    return () => window.clearInterval(minuteur);
  }, [cleEnCours, queryClient]);

  const brouillons = contenus.filter((c) => c.statut === "brouillon");
  const traites = contenus.filter((c) => c.statut !== "brouillon");

  return (
    <div className="space-y-5" data-testid="page-videos">
      <PageHeader
        title={
          <span className="flex items-center gap-2">
            <Film className="size-6 text-muted-foreground" aria-hidden />
            {t("videos.titre")}
          </span>
        }
        description={t("videos.description")}
      />

      <Alert variant="warning">
        <AlertTitle>{t("videos.avertissementTitre")}</AlertTitle>
        <AlertDescription>{t("videos.avertissement")}</AlertDescription>
      </Alert>

      <EtatRequete erreur={etat.error} chargement={etat.isLoading} />

      {etat.data && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("videos.importer")}</CardTitle>
              <CardDescription>{t("videos.importerAide")}</CardDescription>
            </CardHeader>
            <CardContent>
              <ImportVideoForm labels={labels} />
            </CardContent>
          </Card>
          <NouveauLabelVideo labels={labels} />
        </div>
      )}

      {etat.data && contenus.length === 0 && (
        <EmptyState icon={<Clapperboard />} title={t("videos.vide")} description={t("videos.videDetail")} />
      )}

      {brouillons.map((c) => (
        <CarteContenu key={c.id} contenu={c} labels={labels} />
      ))}

      {traites.length > 0 && (
        <Replie titre={t("videos.traites", { n: traites.length })}>
          <div className="space-y-3">
            {traites.map((c) => (
              <CarteContenu key={c.id} contenu={c} labels={labels} />
            ))}
          </div>
        </Replie>
      )}
    </div>
  );
}

function NouveauLabelVideo({ labels }: { labels: Array<{ id: string; nom: string }> }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [nom, setNom] = React.useState("");
  const [genre, setGenre] = React.useState<"homme" | "femme">("femme");
  const creer = useMutation({
    mutationFn: () => creerLabelVideo(nom.trim(), genre),
    onSuccess: () => {
      setNom("");
      void queryClient.invalidateQueries({ queryKey: CLE_VIDEOS });
      void queryClient.invalidateQueries({ queryKey: ["labels"] });
    },
  });
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">{t("videos.labels")}</CardTitle>
        <CardDescription>{t("videos.labelsAide")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {labels.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {labels.map((l) => (
              <Badge key={l.id} variant="outline">
                {l.nom}
              </Badge>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">{t("videos.labelsAucun")}</p>
        )}
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (nom.trim()) creer.mutate();
          }}
        >
          <div className="min-w-0 flex-1 basis-48 space-y-1">
            <Label htmlFor="label-video-nom" className="text-xs">
              {t("videos.labelNom")}
            </Label>
            <Input id="label-video-nom" value={nom} onChange={(e) => setNom(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="label-video-genre" className="text-xs">
              {t("videos.labelGenre")}
            </Label>
            <select
              id="label-video-genre"
              className="h-9 rounded-md border bg-background px-2 text-sm"
              value={genre}
              onChange={(e) => setGenre(e.target.value === "homme" ? "homme" : "femme")}
            >
              <option value="femme">{t("videos.genreFemme")}</option>
              <option value="homme">{t("videos.genreHomme")}</option>
            </select>
          </div>
          <Button type="submit" size="sm" disabled={!nom.trim() || creer.isPending}>
            <Plus aria-hidden />
            {t("videos.labelCreer")}
          </Button>
        </form>
        {creer.error && <p className="text-sm text-destructive">{messageErreur(creer.error)}</p>}
      </CardContent>
    </Card>
  );
}

const COULEUR_ETAPE = {
  texte: "warning",
  fond: "warning",
  pret: "info",
  valide: "success",
  rejete: "neutral",
} as const;

function CarteContenu({ contenu, labels }: { contenu: ContenuVideo; labels: Array<{ id: string; nom: string }> }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const relire = () => queryClient.invalidateQueries({ queryKey: CLE_VIDEOS });
  const etape = etapeContenu(contenu);
  const brouillon = contenu.statut === "brouillon";
  const labelId = contenu.label_ids[0] ?? "";
  const nomLabel = labels.find((l) => l.id === labelId)?.nom ?? "—";
  const source = contenu.video_source;

  const valider = useMutation({ mutationFn: () => validerVideo(contenu.id), onSettled: relire });
  const rejeter = useMutation({ mutationFn: () => rejeterVideo(contenu.id), onSettled: relire });
  const erreur = valider.error ?? rejeter.error;

  return (
    <Card data-testid="contenu-video">
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2 text-base">
          <span className="line-clamp-1">{contenu.titre}</span>
          <Badge variant={COULEUR_ETAPE[etape]}>{t(`videos.etape.${etape}`)}</Badge>
          <Badge variant="outline">{nomLabel}</Badge>
          <Badge variant="outline">{contenu.langue_source}</Badge>
        </CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-3">
          {contenu.vues_source != null && <span>{t("videos.vuesSource", { n: contenu.vues_source.toLocaleString() })}</span>}
          {contenu.source_url && (
            <a href={contenu.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">
              <ExternalLink className="size-3.5" aria-hidden />
              {t("videos.voirSource")}
            </a>
          )}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-4 md:grid-cols-[180px_1fr]">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground">{t("videos.source")}</p>
            {source?.url ? (
              <video src={source.url} controls muted playsInline className="w-full rounded-md border bg-black" />
            ) : (
              <p className="text-xs text-muted-foreground">—</p>
            )}
            {source?.extraction?.ambiance && <p className="text-[11px] text-muted-foreground">{source.extraction.ambiance}</p>}
          </div>
          <BlocTexte contenu={contenu} />
        </div>

        {brouillon && labelId && <BlocFond contenu={contenu} labelId={labelId} />}

        {contenu.fonds.length > 0 && <ListeFonds contenu={contenu} />}

        {brouillon && (
          <div className="flex flex-wrap items-center gap-2 border-t pt-4">
            <Button onClick={() => valider.mutate()} disabled={etape !== "pret" || valider.isPending}>
              <Check aria-hidden />
              {t("videos.valider")}
            </Button>
            <Button variant="ghost" onClick={() => rejeter.mutate()} disabled={rejeter.isPending}>
              <X aria-hidden />
              {t("videos.rejeter")}
            </Button>
            {etape !== "pret" && <span className="text-xs text-muted-foreground">{t(`videos.manque.${etape}`)}</span>}
            {erreur && <span className="text-sm text-destructive">{messageErreur(erreur)}</span>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function BlocTexte({ contenu }: { contenu: ContenuVideo }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [texte, setTexte] = React.useState(contenu.texte);
  React.useEffect(() => setTexte(contenu.texte), [contenu.texte]);
  const brouillon = contenu.statut === "brouillon";
  const enregistrer = useMutation({
    mutationFn: () => enregistrerTexteVideo(contenu.id, texte),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CLE_VIDEOS }),
  });
  const modifie = texte !== contenu.texte;
  const erreurLecture = contenu.video_source?.erreur_lecture;
  return (
    <div className="space-y-2">
      <Label htmlFor={`texte-${contenu.id}`} className="text-xs font-medium text-muted-foreground">
        {t("videos.texte")}
      </Label>
      {erreurLecture && <p className="text-xs text-warning-foreground">{t("videos.lectureRatee", { erreur: erreurLecture })}</p>}
      <Textarea
        id={`texte-${contenu.id}`}
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
        readOnly={!brouillon}
        rows={7}
        className="text-sm"
      />
      <p className="text-[11px] text-muted-foreground">{t("videos.texteAide")}</p>
      {brouillon && (
        <Button size="sm" variant="outline" onClick={() => enregistrer.mutate()} disabled={!modifie || enregistrer.isPending}>
          {t("videos.texteEnregistrer")}
        </Button>
      )}
      {enregistrer.error && <p className="text-sm text-destructive">{messageErreur(enregistrer.error)}</p>}
    </div>
  );
}

function BlocFond({ contenu, labelId }: { contenu: ContenuVideo; labelId: string }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const relire = () => queryClient.invalidateQueries({ queryKey: CLE_VIDEOS });
  const source = contenu.video_source;
  const [requete, setRequete] = React.useState(source?.requete ?? "");
  const [nbImages, setNbImages] = React.useState(source?.nb_plans ?? 12);
  const [dureePlan, setDureePlan] = React.useState(source?.duree_plan_ms ?? 1000);
  const [images, setImages] = React.useState<ImageBanque[] | null>(null);
  const [selection, setSelection] = React.useState<string[]>([]);
  const fichier = React.useRef<HTMLInputElement>(null);

  const chercher = useMutation({
    mutationFn: () => chercherImagesBanque(labelId, requete, Math.max(60, nbImages * 3)),
    onSuccess: (r) => {
      setImages(r);
      setSelection(selectionInitiale(r, nbImages));
    },
  });
  const monter = useMutation({
    mutationFn: () => lancerMontage({ labelId, contenuId: contenu.id, mediaIds: selection, dureePlanMs: dureePlan, requete }),
    onSettled: relire,
  });
  const fournir = useMutation({
    mutationFn: (f: File) => fournirMp4({ fichier: f, labelId, contenuId: contenu.id }),
    onSettled: relire,
  });
  const erreur = chercher.error ?? monter.error ?? fournir.error;

  return (
    <div className="space-y-3 rounded-md border border-dashed p-3">
      <p className="text-sm font-medium">{t("videos.fond")}</p>
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (requete.trim()) chercher.mutate();
        }}
      >
        <div className="min-w-0 flex-1 basis-64 space-y-1">
          <Label htmlFor={`requete-${contenu.id}`} className="text-xs">
            {t("videos.requete")}
          </Label>
          <Input id={`requete-${contenu.id}`} value={requete} onChange={(e) => setRequete(e.target.value)} />
        </div>
        <div className="w-24 space-y-1">
          <Label htmlFor={`nb-${contenu.id}`} className="text-xs">
            {t("videos.nbImages")}
          </Label>
          <Input
            id={`nb-${contenu.id}`}
            type="number"
            min={2}
            max={40}
            value={nbImages}
            onChange={(e) => setNbImages(Math.max(2, Math.min(40, Number(e.target.value) || 2)))}
          />
        </div>
        <div className="w-28 space-y-1">
          <Label htmlFor={`duree-${contenu.id}`} className="text-xs">
            {t("videos.dureePlan")}
          </Label>
          <Input
            id={`duree-${contenu.id}`}
            type="number"
            min={300}
            max={5000}
            step={100}
            value={dureePlan}
            onChange={(e) => setDureePlan(Math.max(300, Math.min(5000, Number(e.target.value) || 1000)))}
          />
        </div>
        <Button type="submit" size="sm" variant="outline" disabled={!requete.trim() || chercher.isPending}>
          <Search aria-hidden />
          {t("videos.chercher")}
        </Button>
        <input
          ref={fichier}
          type="file"
          accept="video/mp4"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f && estMp4(f)) fournir.mutate(f);
          }}
        />
        <Button type="button" size="sm" variant="outline" onClick={() => fichier.current?.click()} disabled={fournir.isPending}>
          <Upload aria-hidden />
          {fournir.isPending ? t("videos.fournirEnCours") : t("videos.fournir")}
        </Button>
      </form>

      {images && images.length === 0 && <p className="text-sm text-muted-foreground">{t("videos.aucuneImage")}</p>}

      {images && images.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">{t("videos.selectionAide", { n: selection.length, duree: dureeLisible(selection.length * dureePlan) })}</p>
          <p className="text-xs text-muted-foreground">
            {t("videos.origineImages", {
              label: images.filter((i) => i.du_label).length,
              banque: images.filter((i) => !i.du_label).length,
            })}
          </p>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-10">
            {images.map((img) => {
              const rang = selection.indexOf(img.media_id);
              return (
                <button
                  key={img.media_id}
                  type="button"
                  title={img.caption ?? ""}
                  onClick={() => setSelection((s) => basculerImage(s, img.media_id))}
                  className={cn(
                    "relative aspect-[9/16] overflow-hidden rounded border-2",
                    rang >= 0 ? "border-primary" : "border-transparent opacity-60",
                  )}
                >
                  <img src={img.url} alt="" loading="lazy" className="size-full object-cover" />
                  {rang >= 0 && (
                    <span className="absolute left-1 top-1 rounded bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                      {rang + 1}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <Button size="sm" onClick={() => monter.mutate()} disabled={selection.length < 2 || monter.isPending}>
            <Clapperboard aria-hidden />
            {t("videos.monter", { n: selection.length })}
          </Button>
        </div>
      )}
      {erreur && <p className="text-sm text-destructive">{messageErreur(erreur)}</p>}
    </div>
  );
}

function ListeFonds({ contenu }: { contenu: ContenuVideo }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const choisir = useMutation({
    mutationFn: (fondId: string) => choisirFond(contenu.id, fondId),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CLE_VIDEOS }),
  });
  const brouillon = contenu.statut === "brouillon";
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">{t("videos.fonds")}</p>
      <div className="flex flex-wrap gap-3">
        {contenu.fonds.map((f: FondVideo) => {
          const retenu = f.id === contenu.fond_video_id;
          return (
            <div key={f.id} className={cn("w-36 space-y-1 rounded-md border p-1.5", retenu && "border-primary ring-1 ring-primary")}>
              {f.statut === "pret" && f.url ? (
                <video src={f.url} controls muted playsInline loop className="aspect-[9/16] w-full rounded bg-black object-cover" />
              ) : (
                <div className="flex aspect-[9/16] w-full items-center justify-center rounded bg-muted p-2 text-center text-[11px] text-muted-foreground">
                  {f.statut === "en_cours" ? t("videos.montageEnCours") : (f.erreur ?? t("videos.echec"))}
                </div>
              )}
              <div className="flex items-center justify-between gap-1 text-[11px] text-muted-foreground">
                <span>{t(`videos.origine.${f.origine}`)}</span>
                <span>{dureeLisible(f.duree_ms)}</span>
              </div>
              {brouillon && f.statut === "pret" && !retenu && (
                <Button size="sm" variant="outline" className="w-full" onClick={() => choisir.mutate(f.id)} disabled={choisir.isPending}>
                  {t("videos.choisir")}
                </Button>
              )}
              {retenu && <Badge variant="success">{t("videos.retenu")}</Badge>}
            </div>
          );
        })}
      </div>
      {choisir.error && <p className="text-sm text-destructive">{messageErreur(choisir.error)}</p>}
    </div>
  );
}
