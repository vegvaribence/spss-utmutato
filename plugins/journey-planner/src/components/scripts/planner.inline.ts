// Útvonaltervező: the reader ticks what their course needs and gets an ordered list of notes.
// The choice is kept in the address (?ut=...) so a teacher can share it, and in the browser.
// Teachers can also pick the notes one by one, name the route and save it. A named route lives
// entirely in its link (?nev=...&j=2.1-2.2-...); the list of saved routes is kept in the
// teacher's own browser. There is no server behind it.

type Option = {
  code: string;
  label: string;
  notes: string[];
  spss?: boolean;
  test?: boolean;
  /** optional effect-size sub-note, added only when "hm" is ticked */
  effect?: string[];
};
type Group = { title: string; options: Option[] };

// ---- The mapping (checked with Bence, 12 Dec 2026) ----
const GROUPS: Group[] = [
  {
    title: "Kérdőív és adatexport",
    options: [
      { code: "tervez", label: "Még most tervezem a kérdőívet", notes: ["1.1", "1.1.1"] },
      { code: "gf", label: "Google Forms kérdőívem van", notes: ["1.2"] },
      { code: "ms", label: "Microsoft Forms kérdőívem van", notes: ["1.3"] },
      { code: "tobb", label: "Van többválaszos kérdésem (több válasz is bejelölhető)", notes: ["2.4"] },
    ],
  },
  {
    title: "Leíró statisztika (a minta bemutatása)",
    options: [
      { code: "lspss", label: "SPSS-ben készítem", notes: ["5.1", "5.2"], spss: true },
      { code: "lexcel", label: "Excelben készítem (opcionális)", notes: ["5.3"] },
    ],
  },
  {
    title: "Hipotézisvizsgálat",
    options: [
      { code: "t", label: "Két csoport összehasonlítása (t-próba)", notes: ["4.4", "4.5", "6.1", "6.4"], spss: true, test: true, effect: ["6.1.1"] },
      { code: "anova", label: "Három vagy több csoport összehasonlítása (ANOVA)", notes: ["4.4", "4.5", "6.2", "6.4"], spss: true, test: true, effect: ["6.2.1"] },
      { code: "kt", label: "Két kategoriális változó kapcsolata (kereszttábla)", notes: ["6.3"], spss: true, test: true, effect: ["6.3.1"] },
      { code: "np", label: "Csak nemparaméteres próbát használok", notes: ["4.5", "6.4"], spss: true, test: true },
    ],
  },
  {
    title: "Megírás",
    options: [
      { code: "kozles", label: "Az eredményeket a dolgozatban is leírom", notes: ["7.1", "7.2"] },
      { code: "hm", label: "Hatásmértéket is közlök (TDK, cikk, vagy ha a konzulensem kéri)", notes: ["4.3"] },
      { code: "tdk", label: "TDK-dolgozatot írok, vagy mélyebben érdekel", notes: ["4.2.1"] },
    ],
  },
];
const ALWAYS = ["2.1", "2.2", "2.3", "2.5", "7.3"];
const IF_SPSS = ["3.1", "3.2", "3.3", "4.1"];
const IF_TEST = ["4.2", "6.0"];
const DEFAULT_CODES = ["gf", "lspss", "t", "kozles"];
const CHAPTERS: Record<string, string> = {
  "1": "1. Adatexport",
  "2": "2. Átkódolás Excelben",
  "3": "3. SPSS-be töltés",
  "4": "4. Alapfogalmak",
  "5": "5. Leíró statisztika",
  "6": "6. Hipotézisvizsgálat",
  "7": "7. Eredmények közlése",
};
const STORAGE_KEY = "spss-utvonal";
// Named routes: the teacher may pick any notes, ALWAYS and the other rules above do not apply.
const SAVED_KEY = "spss-oktatoi-utvonalak"; // the teacher's saved routes
const ACTIVE_KEY = "spss-kapott-utvonal"; // the named route the reader opened last
// The route the reader is following: the note-nav plugin reads it for the Előző / Következő links.
// name is null for the reader's own planner list.
const FOLLOW_KEY = "spss-kovetett-utvonal";
// The finished sections of each note, written by the section-ticks plugin
const DONE_KEY = "spss-kesz-reszek";
const MAX_NAME = 80;
// -------------------------------------------------------

const ALL_CODES = GROUPS.flatMap((g) => g.options.map((o) => o.code));

function compareNumbers(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? -1) - (pb[i] ?? -1);
    if (d !== 0) return d;
  }
  return 0;
}

function readCodes(): string[] {
  const fromUrl = new URLSearchParams(location.search).get("ut");
  if (fromUrl !== null) return fromUrl.split(",").filter((c) => ALL_CODES.includes(c));
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved !== null) return saved.split(",").filter((c) => ALL_CODES.includes(c));
  } catch {
    // storage blocked: use the default
  }
  return DEFAULT_CODES.slice();
}

function notesFor(codes: string[]): string[] {
  const set = new Set<string>(ALWAYS);
  let spss = false;
  let test = false;
  for (const g of GROUPS)
    for (const o of g.options)
      if (codes.includes(o.code)) {
        o.notes.forEach((n) => set.add(n));
        if (codes.includes("hm")) o.effect?.forEach((n) => set.add(n));
        if (o.spss) spss = true;
        if (o.test) test = true;
      }
  if (spss) IF_SPSS.forEach((n) => set.add(n));
  if (test) IF_TEST.forEach((n) => set.add(n));
  return Array.from(set).sort(compareNumbers);
}

type Entry = { title?: string; content?: string };
type Page = { slug: string; title: string; minutes: number };

const WORDS_PER_MINUTE = 200; // as in the reading time at the top of every note

function pageIndex(index: Record<string, Entry>): Map<string, Page> {
  // note number ("6.1") -> page, from titles like "6.1 Független mintás t-próba"
  const map = new Map<string, Page>();
  for (const slug in index) {
    const title = index[slug]?.title ?? "";
    const m = /^(\d+(?:\.\d+)+)\s/.exec(title);
    if (!m || map.has(m[1]!)) continue;
    const words = (index[slug]?.content ?? "").split(/\s+/).filter(Boolean).length;
    map.set(m[1]!, { slug, title, minutes: words / WORDS_PER_MINUTE });
  }
  return map;
}

// rounded to five minutes: "kb. 1 óra 35 perc olvasás"
function readingTime(minutes: number): string {
  const total = Math.max(5, Math.round(minutes / 5) * 5);
  const hours = Math.floor(total / 60);
  const rest = total % 60;
  const parts = [hours && `${hours} óra`, rest && `${rest} perc`].filter(Boolean);
  return `kb. ${parts.join(" ")} olvasás`;
}

function href(slug: string): string {
  const base = document.body?.dataset?.["basepath"] ?? "";
  return base + "/" + slug;
}

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

type Route = { name: string; notes: string[] };
type Draft = Route & { editing: string | null; dirty?: boolean };

// an unfinished route survives a visit to another note
let draft: Draft | null = null;

function cleanRoute(name: unknown, notes: unknown): Route | null {
  if (typeof name !== "string" || !Array.isArray(notes)) return null;
  const n = name.replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
  const list = notes.filter((x): x is string => typeof x === "string" && /^\d+(\.\d+)+$/.test(x));
  if (!n || list.length === 0) return null;
  return { name: n, notes: Array.from(new Set(list)).sort(compareNumbers) };
}

function load(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "null");
  } catch {
    return null;
  }
}

function store(key: string, value: unknown): boolean {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

function savedRoutes(): Route[] {
  const raw = load(SAVED_KEY);
  if (!Array.isArray(raw)) return [];
  return raw.map((x) => cleanRoute(x?.name, x?.notes)).filter((x): x is Route => x !== null);
}

function routeFromUrl(): Route | null {
  const q = new URLSearchParams(location.search);
  return cleanRoute(q.get("nev"), (q.get("j") ?? "").split("-"));
}

function routeLink(route: Route): string {
  const nev = encodeURIComponent(route.name).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16));
  return `${location.origin}${location.pathname}?nev=${nev}&j=${route.notes.join("-")}`;
}

// how many sections of the note are ticked: null if none
function progressOf(n: string): { done: number; of: number } | null {
  const note = (load(DONE_KEY) as Record<string, { parts?: unknown; of?: unknown }> | null)?.[n];
  if (!note || !Array.isArray(note.parts) || typeof note.of !== "number" || !note.parts.length) return null;
  return { done: note.parts.length, of: note.of };
}

function sameRoute(a: Route, b: Route): boolean {
  return a.name === b.name && a.notes.join() === b.notes.join();
}

async function setup() {
  const box = document.querySelector<HTMLElement>(".journey-planner");
  if (!box) return;
  // fetchData is the content index Quartz loads on every page
  const index = (await fetchData) as Record<string, Entry>;
  const pages = pageIndex(index);
  let glossary: Omit<Page, "minutes"> | undefined;
  for (const slug in index) if ((index[slug]?.title ?? "").startsWith("4.0 ")) glossary = { slug, title: index[slug]!.title! };

  const timeFor = (list: string[]) => readingTime(list.reduce((sum, n) => sum + pages.get(n)!.minutes, 0));

  // ---- shared: the ordered reading list ----
  function addList(parent: HTMLElement, list: string[], onOpen?: () => void) {
    if (glossary) {
      const tip = el("p", "jp-tip", "Ha egy szakkifejezés nem világos, nézd meg a ");
      const a = el("a", "internal", "Fogalomtárban") as HTMLAnchorElement;
      a.href = href(glossary.slug);
      tip.append(a, document.createTextNode("."));
      parent.appendChild(tip);
    }
    const progress = new Map(list.map((n) => [n, progressOf(n)]));
    const finished = (n: string) => progress.get(n)?.done === progress.get(n)?.of && progress.get(n) !== null;
    // only for readers who use the ticks
    if (list.some((n) => progress.get(n))) {
      const done = list.filter(finished).length;
      const line = el("div", "jp-progress");
      line.appendChild(el("p", undefined, `✓ ${done}/${list.length} jegyzet kész`));
      const meter = el("div", "jp-meter");
      meter.setAttribute("aria-hidden", "true");
      const fill = el("i");
      fill.style.width = `${(done / list.length) * 100}%`;
      meter.appendChild(fill);
      line.appendChild(meter);
      parent.appendChild(line);
    }
    const ol = el("ol", "jp-list");
    let lastChapter = "";
    for (const n of list) {
      const ch = n.split(".")[0]!;
      if (ch !== lastChapter) {
        const head = el("li", "jp-chapter", CHAPTERS[ch] ?? ch);
        head.setAttribute("aria-hidden", "true");
        ol.appendChild(head);
        lastChapter = ch;
      }
      const li = el("li", "jp-step");
      const p = pages.get(n)!;
      const a = el("a", "internal", p.title) as HTMLAnchorElement;
      a.href = href(p.slug);
      if (onOpen) {
        a.addEventListener("click", onOpen);
        a.addEventListener("auxclick", onOpen); // middle click: new tab
      }
      li.appendChild(a);
      const at = progress.get(n);
      if (at) {
        const all = finished(n);
        if (all) li.classList.add("jp-done");
        li.append(" ", el("span", "jp-mark", all ? "✓ kész" : `${at.done}/${at.of} rész`));
      }
      ol.appendChild(li);
    }
    parent.appendChild(ol);
  }

  // ---- 1. the planner with the tick boxes ----
  function showPlanner() {
    let codes = readCodes();
    box!.dataset["mode"] = "planner";
    box!.innerHTML = "";

    const form = el("div", "jp-form");
    for (const g of GROUPS) {
      const fs = el("fieldset", "jp-group");
      fs.appendChild(el("legend", undefined, g.title));
      for (const o of g.options) {
        const lab = el("label", "jp-option");
        const cb = el("input") as HTMLInputElement;
        cb.type = "checkbox";
        cb.value = o.code;
        cb.checked = codes.includes(o.code);
        cb.addEventListener("change", () => {
          codes = Array.from(form.querySelectorAll<HTMLInputElement>("input:checked")).map((i) => i.value);
          update();
        });
        lab.appendChild(cb);
        lab.appendChild(document.createTextNode(" " + o.label));
        fs.appendChild(lab);
      }
      form.appendChild(fs);
    }
    box!.appendChild(form);

    const tools = el("div", "jp-tools");
    const copyBtn = el("button", "jp-btn", "🔗 Link másolása (megosztható)");
    const resetBtn = el("button", "jp-btn jp-btn-secondary", "Alaphelyzet");
    const status = el("span", "jp-status");
    const count = savedRoutes().length;
    const teacherBtn = el(
      "button",
      "jp-btn jp-btn-secondary",
      count ? `Oktatóknak: saját útvonalaim (${count})` : "Oktatóknak: saját útvonal készítése",
    );
    teacherBtn.addEventListener("click", () => {
      // only unsaved work is kept; otherwise the editor starts from the current tick boxes
      if (!draft?.dirty) draft = { name: "", notes: notesFor(codes).filter((n) => pages.has(n)), editing: null };
      showEditor();
    });
    tools.append(copyBtn, resetBtn, teacherBtn, status);
    box!.appendChild(tools);

    const result = el("div", "jp-result");
    box!.appendChild(result);

    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(location.href);
        status.textContent = "Másolva! Küldd el a hallgatóknak.";
      } catch {
        status.textContent = "A címsorból is kimásolhatod a linket.";
      }
    });
    resetBtn.addEventListener("click", () => {
      codes = DEFAULT_CODES.slice();
      form.querySelectorAll<HTMLInputElement>("input").forEach((i) => (i.checked = codes.includes(i.value)));
      update();
    });

    function update() {
      status.textContent = "";
      const url = new URL(location.href);
      url.searchParams.delete("nev");
      url.searchParams.delete("j");
      url.searchParams.set("ut", codes.join(","));
      history.replaceState(history.state, "", url.toString());
      try {
        localStorage.setItem(STORAGE_KEY, codes.join(","));
      } catch {
        // ignore
      }

      result.innerHTML = "";
      const list = notesFor(codes).filter((n) => pages.has(n));
      result.appendChild(el("h3", undefined, `A te útvonalad: ${list.length} jegyzet, ebben a sorrendben`));
      result.appendChild(el("p", "jp-time", `⏱️ Összesen ${timeFor(list)}. Nem kell egyszerre végigmenned rajta.`));
      // opening a note from the list starts the route, changing the ticks updates a started one
      const follow = () => void store(FOLLOW_KEY, { name: null, notes: list });
      const current = load(FOLLOW_KEY) as { name?: unknown } | null;
      if (current && current.name === null) follow();
      addList(result, list, follow);
    }

    update();
  }

  // ---- 2. a named route, as the students see it ----
  function showRoute(route: Route) {
    box!.dataset["mode"] = "route";
    box!.innerHTML = "";
    history.replaceState(history.state, "", routeLink(route));
    // remembered, so the Útvonaltervező box leads back here; a teacher's own route is not
    const own = savedRoutes().some((r) => sameRoute(r, route));
    const remembered = !own && store(ACTIVE_KEY, route);
    if (!own) store(FOLLOW_KEY, route);

    const list = route.notes.filter((n) => pages.has(n));
    box!.appendChild(el("h2", "jp-name", route.name));
    box!.appendChild(el("p", undefined, `Ezt az útvonalat az oktatód állította össze: ${list.length} jegyzet, ebben a sorrendben.`));
    if (list.length) box!.appendChild(el("p", "jp-time", `⏱️ Összesen ${timeFor(list)}. Nem kell egyszerre végigmenned rajta.`));
    const missing = route.notes.length - list.length;
    if (missing > 0)
      box!.appendChild(el("p", "jp-note", `${missing} jegyzet ebből az útvonalból már nem található az oldalon. Szólj az oktatódnak, hogy frissítse a linket.`));
    if (remembered)
      box!.appendChild(
        el("p", "jp-note jp-tip-student", "Ez a böngésző megjegyzi az útvonalat: ha később csak a weboldalt nyitod meg, a 🧭 Útvonaltervező doboz ide hoz vissza. Másik eszközön vagy böngészőben a linkre lesz szükséged, ezért őrizd meg, vagy mentsd el könyvjelzőként."),
      );
    addList(box!, list);

    const tools = el("div", "jp-tools");
    const plan = el("button", "jp-btn jp-btn-secondary", "Saját útvonalat tervezek");
    plan.addEventListener("click", () => {
      store(ACTIVE_KEY, null);
      store(FOLLOW_KEY, null);
      showPlanner();
    });
    const edit = el("button", "jp-btn jp-btn-secondary", "Oktatóknak: útvonal szerkesztése");
    edit.addEventListener("click", () => {
      store(ACTIVE_KEY, null);
      store(FOLLOW_KEY, null);
      startEditing(route);
    });
    tools.append(plan, edit);
    box!.appendChild(tools);
  }

  // ---- 3. the teacher's editor ----
  function startEditing(route: Route) {
    const known = savedRoutes().some((r) => r.name === route.name);
    draft = { name: route.name, notes: route.notes.slice(), editing: known ? route.name : null };
    showEditor();
  }

  function showEditor(message = "", link = "") {
    const d = draft!;
    box!.dataset["mode"] = "editor";
    box!.innerHTML = "";
    history.replaceState(history.state, "", location.pathname);

    const back = el("button", "jp-btn jp-btn-secondary", "← Vissza az útvonaltervezőhöz");
    back.addEventListener("click", showPlanner);
    box!.appendChild(back);

    const saved = savedRoutes();
    if (saved.length) {
      box!.appendChild(el("h3", undefined, "Mentett útvonalaim"));
      const ul = el("ul", "jp-saved");
      for (const r of saved) ul.appendChild(savedRow(r));
      box!.appendChild(ul);
    }

    box!.appendChild(el("h3", undefined, d.editing ? `Szerkesztés: ${d.editing}` : "Új útvonal"));

    const nameLabel = el("label", "jp-name-label", "Az útvonal neve");
    const name = el("input", "jp-input");
    name.type = "text";
    name.maxLength = MAX_NAME;
    name.placeholder = "pl. Kutatásmódszertan, 2027 tavasz";
    name.value = d.name;
    name.addEventListener("input", () => {
      d.name = name.value;
      d.dirty = true;
      labelButtons();
    });
    nameLabel.appendChild(name);
    box!.appendChild(nameLabel);

    box!.appendChild(
      el("p", undefined, "Jelöld be, melyik jegyzetek kerüljenek az útvonalba."),
    );
    const form = el("div", "jp-form");
    const boxes = new Map<string, HTMLInputElement>();
    const numbers = Array.from(pages.keys()).filter((n) => n !== "4.0").sort(compareNumbers);
    const picked = new Set(d.notes.filter((n) => pages.has(n)));
    let group: HTMLElement | null = null;
    let chapter = "";
    for (const n of numbers) {
      const ch = n.split(".")[0]!;
      if (ch !== chapter || !group) {
        group = el("fieldset", "jp-group");
        group.appendChild(el("legend", undefined, CHAPTERS[ch] ?? ch));
        form.appendChild(group);
        chapter = ch;
      }
      const lab = el("label", "jp-option");
      const cb = el("input");
      cb.type = "checkbox";
      cb.value = n;
      cb.addEventListener("change", () => {
        if (cb.checked) picked.add(n);
        else picked.delete(n);
        d.dirty = true;
        refresh();
      });
      lab.append(cb, document.createTextNode(" " + pages.get(n)!.title));
      group.appendChild(lab);
      boxes.set(n, cb);
    }
    box!.appendChild(form);

    const tools = el("div", "jp-tools");
    const saveBtn = el("button", "jp-btn");
    const renameBtn = el("button", "jp-btn jp-btn-secondary", "Átnevezés és link másolása");
    const newBtn = el("button", "jp-btn jp-btn-secondary", "Új, üres útvonal");
    const counter = el("span", "jp-counter");
    tools.append(saveBtn, renameBtn, newBtn, counter);
    box!.appendChild(tools);

    const status = el("p", "jp-status", message);
    status.setAttribute("role", "status");
    box!.appendChild(status);
    const linkField = el("input", "jp-input");
    linkField.type = "text";
    linkField.readOnly = true;
    linkField.setAttribute("aria-label", "Az útvonal linkje");
    linkField.value = link;
    linkField.hidden = !link;
    linkField.addEventListener("focus", () => linkField.select());
    box!.appendChild(linkField);

    box!.appendChild(
      el("p", "jp-note jp-tip-teacher", "A linket e-mailben vagy a kurzus oldalán érdemes megosztani, hogy a hallgatók később is megtalálják. A böngészőjük megjegyzi az útvonalat: ha később csak a weboldalt nyitják meg, a 🧭 Útvonaltervező doboz visszaviszi őket hozzá. Másik eszközön vagy böngészőben újra a linkre lesz szükségük."),
    );
    box!.appendChild(
      el("p", "jp-note", "A mentett útvonalak csak ebben a böngészőben maradnak meg, ezért a linket is őrizd meg: abból bármelyik gépen megnyitható és szerkeszthető az útvonal. Ha később módosítod, új link készül, a korábban elküldött link a régi változatot mutatja."),
    );

    function refresh() {
      d.notes = numbers.filter((n) => picked.has(n));
      for (const [n, cb] of boxes) cb.checked = picked.has(n);
      counter.textContent = `${d.notes.length} jegyzet`;
    }
    refresh();

    // a new name on a saved route: by default it becomes a second route, the first one stays
    function labelButtons() {
      const other = d.editing !== null && cleanRoute(d.name, ["1.1"])?.name !== d.editing && d.name.trim() !== "";
      saveBtn.textContent = other ? "💾 Mentés új útvonalként és link másolása" : "💾 Mentés és link másolása";
      renameBtn.hidden = !other;
    }
    labelButtons();

    newBtn.addEventListener("click", () => {
      draft = { name: "", notes: [], editing: null };
      showEditor();
      box!.querySelector<HTMLInputElement>(".jp-name-label input")?.focus();
    });

    saveBtn.addEventListener("click", () => void save(false));
    renameBtn.addEventListener("click", () => void save(true));

    async function save(rename: boolean) {
      if (d.notes.length === 0) {
        status.textContent = "Jelölj be legalább egy jegyzetet.";
        return;
      }
      const route = cleanRoute(d.name, d.notes);
      if (!route) {
        status.textContent = "Adj nevet az útvonalnak, hogy a hallgatók felismerjék.";
        name.focus();
        return;
      }
      const all = savedRoutes();
      if (route.name !== d.editing && all.some((r) => r.name === route.name)) {
        status.textContent = "Már van ilyen nevű mentett útvonalad. Adj meg másik nevet, vagy szerkeszd a meglévőt.";
        name.focus();
        return;
      }
      const at = rename || route.name === d.editing ? all.findIndex((r) => r.name === d.editing) : -1;
      if (at >= 0) all[at] = route;
      else all.push(route);
      const ok = store(SAVED_KEY, all);
      draft = { ...route, notes: route.notes.slice(), editing: ok ? route.name : null };
      const url = routeLink(route);
      const copied = await copy(url);
      const first = ok ? "Elmentve." : "Ez a böngésző nem engedi a mentést, de a link működik.";
      showEditor(`${first} ${copied ? "A linket kimásoltam, küldd el a hallgatóknak." : "Másold ki innen a linket:"}`, url);
      box!.querySelector(".jp-status")?.scrollIntoView({ block: "center" });
    }
  }

  function savedRow(r: Route): HTMLElement {
    const li = el("li");
    const open = el("a", "internal", r.name);
    open.href = routeLink(r);
    open.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      showRoute(r);
    });
    const info = el("span", "jp-counter", `${r.notes.filter((n) => pages.has(n)).length} jegyzet`);
    const copyBtn = el("button", "jp-link", "Link másolása");
    copyBtn.addEventListener("click", async () => {
      const url = routeLink(r);
      if (await copy(url)) copyBtn.textContent = "Másolva!";
      else {
        const f = el("input", "jp-input");
        f.readOnly = true;
        f.value = url;
        copyBtn.replaceWith(f);
        f.select();
      }
    });
    const edit = el("button", "jp-link", "Szerkesztés");
    edit.addEventListener("click", () => startEditing(r));
    const del = el("button", "jp-link", "Törlés");
    del.addEventListener("click", () => {
      if (del.dataset["sure"] !== "1") {
        del.dataset["sure"] = "1";
        del.textContent = "Biztosan törlöd?";
        return;
      }
      store(SAVED_KEY, savedRoutes().filter((x) => x.name !== r.name));
      if (draft?.editing === r.name) draft.editing = null;
      showEditor();
    });
    li.append(open, info, copyBtn, edit, del);
    return li;
  }

  async function copy(text: string): Promise<boolean> {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }

  // ---- which view to open: a link wins over what the browser remembers ----
  const fromUrl = routeFromUrl();
  const raw = load(ACTIVE_KEY) as Route | null;
  const remembered = cleanRoute(raw?.name, raw?.notes);
  if (fromUrl) showRoute(fromUrl);
  else if (new URLSearchParams(location.search).has("ut")) {
    store(ACTIVE_KEY, null);
    showPlanner();
  } else if (remembered) showRoute(remembered);
  else showPlanner();
  box.dataset["ready"] = "true";
}

document.addEventListener("nav", () => {
  void setup();
});
