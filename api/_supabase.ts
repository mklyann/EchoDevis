import { createClient } from "@supabase/supabase-js";

// Clé service : contourne les règles d'accès, à n'utiliser que côté serveur.
export const admin = () =>
  createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
