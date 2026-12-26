// The ticks at the end of the sections (the HTML comes from ../index.js). They are kept only in this
// browser, by note number: { "6.1": { parts: ["…"], of: 7 } }. The journey-planner plugin reads the
// same key for the ✓ marks and the "4/20 kész" line of its list.

const script = `
(() => {
  const KEY = "spss-kesz-reszek";
  const read = () => {
    try {
      const all = JSON.parse(localStorage.getItem(KEY) || "{}");
      return all && typeof all === "object" && !Array.isArray(all) ? all : {};
    } catch {
      return {};
    }
  };
  const write = (all) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(all));
      return true;
    } catch {
      return false;
    }
  };

  function setup() {
    const parts = Array.from(document.querySelectorAll(".center article section.part"));
    const number = document.querySelector(".note-nav")?.dataset.number;
    // no ticks where the browser does not let us remember them
    if (!parts.length || !number || !write(read())) return;
    const ids = parts.map((p) => p.dataset.part);

    const save = (id, on) => {
      const all = read();
      const first = !Object.keys(all).length;
      const done = new Set(Array.isArray(all[number]?.parts) ? all[number].parts : []);
      if (on) done.add(id);
      else done.delete(id);
      // the note may have changed since the last visit: keep only the sections it has now
      const kept = ids.filter((x) => done.has(x));
      if (kept.length) all[number] = { parts: kept, of: ids.length };
      else delete all[number];
      write(all);
      return first;
    };

    const show = () => {
      const done = read()[number]?.parts;
      for (const p of parts) {
        const on = Array.isArray(done) && done.includes(p.dataset.part);
        p.classList.toggle("done", on);
        p.querySelector(":scope > .part-tick > input").checked = on;
        // the same section in the contents lists (right sidebar and "Ezen az oldalon")
        for (const a of document.querySelectorAll(".toc a[data-for], .narrow-toc a[data-for]"))
          if (a.dataset.for === p.dataset.part) a.classList.toggle("toc-done", on);
      }
    };

    for (const p of parts) {
      const tick = p.querySelector(":scope > .part-tick");
      const box = tick.querySelector("input");
      tick.hidden = false;
      box.onchange = () => {
        const first = save(p.dataset.part, box.checked);
        show();
        p.querySelector(":scope > .part-saved")?.remove();
        if (!first || !box.checked) return;
        const note = document.createElement("span");
        note.className = "part-saved";
        note.setAttribute("role", "status");
        p.append(note);
        note.textContent = "Ez a böngésző megjegyzi. Ha újra rákattintasz, visszavonod.";
      };
    }
    show();
  }

  document.addEventListener("nav", setup);
  // ticked in another tab
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) setup();
  });
})();
`;

const css = `
:root {
  --done: oklch(0.5 0.11 155);
  --done-tint: color-mix(in oklch, oklch(0.72 0.14 155) 9%, var(--light));
}
:root[saved-theme="dark"] {
  --done: oklch(0.76 0.12 155);
  --done-tint: color-mix(in oklch, oklch(0.72 0.14 155) 11%, var(--light));
}
.part {
  margin: 0.9rem -1rem;
  padding: 0.5rem 1rem 0.7rem calc(1rem - 3px);
  border-left: 3px solid transparent;
  border-radius: 0 8px 8px 0;
  transition: background-color 0.2s ease-in-out, border-color 0.2s ease-in-out;
}
.part.done {
  border-left-color: var(--done);
  background: var(--done-tint);
}
.part > :is(h2, .el-h2):first-child,
.part > .el-h2:first-child > h2 {
  margin-top: 0.4rem;
}
.part-tick {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  box-sizing: border-box;
  width: max-content;
  max-width: 100%;
  min-height: 44px;
  margin-top: 0.6rem;
  color: var(--darkgray);
  line-height: 1.4;
  cursor: pointer;
}
.part-tick[hidden] {
  display: none;
}
.part-tick > input[type="checkbox"] {
  flex: none;
  width: 20px;
  height: 20px;
  margin: 0;
  transform: none;
  border-color: var(--darkgray);
  border-radius: 4px;
  cursor: pointer;
}
.part-tick > input[type="checkbox"]:checked {
  border-color: var(--done);
  background-color: var(--done);
}
.part-tick > input[type="checkbox"]:focus-visible {
  outline: 2px solid var(--secondary);
  outline-offset: 2px;
}
.part-tick > input[type="checkbox"]:checked::after {
  left: 6px;
  top: 2px;
  width: 5px;
  height: 10px;
}
.part-tick:hover {
  color: var(--dark);
}
.part.done > .part-tick {
  color: var(--done);
  font-weight: 600;
}
.toc-done::after {
  content: " ✓";
  content: " ✓" / " (kész)";
  color: var(--done);
  font-weight: 700;
}
.part-saved {
  display: block;
  color: var(--darkgray);
  font-size: 0.9rem;
}
@media (prefers-reduced-motion: reduce) {
  .part {
    transition: none;
  }
}
@media print {
  .part-tick,
  .part-saved {
    display: none;
  }
  .part.done {
    border-left-color: transparent;
    background: none;
  }
}
`;

export const SectionTicks = () => {
  const Ticks = () => null;
  Ticks.css = css;
  Ticks.afterDOMLoaded = script;
  return Ticks;
};
