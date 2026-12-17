import { describe, expect, it } from "vitest";

import {
  ESSAIS_DISPO,
  identiteLibreSurTiktok,
  type Identite,
} from "../../../supabase/functions/_shared/persona_dispo";
import { HANDLE_COURT, HANDLE_MIN } from "../../../supabase/functions/_shared/persona_handle";
import { composerIdentite, racineHandle } from "../../../supabase/functions/_shared/persona_identite";

/** Un tirage qui rend les @ dans l'ordre, et garde les racines exclues qu'il a reçues. */
function tirage(handles: string[]) {
  const recues: string[][] = [];
  let i = 0;
  const tirer = (exclues: ReadonlySet<string>): Identite => {
    recues.push([...exclues]);
    const handle = handles[Math.min(i, handles.length - 1)]!;
    i += 1;
    return { handle, nom: `Nom ${handle}`, bio: "bio" };
  };
  return { tirer, recues };
}

/** Une lecture de page qui répond d'après une table (true = pris, false = libre, null = illisible). */
function pages(table: Record<string, boolean | null>) {
  const lus: string[] = [];
  const lire = async (h: string) => {
    lus.push(h);
    return { existe: h in table ? (table[h] as boolean | null) : false };
  };
  return { lire, lus };
}

describe("le @ vérifié sur TikTok (16/12)", () => {
  it("donne le premier @ que TikTok dit introuvable", async () => {
    const { tirer } = tirage(["lena.morning47", "zofia_m531"]);
    const { lire, lus } = pages({ "lena.morning47": false });
    const r = await identiteLibreSurTiktok(tirer, lire);
    expect(r.identite.handle).toBe("lena.morning47");
    expect(r.statut).toBe("libre");
    expect(r.lectures).toBe(1);
    expect(lus).toEqual(["lena.morning47"]);
  });

  it("tire un autre @ quand le premier est pris, en écartant sa racine", async () => {
    const { tirer, recues } = tirage(["cocoo.lena47", "zofia_m531"]);
    const { lire } = pages({ "cocoo.lena47": true, zofia_m531: false });
    const r = await identiteLibreSurTiktok(tirer, lire);
    expect(r.identite.handle).toBe("zofia_m531");
    expect(r.statut).toBe("libre");
    expect(r.pris).toEqual(["cocoo.lena47"]);
    expect(recues[1]).toEqual(["cocoo.lena"]);
  });

  it("s'arrête dès que TikTok bloque, et donne ce @ sans relire", async () => {
    const { tirer } = tirage(["lazy.notes515", "zofia_m531"]);
    const { lire, lus } = pages({ "lazy.notes515": null });
    const r = await identiteLibreSurTiktok(tirer, lire);
    expect(r.identite.handle).toBe("lazy.notes515");
    expect(r.statut).toBe("illisible");
    expect(lus).toEqual(["lazy.notes515"]);
  });

  it("prend une lecture qui plante pour une page illisible", async () => {
    const { tirer } = tirage(["lazy.notes515"]);
    const r = await identiteLibreSurTiktok(tirer, async () => {
      throw new Error("réseau");
    });
    expect(r.statut).toBe("illisible");
    expect(r.identite.handle).toBe("lazy.notes515");
  });

  it("ne lit pas plus de quatre pages, puis donne un dernier tirage", async () => {
    const handles = ["aaaa.bbbb11", "cccc.dddd22", "eeee.ffff33", "gggg.hhhh44", "iiii.jjjj55"];
    const { tirer, recues } = tirage(handles);
    const { lire, lus } = pages(Object.fromEntries(handles.map((h) => [h, true])));
    const r = await identiteLibreSurTiktok(tirer, lire);
    expect(lus).toHaveLength(ESSAIS_DISPO);
    expect(r.statut).toBe("tous_pris");
    expect(r.identite.handle).toBe("iiii.jjjj55");
    expect(recues.at(-1)).toEqual(["aaaa.bbbb", "cccc.dddd", "eeee.ffff", "gggg.hhhh"]);
  });

  it("donne le @ sans le lire quand le temps est dépassé", async () => {
    const { tirer } = tirage(["cocoo.lena47", "zofia_m531"]);
    const { lire, lus } = pages({ "cocoo.lena47": true });
    let t = 0;
    const r = await identiteLibreSurTiktok(tirer, async (h) => {
      t += 20_000;
      return lire(h);
    }, { maintenant: () => t });
    expect(r.statut).toBe("delai");
    expect(r.identite.handle).toBe("zofia_m531");
    expect(lus).toEqual(["cocoo.lena47"]);
  });

  it("avec le vrai tirage : le @ donné n'a jamais la racine d'un @ pris sur TikTok", async () => {
    const tirer = (exclues: ReadonlySet<string>) =>
      composerIdentite({ langue: "fr", genre: "femme", labelNom: "smart_girl", racinesPrises: new Set(exclues), nomsPris: new Set(), annee: 2026 });
    for (let i = 0; i < 50; i += 1) {
      const prises: string[] = [];
      // Les trois premières pages lues disent « pris », la quatrième « libre ».
      const r = await identiteLibreSurTiktok(tirer, async (h) => {
        prises.push(h);
        return { existe: prises.length < 4 };
      });
      expect(r.statut).toBe("libre");
      expect(prises.slice(0, 3).map(racineHandle)).not.toContain(racineHandle(r.identite.handle));
      expect(r.identite.handle.length).toBeGreaterThanOrEqual(HANDLE_MIN);
      if (r.identite.handle.length < HANDLE_COURT) expect(r.identite.handle).toMatch(/\d{2,4}$/);
    }
  });
});
