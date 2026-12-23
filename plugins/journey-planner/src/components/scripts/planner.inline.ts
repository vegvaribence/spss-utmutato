// Útvonaltervező: the reader ticks what their course needs and gets an ordered list of notes.
// The choice is kept in the address (?ut=...) so a teacher can share it, and in the browser.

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

type Page = { slug: string; title: string };

function pageIndex(index: Record<string, { title?: string }>): Map<string, Page> {
  // note number ("6.1") -> page, from titles like "6.1 Független mintás t-próba"
  const map = new Map<string, Page>();
  for (const slug in index) {
    const title = index[slug]?.title ?? "";
    const m = /^(\d+(?:\.\d+)+)\s/.exec(title);
    if (m && !map.has(m[1]!)) map.set(m[1]!, { slug, title });
  }
  return map;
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

async function setup() {
  const box = document.querySelector<HTMLElement>(".journey-planner");
  if (!box) return;
  // fetchData is the content index Quartz loads on every page
  const index = (await fetchData) as Record<string, { title?: string }>;
  const pages = pageIndex(index);
  let glossary: Page | undefined;
  for (const slug in index) if ((index[slug]?.title ?? "").startsWith("4.0 ")) glossary = { slug, title: index[slug]!.title! };

  let codes = readCodes();
  box.innerHTML = "";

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
  box.appendChild(form);

  const tools = el("div", "jp-tools");
  const copyBtn = el("button", "jp-btn", "🔗 Link másolása (megosztható)");
  const resetBtn = el("button", "jp-btn jp-btn-secondary", "Alaphelyzet");
  const status = el("span", "jp-status");
  tools.append(copyBtn, resetBtn, status);
  box.appendChild(tools);

  const result = el("div", "jp-result");
  box.appendChild(result);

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
    if (glossary) {
      const tip = el("p", "jp-tip", "Ha egy szakkifejezés nem világos, nézd meg a ");
      const a = el("a", "internal", "Fogalomtárban") as HTMLAnchorElement;
      a.href = href(glossary.slug);
      tip.append(a, document.createTextNode("."));
      result.appendChild(tip);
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
      li.appendChild(a);
      ol.appendChild(li);
    }
    result.appendChild(ol);
  }

  update();
  box.dataset["ready"] = "true";
}

document.addEventListener("nav", () => {
  void setup();
});
