// La session se lit sans charger Supabase.
export const connecte = () => Object.keys(localStorage).some((cle) => /^sb-.+-auth-token$/.test(cle));

// Écrit dans chaque page, à la suite de l'en-tête : le bon libellé s'affiche avant que l'application ne charge.
// Son empreinte est dans vercel.json, sinon le navigateur le refuse. seo.test.tsx vérifie qu'elle correspond.
export const SCRIPT_SESSION = `if(Object.keys(localStorage).some(k=>/^sb-.+-auth-token$/.test(k)))document.querySelectorAll('.entete a[href="/app"]').forEach(a=>{a.textContent="Mon espace"})`;
