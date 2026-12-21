import { expect, it } from "vitest";
import { pageDesinscription } from "./_page.js";

it("affiche le nom de l'entreprise sans laisser passer de HTML", () => {
  const html = pageDesinscription("C'est noté.", "<script>alert(1)</script> & Fils");
  expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt; &amp; Fils");
  expect(html).not.toContain("<script>");
});
