import { type ReactNode, useState } from "react";

import type { PaysPaie } from "../api";
import ChoixPays from "../ChoixPays";
import { nomPays, type T } from "../i18n";
import { paysConnu } from "../paysConnu";
import { VideoGuide } from "../video";

/** Le texte avec **gras** et ==surligné== (comme les textes du site Lovable). */
export function Riche({ texte }: { texte: string }) {
  const morceaux = texte.split(/(\*\*[^*]+\*\*|==[^=]+==)/g).filter(Boolean);
  return (
    <>
      {morceaux.map((m, i) => m.startsWith("**") ? <strong key={i}>{m.slice(2, -2)}</strong>
        : m.startsWith("==") ? <mark key={i}>{m.slice(2, -2)}</mark> : <span key={i}>{m}</span>)}
    </>
  );
}

/**
 * Le tarif d'un pays déjà choisi (rien sans pays). 09/12 (Max) : seul, dans le formulaire, sous le pays du formulaire
 * (plus de second choix du pays) ; avec le choix du pays partout ailleurs (VoirPaie).
 */
export function TarifPays({ t, pays, valeur }: { t: T; pays: PaysPaie[]; valeur: string }) {
  if (!valeur) return null;
  const choisi = pays.find((p) => p.pays === valeur);
  return choisi?.tarif != null ? (
    <div aria-live="polite">
      <p className="paie__resultat">${choisi.tarif} <small>{t("pay.perWeekUnit")}</small></p>
      {/* 03/12 : Mellow, sauf aux États-Unis (Ruul). */}
      <p className="discret">{t(valeur.toUpperCase() === "US" ? "pay.resultNote" : "pay.resultNote.mellow")}</p>
    </div>
  ) : <p className="paie__vide" aria-live="polite">{t("pay.unavailable")}</p>;
}

export function VoirPaie({ t, langue, pays, valeur, onChoix, id = "pays-paie" }: {
  t: T;
  langue: string;
  pays: PaysPaie[];
  valeur: string;
  onChoix: (c: string) => void;
  /** 09/12 : l'id du champ, unique quand la page en montre deux (l'accueil et sa FAQ). */
  id?: string;
}) {
  return (
    <div className="paie">
      <label className="champ" htmlFor={id}>{t("pay.choose")}</label>
      <ChoixPays id={id} t={t} langue={langue} pays={pays} valeur={valeur} onChoix={onChoix} />
      <TarifPays t={t} pays={pays} valeur={valeur} />
    </div>
  );
}

/**
 * 09/12 (Max) : la paie dès l'accueil (les pubs ne la montrent pas : seul Join la donne). Le tarif exact quand le pays
 * est dans le lien (?pays=, paysConnu), sinon la fourchette des pays ouverts. Rien tant que la liste des pays n'est pas lue.
 */
function LignePaie({ t, langue, pays, connu }: { t: T; langue: string; pays: PaysPaie[]; connu: string }) {
  // La fourchette sans les États-Unis (Ruul, tarif à part : Max, « From $7 to $14 ») : un visiteur des États-Unis voit
  // son tarif exact (?pays=US) ou le choisit dans la carte « Your pay ».
  const tarifs = pays.filter((p) => p.pays !== "US").map((p) => p.tarif).filter((x): x is number => x != null);
  if (!tarifs.length) return null;
  const min = Math.min(...tarifs);
  const max = Math.max(...tarifs);
  const tarif = pays.find((p) => p.pays === connu)?.tarif;
  if (tarif == null) return <div className="hero__paie"><p><Riche texte={t("land.payRange", { min, max })} /></p></div>;
  return (
    <div className="hero__paie">
      <p><Riche texte={t("land.payExact", { tarif, country: nomPays(connu, langue) })} /></p>
      {min !== max && <p className="hero__paie-autres">{t("land.payOther", { min, max })}</p>}
    </div>
  );
}

/**
 * L'accueil, concis (23/11, Max) : un titre, 3 points clés (le job, la paie, les étapes), le bouton, la FAQ. 09/12 : la
 * paie sous le titre, et le choix du pays de la carte « Your pay » prérempli avec le pays connu.
 */
export default function Arrivee({ t, langue, pays, onPostuler, faq }: {
  t: T;
  langue: string;
  pays: PaysPaie[];
  onPostuler: () => void;
  faq?: ReactNode;
}) {
  const [connu] = useState(paysConnu);
  const [choix, setChoix] = useState<string | null>(null);
  /** Le pays connu, tant que la personne n'en a pas choisi un autre (et seulement s'il est ouvert). */
  const paysPaie = choix ?? (pays.some((p) => p.pays === connu) ? connu : "");
  return (
    <main>
      <section className="halo hero hero--court">
        <div className="wrap hero__grid">
          <div className="hero__copy">
            <span className="label">{t("land.label")}</span>
            <h1 className="h1">{t("land.title1")} <em>{t("land.title2")}</em></h1>
            <p className="lede">{t("land.lead")}</p>
            <LignePaie t={t} langue={langue} pays={pays} connu={connu} />
            {/* 25/11 (Max) : qui est Vik Studios (« Sophia » apparaît dans le contrat et sur Slack). */}
            <p className="hero__apropos">{t("land.about")}</p>
            <div className="hero__cta">
              <button type="button" className="btn" onClick={onPostuler}>{t("land.cta")}</button>
            </div>
          </div>
          {/* 23/11 (Max) : la vidéo guide en haut, à droite du titre (en dessous sur téléphone) ; 25/11 : un aperçu, la
              vidéo ne se charge qu'au clic. */}
          <div className="video video--hero">
            <VideoGuide t={t} />
          </div>
        </div>
      </section>

      <section className="section section--tight">
        <div className="wrap grille points">
          <article className="carte tuile">
            <span className="tuile__num">01</span>
            <h2 className="h3">{t("key.job.title")}</h2>
            <p>{t("key.job")}</p>
          </article>
          <article className="carte tuile" id="paie">
            <span className="tuile__num">02</span>
            <h2 className="h3">{t("key.pay.title")}</h2>
            <p>{t("key.pay")}</p>
            <VoirPaie t={t} langue={langue} pays={pays} valeur={paysPaie} onChoix={setChoix} />
          </article>
          <article className="carte tuile">
            <span className="tuile__num">03</span>
            <h2 className="h3">{t("key.steps.title")}</h2>
            <ol className="etapes-courtes">{[1, 2, 3, 4].map((n) => <li key={n}>{t(`key.steps.${n}`)}</li>)}</ol>
          </article>
        </div>
        <div className="wrap centre" style={{ marginTop: 24 }}>
          <button type="button" className="btn" onClick={onPostuler}>{t("land.cta")}</button>
        </div>
      </section>

      {faq}
    </main>
  );
}
