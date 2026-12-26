// Website only: a tick at the end of every main section ("## …") of the numbered notes, so students
// can mark what they have finished. This part wraps each section in <section class="part"> and adds
// the (still hidden) tick; the script in ./components/index.js shows it and remembers the ticks.
// Left out: the sources, the glossary (4.0), and pages without a number (home, chapters, planner).
// A note with fewer than two such sections gets one tick for the whole note, from its first line.
// It runs after note-links, and after the search text and the reading time are made.

export { SectionTicks } from "./components/index.js";

const NUMBER = /^(\d+(?:\.\d+)+)\s/;
const SKIP_NOTES = ["4.0"];
const SKIP_SECTIONS = ["Források"];

const textOf = (n) => (n.type === "text" ? n.value : (n.children ?? []).map(textOf).join(""));
const element = (tagName, properties, children = []) => ({ type: "element", tagName, properties, children });

// Quartz may put every block in its own <div class="el-…">
const inner = (n) => {
  const cls = [n.properties?.className ?? n.properties?.class ?? []].flat().join(" ");
  return n.tagName === "div" && /^el-/.test(cls) ? n.children.find((c) => c.type === "element") : n;
};
const headingOf = (n) => (/^h[12]$/.test(inner(n)?.tagName ?? "") ? inner(n) : null);
const isRule = (n) => inner(n)?.tagName === "hr";
const isBlank = (n) => n.type === "text" && !n.value.trim();

function part(id, title, label, nodes) {
  // a dividing line at the end stays outside the green area
  let end = nodes.length;
  while (end && (isBlank(nodes[end - 1]) || isRule(nodes[end - 1]))) end--;
  const tick = element("label", { className: ["part-tick"], hidden: true }, [
    element("input", { type: "checkbox", ariaLabel: title ? `${label}: ${title}` : label }),
    element("span", {}, [{ type: "text", value: label }]),
  ]);
  const section = element("section", { className: ["part"], "data-part": id }, [...nodes.slice(0, end), tick]);
  return [section, ...nodes.slice(end)];
}

export function wrapSections(blocks) {
  const groups = [{ heading: null, nodes: [] }];
  for (const n of blocks) {
    const heading = headingOf(n);
    if (heading) groups.push({ heading, nodes: [] });
    groups.at(-1).nodes.push(n);
  }
  const counts = (g) => g.heading && !SKIP_SECTIONS.includes(textOf(g.heading).trim());
  if (groups.filter(counts).length < 2) {
    const at = groups.findIndex((g) => g.heading && !counts(g)); // the sources
    const note = at < 0 ? groups : groups.slice(0, at);
    const rest = at < 0 ? [] : groups.slice(at);
    const nodes = (list) => list.flatMap((g) => g.nodes);
    return [...part("jegyzet", "", "Kész ezzel a jegyzettel", nodes(note)), ...nodes(rest)];
  }
  return groups.flatMap((g) =>
    counts(g)
      ? part(String(g.heading.properties.id), textOf(g.heading).trim(), "Kész ezzel a résszel", g.nodes)
      : g.nodes,
  );
}

export const SectionTicksTransformer = () => ({
  name: "SectionTicks",
  htmlPlugins() {
    return [
      () => (tree, file) => {
        const number = NUMBER.exec(file.data.frontmatter?.title ?? "")?.[1];
        if (number && !SKIP_NOTES.includes(number)) tree.children = wrapSections(tree.children);
      },
    ];
  },
});

export default SectionTicksTransformer;
