# Docs Sites Migration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Move every getnothing Pages site (ui, icons, cli, mcp, config, storybook) and the org landing (to
`getnothing/website`) onto `@getnothing/docs`, then delete the README renderer and the monorepo's site generator.

**Architecture:** Each repository gains a `docs.config.ts` and a `docs/site/` (or `docs/`) content folder; its
`pages.yml` calls `package-pages.yml` with `docs: true`. Generated pages (ui components, icon catalog) are one module
per repository fed by `pages()` with `imports`, never one file per component. The monorepo's Pages becomes a redirect.

**Tech Stack:** `@getnothing/docs` 0.1.0, MDX, the reusable workflows of `getnothing/config`.

**Spec:** `docs/superpowers/specs/2026-12-11-getnothing-docs-design.md` ("Per-project content", "Deployment",
"Decisions taken after the builder check"). Depends on the `@getnothing/docs` plan (all tasks) being merged.

## Global Constraints

- Order: ui → icons → cli, mcp, config, storybook → org landing in `getnothing/website` → cleanup.
- One branch and PR per repository (`docs/site`), gitmoji titles, squash-merge with the real PR number, no AI
  attribution. Every PR that changes a published package carries no changeset unless package code changes.
- ui and icons do **not** add `@getnothing/docs` to their `package.json` (no cycle); other repos may add it as a
  devDependency (`workspace:*` is not usable outside the monorepo: use `^0.1.0`).
- icons: the Codex agent owns sources and generation; this plan only adds `docs.config.ts`, `docs/site/**` and edits
  `pages.yml` and `README.md`.
- Existing README text is source material; pages are rewritten for the site, not pasted. Everything in English.
- Each migrated site must build with zero broken links, pass the axe check of the docs package's browser test pointed
  at it, and answer HTTP 200 at its URL after deploy.

## Review Focus

1. **Duplicate ui modules.** ui component pages render stories that import ui **source** while the shell uses ui
   **dist**: a story Dialog and the search Dialog must not fight over focus or the layer stack. Test in Task 1:
   open a Dialog story, then press ⌘K: search opens on top and Escape returns focus into the story dialog.
2. **Stories with play-only setup.** Stories that rely on `fn()` args or `play` to reach a state render in their
   initial state; the page must not throw. Test in Task 1: every component page prerenders (build succeeds) and the
   stub's `fn` is callable.
3. **Large generated pages.** The icon catalog (1 512 icons × 6 styles) must not prerender 9 000 SVGs: first 96 icons
   prerendered, the rest loaded on scroll / search through `@getnothing/icons/dynamic`; HTML under 300 KB. Test in
   Task 2.
4. **Old URLs.** Today's sites have `changelog/`, `r/*.json`, `llms.txt`, `storybook/`; those URLs must keep
   answering 200 after the switch (Tasks 1–2 assert them after deploy).
5. **Redirect loops and lost paths.** The monorepo redirect must send `/monorepo/` and `/monorepo/<anything>` to the
   website root, once, with a visible link for no-JS readers. Test in Task 5.

---

### Task 1: ui documentation site

**Files:** in `packages/ui`: create `docs.config.ts`, `docs/site/{getting-started,installation,theming,tokens,
primitives}.mdx`, `docs/site/_component-page.tsx`; modify `.github/workflows/pages.yml`, `README.md` (Docs link,
hero capture), `docs/PROGRESS.md`.

**Interfaces:**

- Consumes: `defineConfig`, `GeneratedPage`, `StoryPreview`, `PropsTable` (docs plan Tasks 1 and 6).
- Produces: `ComponentPage(props: { slug: string; meta: { meta: ComponentMeta }; stories: Record<string, unknown> })`
  default export of `_component-page.tsx`.

- [ ] **Step 1: Config.** `project: 'ui'`, `contentDir: 'docs/site'`, home from config (no `index.mdx`;
      `install: 'pnpm add @getnothing/ui'`, actions Get started / Storybook, features from the README's pitch),
      `nav: [{ label: 'Components', href: 'components/button/' }, { label: 'Storybook', href: 'storybook/' }]`,
      `changelog: './CHANGELOG.md'`, `llms: false`,
      `static: [{ from: 'registry/dist/public', to: '.' }, { from: '../../apps/storybook/storybook-static', to: 'storybook' }]`.
      `pages()` globs `src/components/*/*.meta.ts` and returns per component
      `{ route: '/components/<slug>/', title: meta.name, description: meta.description, module:
  'docs/site/_component-page.tsx', imports: { meta: <meta path>, stories: <stories path> }, props: { slug },
  sidebar: { group: 'Components', label: meta.name }, toc: [Usage, Examples, API, Accessibility, Tokens] }`.
- [ ] **Step 2: `_component-page.tsx`** renders: description, `StoryPreview` for `Default`, `Variants`, `Sizes`,
      `Composition` when exported, each followed by the matching `examples` code (`CodeBlock`), when to use / not, one
      `PropsTable` per part plus its data attributes, keyboard table and notes with the APG link, tokens table; `h2` ids
      equal to the `toc` ids.
- [ ] **Step 3: Content pages** rewritten from README and `docs/ARCHITECTURE.md` (Getting started, Installation,
      Theming with the four themes, Tokens from `tokens.json`, Primitives listing `src/primitives`).
- [ ] **Step 4: Verify locally:** `pnpm --filter @getnothing/ui build && pnpm --filter @getnothing/storybook build`
      with `PAGES_BASE_PATH=/ui/storybook`, then `pnpm --filter @getnothing/docs exec nothing-docs build --root
  packages/ui --out packages/ui/dist/site` with `PAGES_BASE_PATH=/ui` → exit 0; run the docs package's browser test
      against `packages/ui/dist/site` (env `DOCS_SITE_DIR`) for `/`, `/components/dialog/` and search → zero axe
      violations; the Review Focus 1 and 2 checks pass.
- [ ] **Step 5: Workflow:** `pages.yml` → `docs: true`, `command` = `pnpm build` + the Storybook build line, output
      `dist/site`. PR `📝 publish the ui docs with nothing docs`; after merge check 200 on `/ui/`,
      `/ui/components/dialog/`, `/ui/changelog/`, `/ui/r/index.json`, `/ui/llms.txt`, `/ui/storybook/`.

### Task 2: icons documentation site and catalog

**Files:** in `packages/icons`: `docs.config.ts`, `docs/site/{index,getting-started,usage}.mdx`,
`docs/site/_catalog.tsx`; modify `.github/workflows/pages.yml`, `README.md`.

**Interfaces:** Produces `Catalog(props: { metadata: { default: IconMeta[] } })`, `IconMeta` being the shape of
`dist/metadata.json` (`name`, `componentName`, `category`, `tags`, `variants`).

- [ ] **Step 1: Config:** `project: 'icons'`, `contentDir: 'docs/site'`, `changelog`, one generated page
      `{ route: '/catalog/', title: 'Icon catalog', module: 'docs/site/_catalog.tsx', imports: { metadata:
  'dist/metadata.json' } }`.
- [ ] **Step 2: Catalog:** ui `Input` search over name + tags, ui `Tabs` (or segmented `Switch` group) for the six
      styles, category filter, grid of buttons; selecting an icon opens a ui `Popover` with copy actions `Copy name`,
      `Copy JSX` (`<AcornIcon />`), `Copy SVG` (rendered markup); first 96 icons prerendered, the rest rendered client-side
      in batches of 96 with `Icon` from `@getnothing/icons/dynamic`; result count announced in a `role="status"`.
- [ ] **Step 3: Tests** in the docs package fixture style, run locally: built `/catalog/index.html` < 300 KB; search
      `acorn` shows 1 result and announces `1 icon`; axe clean.
- [ ] **Step 4: Workflow + PR** `📝 publish the icons docs with nothing docs`; after merge 200 on `/icons/`,
      `/icons/catalog/`, `/icons/changelog/`.

### Task 3: cli, mcp and config sites

**Files:** per repo `docs.config.ts`, `docs/site/**`, `.github/workflows/pages.yml`, `package.json` (devDependency
`@getnothing/docs: ^0.1.0`), `README.md` Docs link.

- [ ] **cli:** pages Getting started, one page per command (read `src/commands/*`), Configuration (`nothing.json`),
      Changelog. PR `📝 publish the cli docs with nothing docs`.
- [ ] **mcp:** Getting started, Setup (`<CodeGroup titles={['Claude Code', 'Codex', 'Cursor']}>`), Tools (one `h2`
      per tool from `src/tools`), Changelog. PR `📝 publish the mcp docs with nothing docs`.
- [ ] **config:** TypeScript, oxlint, oxfmt pages, one page per reusable workflow with its inputs table
      (`PropsTable` rows from the YAML inputs), Changelog. config's own `pages.yml` uses the local
      `./.github/workflows/package-pages.yml`. PR `📝 publish the config docs with nothing docs`.
- [ ] Each: local build exit 0, axe clean, 200 after merge.

### Task 4: storybook home

**Files:** in `apps/storybook`: `docs.config.ts` (`project: 'storybook'`, `contentDir: false`, `home` with action
`Open Storybook` → `https://getnothing.github.io/ui/storybook/`), `pages.yml` (`docs: true`, no command),
`README.md`.

- [ ] Build locally (exit 0, one page + 404), PR `📝 publish the storybook home with nothing docs`, 200 after merge.

### Task 5: Org landing in getnothing/website and monorepo redirect

**Files:** in `apps/website`: `package.json` (description `The getnothing org landing, built with @getnothing/docs.`,
devDependency `@getnothing/docs`), `docs.config.ts` (`project: 'website'`, `title: 'getnothing'`, `contentDir:
false`, `home: { projectGrid: true, actions: [...] }`), `.github/workflows/pages.yml`, `README.md`. In the monorepo:
`site/redirect/{index,404}.html`, `.github/workflows/pages.yml`, remove `site/build.ts`, `site/src`, `site/README.md`.

- [ ] **Step 1:** build the landing locally; it lists every `PROJECTS` entry with its version; axe clean.
- [ ] **Step 2: Redirect page:** `index.html` and `404.html` with `<meta http-equiv="refresh" content="0;
  url=https://getnothing.github.io/website/">`, `<link rel="canonical">`, a visible link, and a script that keeps no
      path (always the root, so no loop). Test: a Node test in the monorepo (`site/redirect.test.ts`) asserts both files
      point to the website root and contain the visible link.
- [ ] **Step 3:** PRs `📝 publish the org landing with nothing docs` (website) and `🔥 replace the monorepo site
  with a redirect` (monorepo); after merge `/website/` is 200 and `/monorepo/` redirects.

### Task 6: Cleanup

**Files:** config `scripts/readme-site.ts` (delete), `.github/workflows/package-pages.yml` (remove the README branch;
`docs` becomes the default and the input is kept for one release as a no-op), every repo's `README.md` hero capture,
ui `docs/PROGRESS.md`, `docs/KNOWN_ISSUES.md` if anything ships limited.

- [ ] **Step 1:** `gh search code "readme-site.ts" --owner getnothing` and a grep of every `pages.yml` → no caller
      left; then delete. PR `🔥 remove the readme site renderer`.
- [ ] **Step 2:** captures of each new home (light + dark, 1600×1000) replace the README heroes; checker passes. PRs
      `🍱 use the docs site captures in the readme`.
- [ ] **Step 3:** board tasks done, vault log lines, a short note in `projects/n-thing/notes/` describing the docs
      setup for other agents; tell the maintainer the sites are migrated (this is a release-level ping).
