// Website only: turns note references written in italics, such as
//   *6.1 Független mintás t-próba*  or  *6.1*
// into links, plus the note numbers in the "Kezdd itt" box of the home page.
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

const isRouteBox = (n) =>
  (n.properties?.dataCallout ?? n.properties?.["data-callout"]) !== undefined &&
  textOf(n).includes("Kezdd itt");

function linkRoute(node, notes, from) {
  node.children = node.children.flatMap((c) => {
    if (c.type === "text") return linkNumbers(c.value, notes, from);
    if (c.children && c.tagName !== "a") linkRoute(c, notes, from);
    return [c];
  });
}

export const NoteLinks = () => ({
  name: "NoteLinks",
  htmlPlugins(ctx) {
    const notes = new Map();
    for (const slug of ctx.allSlugs) {
      const name = slug.split("/").pop();
      const m = name.match(/^(\d\.\d(?:\.\d)?)-(.+)$/);
      if (m && !/\.\w+$/.test(m[2])) notes.set(m[1], { slug, title: plain(m[2]) });
    }
    return [
      () => (tree, file) => {
        const from = file.data.slug;
        const visit = (node) => {
          for (const child of node.children ?? []) {
            if (["a", "code", "pre"].includes(child.tagName)) continue;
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
});

export default NoteLinks;
