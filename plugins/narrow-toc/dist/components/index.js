// "Ezen az oldalon": below 1200 px the contents list of the right sidebar is not shown, and it is
// tucked away while the reader follows a route (calm-view), so there a floating button opens the
// same list. The list closes after a click on a heading, on Esc and on
// a click outside it. The table-of-contents script marks the headings already reached
// (a[data-for].in-view), so the last marked one is where the reader is.
import { jsx, jsxs } from "preact/jsx-runtime";

const script = `
(() => {
  const list = () => document.querySelector(".page-header .narrow-toc[open]");
  document.addEventListener("click", (e) => {
    const open = list();
    if (open && (e.target.closest?.(".narrow-toc a") || !open.contains(e.target))) open.open = false;
  });
  document.addEventListener("keydown", (e) => {
    const open = list();
    if (e.key !== "Escape" || !open) return;
    open.open = false;
    open.querySelector("summary").focus();
  });
})();
`;

const css = `
.narrow-toc {
  display: none;
}
/* wide screens: only while the contents list is tucked away */
@media all and (min-width: 1201px) {
  body:not(.on-route) .page-header .narrow-toc,
  body:has(.sidebar.right.calm-open) .page-header .narrow-toc {
    display: none;
  }
}
@media all {
  .page-header .narrow-toc {
    display: block;
    position: fixed;
    right: 1rem;
    bottom: 1rem;
    z-index: 2;
    font-size: 1rem;
  }
  /* the open file list (phones) and the open search cover the page */
  html.mobile-no-scroll .narrow-toc,
  body:has(.search-container.active) .narrow-toc {
    display: none;
  }
  .narrow-toc > summary {
    list-style: none;
    box-sizing: border-box;
    width: max-content;
    max-width: calc(100vw - 2rem);
    margin-left: auto;
    padding: 0.6rem 1rem;
    border: 1px solid var(--gray);
    border-radius: 999px;
    background: var(--light);
    color: var(--dark);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
    font-weight: 600;
    line-height: 1.3;
    cursor: pointer;
  }
  .narrow-toc > summary::-webkit-details-marker {
    display: none;
  }
  .narrow-toc > summary:hover,
  .narrow-toc[open] > summary {
    border-color: var(--secondary);
    color: var(--secondary);
  }
  .narrow-toc > nav {
    position: absolute;
    right: 0;
    bottom: calc(100% + 0.5rem);
    box-sizing: border-box;
    width: min(24rem, calc(100vw - 2rem));
    max-height: min(32rem, calc(100vh - 11rem));
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 0.5rem 0;
    border: 1px solid var(--gray);
    border-radius: 10px;
    background: var(--light);
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.25);
  }
  .narrow-toc ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .narrow-toc li {
    margin: 0;
  }
  .narrow-toc li a {
    display: block;
    padding: 0.5rem 1rem;
    border-left: 3px solid transparent;
    color: var(--darkgray);
    font-weight: 400;
    line-height: 1.4;
    overflow-wrap: anywhere;
  }
  .narrow-toc li.depth-1 a { padding-left: 2rem; }
  .narrow-toc li.depth-2 a { padding-left: 3rem; }
  .narrow-toc li a:hover,
  .narrow-toc li a:focus-visible {
    background: var(--lightgray);
  }
  .narrow-toc li:has(> a.in-view):not(:has(~ li > a.in-view)) > a {
    border-left-color: var(--secondary);
    color: var(--dark);
    font-weight: 600;
  }
}
@media print {
  .page-header .narrow-toc {
    display: none;
  }
}
`;

export const NarrowToc = () => {
  const Toc = ({ fileData }) =>
    fileData.toc?.length > 1
      ? jsxs("details", {
          class: "narrow-toc",
          children: [
            jsx("summary", { children: "☰ Ezen az oldalon" }),
            jsx("nav", {
              "aria-label": "Ezen az oldalon",
              children: jsx("ul", {
                children: fileData.toc.map(({ depth, slug, text }) =>
                  jsx("li", {
                    class: `depth-${depth}`,
                    children: jsx("a", { href: `#${slug}`, "data-for": slug, children: text }),
                  }),
                ),
              }),
            }),
          ],
        })
      : null;
  Toc.css = css;
  Toc.afterDOMLoaded = script;
  return Toc;
};
