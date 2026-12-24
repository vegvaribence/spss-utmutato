// Pictures and diagrams of a note open enlarged on a click or a tap (or Enter), in a window that
// can be scrolled in both directions, with − / + buttons. On a phone the decision tree and the wide
// SPSS tables are too small to read in the note itself. This replaces the diagrams' own enlarge
// button and zoom buttons, so pictures and diagrams work the same way.

const script = `
(() => {
  const PICTURES = ".center > article img";
  const DIAGRAMS = ".center > article .mermaid-diagram";
  const make = (tag, cls, text, label) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    if (label) e.setAttribute("aria-label", label);
    return e;
  };

  let viewer;
  function build() {
    const dialog = make("dialog", "zoom-viewer", "", "Nagyított kép");
    const area = make("div", "zoom-area");
    const bar = make("div", "zoom-bar");
    const minus = make("button", "", "−", "Kicsinyítés");
    const plus = make("button", "", "+", "Nagyítás");
    const close = make("button", "zoom-close", "✕ Bezárás");
    for (const b of [minus, plus, close]) b.type = "button";
    bar.append(minus, plus, close);
    dialog.append(area, bar);
    document.body.append(dialog);

    let content, width, height, scale, fit;
    // keeps the middle of the visible part in the middle
    const resize = (next) => {
      const x = (area.scrollLeft + area.clientWidth / 2) / area.scrollWidth;
      const y = (area.scrollTop + area.clientHeight / 2) / area.scrollHeight;
      scale = Math.min(Math.max(next, Math.min(fit, 1) * 0.8), 4);
      content.style.width = width * scale + "px";
      content.style.height = height * scale + "px";
      area.scrollLeft = x * area.scrollWidth - area.clientWidth / 2;
      area.scrollTop = y * area.scrollHeight - area.clientHeight / 2;
    };
    minus.addEventListener("click", () => resize(scale / 1.3));
    plus.addEventListener("click", () => resize(scale * 1.3));
    close.addEventListener("click", () => dialog.close());
    dialog.addEventListener("close", () => area.replaceChildren());

    // dragging with the mouse; fingers scroll the area by themselves
    let drag, moved;
    area.addEventListener("pointerdown", (e) => {
      moved = false;
      if (e.pointerType === "mouse" && e.button === 0)
        drag = { x: e.clientX + area.scrollLeft, y: e.clientY + area.scrollTop, startX: e.clientX, startY: e.clientY };
    });
    area.addEventListener("pointermove", (e) => {
      if (!drag) return;
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 4) moved = true;
      area.scrollLeft = drag.x - e.clientX;
      area.scrollTop = drag.y - e.clientY;
    });
    for (const end of ["pointerup", "pointerleave", "pointercancel"]) area.addEventListener(end, () => (drag = undefined));
    area.addEventListener("dragstart", (e) => e.preventDefault());
    area.addEventListener("click", (e) => {
      if (moved) return e.preventDefault();
      const link = e.target.closest("a");
      if (link) {
        // a test in the decision tree
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        e.stopPropagation();
        dialog.close();
        const url = new URL(link.getAttribute("href"), location.href);
        if (window.spaNavigate) window.spaNavigate(url);
        else location.assign(url);
      } else if (!content.contains(e.target)) dialog.close();
    });

    return {
      close: () => dialog.close(),
      open(node, w, h, diagram) {
        [content, width, height] = [node, w, h];
        area.replaceChildren(content);
        area.classList.toggle("mermaid-content", diagram); // the diagrams' colours and font
        dialog.showModal();
        fit = Math.min((area.clientWidth - 32) / width, (area.clientHeight - 32) / height);
        // on a computer the whole picture, on a phone a readable part of it
        const byWidth = (area.clientWidth - 32) / width;
        resize(byWidth >= 0.6 ? Math.min(fit, 2) : Math.min(1, byWidth * 2.5));
        area.scrollTop = 0;
        area.scrollLeft = diagram ? (area.scrollWidth - area.clientWidth) / 2 : 0;
        close.focus({ preventScroll: true });
      },
    };
  }

  function enlarge(target) {
    viewer ??= build();
    if (target.matches(PICTURES)) {
      if (!target.naturalWidth) return;
      const img = make("img");
      img.src = target.currentSrc || target.src;
      img.alt = target.alt;
      viewer.open(img, target.naturalWidth, target.naturalHeight, false);
      return;
    }
    const svg = target.querySelector("svg.pele");
    const box = svg?.viewBox.baseVal;
    if (!box?.width) return;
    const copy = svg.cloneNode(true);
    for (const p of ["width", "height", "max-width", "margin", "cursor", "touch-action"]) copy.style.removeProperty(p);
    copy.removeAttribute("tabindex");
    viewer.open(copy, box.width, box.height, true);
  }

  // before Quartz's own handlers, so the diagrams' button opens this window
  document.addEventListener(
    "click",
    (e) => {
      const button = e.target.closest?.(".mermaid-diagram > .expand-button");
      const target = button ? button.parentElement : e.target.closest?.(PICTURES + ", " + DIAGRAMS);
      if (!target || (!button && e.target.closest("a"))) return;
      e.preventDefault();
      e.stopPropagation();
      enlarge(target);
    },
    true,
  );
  document.addEventListener("keydown", (e) => {
    if ((e.key !== "Enter" && e.key !== " ") || !e.target.matches?.(PICTURES)) return;
    e.preventDefault();
    enlarge(e.target);
  });
  document.addEventListener("nav", () => {
    viewer?.close();
    for (const img of document.querySelectorAll(PICTURES)) {
      if (img.closest("a")) continue;
      img.tabIndex = 0;
      img.setAttribute("role", "button");
      img.title = "Kattints a nagyításhoz";
    }
    for (const b of document.querySelectorAll(DIAGRAMS + " > .expand-button")) {
      b.setAttribute("aria-label", "Ábra nagyítása");
      b.title = "Ábra nagyítása";
    }
  });
})();
`;

const css = `
.center > article img[role="button"],
.center > article .mermaid-diagram {
  cursor: zoom-in;
}
.center > article img[role="button"]:focus-visible {
  outline: 2px solid var(--secondary);
  outline-offset: 2px;
}
/* one enlarge button on the diagrams, always visible: phones have no hover */
.center > article .mermaid-diagram > .expand-button {
  opacity: 1;
  z-index: 1;
  color: var(--darkgray);
}
.center > article .mermaid-diagram > .expand-button > svg {
  fill: currentColor;
  filter: none;
}
.center > article .mermaid-diagram .pele-zoom {
  display: none !important; /* its own display is an inline style */
}
.zoom-viewer {
  box-sizing: border-box;
  width: 100vw;
  max-width: none;
  height: 100vh;
  height: 100dvh;
  max-height: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: var(--light);
  color: var(--dark);
}
.zoom-viewer[open] {
  display: flex;
  flex-direction: column;
}
.zoom-viewer .zoom-area {
  flex: 1;
  min-height: 0;
  display: flex;
  box-sizing: border-box;
  padding: 16px;
  overflow: auto;
  overscroll-behavior: contain;
  cursor: grab;
}
.zoom-viewer .zoom-area > * {
  flex: none;
  display: block;
  max-width: none;
  margin: auto;
  border-radius: 0;
}
.zoom-viewer .zoom-bar {
  display: flex;
  justify-content: center;
  gap: 0.6rem;
  padding: 0.6rem;
  border-top: 1px solid var(--lightgray);
}
.zoom-viewer .zoom-bar button {
  min-width: 2.75rem;
  min-height: 2.75rem;
  padding: 0 0.9rem;
  border: 1px solid var(--gray);
  border-radius: 8px;
  background: var(--light);
  color: var(--dark);
  font: inherit;
  font-family: var(--bodyFont);
  cursor: pointer;
}
.zoom-viewer .zoom-bar button:hover {
  border-color: var(--secondary);
  color: var(--secondary);
}
`;

export const ImageZoom = () => {
  const Zoom = () => null;
  Zoom.css = css;
  Zoom.afterDOMLoaded = script;
  return Zoom;
};
