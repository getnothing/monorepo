# @getnothing/docs — design

Date: 2026-12-11. Status: awaiting approval (maintainer's answers to the builder check included).

## Intent

Every getnothing project today publishes a GitHub Pages site that is its README rendered by
`packages/config/scripts/readme-site.ts`: one page, hand-written CSS, none of our components or icons. The maintainer
wants clean, TanStack-grade documentation sites (tanstack.com is the reference for the feel: a project switcher in the
header, per-project home, docs with a sidebar, fast search) and wants every getnothing site to be built **with
getnothing's own libraries**, as a showcase of them.

The answer is a new project, **`getnothing/docs`** (package `@getnothing/docs`): a documentation site generator in the
spirit of Docusaurus, smaller and cleaner, rendered with `@getnothing/ui` and `@getnothing/icons`. Each repository adds
a `docs.config.ts` and its pages, and its Pages workflow runs `nothing-docs build`.

A second, independent and small workstream standardises every README on one template (`getnothing/readme`).

## Goals

1. `@getnothing/docs`: a CLI (`nothing-docs dev | build | preview`) and a config API (`defineConfig`) that turn a
   repository's Markdown/MDX pages into a static site deployable to GitHub Pages under a base path.
2. A site that feels as good as tanstack.com and better than a stock Docusaurus: project switcher, per-project home
   page, docs with left sidebar, right "On this page" table of contents, previous / next links, ⌘K search, light /
   dark, mobile drawer, code blocks with highlighting and copy, admonitions, package-manager install tabs, "Edit on
   GitHub", changelog page.
3. Every visible control is a `@getnothing/ui` component (Button, IconButton, Badge, Separator, Input, Tabs, Tooltip,
   Popover, Dialog, Switch) and every icon comes from `@getnothing/icons`. A missing component (e.g. an Alert for
   admonitions, a Kbd) is built inside `@getnothing/docs` on ui tokens **and** filed as a ui roadmap task; it is never
   copied from another library.
4. Content readable without JavaScript: every page is prerendered HTML; JavaScript only adds search, tabs, the theme
   switch, the mobile drawer, copy buttons and tooltips.
5. Migration of every repository that has a Pages site today — ui, icons, cli, mcp, config, storybook (home page only;
   Storybook itself stays at `/storybook/` of the ui site and its own repo) — to `@getnothing/docs`, then removal of
   `readme-site.ts` and `site/build.ts`.
7. The org landing moves from the monorepo to **`getnothing/website`** (maintainer's decision), built with
   `@getnothing/docs` in home-only mode and published at `getnothing.github.io/website/` until the getnothing.dev
   domain is wired; the monorepo's Pages site then redirects there. The ui documentation site replaces the Next.js
   site `website` was planned for, and the Theme Builder becomes a generated page of the ui docs site (later task).
6. README template in `getnothing/readme`, applied to every repository.

## Non-goals (v1)

Versioned docs, blog, i18n, Algolia or any hosted search, runtime server rendering, a plugin marketplace, MDX in
`*.meta.ts`, moving the org landing to `getnothing.github.io` (needs a `getnothing.github.io` repo and a domain
decision; later).

## Anti-goals

- A generic "AI docs template" look. The site uses the existing art direction ("The Primer Coat", `docs/DESIGN.md` in
  ui, theme `site`) and is polished with the `impeccable` skill.
- Heavy toolchains: no Next.js, no webpack, no Docusaurus underneath.
- Re-implementing a ui component inside the docs package because it is quicker.
- Pages that need JavaScript to show their text; any accessibility regression (axe must pass on every built page).

## Constraints

- Static output only, served by GitHub Pages under `/<repo>/` (base path from the `PAGES_BASE_PATH` env set by
  `actions/configure-pages`), every internal URL relative to that base.
- Node 26, pnpm 12, React 19, TypeScript strict, oxlint + oxfmt with the shared `@getnothing/*` configs, Vitest.
  Everything in English, gitmoji commits (ADR-018 in ui).
- Repositories cannot install `@getnothing/*` from npm yet: builds run inside the monorepo checkout, as the reusable
  workflows already do (ADR-017). `@getnothing/docs` lives at `packages/docs` in the monorepo, as a submodule.
- `@getnothing/ui`'s rule "no runtime dependency without an ADR" does not apply to this package, but every dependency
  is listed with its reason in the docs repo's README / decisions.

## Approaches considered

| Approach                                                | Trade-off                                                                                                       | Verdict    |
| ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | ---------- |
| **A. Vite + React, static prerender, full hydration**   | Light install, instant dev server, same stack as Storybook; we write routing, sidebar and search ourselves.      | **Chosen** |
| B. Next.js static export (what ADR "official site" said) | Routing, MDX, dev server for free; every repo pulls Next, App Router and `basePath` constraints on Pages.        | Rejected   |
| C. Static HTML, no client React                         | Simplest; Dialog, Tabs, Tooltip from ui would not work, against "use our libraries".                           | Rejected   |

The maintainer picked A. This supersedes the ui ADR that named Next.js for the official site; record that in a new ADR
in ui and in the docs repo.

## Design

### Package and CLI

- Repository `getnothing/docs`, package `@getnothing/docs`, bin `nothing-docs`. Dependencies: `@getnothing/ui`,
  `@getnothing/icons`, `react`, `react-dom`, `vite`, `@vitejs/plugin-react`, `@mdx-js/rollup`, `remark-gfm`,
  `remark-frontmatter` + `remark-mdx-frontmatter`, `shiki` (build-time highlighting, dual light / dark themes through
  CSS variables), `minisearch` (client search), `github-slugger`.
- `nothing-docs dev` — Vite dev server with SSR middleware: each request renders the page on the server, the client
  hydrates; HMR on content and config.
- `nothing-docs build [--out dist/site]` — Vite client build + SSR build, then prerender of every route to
  `<route>/index.html`, plus `search-index.json`, `404.html`, `sitemap.xml`, `llms.txt` (title + description + URL of
  every page) and `.nojekyll`.
- `nothing-docs preview` — serves the build under the base path.

### Configuration (`docs.config.ts` at the repository root)

```ts
import { defineConfig } from '@getnothing/docs';

export default defineConfig({
  project: 'ui', // id in the project switcher; marks the current project
  title: 'nothing ui',
  tagline: 'Accessible React components whose whole look lives in one CSS file.',
  repo: 'getnothing/ui', // GitHub links, "Edit on GitHub"
  version: { from: './package.json' }, // badge next to the title
  theme: 'site', // any nothing ui theme; optional `accent` overrides --nt-primary
  contentDir: 'docs/site', // Markdown / MDX pages (default: 'docs')
  home: {
    /* hero, install command, feature grid, CTA links */
  },
  nav: [{ label: 'Storybook', href: 'storybook/' }],
  sidebar: 'auto', // from folders + frontmatter `order` / `title`; or an explicit tree
  changelog: './CHANGELOG.md', // rendered at /changelog/
  pages: async () => [], // generated pages: { route, title, component | mdx, sidebar? }
  static: [{ from: 'registry/dist/public', to: '.' }], // copied into the output as-is
});
```

`contentDir` exists because ui's `docs/` already holds contributor documents (ARCHITECTURE, DECISIONS…); each
repository chooses where its public pages live.

### Routing and content

- File-based: `docs/site/getting-started.mdx` → `/getting-started/`; `index.mdx` in a folder → the folder route;
  folders become sidebar groups. Frontmatter: `title`, `description`, `order`, `sidebar_label`, `hidden`.
- `.md` and `.mdx` both supported. MDX can use every `@getnothing/ui` export and the docs components (`Callout`,
  `PackageManagerTabs`, `Steps`, `CodeGroup`, `Kbd`) without imports.
- GitHub admonitions (`> [!NOTE]`, `TIP`, `IMPORTANT`, `WARNING`, `CAUTION`) render as `Callout`, so a README and a
  page read the same.
- Relative links to repository files outside the content dir are rewritten to GitHub URLs (behaviour of today's
  `readme-site.ts`); links between pages are checked at build time and a broken one fails the build.

### Layout (what the reader sees)

```text
┌───────────────────────────────────────────────────────────────────────────────┐
│ ◼ nothing  [ui ▾ 0.11.0]   Docs  Components  Storybook   [⌘K Search…]  ☀/☾  GitHub │
├──────────────┬──────────────────────────────────────────────┬─────────────────┤
│ Getting      │ # Dialog                                      │ On this page    │
│  started     │ lead paragraph                               │ · Usage         │
│ Components ▸ │ [live example / code tabs]                   │ · API           │
│  Button      │ ...                                          │ · Accessibility │
│  Dialog  •   │ ← Popover                         Select →   │                 │
│ Theming      │ Edit on GitHub · Updated 11 Dec 2026         │                 │
└──────────────┴──────────────────────────────────────────────┴─────────────────┘
```

- Header: wordmark, project switcher (Popover listing every getnothing project with its one-line description, status
  and version; the list ships in `@getnothing/docs` and is updated when a project releases), config `nav` links,
  search button (opens a Dialog), theme switch, GitHub IconButton. Sticky.
- Project home (`/`): hero (title, tagline, install command with copy, primary and secondary CTAs), feature grid,
  optional live demo slot (a React component from config), links to docs / changelog.
- Docs pages: left sidebar (collapsible groups, current page highlighted, scroll position kept), content column at a
  comfortable measure, right TOC from h2 / h3 with scroll spy, previous / next, edit link, last-updated date from git.
- Under 64rem: sidebar in a Dialog drawer behind a menu IconButton; TOC collapses into a Popover at the top of the page.
- Search: ⌘K / Ctrl+K or `/`; Dialog with an Input and a result list (keyboard navigable, highlighted matches,
  grouped by page); index built at build time (title, headings, text per section), loaded lazily on first open.
- Org landing (`getnothing/website`): the same generator with `home` only and a project grid fed by the project list.

### Rendering model

- Server: one React tree per route rendered with `renderToString` inside an HTML shell; the theme's CSS
  (`@getnothing/ui/styles.css` + theme CSS + docs CSS) is linked, never inlined per page.
- Client: one entry hydrates the whole page (`hydrateRoot`); each route's MDX is its own chunk, so a page loads the
  shell + its chunk. Navigation is plain links (multi-page) in v1; prefetch on hover is a later improvement.
- Theme and mode: `data-nt-theme` / `data-nt-mode` on `<html>`, mode persisted in `localStorage`, applied by a tiny
  inline script before paint (no flash). Reduced motion and forced colors handled by ui tokens.

### Styling

- Layout CSS in `@layer nothing.docs` using only ui semantic tokens; class prefix `nd-`. No raw colours.
- Code highlighting with Shiki's CSS-variable output mapped to a light and a dark palette derived from the theme.
- Polished with the `impeccable` skill against `docs/DESIGN.md`; screenshots of each project's home in light and dark
  are part of the review.

### Per-project content (v1)

| Project   | Pages                                                                                                     |
| --------- | --------------------------------------------------------------------------------------------------------- |
| ui        | Getting started, Installation, Theming, Tokens, Primitives, one page per component generated from `*.meta.ts` (description, live example, props tables, data attributes, keyboard, a11y notes, tokens), Changelog; Storybook and registry kept at `/storybook/` and `/r/`. |
| icons     | Getting started, Usage (`<Icon>`, per-icon components, `IconProvider`), searchable icon catalog (generated page from `metadata.json`, style switch, copy name / JSX / SVG), Changelog. |
| cli       | Getting started, one page per command, Configuration (`nothing.json`), Changelog.                         |
| mcp       | Getting started, setup per agent (Claude Code, Codex, Cursor), one section per tool, Changelog.            |
| config    | One page per shared config (TypeScript, oxlint, oxfmt) and per reusable workflow, Changelog.               |
| storybook | Home only, linking to the live Storybook.                                                                  |
| website   | Org landing (moved from the monorepo): hero + project grid; the monorepo's Pages redirects here.           |

Existing README text is the starting material; pages are rewritten for the site, not pasted.

### Deployment

- `getnothing/config`'s `package-pages.yml` gains a docs mode: build the repo's dependencies from the monorepo root,
  then `pnpm exec nothing-docs build --out <output>` in the repo with `PAGES_BASE_PATH`. ui keeps its extra steps
  (Storybook build copied to `storybook/`, registry via `static`).
- The docs repo itself publishes its own documentation with `@getnothing/docs` (dogfooding) at
  `getnothing.github.io/docs/`.
- Releases: Changesets like every repo; `@getnothing/docs` starts at 0.1.0.

### Quality

- Unit tests (Vitest): config validation, route and sidebar building, frontmatter, admonition and link transforms,
  search index, base-path URL helper.
- Integration test: build a fixture site, assert the generated files, the HTML of a page (no JavaScript needed to
  read it), relative URLs under a base path, a broken link failing the build.
- Browser test (Playwright Chromium, as Storybook does): axe on the home, a docs page and the search dialog of the
  fixture, keyboard paths (⌘K, arrows, Escape, skip link, drawer).
- CI, release and Pages through the shared reusable workflows.

## Workstream 2 — README template

- Repository `getnothing/readme`: `TEMPLATE.md` with placeholders and a short guide, structure taken from AVA Code
  and OpenVI with Matepedia's emoji headings and table of contents (confirmed by the maintainer):
  centered header (logo, name, bold tagline, one-line description, Website · Docs · Changelog links, badges for
  release, license, CI, built by AI) → hero capture → status callout → 📖 Table of Contents → ✨ What it is → 🖼️ A look
  inside (screenshot table) → ⚙️ How it works → 💾 Install → 🚀 Usage → 🛠️ Build from source → 📂 Project layout →
  🤖 Built by AI → 🤝 Contributing → 📄 License → ⭐ Star History. Sections a project has nothing for are dropped, never
  reordered.
- Applied to ui, icons, cli, mcp, config, storybook, docs, skills, monorepo, website, boilerplate; captures come from
  the new docs sites.

## Order

1. README template repo and README rewrites (small, independent, can ship first).
2. `@getnothing/docs` v0.1.0 with its own docs site and the fixture tests.
3. Migration: ui → icons → cli, mcp, config, storybook → org landing in `getnothing/website` (monorepo Pages
   redirects); then remove `readme-site.ts` and `site/build.ts`.
4. Select (UIL-25) resumes after step 2, in parallel with the migration.

## Decisions taken after the builder check (builder's calls, open to correction)

- **Live examples on ui component pages** come from ui's existing Storybook stories: the generated page imports the
  component's `*.stories.tsx` and renders selected stories (`Default`, `Variants`, `Sizes`, `Composition` when they
  exist) with CSF semantics (`meta.args` merged with the story's `args`, then `render(args)` or the component). Play
  functions are ignored. The code panels show the `examples` of `*.meta.ts`. No new file per component in ui.
- **Project list**: names, one-line descriptions, statuses and site URLs ship in `@getnothing/docs`; versions are read
  at build time from the monorepo checkout (every sibling is at its latest `main`, as in today's `site/build.ts`), so
  a project's release never requires a docs release.
- **No dependency cycle**: ui and icons do not declare `@getnothing/docs`. The workflow's docs mode builds
  `@getnothing/docs` and its dependencies from the monorepo root (`turbo build --filter=@getnothing/docs...`), then
  runs `pnpm --filter @getnothing/docs exec nothing-docs build --root <repo dir> --out <output>`. Other repositories
  may declare it as a devDependency; the workflow treats them the same way.
- **`llms.txt`**: the generator writes `llms.txt` (page index) unless the config sets `llms: false`; ui sets it, so the
  registry's `llms.txt` / `llms-full.txt` copied through `static` stay authoritative. A file from `static` never gets
  silently overwritten: a collision fails the build.
- **icons repository**: the Codex agent keeps exclusive ownership of the icon sources and generation; the orchestrator
  adds `docs.config.ts` and `docs/site/` there, like README and workflow files today.

## Left to the builder

Internal module layout of the package, exact CSS, Shiki themes, the search ranking details, how generated pages are
typed, the fixture's content, and the wording of every page (in English, per the art direction).
