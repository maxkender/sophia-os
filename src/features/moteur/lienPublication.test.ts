import { describe, expect, it, vi } from "vitest";

import { dateDepuisErreurLienDejaUtilise, handleAutreCompte, lienPourEnregistrement, refusLienPost } from "./lienPublication";

describe("04/12 : le lien vérifié sur place (règles du guide premier post)", () => {
  const ID = "7441234567890123456";
  it("bon lien photo du compte : rien à redire (casse et paramètres de partage compris)", () => {
    expect(refusLienPost(`https://www.tiktok.com/@ana.studies/photo/${ID}`, "ana.studies")).toBeNull();
    expect(refusLienPost(`https://www.tiktok.com/@Ana.Studies/photo/${ID}?_r=1&_t=x`, "@ana.studies")).toBeNull();
  });
  it("vidéo, profil, autre @, pas TikTok, pas un lien, format", () => {
    expect(refusLienPost(`https://www.tiktok.com/@ana.studies/video/${ID}`, "ana.studies")).toBe("video");
    expect(refusLienPost("https://www.tiktok.com/@ana.studies", "ana.studies")).toBe("profil");
    expect(refusLienPost(`https://www.tiktok.com/@ana.other/photo/${ID}`, "ana.studies")).toBe("autre_handle");
    expect(refusLienPost(`https://www.instagram.com/p/${ID}`, "ana.studies")).toBe("pas_tiktok");
    expect(refusLienPost("my post", "ana.studies")).toBe("pas_un_lien");
    expect(refusLienPost("https://www.tiktok.com/foryou", "ana.studies")).toBe("format");
  });
  it("vide ou lien court : rien ici (le court est résolu côté serveur à l'envoi)", () => {
    expect(refusLienPost("  ", "ana.studies")).toBeNull();
    expect(refusLienPost("https://vm.tiktok.com/ZMabc123/", "ana.studies")).toBeNull();
    expect(refusLienPost("https://www.tiktok.com/t/ZTabc123/", "ana.studies")).toBeNull();
  });
  it("post vidéo (UGCV) : /video/ accepté ; @ du compte inconnu : le @ n'est pas vérifié", () => {
    expect(refusLienPost(`https://www.tiktok.com/@ana.studies/video/${ID}`, "ana.studies", { video: true })).toBeNull();
    expect(refusLienPost(`https://www.tiktok.com/@qui.que.ce.soit/photo/${ID}`, null)).toBeNull();
    expect(refusLienPost(`https://www.tiktok.com/@qui.que.ce.soit/video/${ID}`, undefined)).toBe("video");
  });
});

describe("lienPublication", () => {
  it("remplace un lien court par le lien complet du post, sans les paramètres de partage", async () => {
    const resoudre = vi.fn().mockResolvedValue({
      url: "https://www.tiktok.com/@mia.thrives282/photo/7696664996339551509?_r=1&_t=ZS-9AYo2OQidmO",
      id: "7696664996339551509",
    });
    await expect(lienPourEnregistrement(" https://vt.tiktok.com/ZSgd21rcU/ ", resoudre)).resolves.toBe(
      "https://www.tiktok.com/@mia.thrives282/photo/7696664996339551509",
    );
    expect(resoudre).toHaveBeenCalledWith("https://vt.tiktok.com/ZSgd21rcU/");
  });

  it("garde le lien tel quel quand il est complet ou que la résolution échoue", async () => {
    const resoudre = vi.fn().mockRejectedValue(new Error("403"));
    await expect(
      lienPourEnregistrement("https://www.tiktok.com/@x/photo/123", resoudre),
    ).resolves.toBe("https://www.tiktok.com/@x/photo/123");
    expect(resoudre).not.toHaveBeenCalled();
    await expect(lienPourEnregistrement("https://vm.tiktok.com/ABC/", resoudre)).resolves.toBe(
      "https://vm.tiktok.com/ABC/",
    );
    const sansId = vi.fn().mockResolvedValue({ url: "https://www.tiktok.com/", id: null });
    await expect(lienPourEnregistrement("https://vm.tiktok.com/ABC/", sansId)).resolves.toBe(
      "https://vm.tiktok.com/ABC/",
    );
  });

  it("lit la date du post en double dans le refus du serveur, objet PostgREST compris", () => {
    expect(
      dateDepuisErreurLienDejaUtilise({
        message:
          "LIEN_DEJA_UTILISE:15/10 01:11 — ce lien TikTok est déjà celui d'un autre slideshow de ce compte (déclaré le 15/10 01:11) : colle le lien du post de CE slideshow",
      }),
    ).toBe("15/10 01:11");
    expect(dateDepuisErreurLienDejaUtilise(new Error("DELAI_ENTRE_PUBLICATIONS:12"))).toBeNull();
  });
});

describe("prompt 25 MAJ, 7d : un lien d'un autre compte", () => {
  it("le @ du lien s'il n'est pas celui du compte ; rien si c'est le même, ou sans @", () => {
    expect(handleAutreCompte("https://www.tiktok.com/@Ana.Other/photo/123", "ana.studies")).toBe("ana.other");
    expect(handleAutreCompte("https://www.tiktok.com/@ana.studies/photo/123", "@Ana.Studies")).toBeNull();
    expect(handleAutreCompte("https://vm.tiktok.com/ZMabc/", "ana.studies")).toBeNull();
    expect(handleAutreCompte("https://www.tiktok.com/@x/video/1", null)).toBeNull();
  });
});
