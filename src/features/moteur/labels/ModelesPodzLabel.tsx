/**
 * 8/12 (Max, 1020) : les comptes modèles du podz d'un label 100 % podz, sur la page du label (« DA et comptes de
 * référence »), comme dans la Bible (`pods.modeles`, `podz_modele`). Ajouter un compte (@compte ou lien TikTok) le
 * relève tout de suite : l'OS lance le relevé Apify de tout le compte, puis ses posts entrent dans la liste du podz
 * (les remakes à faire). La pastille de chaque compte dit où en est son relevé ; la page se relit toute seule tant
 * qu'un relevé attend. ✕ retire un compte, après confirmation.
 */
import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CLE_RELEVES, handleModele, useChangerModele } from "@/features/bible/modeles";

import {
  type ApercuPodz,
  CLASSE_MODELE,
  cleReleve,
  derniersReleves,
  lireRelevesPodz,
  type PodzDuLabel,
  type ReleveModele,
  releveEnAttente,
} from "./apercuPodz";

/** Tant qu'un relevé attend, la page relit les relevés à ce rythme. */
const RELIRE_MS = 10_000;

function EtatReleve({ releve }: { releve: ReleveModele | undefined }) {
  const { t } = useTranslation();
  if (!releve) return <span className="text-[10px] text-muted-foreground">{t("labelsPage.podzModele")}</span>;
  if (releveEnAttente(releve)) {
    return <span className="text-[10px] text-amber-700 dark:text-amber-400">{t("labelsPage.releveEnCours")}</span>;
  }
  if (releve.statut === "echec") {
    return <span className="text-[10px] text-destructive" title={releve.erreur ?? undefined}>{t("labelsPage.releveEchec")}</span>;
  }
  return (
    <span className="text-[10px] text-muted-foreground">
      {t("labelsPage.releveFini", { count: releve.posts ?? 0, dixK: releve.posts10k ?? 0 })}
    </span>
  );
}

function LigneModeles({ labelId, podz, releves, avecNom }: {
  labelId: string;
  podz: PodzDuLabel;
  releves: Map<string, ReleveModele>;
  /** Plusieurs podz sur le label : le nom du podz devant ses comptes. */
  avecNom: boolean;
}) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const changer = useChangerModele();
  const [saisie, setSaisie] = React.useState("");
  const [erreur, setErreur] = React.useState<string | null>(null);
  const [info, setInfo] = React.useState<string | null>(null);
  const [occupe, setOccupe] = React.useState(false);

  const faire = async (compte: string, action: "ajouter" | "retirer") => {
    setOccupe(true);
    setErreur(null);
    setInfo(null);
    try {
      const modeles = await changer(podz.slug, compte, action);
      // Les comptes du podz sur la page : ceux que la base a rendus, tout de suite.
      qc.setQueryData<ApercuPodz>(["label-podz-apercu", labelId], (a) =>
        a ? { ...a, podz: a.podz.map((p) => (p.slug === podz.slug ? { ...p, modeles } : p)) } : a);
      void qc.invalidateQueries({ queryKey: ["labels-remakes"] });
      if (action === "ajouter") {
        const nouveau = modeles.find((h) => !podz.modeles.includes(h));
        setSaisie("");
        setInfo(nouveau ? t("labelsPage.modeleAjoute", { handle: nouveau }) : t("labelsPage.modeleDeja", { handle: handleModele(compte) }));
      }
    } catch (e) {
      setErreur((e as Error).message);
    } finally {
      setOccupe(false);
    }
  };
  const retirer = (h: string) => {
    if (window.confirm(t("labelsPage.modeleRetirerConfirmer", { handle: h, podz: podz.nom }))) void faire(h, "retirer");
  };

  return (
    <li className="space-y-1" data-podz={podz.slug}>
      {avecNom && <p className="text-[11px] text-muted-foreground">{podz.nom}</p>}
      <div className="flex flex-wrap items-center gap-1.5">
        {podz.modeles.length === 0 && <span className="text-xs text-muted-foreground">{t("labelsPage.podzSansModele")}</span>}
        {podz.modeles.map((h) => (
          <span
            key={h}
            data-modele={h}
            className={cn("inline-flex items-center gap-1.5 rounded-full border py-0.5 pl-2 pr-0.5 text-xs", CLASSE_MODELE)}
          >
            <a href={`https://www.tiktok.com/@${h}`} target="_blank" rel="noreferrer" className="hover:underline">@{h}</a>
            <EtatReleve releve={releves.get(cleReleve(podz.slug, h))} />
            <button
              type="button"
              disabled={occupe}
              onClick={() => retirer(h)}
              aria-label={t("labelsPage.modeleRetirer", { handle: h, podz: podz.nom })}
              title={t("labelsPage.modeleRetirer", { handle: h, podz: podz.nom })}
              className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
            >
              <X className="size-3" aria-hidden />
            </button>
          </span>
        ))}
        <form
          className="flex items-center gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (saisie.trim()) void faire(saisie.trim(), "ajouter");
          }}
        >
          <input
            value={saisie}
            onChange={(e) => setSaisie(e.target.value)}
            placeholder={t("labelsPage.modeleAjouterExemple")}
            aria-label={t("labelsPage.modeleAjouterChamp", { podz: podz.nom })}
            className="h-7 w-48 rounded-md border bg-background px-2 text-xs"
          />
          <Button type="submit" size="xs" variant="outline" disabled={occupe || !saisie.trim()}>
            {t("labelsPage.modeleAjouter")}
          </Button>
        </form>
      </div>
      {erreur && <p className="text-xs text-destructive" role="alert">{erreur}</p>}
      {info && <p className="text-xs text-muted-foreground" role="status">{info}</p>}
    </li>
  );
}

export function ModelesPodzLabel({ labelId, podz }: { labelId: string; podz: PodzDuLabel[] }) {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const slugs = podz.map((p) => p.slug);
  const releves = useQuery({
    queryKey: [...CLE_RELEVES, ...slugs],
    queryFn: () => lireRelevesPodz(slugs),
    staleTime: 30_000,
    refetchInterval: (q) => (q.state.data?.some((r) => releveEnAttente(r)) ? RELIRE_MS : false),
  });
  const derniers = React.useMemo(() => derniersReleves(releves.data ?? []), [releves.data]);

  // Un relevé vient de finir : les remakes à faire du label ont changé.
  const enAttente = (releves.data ?? []).filter((r) => releveEnAttente(r)).length;
  const avant = React.useRef(enAttente);
  React.useEffect(() => {
    if (enAttente < avant.current) void qc.invalidateQueries({ queryKey: ["labels-remakes"] });
    avant.current = enAttente;
  }, [enAttente, qc]);

  return (
    <div className="space-y-1.5" data-testid="modeles-podz-label">
      <ul className="space-y-2">
        {podz.map((p) => (
          <LigneModeles key={p.slug} labelId={labelId} podz={p} releves={derniers} avecNom={podz.length > 1} />
        ))}
      </ul>
      <p className="text-[11px] text-muted-foreground">{t("labelsPage.modelesAide")}</p>
    </div>
  );
}
