// A calmer page for beginners. While the reader follows a route (see note-nav) and is on one of its
// notes, the file list and the whole right sidebar are tucked away; on the home page only the right
// sidebar is. A button in each place opens them again, and they stay open during the visit.
// On phones the file list is already behind the ☰ button, so that one is left alone.

const script = `
(() => {
  const FOLLOW_KEY = "spss-kovetett-utvonal";
  const PARTS = [
    { side: "left", state: "spss-menu-nyitva", open: "☰ Teljes menü", close: "✕ Menü elrejtése" },
    { side: "right", state: "spss-oldalsav-nyitva", open: "＋ Több megjelenítése", close: "− Kevesebb megjelenítése" },
  ];
  const followed = () => {
    const here = document.querySelector(".note-nav")?.dataset.number;
    try {
      return !!here && JSON.parse(localStorage.getItem(FOLLOW_KEY) || "null")?.notes?.includes(here) === true;
    } catch {
      return false;
    }
  };
  const read = (key) => {
    try {
      return sessionStorage.getItem(key) === "1";
    } catch {
      return false;
    }
  };

  function setup() {
    const onRoute = followed();
    const home = document.body.dataset.slug === "index";
    document.body.classList.toggle("on-route", onRoute);
    for (const { side, state, open, close } of PARTS) {
      const bar = document.querySelector(".page > #quartz-body .sidebar." + side);
      if (!bar) continue;
      bar.querySelector(":scope > .calm-toggle")?.remove();
      const calm = onRoute || (home && side === "right");
      bar.classList.toggle("calm", calm);
      bar.classList.remove("calm-open");
      if (!calm) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "calm-toggle";
      const show = (on) => {
        bar.classList.toggle("calm-open", on);
        button.textContent = on ? close : open;
        button.setAttribute("aria-expanded", String(on));
      };
      show(read(state));
      button.addEventListener("click", () => {
        const on = !bar.classList.contains("calm-open");
        show(on);
        try {
          sessionStorage.setItem(state, on ? "1" : "0");
        } catch {}
      });
      const explorer = side === "left" && bar.querySelector(":scope > .explorer");
      if (explorer) explorer.before(button);
      else bar.prepend(button);
    }
  }
  document.addEventListener("nav", setup);
  document.addEventListener("spss-route-left", setup);
})();
`;

const css = `
.calm-toggle {
  align-self: flex-start;
  flex: none;
  padding: 0.45rem 0.8rem;
  border: 1px solid var(--lightgray);
  border-radius: 8px;
  background: none;
  color: var(--darkgray);
  font: inherit;
  font-size: 0.9rem;
  cursor: pointer;
}
.calm-toggle:hover {
  border-color: var(--secondary);
  color: var(--secondary);
}
.page > #quartz-body .sidebar.right.calm:not(.calm-open) > :not(.calm-toggle) {
  display: none;
}
@media all and (min-width: 801px) {
  .page > #quartz-body .sidebar.left.calm:not(.calm-open) > .explorer {
    display: none;
  }
}
@media all and (max-width: 1200px) {
  .page > #quartz-body .sidebar.right > .calm-toggle {
    width: max-content;
  }
}
@media all and (max-width: 800px) {
  .sidebar.left > .calm-toggle {
    display: none;
  }
}
/* the place in the route is at the top of the note, so the path of folders is not needed */
.on-route .page-header .breadcrumb-container {
  display: none;
}
`;

export const CalmView = () => {
  const Calm = () => null;
  Calm.css = css;
  Calm.afterDOMLoaded = script;
  return Calm;
};
