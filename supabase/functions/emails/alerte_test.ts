import { assertEquals } from "jsr:@std/assert@1";
import { decider, INTERVALLE_ALERTE_MS, motifs, SEUIL_CREDITS, SEUIL_FILE } from "./alerte.ts";

const t0 = new Date("2026-12-09T10:00:00Z");

Deno.test("motifs : sans crédit, crédits bas, file", () => {
  assertEquals(motifs({ credits: 0, sansCredit: true, enFileDus: 0 }), ["sans_credit"]);
  assertEquals(motifs({ credits: SEUIL_CREDITS - 1, sansCredit: false, enFileDus: 0 }), ["credits_bas"]);
  assertEquals(motifs({ credits: 24910, sansCredit: false, enFileDus: SEUIL_FILE + 1 }), ["file"]);
  assertEquals(motifs({ credits: null, sansCredit: false, enFileDus: 3 }), []);
});

Deno.test("decider : rien quand tout va bien", () => {
  const r = decider({ credits: 24910, sansCredit: false, enFileDus: 4 }, null, t0);
  assertEquals(r.texte, null);
  assertEquals(r.etat.en_cours, false);
});

Deno.test("decider : alerte une fois, pas avant 6 h, puis retour à la normale", () => {
  const panne = { credits: 0, sansCredit: true, enFileDus: 300 };
  const a = decider(panne, null, t0);
  assertEquals(a.texte?.includes("plus de crédit"), true);
  assertEquals(a.texte?.includes("300 emails bloqués"), true);
  const b = decider(panne, a.etat, new Date(t0.getTime() + 10 * 60_000));
  assertEquals(b.texte, null);
  const c = decider(panne, b.etat, new Date(t0.getTime() + INTERVALLE_ALERTE_MS));
  assertEquals(c.texte !== null, true);
  const d = decider({ credits: 24910, sansCredit: false, enFileDus: 0 }, c.etat, new Date(t0.getTime() + INTERVALLE_ALERTE_MS + 60_000));
  assertEquals(d.texte?.startsWith("✅"), true);
  const e = decider({ credits: 24910, sansCredit: false, enFileDus: 0 }, d.etat, new Date(t0.getTime() + INTERVALLE_ALERTE_MS + 120_000));
  assertEquals(e.texte, null);
});

Deno.test("decider : un nouveau motif part même si un autre vient d'être signalé", () => {
  const a = decider({ credits: 1000, sansCredit: false, enFileDus: 0 }, null, t0);
  assertEquals(a.texte?.includes("1000 crédits"), true);
  const b = decider({ credits: 900, sansCredit: false, enFileDus: 200 }, a.etat, new Date(t0.getTime() + 60_000));
  assertEquals(b.texte?.includes("200 emails bloqués"), true);
});
