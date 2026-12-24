// Website only: every note showed its title twice, first the numbered file name
// ("6.1 Független mintás t-próba") and then the note's own first heading
// ("📊 Független mintás t-próba (Independent-Samples T Test)"). This plugin removes that first
// heading, before the contents list is made, and keeps what it adds to the title as a subtitle
// ("Independent-Samples T Test"). The notes in the vault don't change.
// The home page keeps its own heading; there styles/custom.scss hides the file name instead. The
// homeTitle option replaces the file name ("00 Kezdőlap") in the browser tab, in shared links and in
// the file list.
// The titles option renames other notes on the website in the same way; a link that shows the old
// name shows the new one.
// Boxes meant only for readers in Obsidian (> [!utvonal-obsidian]) are left out of the website, so
// the search doesn't find them either.

export { NoteSubtitle } from "./components/index.js";

const textOf = (n) => n.value ?? (n.children ?? []).map(textOf).join("");
const plain = (s) => s.normalize("NFC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");

// (Quartz has already turned the boxes into callouts at this point)
const isObsidianOnly = (n) => n.data?.hProperties?.["data-callout"] === "utvonal-obsidian";

export function subtitleOf(title, heading) {
  // without the emoji (also "6️⃣") at the start of the heading, and the number of the title
  const h = heading.replace(/^(?:[\d#*]\uFE0F?\u20E3|[^\p{L}\p{N}])+/u, "").trim();
  const t = title.replace(/^\d+(?:\.\d+)*\s+/, "").trim();
  if (!h || plain(h) === plain(t)) return "";
  const parts = [...h.matchAll(/\(([^()]+)\)/g)].map((m) => m[1]);
  let sub = h;
  if (parts.length && plain(h.replace(/\([^()]+\)/g, "")) === plain(t)) sub = parts.at(-1);
  else if (h.toLowerCase().startsWith(t.toLowerCase())) sub = h.slice(t.length).replace(/^[\s?!:–-]+/, "");
  return sub.charAt(0).toUpperCase() + sub.slice(1);
}

function renameLinks(node, titles) {
  for (const child of node.children ?? []) {
    if (node.type === "link" && child.type === "text") child.value = titles[child.value] ?? child.value;
    renameLinks(child, titles);
  }
}

export const NoteTitle = ({ homeTitle, titles = {} } = {}) => ({
  name: "NoteTitle",
  markdownPlugins() {
    return [
      () => (tree, file) => {
        tree.children = tree.children.filter((n) => !isObsidianOnly(n));
        if (file.data.slug === "index") {
          if (homeTitle) file.data.frontmatter.title = homeTitle;
          return;
        }
        renameLinks(tree, titles);
        const data = file.data.frontmatter;
        if (data) data.title = titles[data.title] ?? data.title;
        const at = tree.children.findIndex((n) => !["yaml", "toml"].includes(n.type));
        const h = tree.children[at];
        if (h?.type !== "heading" || h.depth !== 1) return;
        const title = data?.title ?? "";
        file.data.noteSubtitle = subtitleOf(title, textOf(h));
        tree.children.splice(at, 1);
      },
    ];
  },
});

export default NoteTitle;
