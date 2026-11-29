import { describe, expect, it } from "vitest";

import { repartitionParLangue } from "./parLangue";
import { REGLAGES_CHOIX_LABEL_DEFAUT, type StatLabel } from "./scoreLabel";

const APP = "id-sophia";
const R = { ...REGLAGES_CHOIX_LABEL_DEFAUT, decroissanceLangue: 0.5 };

function stat(p: Partial<StatLabel> & { label_id: string }): StatLabel {
  return {
    label_nom: p.label_id,
    comptes_langue: 0,
    comptes_pays: 0,
    comptes_total: 0,
    passages_restants: 1000,
    demande_jour: 10,
    passages: 500,
    perf_label: 1,
    perf_flotte: 1,
    recents_langue: 0,
    recence_langue: 0,
    recents_pays: 0,
    recence_pays: 0,
    ...p,
  };
}

describe("répartition par langue", () => {
  const us = { langue: "en", pays: "US", stats: [
    stat({ label_id: "history", comptes_langue: 9, comptes_pays: 6, stock_langue: 172 }),
    stat({ label_id: "smart_girl", comptes_langue: 4, comptes_pays: 1, stock_langue: 1264 }),
    stat({ label_id: "vide", comptes_langue: 0, stock_langue: 500 }),
  ] };
  const gb = { langue: "en", pays: "GB", stats: [
    stat({ label_id: "history", comptes_langue: 9, comptes_pays: 3, stock_langue: 172 }),
    stat({ label_id: "smart_girl", comptes_langue: 4, comptes_pays: 3, stock_langue: 1264 }),
    stat({ label_id: "vide", comptes_langue: 0, stock_langue: 500 }),
  ] };
  const hu = { langue: "hu", pays: "HU", stats: [stat({ label_id: "smart_girl", comptes_langue: 2, comptes_pays: 2 })] };

  it("replie les pays d'une langue sur une ligne, sans compter deux fois", () => {
    const [en, hongrois] = repartitionParLangue([gb, hu, us], R, APP);
    expect(en).toMatchObject({ langue: "en", comptes: 13, pays: ["US", "GB"] });
    expect(en.labels.map((l) => [l.label_nom, l.comptes])).toEqual([["history", 9], ["smart_girl", 4]]);
    expect(en.labels[0].part).toBeCloseTo(9 / 13);
    expect(hongrois).toMatchObject({ langue: "hu", comptes: 2 });
  });

  it("signale le label qui n'a plus 30 contenus neufs par compte dans la langue", () => {
    const [en] = repartitionParLangue([us, gb], R, APP);
    // 172 contenus pour 9 comptes : 19 par compte, sous les 30 du réglage.
    expect(en.labels[0]).toMatchObject({ sature: true, stock: 172 });
    expect(en.labels[0].contenusParCompte).toBeCloseTo(172 / 9);
    expect(en.labels[1]).toMatchObject({ sature: false });
  });

  it("sans stock connu, ou pour un label 100 % podz : pas de jugement", () => {
    const m = { langue: "fr", pays: "FR", stats: [
      stat({ label_id: "sans", comptes_langue: 5, comptes_pays: 5 }),
      stat({ label_id: "pod", comptes_langue: 2, comptes_pays: 2, pod_seul: true, stock_langue: 3 }),
    ] };
    const [fr] = repartitionParLangue([m], R, APP);
    expect(fr.labels.map((l) => [l.label_nom, l.sature, l.contenusParCompte])).toEqual([["sans", false, null], ["pod", false, null]]);
  });

  it("donne le prochain label du pays principal, celui que rend le moteur", () => {
    const [en] = repartitionParLangue([us, gb], R, APP);
    // Le pays le plus peuplé est US (7 comptes) ; `vide` n'a aucun compte dans la langue.
    expect(en.prochain).toEqual({ label_id: "vide", label_nom: "vide", pays: "US" });
  });

  it("un label fermé n'est jamais le prochain ; une langue sans compte n'a pas de ligne", () => {
    const ferme = { ...R, fermesApp: [`${APP}:vide`] };
    const [en] = repartitionParLangue([us, gb], ferme, APP);
    expect(en.prochain?.label_nom).toBe("smart_girl");
    expect(repartitionParLangue([{ langue: "ja", pays: "JP", stats: [stat({ label_id: "x" })] }], R, APP)).toEqual([]);
  });
});
