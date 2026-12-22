import { admin } from "./_supabase.js";
import { envoyerCourriel } from "./_courriel.js";
import { VALIDITE_MINUTES, emailValide } from "../src/lib/connexion.js";
import { SITE } from "../src/lib/site.js";

const reponse = (corps: object, status = 200) => Response.json(corps, { status });

function message(lien: string, code: string) {
  const texte = `Bonjour,

Pour vous connecter à ÉchoDevis, ouvrez ce lien :
${lien}

Ou recopiez ce code à ${code.length} chiffres sur la page de connexion : ${code}

Le lien et le code sont valables ${VALIDITE_MINUTES} minutes et ne servent qu'une fois. Si vous avez demandé plusieurs e-mails, utilisez le dernier.

Si vous n'avez pas demandé cet e-mail, ignorez-le.`;
  const html = `<!doctype html>
<html lang="fr">
<body style="margin:0;padding:24px;background:#fcf8f2;color:#0b1b3a;font:16px/1.5 Arial,sans-serif">
<div style="max-width:480px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px">
<strong style="font-size:18px">ÉchoDevis</strong>
<p style="margin:20px 0">Bonjour,<br>voici de quoi vous connecter à votre espace.</p>
<p style="margin:0 0 24px"><a href="${lien.replace("&", "&amp;")}" style="display:inline-block;padding:12px 24px;border-radius:999px;background:#d1a557;color:#0b1b3a;font-weight:bold;text-decoration:none">Se connecter</a></p>
<p style="margin:0 0 4px">Ou recopiez ce code à ${code.length} chiffres sur la page de connexion :</p>
<p style="margin:0 0 24px;font-size:30px;font-weight:bold;letter-spacing:6px">${code}</p>
<p style="margin:0;font-size:14px;color:#55607a">Le lien et le code sont valables ${VALIDITE_MINUTES} minutes et ne servent qu'une fois. Si vous avez demandé plusieurs e-mails, utilisez le dernier.<br><br>Si vous n'avez pas demandé cet e-mail, ignorez-le.</p>
</div>
</body>
</html>`;
  return { objet: "Votre lien de connexion ÉchoDevis", texte, html };
}

// Notre propre e-mail de connexion, à la place de celui de Supabase : il contient un code, et les limites sont les nôtres.
export async function POST(request: Request) {
  const { email: saisi } = (await request.json().catch(() => null)) ?? {};
  const email = typeof saisi === "string" ? saisi.trim().toLowerCase() : "";
  if (!emailValide(email)) return reponse({ code: "email_address_invalid" }, 400);
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) return reponse({ code: "non_configure" }, 503);

  const db = admin();
  // Vercel écrit lui-même cet en-tête, le visiteur ne peut pas le falsifier.
  const { data: attente, error } = await db.rpc("demander_connexion", { p_email: email, p_ip: request.headers.get("x-real-ip") ?? "" });
  if (error) {
    console.error(error);
    return reponse({ code: "non_configure" }, 503);
  }
  if (attente > 0) return reponse({ code: "trop_de_demandes", attente }, 429);

  const { data, error: refus } = await db.auth.admin.generateLink({ type: "magiclink", email });
  if (refus) {
    console.error(refus);
    return reponse({ code: refus.code }, 400);
  }
  // Après le # : le jeton n'est jamais envoyé au serveur, donc jamais écrit dans ses journaux.
  const lien = `${SITE}/app#${new URLSearchParams({ jeton: data.properties.hashed_token, email })}`;
  try {
    await envoyerCourriel({ nom: "ÉchoDevis", a: email, ...message(lien, data.properties.email_otp) });
  } catch (e) {
    console.error(e);
    return reponse({ code: "envoi_impossible" }, 502);
  }
  return reponse({ chiffres: data.properties.email_otp.length });
}
