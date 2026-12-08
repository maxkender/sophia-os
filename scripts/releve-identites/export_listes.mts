import { NOMS_PAR_LANGUE } from "../../supabase/functions/_shared/persona_donnees.ts";
import { writeFileSync } from "node:fs";
writeFileSync(process.argv[2], JSON.stringify(NOMS_PAR_LANGUE));
