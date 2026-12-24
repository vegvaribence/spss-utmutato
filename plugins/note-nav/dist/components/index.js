// Előző / Következő at the end of every numbered note.
// Without a route: the notes in number order, leaving out the optional ones (x.y.z notes, titles
// with "(opcionális)") and the glossary. That version is in the page itself, no script needed.
// With a route: once the reader opens a note from their Útvonaltervező list, or opens a teacher's
// link, the script below switches to the order of that route. The journey-planner plugin writes
// the route into the browser (FOLLOW_KEY); a note outside the route gets its nearest neighbours.
import { jsx, jsxs } from "preact/jsx-runtime";

const NUMBER = /^(\d+(?:\.\d+)+)\s/;
const optional = (n, title) => n === "4.0" || n.split(".").length > 2 || title.includes("(opcionális)");
const compare = (a, b) => a.localeCompare(b, "en", { numeric: true });

function item(dir, target) {
  return jsxs("a", {
    class: `note-nav-link note-nav-${dir}`,
    href: target.href,
    rel: dir,
    children: [
      jsx("span", { children: dir === "prev" ? "← Előző" : "Következő →" }),
      jsx("strong", { children: target.title }),
    ],
  });
}

const script = `
(() => {
  const FOLLOW_KEY = "spss-kovetett-utvonal";
  const NUMBER = /^(\\d+(?:\\.\\d+)+)\\s/;
  const compare = (a, b) => a.localeCompare(b, "en", { numeric: true });
  const make = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const readRoute = () => {
    try {
      const r = JSON.parse(localStorage.getItem(FOLLOW_KEY) || "null");
      return r && Array.isArray(r.notes) ? r : null;
    } catch {
      return null;
    }
  };

  async function setup() {
    const nav = document.querySelector(".note-nav");
    const route = nav && readRoute();
    if (!route) return;
    const index = await fetchData;
    if (!nav.isConnected) return;
    const pages = new Map();
    for (const slug in index) {
      const m = NUMBER.exec(index[slug].title || "");
      if (m && !pages.has(m[1])) pages.set(m[1], { slug, title: index[slug].title });
    }
    const list = route.notes.filter((n) => pages.has(n)).sort(compare);
    if (!list.length) return;
    const here = nav.dataset.number;
    const at = list.indexOf(here);
    const prev = list.filter((n) => compare(n, here) < 0).pop();
    const next = list.find((n) => compare(n, here) > 0);
    const base = document.body.dataset.basepath || "";

    const original = Array.from(nav.childNodes);
    const head = make("p", "note-nav-route");
    const name = make("a", "", route.name || "A te útvonalad");
    name.href = base + "/" + nav.dataset.planner;
    const place = at < 0 ? "ez a jegyzet nincs benne" : at + 1 + "/" + list.length + (next ? "" : ", ez az utolsó jegyzet");
    const leave = make("button", "", "Kilépés az útvonalból");
    leave.type = "button";
    leave.addEventListener("click", () => {
      try {
        localStorage.removeItem(FOLLOW_KEY);
      } catch {}
      nav.replaceChildren(...original);
      document.querySelector(".route-bar")?.remove();
      document.dispatchEvent(new CustomEvent("spss-route-left"));
    });
    head.append("🧭 ", name, " · " + place, leave);

    const links = make("div", "note-nav-links");
    const add = (dir, label, n) => {
      if (!n) return;
      const a = make("a", "note-nav-link note-nav-" + dir);
      a.rel = dir;
      a.href = base + "/" + pages.get(n).slug;
      a.append(make("span", "", label), make("strong", "", pages.get(n).title));
      links.append(a);
    };
    add("prev", "← Előző", prev);
    add("next", "Következő →", next);
    nav.replaceChildren(head, links);

    // the same at the top of the note: the place in the route and the next note
    document.querySelector(".route-bar")?.remove();
    if (at < 0) return;
    const bar = make("div", "route-bar");
    const label = make("a", "", route.name || "A te útvonalad");
    label.href = name.href;
    const count = make("span", "route-bar-place", at + 1 + "/" + list.length);
    const meter = make("div", "route-bar-meter");
    meter.setAttribute("aria-hidden", "true");
    meter.append(make("i"));
    meter.firstChild.style.width = ((at + 1) / list.length) * 100 + "%";
    const text = make("p");
    text.append("🧭 ", label, " · ", count);
    bar.append(text);
    if (next) {
      const go = make("a", "route-bar-next", "Következő →");
      go.href = base + "/" + pages.get(next).slug;
      go.title = pages.get(next).title;
      bar.append(go);
    }
    bar.append(meter);
    document.querySelector(".center > .page-header")?.prepend(bar);
  }
  document.addEventListener("nav", () => void setup());
})();
`;

const css = `
.note-nav {
  margin: 2rem 0 1rem;
}
.note-nav-route {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0 0.35rem;
  margin: 0 0 0.6rem;
  color: var(--darkgray);
}
.note-nav-route a {
  overflow-wrap: anywhere;
}
.note-nav-route button {
  margin-left: auto;
  padding: 0.2rem 0;
  border: 0;
  background: none;
  color: var(--darkgray);
  font: inherit;
  font-size: 0.85rem;
  text-decoration: underline;
  cursor: pointer;
}
.route-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  margin: 0 0 1.5rem;
}
.route-bar p {
  margin: 0;
  overflow-wrap: anywhere;
}
.route-bar-place {
  font-weight: 700;
  color: var(--dark);
}
.route-bar-next {
  padding: 0.3rem 0.8rem;
  border: 1px solid var(--secondary);
  border-radius: 8px;
}
.route-bar-meter {
  flex: 0 0 100%;
  height: 6px;
  border-radius: 3px;
  background: var(--lightgray);
  overflow: hidden;
}
.route-bar-meter i {
  display: block;
  height: 100%;
  background: var(--secondary);
}
.note-nav-links {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.8rem;
}
.note-nav-link {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  padding: 0.7rem 0.9rem;
  border: 1px solid var(--gray);
  border-radius: 8px;
  line-height: 1.4;
}
.note-nav-link:hover {
  border-color: var(--secondary);
  background: color-mix(in srgb, var(--secondary) 8%, transparent);
}
.note-nav-link span {
  font-size: 0.85rem;
  font-weight: 400;
  color: var(--darkgray);
}
.note-nav-link strong {
  color: var(--secondary);
}
.note-nav-next {
  grid-column: 2;
  text-align: right;
}
@media all and (max-width: 600px) {
  .note-nav-links {
    grid-template-columns: 1fr;
  }
  .note-nav-next {
    grid-column: 1;
    grid-row: 1;
  }
}
`;

export const NoteNav = (opts) => {
  const planner = opts?.planner ?? "útvonaltervező";
  const Nav = ({ fileData, allFiles }) => {
    const here = NUMBER.exec(fileData.frontmatter?.title ?? "")?.[1];
    if (!here) return null;
    const root = "../".repeat(fileData.slug.split("/").length - 1) || "./";
    const notes = [];
    for (const f of allFiles) {
      const title = f.frontmatter?.title ?? "";
      const n = NUMBER.exec(title)?.[1];
      if (n && !optional(n, title)) notes.push({ n, title, href: root + f.slug });
    }
    notes.sort((a, b) => compare(a.n, b.n));
    const prev = notes.filter((x) => compare(x.n, here) < 0).at(-1);
    const next = notes.find((x) => compare(x.n, here) > 0);
    return jsx("nav", {
      class: "note-nav",
      "aria-label": "Előző és következő jegyzet",
      "data-number": here,
      "data-planner": planner,
      children: jsxs("div", {
        class: "note-nav-links",
        children: [prev && item("prev", prev), next && item("next", next)],
      }),
    });
  };
  Nav.css = css;
  Nav.afterDOMLoaded = script;
  return Nav;
};
