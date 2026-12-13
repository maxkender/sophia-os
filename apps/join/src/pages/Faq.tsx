import { useState } from "react";

import type { PaysPaie } from "../api";
import type { T } from "../i18n";
import MaPaie from "../MaPaie";

/**
 * L'ordre des questions. 25/11 (Max) : 8 = à qui est le compte TikTok, 9 = un jour manqué, 10 = la monnaie de la paie.
 * 09/12 (Max) : 11 = combien par semaine, avec « Voir ma paie » (le tarif du pays, au choix), avant « comment et quand ».
 * 12/12 (Max) : 12 = qui est Vik Studios et ce qu'on poste, juste après « est-ce officiel ».
 */
const ORDRE = [1, 12, 8, 11, 4, 10, 9, 6, 7, 3, 5, 2] as const;

/** La FAQ publique (questions d'avant la candidature). Les points pas encore tranchés n'y sont pas. */
export default function Faq({ t, langue, pays, onContrat, onPrivacy }: {
  t: T;
  langue: string;
  pays: PaysPaie[];
  onContrat: () => void;
  onPrivacy: () => void;
}) {
  const [paie, setPaie] = useState(false);
  return (
    <section className="section section--tight" id="faq">
      <div className="wrap etroite">
        <div className="section__head">
          <span className="label">{t("faq.label")}</span>
          <h2 className="h2">{t("faq.title")}</h2>
        </div>
        <div className="faq">
          {ORDRE.map((n) => (
            <details key={n} className="carte faq__item" id={n === 11 ? "faq-paie" : undefined}>
              <summary className="h3">{t(`faq.${n}.q`)}</summary>
              <p>{t(`faq.${n}.a`)}</p>
              {/* 03/12 : Mellow partout, Ruul aux États-Unis. */}
              {(n === 4 || n === 10) && <p className="discret">{t("faq.us")}</p>}
              {n === 2 && <button type="button" className="lien" onClick={onPrivacy}>{t("faq.privacy")}</button>}
              {n === 3 && <button type="button" className="lien" onClick={onContrat}>{t("faq.contract")}</button>}
              {n === 11 && (paie ? (
                <div className="faq__paie"><MaPaie t={t} langue={langue} pays={pays} /></div>
              ) : (
                <button type="button" className="btn btn--ghost btn--sm faq__voir" onClick={() => setPaie(true)}>{t("onb.pay")}</button>
              ))}
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
