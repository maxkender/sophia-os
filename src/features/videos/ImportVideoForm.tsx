import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LANGUES_CIBLES, nomLangue } from "@/features/moteur/langues";
import { messageErreur } from "@/lib/utils";

import { CLE_VIDEOS, importerVideo } from "./api";

const SELECT =
  "h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

/**
 * Import ciblé d'une vidéo TikTok (0947) : page Sources (mode « Vidéo ») et
 * page Vidéos. On n'en garde que le texte ; le reste se fait sur /admin/videos.
 * L'import attend la réponse (Apify, puis Gemini) : compter jusqu'à une minute.
 */
export function ImportVideoForm({ labels }: { labels: Array<{ id: string; nom: string }> }) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [url, setUrl] = React.useState("");
  const [labelId, setLabelId] = React.useState("");
  const [langue, setLangue] = React.useState("");
  const importer = useMutation({
    mutationFn: () => importerVideo({ url: url.trim(), labelId, langue }),
    onSuccess: () => {
      setUrl("");
      void queryClient.invalidateQueries({ queryKey: CLE_VIDEOS });
    },
  });

  if (labels.length === 0) {
    return (
      <p className="text-sm text-warning-foreground">
        {t("videos.labelsAucun")}{" "}
        <Link to="/admin/videos" className="underline underline-offset-2">
          {t("videos.ouvrirPage")}
        </Link>
      </p>
    );
  }

  return (
    <div className="space-y-3">
      <form
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          importer.mutate();
        }}
      >
        <div className="space-y-1 sm:col-span-2 lg:col-span-4">
          <Label htmlFor="video-url" className="text-xs">
            {t("videos.lien")}
          </Label>
          <Input
            id="video-url"
            type="url"
            required
            placeholder="https://www.tiktok.com/@…/video/…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={importer.isPending}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="video-label" className="text-xs">
            {t("videos.label")}
          </Label>
          <select id="video-label" className={SELECT} value={labelId} required onChange={(e) => setLabelId(e.target.value)}>
            <option value="" disabled>
              {t("videos.labelChoisir")}
            </option>
            {labels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.nom}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="video-langue" className="text-xs">
            {t("videos.langue")}
          </Label>
          <select id="video-langue" className={SELECT} value={langue} required onChange={(e) => setLangue(e.target.value)}>
            <option value="" disabled>
              {t("videos.langueChoisir")}
            </option>
            {LANGUES_CIBLES.map((l) => (
              <option key={l} value={l}>
                {nomLangue(l)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex items-end sm:col-span-2">
          <Button type="submit" className="w-full" disabled={!url.trim() || !labelId || !langue || importer.isPending}>
            {importer.isPending ? t("videos.importEnCours") : t("videos.importGo")}
          </Button>
        </div>
      </form>
      {importer.isSuccess && (
        <p className="text-sm text-muted-foreground">
          {t(importer.data.reused ? "videos.importDejaLa" : "videos.importFait")}{" "}
          <Link to="/admin/videos" className="underline underline-offset-2">
            {t("videos.ouvrirPage")}
          </Link>
        </p>
      )}
      {importer.error && <p className="text-sm text-destructive">{messageErreur(importer.error)}</p>}
    </div>
  );
}
