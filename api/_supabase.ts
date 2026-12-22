import { createClient } from "@supabase/supabase-js";

// Clé service : contourne les règles d'accès, à n'utiliser que côté serveur.
export const admin = () =>
  createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });

// Compte qui fait la demande, d'après son jeton de session.
export async function compteConnecte(request: Request, db: ReturnType<typeof admin>) {
  const jeton = request.headers.get("authorization")?.replace(/^Bearer /, "") ?? "";
  return jeton ? (await db.auth.getUser(jeton)).data.user : null;
}
