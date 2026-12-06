import { describe, expect, it } from "vitest";

import {
  basculerImage,
  cheminDepotFourni,
  type ContenuVideo,
  dureeLisible,
  estMp4,
  etapeContenu,
  type FondVideo,
  fondsEnCours,
  selectionInitiale,
  trierContenus,
} from "./logique";

function fond(p: Partial<FondVideo>): FondVideo {
  return {
    id: "f1",
    origine: "montage",
    statut: "pret",
    url: "https://x/f1.mp4",
    storage_path: "fonds-video/f1.mp4",
    duree_ms: 12000,
    images: [],
    requete: null,
    erreur: null,
    label_id: "l1",
    contenu_id: "c1",
    created_at: "2026-12-04T10:00:00Z",
    ...p,
  };
}

function contenu(p: Partial<ContenuVideo>): ContenuVideo {
  return {
    id: "c1",
    titre: "t",
    statut: "brouillon",
    created_at: "2026-12-04T10:00:00Z",
    source_url: null,
    langue_source: "fr",
    vues_source: null,
    video_source: null,
    fond_video_id: null,
    texte: "Mon rêve un peu niche",
    label_ids: ["l1"],
    fonds: [],
    ...p,
  };
}

describe("vidéos fond + texte (0951)", () => {
  it("étape : texte, puis fond prêt et choisi, puis prête", () => {
    expect(etapeContenu(contenu({ texte: "  " }))).toBe("texte");
    expect(etapeContenu(contenu({}))).toBe("fond");
    expect(etapeContenu(contenu({ fond_video_id: "f1", fonds: [fond({ statut: "en_cours" })] }))).toBe("fond");
    expect(etapeContenu(contenu({ fond_video_id: "f1", fonds: [fond({})] }))).toBe("pret");
    expect(etapeContenu(contenu({ statut: "valide" }))).toBe("valide");
    expect(etapeContenu(contenu({ statut: "rejete" }))).toBe("rejete");
  });

  it("tri : brouillons d'abord, les plus récents en tête", () => {
    const liste = [
      contenu({ id: "a", statut: "valide", created_at: "2026-12-04T12:00:00Z" }),
      contenu({ id: "b", created_at: "2026-12-03T12:00:00Z" }),
      contenu({ id: "c", created_at: "2026-12-04T09:00:00Z" }),
    ];
    expect(trierContenus(liste).map((c) => c.id)).toEqual(["c", "b", "a"]);
  });

  it("suivi : seuls les montages en cours (un MP4 fourni est fini dès l'envoi)", () => {
    const c = contenu({
      fonds: [fond({ id: "1", statut: "en_cours" }), fond({ id: "2" }), fond({ id: "3", statut: "en_cours", origine: "fourni" })],
    });
    expect(fondsEnCours([c], [fond({ id: "4", statut: "en_cours", contenu_id: null })]).map((f) => f.id)).toEqual(["1", "4"]);
  });

  it("sélection : les N premières, l'ordre de clic est l'ordre du montage", () => {
    const images = ["a", "b", "c"].map((id) => ({ media_id: id, url: id, caption: null, score: 1 }));
    expect(selectionInitiale(images, 2)).toEqual(["a", "b"]);
    expect(selectionInitiale(images, 0)).toEqual([]);
    expect(basculerImage(["a", "b"], "a")).toEqual(["b"]);
    expect(basculerImage(["b"], "c")).toEqual(["b", "c"]);
  });

  it("dépôt d'un MP4 fourni : le dossier que la fonction accepte", () => {
    expect(cheminDepotFourni("abc")).toBe("fonds-video/bruts/abc.mp4");
    expect(estMp4({ name: "x.MP4", type: "" })).toBe(true);
    expect(estMp4({ name: "x.mov", type: "video/quicktime" })).toBe(false);
  });

  it("durée lisible", () => {
    expect(dureeLisible(11_875)).toBe("11,9 s");
    expect(dureeLisible(null)).toBe("");
  });
});
