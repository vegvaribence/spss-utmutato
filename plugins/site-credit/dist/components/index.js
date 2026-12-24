// The author's name and an address for reporting mistakes, at the end of every page. Both come
// from quartz.config.yaml; the one that is empty is left out, and with both empty nothing shows.
import { jsx, jsxs } from "preact/jsx-runtime";

export const SiteCredit = ({ name, email } = {}) => {
  const author = (name ?? "").trim();
  const address = (email ?? "").trim();
  const Credit = ({ fileData }) => {
    if (!author && !address) return null;
    const subject = encodeURIComponent(`SPSS útmutató: ${fileData.frontmatter?.title ?? ""}`);
    return jsxs("p", {
      class: "site-credit",
      children: [
        author && jsx("span", { children: `Készítette: ${author}` }),
        address &&
          jsxs("span", {
            children: ["Hibát találtál? Írd meg: ", jsx("a", { href: `mailto:${address}?subject=${subject}`, children: address })],
          }),
      ],
    });
  };
  Credit.css = `
.site-credit {
  display: flex;
  flex-wrap: wrap;
  gap: 0.3rem 1.5rem;
  margin: 2rem 0 0;
  color: var(--darkgray);
  overflow-wrap: anywhere;
}`;
  return Credit;
};
