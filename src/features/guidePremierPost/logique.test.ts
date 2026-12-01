import { describe, expect, it } from "vitest";

import { mediaPour, modeGuide, validerLienTiktok } from "./logique";

const H = "anna.ksiazki406";

describe("guide premier post : lien de l'étape 7 (mêmes cas que le serveur)", () => {
  it("seul un lien /photo/ du bon @ passe", () => {
    expect(validerLienTiktok(`https://www.tiktok.com/@${H}/photo/7713661632563432726?is_from_webapp=1`, H)).toEqual({
      ok: true,
      url: `https://www.tiktok.com/@${H}/photo/7713661632563432726`,
    });
    expect(validerLienTiktok(`https://tiktok.com/@Anna.Ksiazki406/photo/7713661632563432726/`, `@${H}`).ok).toBe(true);
    expect(validerLienTiktok(`https://www.tiktok.com/@${H}/video/7713661632563432726`, H)).toEqual({ ok: false, raison: "video" });
    expect(validerLienTiktok(`https://www.tiktok.com/@${H}`, H)).toEqual({ ok: false, raison: "profil" });
    expect(validerLienTiktok(`https://www.tiktok.com/@quelquun/photo/7713661632563432726`, H)).toEqual({ ok: false, raison: "autre_handle" });
    expect(validerLienTiktok("j'ai posté !", H)).toEqual({ ok: false, raison: "pas_un_lien" });
    expect(validerLienTiktok("", H)).toEqual({ ok: false, raison: "vide" });
    expect(validerLienTiktok("https://vm.tiktok.com/ZMabc123/", H)).toEqual({ ok: false, raison: "court" });
    expect(validerLienTiktok("https://www.tiktok.com/t/ZTabc123/", H)).toEqual({ ok: false, raison: "court" });
    expect(validerLienTiktok("https://www.instagram.com/p/abc", H)).toEqual({ ok: false, raison: "pas_tiktok" });
    expect(validerLienTiktok(`https://www.tiktok.com/@${H}/photo/abc`, H)).toEqual({ ok: false, raison: "format" });
  });
});

describe("guide premier post : qui le voit", () => {
  it("éteint : personne ; jamais un posteur qui a déjà publié sans l'avoir vu ; replié à partir de 3 posts", () => {
    expect(modeGuide({ actif: false, dejaVu: false, nbPublies: 0 })).toBe("aucun");
    expect(modeGuide({ actif: true, dejaVu: false, nbPublies: 0 })).toBe("complet");
    expect(modeGuide({ actif: true, dejaVu: false, nbPublies: 5 })).toBe("aucun");
    expect(modeGuide({ actif: true, dejaVu: true, nbPublies: 2 })).toBe("complet");
    expect(modeGuide({ actif: true, dejaVu: true, nbPublies: 3 })).toBe("compact");
  });
});

describe("guide premier post : vidéos par langue", () => {
  it("la langue du posteur, sinon sa langue de base, sinon l'anglais", () => {
    const m = [
      { langue: "en", etape: 2, video_url: "en2", sous_titres_url: null },
      { langue: "es", etape: 2, video_url: "es2", sous_titres_url: null },
      { langue: "it", etape: 2, video_url: null, sous_titres_url: null },
    ];
    expect(mediaPour(m, "es-419", 2)?.video_url).toBe("es2");
    expect(mediaPour(m, "it", 2)?.video_url).toBe("en2");
    expect(mediaPour(m, "fr", 3)).toBeNull();
  });
});
