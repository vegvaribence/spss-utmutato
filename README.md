# SPSS útmutató – website

This folder is the website version of the Obsidian vault `..\SPSS_Magyar`.
It is built with [Quartz 5.5](https://quartz.jzhao.xyz) and published on GitHub Pages.
You don't need to install Node.js or run any commands: GitHub builds the site for you.

## What is in here

| File / folder | What it is |
|---|---|
| `content\` | A copy of the vault's notes and `Mellékletek`. **Don't edit here**: edit in Obsidian, then refresh the copy. |
| `Tartalom frissitese.bat` | Double-click to refresh `content\` from the vault (runs `tartalom-frissitese.ps1`). |
| `quartz.config.yaml` | Site settings: title, Hungarian language, body font (Atkinson Hyperlegible Next), graph colours, glossary hidden from the graph. |
| `styles\custom.scss` | Look and layout: line height, spacing, box titles, tables, phone layout. |
| `plugins\graph\` | Quartz's graph plugin (MIT licence) with one change: Obsidian-style folder colours and an exclude list. |
| `plugins\text-size\` | The A− / A / A+ text size buttons in the left sidebar (remembered in the browser). |
| `plugins\note-links\` | Turns italic references such as *→ 6.1 Független mintás t-próba* into links, on the website only. The number and the title must match the note's name; if they don't, the text stays plain and the build log on GitHub says so. It also links the tests in the decision trees and tables (home page and 6.0). |
| `plugins\note-title\` | Shows one title per note: the numbered file name, with the English SPSS name (or whatever else the note's own heading adds) as a small subtitle. |
| `plugins\calm-view\` | Tucks away the menu, the graph and the contents list while the reader follows a route (on the home page only the right side). A button opens them again. |
| `plugins\image-zoom\` | Opens pictures and diagrams enlarged on a click or a tap. |
| `plugins\site-credit\` | The author's name and an address for reporting mistakes at the end of every page. Fill in `name` and `email` under `site-credit` in `quartz.config.yaml`; what is empty does not show. |
| `plugins\narrow-toc\` | The floating *☰ Ezen az oldalon* button: the contents list on screens narrower than 1200 px, where the one in the right sidebar is not shown. |
| `plugins\note-nav\` | The *Előző / Következő* links at the end of every note. They follow the reader's Útvonaltervező route; without a route they go in number order and skip the optional notes. |
| `plugins\section-ticks\` | The *Kész ezzel a résszel* tick at the end of every main section. Ticked sections turn soft green, get a ✓ in the page's contents list and count in the Útvonaltervező list. The ticks stay in the reader's own browser. |
| `.github\workflows\deploy.yml` | Tells GitHub how to build and publish the site after every push. |

Left out of the website: `Archív`, `Claude outputs`, `Sablonok`, `90 Később`, `.obsidian`, `CLAUDE.md`, review files.

## First-time setup (once, about 15 minutes)

1. Install **GitHub Desktop** (https://desktop.github.com) and sign in with your GitHub account (create a free one at https://github.com/signup if needed).
2. In GitHub Desktop: **File → Add local repository…** → choose this folder
   (`C:\Users\User\Documents\Obsidian\SPSS_Hungarian\spss-utmutato`).
   It says the folder is not a Git repository yet: click **create a repository**, keep the defaults, click **Create repository**.
3. Click **Publish repository**. Set the name to `spss-utmutato` (this becomes part of the web address),
   **untick "Keep this code private"**, and click **Publish repository**.
4. On github.com, open the new repository → **Settings → Pages** → under *Build and deployment*, set **Source** to **GitHub Actions**.
5. Go to the **Actions** tab → **Publish the website** → **Run workflow** → **Run workflow**. Wait for the green tick (about 2 minutes).
6. The site is at `https://<your-github-username>.github.io/spss-utmutato/` (the link also appears under Settings → Pages).



## Updating the website later

1. Edit the notes in Obsidian as usual.
2. Double-click `Tartalom frissitese.bat`.
3. In GitHub Desktop: write a short summary, click **Commit to main**, then **Push origin**.
4. About 2 minutes later the website shows the changes.

## If you change the vault's folders

The graph colours are matched by the web address of each folder (lower case, spaces become hyphens),
for example `06-elemzések/`. If you rename or add a top-level folder, update `colorGroups` in `quartz.config.yaml`.
