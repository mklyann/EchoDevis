import { ReactNode, useState } from "react";

// Le logo de l'entreprise, ou `sinon` s'il n'y en a pas ou si son adresse ne répond plus.
export default function LogoClient({ url, sinon }: { url?: string | null; sinon: ReactNode }) {
  const [absente, setAbsente] = useState("");
  return url && url !== absente ? <img className="logo-client" src={url} alt="" onError={() => setAbsente(url)} /> : <>{sinon}</>;
}
