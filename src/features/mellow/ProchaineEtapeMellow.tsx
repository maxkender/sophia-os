/**
 * 08/12 (Max) : « Your next step », la carte unique de la première semaine d'un posteur payé par MELLOW. Elle remplace
 * l'empilement des blocs d'onboarding (Get paid, checklist, identité TikTok, bandeau du warm-up, Slack…) : seulement
 * l'étape en cours (un grand titre, 1 à 3 phrases courtes, UNE action ou le formulaire de l'étape), « Step 2 of 5 »,
 * les étapes faites repliées en une ligne ✓, et Slack en ligne facultative. Les étapes : prochaineEtape.ts.
 * Une courte vidéo par étape si le réglage `mellow_etapes_videos` en donne une ({ "tiktok": "https://…" } ou
 * { "tiktok": { "video": "https://…" } }) ; rien sinon.
 */
import { useQuery } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import * as React from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { MonCompte } from "@/features/moteur/api";
import { BoutonDeclarer } from "@/features/onboarding/BoutonDeclarer";
import { prochaineVerification } from "@/features/onboarding/cinqEtapes";
import { lireMesDeclarations } from "@/features/onboarding/cinqEtapesApi";
import { formaterJour } from "@/features/onboarding/datesRuul";
import { IdentiteACopier } from "@/features/onboarding/IdentiteACopier";
import { aUneIdentite } from "@/features/onboarding/identiteTiktok";
import { StartWarmupHandle } from "@/features/onboarding/StartWarmupHandle";
import { useRegles } from "@/features/regles/api";
import type { MonOnboardingRuul } from "@/features/ruul/api";
import { FormIdentite } from "@/features/ruul/ChecklistRuul";
import { supabase } from "@/lib/supabase/client";

import {
  ETAPES_PARCOURS_MELLOW,
  etapeCouranteMellow,
  type EtapeParcoursMellow,
  etapesParcoursMellow,
  videoEtape,
} from "./prochaineEtape";
import { etapeMellowBloquee, etatMellow, jourMoisMellow, lienInscriptionMellow, type MonMellow, numeroFiscal, useMonAttente } from "./setup";

/** Le réglage des vidéos par étape (facultatif). */
async function lireVideosEtapes(): Promise<unknown> {
  const { data, error } = await supabase.from("reglages").select("valeur").eq("cle", "mellow_etapes_videos").maybeSingle();
  if (error) return null;
  return (data as { valeur?: unknown } | null)?.valeur ?? null;
}

export interface ProprietesEtapeMellow {
  o: MonOnboardingRuul;
  m: MonMellow | null;
  compte: MonCompte | null;
  /** Le warm-up est fini (les posts arrivent) : la 5e étape est faite. */
  warmupFini: boolean;
  /** Le jour des premiers posts (AAAA-MM-JJ), quand le warm-up a démarré. */
  premiersPostsLe: string | null;
  /** Plus montrée depuis le 10/12 (une seule consigne de warm-up) ; gardée pour les appels existants. */
  niche?: string | null;
}

export function ProchaineEtapeMellow(p: ProprietesEtapeMellow) {
  const f = etapesParcoursMellow(p.o, p.m, p.warmupFini);
  const courante = etapeCouranteMellow(f);
  if (!courante) return null;
  return <VueProchaineEtape {...p} f={f} courante={courante} />;
}

function VueProchaineEtape({
  o,
  m,
  compte,
  premiersPostsLe,
  f,
  courante,
}: ProprietesEtapeMellow & { f: Record<EtapeParcoursMellow, boolean>; courante: EtapeParcoursMellow }) {
  const { t, i18n } = useTranslation();
  const langue = i18n.language ?? "en";
  const regles = useRegles();
  const videos = useQuery({ queryKey: ["mellow-etapes-videos"], queryFn: lireVideosEtapes, staleTime: 10 * 60_000 });
  const video = videoEtape(videos.data, courante);
  const numero = ETAPES_PARCOURS_MELLOW.indexOf(courante) + 1;
  const faites = ETAPES_PARCOURS_MELLOW.filter((e) => f[e]);
  const date = o.cohorte_lundi ? jourMoisMellow(o.cohorte_lundi, langue) : null;
  const dimanche = o.cohorte_lundi
    ? jourMoisMellow(new Date(new Date(`${o.cohorte_lundi}T12:00:00Z`).getTime() - 86_400_000).toISOString().slice(0, 10), langue)
    : null;
  const attente = useMonAttente().data === true;
  const avantDepart = courante === "identite" || courante === "tiktok" || courante === "warmup";
  // 10/12 (Max) : la photo, le nom et la bio en haut des étapes TikTok et Start warmup ; repliés sous les autres.
  const identiteEnHaut = courante === "tiktok" || (courante === "warmup" && !o.warmup_lance);

  return (
    <Card className="border-2 border-primary/50 shadow-lifted" data-testid="prochaine-etape-mellow" data-etape={courante}>
      <CardContent className="space-y-4 p-5">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          {t("mellow.etapes.prochaine")} · <span data-testid="etape-progression">{t("mellow.etapes.progression", { n: numero, total: ETAPES_PARCOURS_MELLOW.length })}</span>
        </p>
        <ContenuEtape etape={courante} o={o} m={m} compte={compte} premiersPostsLe={premiersPostsLe} />
        {video && (
          <video className="w-full max-w-sm rounded-lg border" src={video} controls preload="metadata" playsInline data-testid="etape-video" />
        )}
        {avantDepart && attente && <p className="text-xs text-muted-foreground">{t("ruulOnboarding.attente")}</p>}
        {avantDepart && !attente && date && dimanche && <p className="text-xs text-muted-foreground">{t("ruulOnboarding.avant", { date, dimanche })}</p>}
        {!identiteEnHaut && courante !== "identite" && aUneIdentite(compte) && (
          <details className="rounded-md border px-3 py-2 text-sm" data-testid="identite-tiktok-repliee">
            <summary className="cursor-pointer text-muted-foreground">{t("mellow.etapes.identiteRepliee")}</summary>
            <div className="mt-2">
              <IdentiteACopier compte={compte} />
            </div>
          </details>
        )}
        {!o.slack && regles.slack && (
          <p className="text-sm text-muted-foreground" data-testid="slack-facultatif">
            {t("mellow.etapes.slackFacultatif")}{" "}
            <a className="font-medium text-primary underline" href={regles.slack} target="_blank" rel="noreferrer">
              {t("mellow.etapes.slackLien")}
            </a>
          </p>
        )}
        {faites.length > 0 && (
          <details className="rounded-md border px-3 py-2 text-sm" data-testid="etapes-faites">
            <summary className="cursor-pointer text-muted-foreground">✓ {t("mellow.etapes.faites", { count: faites.length })}</summary>
            <ul className="mt-2 space-y-1">
              {faites.map((e) => (
                <li key={e} className="flex items-center gap-2 text-muted-foreground">
                  <Check className="size-4 text-success" />
                  {t(`mellow.etapes.${e}.court`)}
                </li>
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  );
}

function Titre({ children }: { children: React.ReactNode }) {
  return <h2 className="text-2xl font-bold leading-tight tracking-tight">{children}</h2>;
}

function Phrases({ lignes }: { lignes: (string | null | false)[] }) {
  return (
    <div className="space-y-1.5 text-base">
      {lignes.filter(Boolean).map((l) => (
        <p key={l as string}>{l}</p>
      ))}
    </div>
  );
}

function ContenuEtape({
  etape,
  o,
  m,
  compte,
  premiersPostsLe,
}: {
  etape: EtapeParcoursMellow;
  o: MonOnboardingRuul;
  m: MonMellow | null;
  compte: MonCompte | null;
  premiersPostsLe: string | null;
}) {
  const { t, i18n } = useTranslation();
  const langue = i18n.language ?? "en";
  const handle = (compte?.handle_tiktok ?? o.handle ?? "").replace(/^@/, "") || null;

  if (etape === "identite") {
    return (
      <>
        <Titre>{t("mellow.etapes.identite.titre")}</Titre>
        <Phrases lignes={[t("mellow.etapes.identite.texte1"), t("mellow.etapes.identite.texte2")]} />
        <FormIdentite o={o} />
      </>
    );
  }

  if (etape === "tiktok" && compte && aUneIdentite(compte)) {
    // 10/12 (Max) : la photo (téléchargeable), le nom, le @ et la bio (copiables), puis « Start warmup » juste dessous.
    return (
      <>
        <Titre>{t("mellow.etapes.tiktok.titre")}</Titre>
        <p className="text-base">{t("mellow.etapes.tiktok.texteIdentite")}</p>
        <IdentiteACopier compte={compte} aidePseudo={t("mellow.etapes.tiktok.texte2")} />
        <p className="text-base">{t("mellow.etapes.tiktok.ensuite")}</p>
        <StartWarmupHandle compteId={compte.id} handle={compte.handle_tiktok} confirmerSiIntrouvable />
        <p className="text-sm text-muted-foreground" data-testid="consigne-warmup">{t("mellow.etapes.warmup.suivre")}</p>
      </>
    );
  }

  if (etape === "tiktok") {
    return (
      <>
        <Titre>{t("mellow.etapes.tiktok.titre")}</Titre>
        {handle ? (
          <>
            <p className="text-base">{t("mellow.etapes.tiktok.texte1")}</p>
            <HandleACopier handle={handle} />
            <p className="text-base">{t("mellow.etapes.tiktok.texte2")}</p>
          </>
        ) : (
          <Phrases lignes={[t("mellow.etapes.tiktok.sansHandle")]} />
        )}
        <BoutonDeclarer etape="tiktok" libelle={t("mellow.etapes.tiktok.bouton")} principal />
      </>
    );
  }

  if (etape === "warmup") {
    // 10/12 (Max) : une seule consigne de warm-up partout (suivre 5 comptes une fois, TikTok quelques minutes par jour).
    const suivre = t("mellow.etapes.warmup.suivre");
    if (!o.warmup_lance) {
      return (
        <>
          <Titre>{t("mellow.etapes.warmup.titre")}</Titre>
          {aUneIdentite(compte) && <IdentiteACopier compte={compte} aidePseudo={t("mellow.etapes.tiktok.texte2")} />}
          <p className="text-base">{t("mellow.etapes.warmup.texte1")}</p>
          {compte && <StartWarmupHandle compteId={compte.id} handle={compte.handle_tiktok} confirmerSiIntrouvable />}
          <p className="text-sm text-muted-foreground" data-testid="consigne-warmup">{suivre}</p>
        </>
      );
    }
    return (
      <>
        <Titre>{t("mellow.etapes.warmup.titreSuivre")}</Titre>
        <Phrases lignes={[suivre, t("mellow.etapes.warmup.compte", { n: Math.min(o.abonnements, 5) })]} />
        <DeclarerWarmup />
      </>
    );
  }

  if (etape === "mellow") {
    const etat = etatMellow(m);
    const email = m?.email ?? o.email_candidature ?? null;
    const fiscal = numeroFiscal(m?.pays);
    if (etat === "attente") {
      return (
        <>
          <Titre>{t("mellow.etapes.mellow.titreAttente")}</Titre>
          <Phrases
            lignes={[
              email ? t("mellow.etapes.mellow.attente1", { email }) : t("mellow.etapes.mellow.attente1SansEmail"),
              t("mellow.etapes.mellow.attente2"),
            ]}
          />
        </>
      );
    }
    return (
      <>
        <Titre>{t("mellow.etapes.mellow.titre")}</Titre>
        {m?.ancienRuul && <p className="text-sm text-muted-foreground">{t("mellow.excuse")}</p>}
        <Phrases
          lignes={[
            email ? t("mellow.etapes.mellow.texte1", { email }) : t("mellow.etapes.mellow.texte1SansEmail"),
            t("mellow.etapes.mellow.texte2"),
          ]}
        />
        {!m?.suivi?.profil_complet && fiscal && (
          <p className="text-sm font-medium" data-testid="mellow-fiscal">{t("mellow.bloc.fiscalPays", { ligne: fiscal })}</p>
        )}
        <div className="space-y-2">
          <Button asChild size="lg">
            <a href={lienInscriptionMellow(m?.companyId, m?.suivi?.freelancer_uuid)} target="_blank" rel="noreferrer" data-testid="ouvrir-mellow">
              {t("mellow.bloc.ouvrir")}
            </a>
          </Button>
          <p>
            <Link className="text-xs text-primary underline" to={`/createur/help?mellow=${etapeMellowBloquee(m?.suivi) ?? "invitation"}`}>
              {t("mellow.bloc.probleme")}
            </Link>
          </p>
        </div>
      </>
    );
  }

  // Le jour des premiers posts.
  const jour = premiersPostsLe ? formaterJour(premiersPostsLe, langue) : null;
  return (
    <>
      <Titre>{jour ? t("mellow.etapes.post.titre", { jour }) : t("mellow.etapes.post.titreSansDate")}</Titre>
      <Phrases
        lignes={[t("mellow.etapes.post.texte1"), jour ? t("mellow.etapes.post.texte2", { jour }) : t("mellow.etapes.post.texte2SansDate")]}
      />
    </>
  );
}

/** Le @ en grand, avec un bouton pour le copier. */
function HandleACopier({ handle }: { handle: string }) {
  const { t } = useTranslation();
  const [copie, setCopie] = React.useState(false);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <p className="break-all text-3xl font-bold" data-testid="handle-exact">@{handle}</p>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => {
          void navigator.clipboard?.writeText(handle);
          setCopie(true);
        }}
      >
        {copie ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
        {copie ? t("mellow.etapes.copie") : t("mellow.etapes.copier")}
      </Button>
    </div>
  );
}

/** Warm-up lancé, moins de 5 comptes suivis : « I've followed 5 accounts » (ou le merci, déjà déclaré). */
function DeclarerWarmup() {
  const { t } = useTranslation();
  const declarations = useQuery({ queryKey: ["mes-declarations"], queryFn: lireMesDeclarations, staleTime: 60_000 });
  const declare = (declarations.data ?? []).some((d) => d.etape === "warmup" && d.statut === "en_attente");
  if (declare) {
    return <p className="text-sm text-success">{t("calendrier.cinq.declarer.merci", { heure: prochaineVerification("warmup") })}</p>;
  }
  return <BoutonDeclarer etape="warmup" libelle={t("mellow.etapes.warmup.bouton")} principal />;
}
