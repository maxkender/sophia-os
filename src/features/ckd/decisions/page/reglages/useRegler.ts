import { useMutation, useQueryClient } from "@tanstack/react-query";

import { reglerCkd } from "@/features/ckd/api";
import { CLE } from "@/features/ckd/decisions/page/constantes";

export function useRegler() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (v: { cle: string; pays: string | null; labelId: string | null; valeur: unknown }) =>
      reglerCkd(v.cle, v.pays, v.labelId, v.valeur),
    onSettled: () => queryClient.invalidateQueries({ queryKey: CLE }),
  });
}
