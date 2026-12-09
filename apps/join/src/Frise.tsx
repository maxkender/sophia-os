import { type CSSProperties, useEffect, useRef, useState } from "react";

import { jourLong, type T } from "./i18n";
import { ETAPES_FRISE, EXEMPLE_COMPTE_URL, lundiDeDepart, mouvementReduit } from "./presentation";

/** Le décalage entre deux étapes qui apparaissent ensemble (écran assez haut pour en montrer plusieurs). */
const DECALAGE_MS = 160;

/**
 * 09/12 (Max) : la suite, étape par étape, en frise verticale (écran 3 de la présentation). Chaque étape apparaît
 * quand elle arrive à l'écran en faisant défiler (IntersectionObserver), et le trait qui relie les étapes se remplit ;
 * une étape vue fait apparaître celles d'avant (rien ne reste caché au-dessus). Avec prefers-reduced-motion ou sans
 * IntersectionObserver, tout est là d'un coup. Les lecteurs d'écran lisent toute la liste (rien n'est masqué pour eux).
 * La dernière étape porte le lundi de départ (lundiDeDepart), écrit par Intl dans la langue du site.
 */
export default function Frise({ t, langue, actif }: { t: T; langue: string; actif: boolean }) {
  const liste = useRef<HTMLOListElement>(null);
  /** Le nombre d'étapes affichées, et combien l'étaient avant la dernière apparition (pour les décaler). */
  const [vues, setVues] = useState({ n: 0, avant: 0 });
  const depart = lundiDeDepart();
  const lundi = jourLong(depart, langue);

  useEffect(() => {
    if (!actif) return;
    const el = liste.current;
    if (!el) return;
    const montrer = (n: number) => setVues((v) => (n > v.n ? { n, avant: v.n } : v));
    if (mouvementReduit() || typeof IntersectionObserver === "undefined") {
      montrer(ETAPES_FRISE);
      return;
    }
    // Le bas de l'écran est couvert par les boutons collés en bas : une étape compte vue au-dessus d'eux.
    const obs = new IntersectionObserver((entrees) => {
      for (const e of entrees) {
        if (!e.isIntersecting) continue;
        const i = Number((e.target as HTMLElement).dataset.etape);
        montrer(i + 1);
        obs.unobserve(e.target);
      }
    }, { rootMargin: "0px 0px -96px 0px", threshold: 0.4 });
    el.querySelectorAll<HTMLElement>("[data-etape]").forEach((li) => obs.observe(li));
    return () => obs.disconnect();
  }, [actif]);

  return (
    <ol className="frise" ref={liste}>
      {Array.from({ length: ETAPES_FRISE }, (_, i) => {
        const visible = i < vues.n;
        const derniere = i === ETAPES_FRISE - 1;
        return (
          <li key={i} data-etape={i}
            className={`frise__etape${visible ? " visible" : ""}${i + 1 < vues.n ? " relie" : ""}${derniere ? " frise__etape--depart" : ""}`}
            style={{ "--delai": `${visible ? Math.max(0, i - vues.avant) * DECALAGE_MS : 0}ms` } as CSSProperties}>
            <span className="frise__point" aria-hidden="true">{i + 1}</span>
            <div className="frise__contenu">
              <p className="frise__titre">{t(`onb.3.s${i + 1}`)}</p>
              {derniere && (
                <>
                  <p className="frise__date"><time dateTime={depart}>{lundi}</time></p>
                  <p className="frise__detail">{t("onb.3.s6.detail")}</p>
                  {EXEMPLE_COMPTE_URL && (
                    <a className="lien frise__exemple" href={EXEMPLE_COMPTE_URL} target="_blank" rel="noopener noreferrer">
                      {t("onb.3.example")}
                    </a>
                  )}
                </>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
