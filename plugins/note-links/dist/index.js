// Website only: turns note references written in italics, such as
//   *6.1 Független mintás t-próba*  or  *6.1*
// into links, plus the note numbers in the "legrövidebb út" box of the home page, and the names of the
// tests in the decision trees and decision tables (home page and 6.0). A paragraph of the home page
// that holds nothing but links gets a class, so styles/custom.scss can show the links as buttons; a
// paragraph with a single link becomes the one big start button.
// The notes in the vault stay plain text, so the Obsidian graph does not change. This plugin
// runs after Quartz has collected the links, so the website's graph and backlinks don't
// change either. A reference whose title doesn't match a note stays plain text and is
// reported in the build log.

const NUMBER = /^\d\.\d(?:\.\d)?$/;
const REFERENCE = /^(\d\.\d(?:\.\d)?)(?: (.+?))?\??$/;

const textOf = (n) => (n.type === "text" ? n.value : (n.children ?? []).map(textOf).join(""));
// same letters, ignoring case and punctuation, so "/" or "–" in a title can't break the match
const plain = (s) => s.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

function link(slug, from, children) {
  const up = "../".repeat(from.split("/").length - 1) || "./";
  return {
    type: "element",
    tagName: "a",
    properties: { href: up + slug, className: ["internal", "internal-link"], "data-slug": slug },
    children,
  };
}

// links inside a reference (a glossary word in the title) are unwrapped: links can't be nested
const unwrapLinks = (nodes) =>
  nodes.flatMap((n) =>
    n.tagName === "a"
      ? unwrapLinks(n.children)
      : [n.children ? { ...n, children: unwrapLinks(n.children) } : n],
  );

function linkNumbers(value, notes, from) {
  return value
    .split(/(\d\.\d(?:\.\d)?)/)
    .filter((part) => part !== "")
    .map((part) => {
      const text = { type: "text", value: part };
      return NUMBER.test(part) && notes.has(part) ? link(notes.get(part).slug, from, [text]) : text;
    });
}

const isLinkRow = (n) =>
  n.tagName === "p" &&
  n.children.filter((c) => c.tagName === "a").length > 1 &&
  n.children.every((c) => c.tagName === "a" || (c.type === "text" && /^[\s·]*$/.test(c.value)));

const isLinkAlone = (n) => n.tagName === "p" && n.children.length === 1 && n.children[0].tagName === "a";

const isRouteBox = (n) =>
  (n.properties?.dataCallout ?? n.properties?.["data-callout"]) !== undefined &&
  textOf(n).includes("legrövidebb út");

function linkRoute(node, notes, from) {
  node.children = node.children.flatMap((c) => {
    if (c.type === "text") return linkNumbers(c.value, notes, from);
    if (c.children && c.tagName !== "a") linkRoute(c, notes, from);
    return [c];
  });
}

// ---- the tests named in the decision tables and decision trees ----
const DECISION_NOTES = ["index", "6.0"];
const TESTS = [
  ["Welch-féle t-próba", "6.1"],
  ["Welch-féle ANOVA", "6.2"],
  ["Kereszttábla", "6.3"],
  ["Mann–Whitney-próba", "6.4"],
  ["Mann–Whitney", "6.4"],
  ["Kruskal–Wallis-próba", "6.4"],
  ["Kruskal–Wallis", "6.4"],
];
const TREE_LABELS = {
  "6.1": "6.1 Független mintás t-próba",
  "6.2": "6.2 Egyszempontos ANOVA",
  "6.3": "6.3 Kereszttábla és khi-négyzet próba",
  "6.4": "6.4 Nemparaméteres alternatívák",
};
const TEST_NAME = new RegExp(`(${TESTS.map(([name]) => name).join("|")})`);
const testNote = new Map(TESTS);

const isDecisionPage = (slug, notes) => DECISION_NOTES.some((n) => (notes.get(n)?.slug ?? n) === slug);

function linkTests(node, notes, from) {
  node.children = node.children.flatMap((c) => {
    if (c.type === "text")
      return c.value
        .split(TEST_NAME)
        .filter((part) => part !== "")
        .map((part) => {
          const text = { type: "text", value: part };
          const note = notes.get(testNote.get(part));
          return note ? link(note.slug, from, [text]) : text;
        });
    if (c.children && c.tagName !== "a") linkTests(c, notes, from);
    return [c];
  });
}

// The trees are drawn in the browser, so their boxes get their links there. A box counts as a
// test if its text names exactly one of them.
const treeScript = (targets) => `
(() => {
  const targets = ${JSON.stringify(targets)};
  const tests = [[/ANOVA/, "6.2"], [/t-próba/, "6.1"], [/Kereszttábla/, "6.3"], [/Mann–Whitney|Kruskal–Wallis/, "6.4"]];
  const pages = ${JSON.stringify(DECISION_NOTES)}.map((n) => (targets[n] ? targets[n].slug : n));
  const SVG = "http://www.w3.org/2000/svg";
  function addLinks() {
    if (!pages.includes(document.body.dataset.slug)) return;
    for (const node of document.querySelectorAll("svg.pele g.pele-node")) {
      if (node.closest("a")) continue;
      const text = node.textContent;
      const hit = tests.filter(([re]) => re.test(text));
      const note = hit.length === 1 && targets[hit[0][1]];
      if (!note) continue;
      const a = document.createElementNS(SVG, "a");
      const url = (document.body.dataset.basepath || "") + "/" + note.slug;
      a.setAttribute("href", url);
      a.setAttribute("class", "tree-link");
      a.setAttribute("aria-label", note.title);
      // keep the tree's own click and drag handling, and Quartz's router, away from this link
      a.addEventListener("pointerdown", (e) => e.stopPropagation());
      a.addEventListener("mousedown", (e) => e.stopPropagation());
      a.addEventListener("click", (e) => {
        e.stopPropagation();
        if (e.ctrlKey || e.metaKey || e.shiftKey || !window.spaNavigate) return;
        e.preventDefault();
        window.spaNavigate(new URL(url, location.href));
      });
      node.replaceWith(a);
      a.append(node);
    }
  }
  let observer;
  document.addEventListener("nav", () => {
    observer?.disconnect();
    if (!pages.includes(document.body.dataset.slug)) return;
    addLinks();
    observer = new MutationObserver(addLinks); // drawn later, and redrawn when the theme changes
    observer.observe(document.body, { childList: true, subtree: true });
  });
})();
`;

function collectNotes(ctx) {
  const notes = new Map();
  for (const slug of ctx.allSlugs) {
    const name = slug.split("/").pop();
    const m = name.match(/^(\d\.\d(?:\.\d)?)-(.+)$/);
    if (m && !/\.\w+$/.test(m[2])) notes.set(m[1], { slug, title: plain(m[2]) });
  }
  return notes;
}

export const NoteLinks = () => ({
  name: "NoteLinks",
  htmlPlugins(ctx) {
    const notes = collectNotes(ctx);
    return [
      () => (tree, file) => {
        const from = file.data.slug;
        const decision = isDecisionPage(from, notes);
        const visit = (node) => {
          for (const child of node.children ?? []) {
            if (decision && child.tagName === "td") linkTests(child, notes, from);
            if (["a", "code", "pre"].includes(child.tagName)) continue;
            if (from === "index" && isLinkAlone(child)) {
              child.properties.className = ["home-start"];
              continue;
            }
            if (from === "index" && isLinkRow(child)) {
              child.properties.className = ["home-buttons"];
              child.children = child.children.filter((c) => c.tagName === "a");
              continue;
            }
            if (child.tagName === "em") {
              const text = textOf(child).trim();
              const m = text.match(REFERENCE);
              const note = m && notes.get(m[1]);
              if (note && note.slug !== from) {
                if (!m[2] || plain(m[2]) === note.title) {
                  child.children = [link(note.slug, from, unwrapLinks(child.children))];
                  continue;
                }
                console.warn(`[note-links] no matching note: "${text}" in ${from}`);
              }
            }
            if (from === "index" && isRouteBox(child)) {
              linkRoute(child, notes, from);
              continue;
            }
            visit(child);
          }
        };
        visit(tree);
      },
    ];
  },
  externalResources(ctx) {
    const targets = {};
    for (const [n, { slug }] of collectNotes(ctx))
      if (["6.0", "6.1", "6.2", "6.3", "6.4"].includes(n)) targets[n] = { slug, title: TREE_LABELS[n] };
    return { js: [{ script: treeScript(targets), loadTime: "afterDOMReady", contentType: "inline" }] };
  },
});

export default NoteLinks;
