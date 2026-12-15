import { supabase } from "@/lib/supabase/client";

export function signInWithPassword(email: string, password: string) {
  return supabase.auth.signInWithPassword({ email, password });
}

/**
 * 14/12 : beaucoup de posteurs se connectaient avec leur email perso (donné sur « Set my password ») au lieu
 * de leur login @sophia.com. Si la connexion directe échoue, manage-users essaie le login lié à cet email perso
 * et rend la session seulement si le mot de passe est bon. true si connecté.
 */
export async function signInWithPersonalEmail(email: string, password: string): Promise<boolean> {
  const e = email.trim().toLowerCase();
  if (!e.includes("@") || e.endsWith("@sophia.com")) return false;
  const { data, error } = await supabase.functions.invoke("manage-users", {
    body: { action: "connexion_email_perso", email: e, password },
  });
  const d = (data ?? {}) as { ok?: boolean; access_token?: string; refresh_token?: string };
  if (error || !d.ok || !d.access_token || !d.refresh_token) return false;
  const { error: errSession } = await supabase.auth.setSession({ access_token: d.access_token, refresh_token: d.refresh_token });
  return !errSession;
}

// display_name is read back by the handle_new_user() trigger to provision the
// creator's public.creators row (see migration 0003).
export function signUpWithPassword(
  email: string,
  password: string,
  displayName: string,
) {
  return supabase.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName } },
  });
}

export function signOut() {
  return supabase.auth.signOut();
}
