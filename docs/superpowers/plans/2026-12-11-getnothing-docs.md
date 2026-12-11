# @getnothing/docs v0.1.0 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A documentation site generator (`nothing-docs dev | build | preview` + `defineConfig`) that turns a
repository's Markdown / MDX into a static, prerendered, hydrated site styled only with `@getnothing/ui` and
`@getnothing/icons`, and that publishes its own docs at `getnothing.github.io/docs/`.

**Architecture:** Node side (config, content scanning, Markdown plugins, search index, build orchestration, CLI) is
plain TypeScript compiled by `tsc`. Site side is a React 19 app (shell, layout, search, MDX components) compiled by
`tsc` too and bundled by Vite for each site. Vite runs twice per build (client + SSR); the SSR bundle prerenders every
route to `<route>/index.html`; the client entry hydrates `#nd-root`. Route table and serialisable config reach the app
through two virtual modules.

**Tech Stack:** React 19, Vite, `@vitejs/plugin-react`, `@mdx-js/rollup`, `remark-gfm`, `remark-frontmatter`,
`remark-mdx-frontmatter`, `@shikijs/rehype` (shiki), `minisearch`, `github-slugger`, `yaml`,
`hast-util-from-html`, `hast-util-to-string`, `mdast-util-to-string`; dev: Vitest, Testing Library, jsdom,
Playwright Chromium, `axe-core`.

**Spec:** `docs/superpowers/specs/2026-12-11-getnothing-docs-design.md`.

## Global Constraints

- Repository `getnothing/docs`, package `@getnothing/docs`, bin `nothing-docs`, monorepo submodule `packages/docs`,
  first release `0.1.0` through a `minor` changeset.
- Node 26, pnpm 12, React 19 (`ref` as a prop, no `forwardRef`), TypeScript strict, oxlint + oxfmt with
  `@getnothing/oxlint` / `@getnothing/oxfmt`, Vitest. Everything in English. Gitmoji commits, no AI attribution.
- Static output only, served under `/<repo>/`; base path from `PAGES_BASE_PATH`; every internal URL goes through
  `withBase`.
- Every visible control is a `@getnothing/ui` component; every icon comes from `@getnothing/icons`. A missing one
  (Callout/Alert, Kbd, Steps) is built in this package on ui semantic tokens **and** filed as a ui board task.
- CSS in `@layer nothing.docs`, classes `nd-*`, only ui semantic tokens, no raw colours; `prefers-reduced-motion` and
  `forced-colors` respected; mode through `data-nt-mode` (`light` | `dark` | `system`) and theme through
  `data-nt-theme` on `<html>`.
- Content readable without JavaScript; axe passes on every built page of the fixture.
- Dependencies are each listed with their reason in `docs/DECISIONS.md` of the docs repo.
- Non-goals: versioned docs, blog, i18n, hosted search, runtime SSR, plugins, client-side routing.

## Review Focus

1. **Base path shapes.** `PAGES_BASE_PATH` may be `''`, `/ui`, `/ui/` or nested `/ui/storybook`; every href, asset
   and the search index URL must resolve under it. Pinned in Task 1 (`normalizeBase` table) and Task 10 (fixture built
   with base `''` and `/docs-fixture`).
2. **Config typos fail loudly.** Missing `contentDir`, missing `changelog` file, two files mapping to one route, a
   `static` file colliding with a generated file: each must fail the build with the offending path in the message,
   never produce a partial site. Pinned in Tasks 1, 2 and 10.
3. **Headings that slug badly.** Duplicate headings, emoji, accents and code in headings must give unique, stable ids
   that match the TOC and the search anchors. Pinned in Task 3.
4. **Storage and scripts blocked.** `localStorage` throwing (Safari private mode, sandboxed iframes) or JavaScript off:
   the theme script must not throw and the page stays readable with the system mode. Pinned in Task 7.
5. **Git history absent.** Shallow clones and untracked files: no "Updated" date rather than a wrong one or a crash.
   Pinned in Task 10; the Pages docs mode checks out with full history (Task 12).

---

## File structure

```text
packages/docs/
├── package.json  tsconfig.json  tsconfig.build.json  vitest.config.ts  oxfmt.config.ts  .oxlintrc.json
├── src/
│   ├── index.ts                    public API: defineConfig, types, MDX components, StoryPreview, PropsTable
│   ├── cli.ts                      bin: argument parsing, dispatch to dev / build / preview
│   ├── url.ts                      normalizeBase, withBase, isExternal
│   ├── projects.ts                 PROJECTS list, readProjectVersions
│   ├── config/{types,define-config,load,resolve}.ts
│   ├── content/{routes,frontmatter,sidebar,git}.ts
│   ├── markdown/{admonitions,links,headings,images,pipeline}.ts
│   ├── search/{documents,client}.ts
│   ├── node/{vite-config,virtual,dev,build,prerender,files,links-check,preview}.ts
│   ├── app/                        React site: entry-client, entry-server, App, Header, ProjectSwitcher, Sidebar,
│   │                               Toc, PrevNext, PageMeta, ThemeSwitch, MobileNav, SearchDialog, Home, DocPage,
│   │                               NotFound, theme-script.ts, mdx-components.tsx
│   ├── components/                 Callout, PackageManagerTabs, Steps, CodeGroup, Kbd, CodeBlock, StoryPreview,
│   │                               PropsTable (each <name>.tsx + <name>.test.tsx)
│   ├── stubs/storybook-test.ts     aliased for `storybook/test` (play functions never run)
│   └── styles/docs.css             @layer nothing.docs
├── test/fixture/                   a small site: docs.config.ts, docs/**, CHANGELOG.md, public-static/
├── test/build.test.ts              integration: builds the fixture
├── test/browser.test.ts            Playwright + axe + keyboard
└── docs/                           the package's own site content (dogfooding)
```

`tsc -p tsconfig.build.json` emits `dist/` (JSX `react-jsx`), then `cp -R src/styles dist/styles`. Vite consumes
`dist/app/*`; nothing in `dist` is TypeScript.

---

### Task 1: Repository, base-path helpers and configuration

**Files:**

- Create: repo `getnothing/docs` (public, MIT, description "Documentation sites for getnothing projects, built with
  nothing ui"), monorepo submodule `packages/docs`, the config files above (copied from `packages/cli`: same tsconfig,
  oxlint, oxfmt, vitest setup), `.github/workflows/{ci,release}.yml` calling `getnothing/config`'s `package-ci.yml` /
  `package-release.yml` with `path: packages/docs`, `filter: '@getnothing/docs'`, `.changeset/config.json`.
- Create: `src/url.ts`, `src/config/{types,define-config,load,resolve}.ts`, `src/index.ts`.
- Test: `src/url.test.ts`, `src/config/resolve.test.ts`.

**Interfaces (Produces):**

```ts
// src/url.ts
export function normalizeBase(raw: string | undefined): string; // always starts and ends with '/'
export function withBase(base: string, path: string): string; // external, '#…', 'mailto:' unchanged
export function isExternal(href: string): boolean;

// src/config/types.ts
export type ProjectId =
  | 'ui'
  | 'icons'
  | 'config'
  | 'cli'
  | 'mcp'
  | 'storybook'
  | 'docs'
  | 'skills'
  | 'readme'
  | 'website'
  | 'boilerplate'
  | 'monorepo';
export type ThemeName = 'site' | 'neutral' | 'editorial' | 'neo-brutalist';
export interface NavLink {
  label: string;
  href: string;
} // href relative to base unless external
export interface HomeAction {
  label: string;
  href: string;
  variant?: 'primary' | 'secondary';
}
export interface HomeConfig {
  install?: string; // shown with a copy button, e.g. 'pnpm add @getnothing/ui'
  actions?: HomeAction[];
  features?: Array<{ title: string; description: string; icon?: string }>; // icon: @getnothing/icons name
  demo?: string; // module path (from root), default export rendered under the hero
  projectGrid?: boolean; // org landing: grid of PROJECTS
}
export interface SidebarGroup {
  label: string;
  items: string[];
} // routes
export interface TocItem {
  id: string;
  text: string;
  depth: 2 | 3;
}
export interface GeneratedPage {
  route: string;
  title: string;
  description?: string;
  module: string; // path from root; default export is the page component
  imports?: Record<string, string>; // each path imported as a namespace and passed as prop <key>
  props?: Record<string, unknown>; // JSON-serialisable
  sidebar?: { group?: string; order?: number; label?: string } | false;
  toc?: TocItem[];
  editPath?: string;
}
export interface DocsConfig {
  project: ProjectId;
  title: string;
  tagline: string;
  repo: `${string}/${string}`;
  version?: string | { from: string };
  theme?: ThemeName;
  accent?: string;
  contentDir?: string | false; // default 'docs'; false = home-only site
  home?: HomeConfig | false; // default {} ; false = '/' comes from contentDir/index
  nav?: NavLink[];
  sidebar?: 'auto' | SidebarGroup[];
  changelog?: string;
  pages?: (ctx: { root: string }) => GeneratedPage[] | Promise<GeneratedPage[]>;
  static?: Array<{ from: string; to: string }>;
  llms?: boolean; // default true
  editBranch?: string; // default 'main'
  siteUrl?: string; // default 'https://getnothing.github.io'
}
export interface ResolvedConfig extends Required<
  Omit<DocsConfig, 'version' | 'contentDir' | 'home' | 'pages' | 'changelog' | 'accent'>
> {
  root: string;
  base: string;
  contentDir: string | null;
  version: string | null;
  home: HomeConfig | null;
  changelog: string | null;
  accent: string | null;
  pages: NonNullable<DocsConfig['pages']> | null;
  repoUrl: string;
}

// src/config/*.ts
export function defineConfig(config: DocsConfig): DocsConfig; // identity, for types
export async function loadConfig(root: string): Promise<DocsConfig>; // imports <root>/docs.config.ts
export async function resolveConfig(
  root: string,
  config: DocsConfig,
  env?: { PAGES_BASE_PATH?: string },
): Promise<ResolvedConfig>;
export class ConfigError extends Error {}
```

- [ ] **Step 1: Write the failing tests.**
  - `url.test.ts` → `normalizeBase` table: `undefined→'/'`, `''→'/'`, `'/'→'/'`, `'ui'→'/ui/'`, `'/ui'→'/ui/'`,
    `'/ui/'→'/ui/'`, `'/ui/storybook'→'/ui/storybook/'`; `withBase('/ui/', '/')→'/ui/'`,
    `withBase('/ui/', 'getting-started/')→'/ui/getting-started/'`, `withBase('/ui/', '/changelog/')→'/ui/changelog/'`,
    `withBase('/', 'a/')→'/a/'`, `withBase('/ui/', 'https://x.dev')→'https://x.dev'`, `withBase('/ui/', '#a')→'#a'`.
  - `resolve.test.ts` (temp dirs): defaults (`contentDir` → `<root>/docs`, `llms` true, `editBranch` 'main', `theme`
    'site', `home` `{}`); `version: { from: './package.json' }` reads `"version"`; `contentDir: 'nope'` rejects with
    `ConfigError` whose message contains `nope`; `changelog: './MISSING.md'` rejects naming `MISSING.md`;
    `contentDir: false` with `home: false` rejects (`a site needs a home or content`); `repoUrl` is
    `https://github.com/getnothing/ui`; base comes from `env.PAGES_BASE_PATH` through `normalizeBase`.
  - `loadConfig` on a temp root without `docs.config.ts` rejects naming the expected path.
- [ ] **Step 2: Run** `pnpm --filter @getnothing/docs test` → FAIL (modules missing).
- [ ] **Step 3: Implement** the modules. `loadConfig` uses `import(pathToFileURL(file).href)` (Node 26 strips types).
- [ ] **Step 4: Run** test, lint, check-types → PASS.
- [ ] **Step 5: Commit** `🎉 scaffold the docs package with its config api`; create the repo, push, add the
      submodule in the monorepo (`➕ add the docs submodule`), check CI green.

### Task 2: Routes, frontmatter, sidebar and git dates

**Files:** Create `src/content/{routes,frontmatter,sidebar,git}.ts`; tests next to each.

**Interfaces:**

- Consumes: `ResolvedConfig`, `GeneratedPage`, `SidebarGroup` (Task 1).
- Produces:

```ts
export interface Frontmatter {
  title?: string;
  description?: string;
  order?: number;
  sidebar_label?: string;
  hidden?: boolean;
}
export interface PageEntry {
  route: string;
  kind: 'content' | 'generated' | 'changelog' | 'home' | 'not-found';
  file: string | null; // absolute source path (content, changelog) or module path (generated)
  title: string;
  description: string | null;
  frontmatter: Frontmatter;
  sidebar: { group: string | null; order: number; label: string } | null;
  generated?: GeneratedPage;
  editUrl: string | null;
  updated: string | null; // ISO date
}
export interface SidebarNode {
  label: string;
  route?: string;
  children?: SidebarNode[];
}
export function fileToRoute(relativePath: string): string;
export function readFrontmatter(source: string): { data: Frontmatter; body: string };
export async function collectPages(config: ResolvedConfig): Promise<PageEntry[]>;
export function buildSidebar(pages: PageEntry[], option: 'auto' | SidebarGroup[]): SidebarNode[];
export function prevNext(sidebar: SidebarNode[], route: string): { prev: SidebarNode | null; next: SidebarNode | null };
export async function lastUpdated(file: string): Promise<string | null>;
```

- [ ] **Step 1: Write the failing tests.**
  - `fileToRoute`: `getting-started.mdx→'/getting-started/'`, `index.mdx→'/'`, `components/index.md→'/components/'`,
    `components/dialog.mdx→'/components/dialog/'`, `Guides/Setup.MD→'/guides/setup/'`.
  - `collectPages` on a temp content dir: files or folders starting with `_` or `.` are skipped; `foo.mdx` +
    `foo/index.mdx` rejects with `ConfigError` naming both files; a generated page on an existing route rejects naming
    the route; `home` set + `index.mdx` present rejects; `changelog` adds `/changelog/`; title falls back to the first
    `# ` heading, then the file name; `hidden: true` keeps the route but drops it from the sidebar; `editUrl` is
    `<repoUrl>/edit/main/<path from root>`, null for generated pages without `editPath`.
  - `buildSidebar('auto')`: top-level files first by `order` then title, folders become groups labelled by their
    `index` title (or the folder name capitalised), ordered by the index's `order`; explicit `SidebarGroup[]` keeps
    the given order and rejects unknown routes.
  - `prevNext` follows the flattened sidebar order; first page has `prev: null`.
  - `lastUpdated`: tracked file in a temp git repo → its commit date; untracked file → `null`; not a git repo →
    `null` (no throw).
- [ ] **Step 2: Run** the tests → FAIL.
- [ ] **Step 3: Implement.** `readFrontmatter` with `yaml`; `lastUpdated` with
      `git log -1 --format=%cI -- <file>` through `execFile`, empty output → `null`.
- [ ] **Step 4: Run** → PASS. **Step 5: Commit** `✨ collect routes, sidebar and git dates`.

### Task 3: Markdown pipeline

**Files:** Create `src/markdown/{admonitions,links,headings,images,pipeline}.ts`; tests compile snippets with
`@mdx-js/mdx`'s `compile` + `run` and render with `react-dom/server`.

**Interfaces:**

- Consumes: `PageEntry`, `withBase`, `TocItem`.
- Produces:

```ts
export function remarkAdmonitions(): Transformer; // > [!NOTE|TIP|IMPORTANT|WARNING|CAUTION] → <Callout type="note"…>
export function remarkLinks(options: {
  routesByFile: Map<string, string>;
  repoRoot: string;
  repoUrl: string;
  branch: string;
  base: string;
}): Transformer;
export function rehypeHeadings(): Transformer; // ids via github-slugger, `export const toc: TocItem[]`
export function remarkImages(): Transformer; // relative images → ESM imports (Vite fingerprints them)
export function mdxOptions(config: ResolvedConfig, routesByFile: Map<string, string>): MdxRollupOptions;
// remark: gfm, frontmatter, mdx-frontmatter (export `frontmatter`), admonitions, links, images;
// rehype: headings, @shikijs/rehype { themes: { light: 'github-light', dark: 'github-dark' }, defaultColor: false }
```

- [ ] **Step 1: Write the failing tests.**
  - Admonitions: each of the five markers renders `<Callout type="<lowercase>">` with the remaining text; `[!FOO]`
    stays a blockquote; marker with no body still renders an empty Callout.
  - Links: `./other.mdx` → `withBase(base, route)`; `../guide/index.md#setup` keeps the hash; a link to a repo file
    outside the content dir → `<repoUrl>/blob/main/<path>`; a relative link to a missing file is left as is (the
    build's link check catches it, Task 10); external and `#` links unchanged.
  - Headings: `## Usage` ×2 → ids `usage`, `usage-1`; `## Café ☕` → `café-`; ``## `asChild` prop`` → `aschild-prop`;
    `toc` export lists h2 and h3 only, in order, with `depth`; h1 gets no TOC entry.
  - Shiki: a ` ```tsx ` block renders `<pre class="shiki …">` with `--shiki-light` and `--shiki-dark` on spans;
    an unknown language falls back to plain text without throwing.
  - Images: `![alt](./shot.png)` compiles to an import of `./shot.png`; absolute URLs unchanged.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `✨ add the markdown pipeline`.

### Task 4: Search documents and client search

**Files:** Create `src/search/{documents,client}.ts` + tests.

**Interfaces (Produces):**

```ts
export interface SearchDocument {
  id: string;
  route: string;
  pageTitle: string;
  heading: string | null;
  anchor: string | null;
  text: string;
}
export function documentsFromHtml(page: { route: string; title: string }, html: string): SearchDocument[];
export function serializeIndex(documents: SearchDocument[]): string; // MiniSearch.toJSON + stored fields
export interface SearchResultGroup {
  route: string;
  pageTitle: string;
  hits: Array<{
    id: string;
    heading: string | null;
    anchor: string | null;
    excerpt: string;
    matches: Array<[number, number]>;
  }>;
}
export function loadIndex(json: string): (query: string) => SearchResultGroup[];
```

- [ ] **Step 1: Write the failing tests.** `documentsFromHtml` reads only `[data-nd-content]`, one document for the
      lead (before the first h2/h3, `heading: null`) and one per h2/h3 using its `id`; text excludes `<pre>` copy-button
      labels; `loadIndex(serializeIndex(docs))('dialog foc')` ranks a "Focus" section of the Dialog page first (prefix +
      fuzzy 0.2, boost `pageTitle` 3, `heading` 2), groups hits by route, caps at 8 groups × 4 hits; excerpt is ≤160 chars
      around the first match with `matches` offsets inside the excerpt; empty or whitespace query → `[]`.
- [ ] **Step 2–4:** run → FAIL, implement with `hast-util-from-html` / `hast-util-to-string` and `minisearch`, run →
      PASS. **Step 5: Commit** `✨ build the search index`.

### Task 5: Project list

**Files:** Create `src/projects.ts` + test. Move the data of `GROUPS` in the monorepo's `site/build.ts` here.

**Interfaces (Produces):**

```ts
export type ProjectStatus = 'live' | 'development' | 'planned';
export interface Project { id: ProjectId; name: string; group: 'Libraries' | 'Tools' | 'Apps';
  description: string; status: ProjectStatus; site: string | null; repo: string; path: string | null }
export const PROJECTS: readonly Project[];
export async function readProjectVersions(monorepoRoot: string | null): Promise<Partial<Record<ProjectId, string>>>;
export function findMonorepoRoot(from: string): string | null; // nearest ancestor with pnpm-workspace.yaml + .gitmodules
```

- [ ] **Step 1: Failing tests:** every `ProjectId` appears exactly once; `site` URLs end with `/`; a temp monorepo
      with `packages/ui/package.json` version `0.11.0` gives `{ ui: '0.11.0' }`; a project whose path is missing is
      absent (no throw); `findMonorepoRoot` outside a monorepo → `null`.
- [ ] **Step 2–4:** run → FAIL, implement (descriptions copied from `site/build.ts`, `{icons}` placeholder replaced by
      the count read from `@getnothing/icons/metadata.json` at build time), run → PASS.
- [ ] **Step 5: Commit** `✨ add the getnothing project list`.

### Task 6: MDX components

**Files:** Create `src/components/{callout,package-manager-tabs,steps,code-group,kbd,code-block,story-preview,
props-table}.tsx` + tests; `src/stubs/storybook-test.ts`.

**Interfaces (Produces):**

```ts
export function Callout(props: {
  type?: 'note' | 'tip' | 'important' | 'warning' | 'caution';
  title?: string;
  children: ReactNode;
}): JSX.Element; // role="note", icon + label, data-type
export function PackageManagerTabs(props: {
  command: 'add' | 'install' | 'exec' | 'create';
  args: string;
  dev?: boolean;
}): JSX.Element; // ui Tabs: pnpm, npm, yarn, bun; choice persisted
export function Steps(props: { children: ReactNode }): JSX.Element; // <ol> with counters, h3 per step
export function CodeGroup(props: { titles: string[]; children: ReactNode }): JSX.Element; // ui Tabs over <pre>s
export function Kbd(props: ComponentProps<'kbd'>): JSX.Element;
export function CodeBlock(props: ComponentProps<'pre'>): JSX.Element; // MDX `pre`; copy IconButton + Tooltip
export function StoryPreview(props: { stories: Record<string, unknown>; name: string }): JSX.Element | null;
export function PropsTable(props: {
  rows: Array<{ name: string; type: string; default?: string; required?: boolean; description: string }>;
}): JSX.Element;
```

- [ ] **Step 1: Failing tests (Testing Library + user-event):**
  - Callout: each type has `role="note"` and an accessible label `Note`/`Tip`/… unless `title` given.
  - PackageManagerTabs: `command="add" args="@getnothing/ui"` shows `pnpm add @getnothing/ui`, `npm install …`,
    `yarn add …`, `bun add …`; `dev` adds `-D`; choosing npm in one instance switches every instance on the page and
    stores `nd-pm` in `localStorage`; a throwing `localStorage` does not break switching.
  - CodeBlock: copy button named `Copy code` writes the text (without the button label) to `navigator.clipboard`, then
    its label is `Copied` for 2 s; without `navigator.clipboard` the button is not rendered.
  - StoryPreview: merges `default.args` with the story's `args`, calls `story.render(args)` or `default.render` or
    renders `default.component` with args; applies story then meta `decorators`; unknown `name` renders `null`.
  - PropsTable: renders a `<table>` with a caption-less header row `Prop · Type · Default · Description`, `required`
    marked in text, not colour only.
  - Every component renders with `renderToString` without error (SSR test).
- [ ] **Step 2–4:** FAIL → implement with ui `Tabs`, `IconButton`, `Tooltip`, `Badge`; icons `InfoIcon`,
      `LightbulbIcon`, `WarningIcon`, `WarningOctagonIcon`, `ChatCenteredTextIcon`, `CopyIcon`, `CheckIcon` (check names
      against `@getnothing/icons/metadata.json`) → PASS. The stub exports `fn` (returns a no-op function with `mock`-like
      `calls: []`) and `expect`, `userEvent`, `within`, `waitFor` that throw `play functions do not run in docs`.
- [ ] **Step 5:** file ui board tasks "Callout/Alert", "Kbd", "Steps" (project UI-Lib, Phase 1 epic) and commit
      `✨ add the mdx components`.

### Task 7: Site shell and layout

**Files:** Create `src/app/{App,Header,ProjectSwitcher,Sidebar,Toc,PrevNext,PageMeta,ThemeSwitch,MobileNav,Home,
DocPage,NotFound,mdx-components}.tsx`, `src/app/theme-script.ts`, `src/styles/docs.css`; tests per component.

**Interfaces:**

- Consumes: `PageEntry`, `SidebarNode`, `TocItem`, `PROJECTS`, components from Task 6.
- Produces:

```ts
export interface SiteData {                     // the JSON exported by virtual:nothing-docs/site
  config: Omit<ResolvedConfig, 'pages' | 'root'>; sidebar: SidebarNode[];
  pages: Array<Pick<PageEntry, 'route' | 'kind' | 'title' | 'description' | 'editUrl' | 'updated'>>;
  versions: Partial<Record<ProjectId, string>>; iconCount: number;
}
export function App(props: { site: SiteData; route: string; Page: ComponentType<any>; pageProps: object;
  toc: TocItem[] }): JSX.Element;
export const themeScript: string;               // inline <script> body, runs before paint
export const mdxComponents: Record<string, unknown>; // every @getnothing/ui export + Task 6 components, pre: CodeBlock
```

- [ ] **Step 1: Failing tests.**
  - Layout landmarks: one `banner`, one `navigation` named `Docs`, one `main`, `contentinfo`; first focusable is a
    `Skip to content` link targeting `#nd-main`.
  - Header: project switcher is a ui `Popover` trigger named `Switch project, current: nothing ui 0.11.0` listing
    every `PROJECTS` entry with status `Badge` and version; current project has `aria-current="page"`; GitHub link is
    an `IconButton` named `GitHub repository`.
  - Sidebar: current route link has `aria-current="page"`; groups are collapsible (`aria-expanded`) and the group
    holding the current page starts expanded; its scroll position is saved to `sessionStorage` (`nd-sidebar`) on
    link click and restored on load.
  - Toc: links to `#id`; scroll spy sets `aria-current="location"` on the active one (IntersectionObserver mocked);
    no TOC rendered when fewer than 2 items; under 64rem it renders as a ui `Popover` trigger `On this page` above
    the content.
  - PrevNext: `rel="prev"`/`rel="next"` with labels `Previous: Popover` / `Next: Select`.
  - ThemeSwitch: ui `IconButton` cycling `system → light → dark`, named `Colour mode: system` (then `light`…); writes
    `data-nt-mode` on `<html>` and `nd-mode` in `localStorage`.
  - `themeScript` evaluated with a `localStorage` whose `getItem` throws leaves `data-nt-mode="system"` and does not
    throw; with `nd-mode=dark` sets `dark`.
  - MobileNav: under 64rem a `Menu` IconButton opens the sidebar in a ui `Dialog` (title `Navigation`); following a
    link closes it.
  - Home: hero `h1` = config title, tagline, install command with copy, actions as links styled by ui `Button`
    (`asChild`), features grid, `projectGrid` lists `PROJECTS` grouped by `group`.
  - DocPage: `h1` from title, content wrapped in `<article data-nd-content>`, `PageMeta` shows `Edit on GitHub` and
    `Updated <date>` only when present.
  - `renderToString(<App …/>)` succeeds for the home, a doc page and the 404 (SSR test).
- [ ] **Step 2–4:** FAIL → implement → PASS. Styles: sidebar 16rem, content measure `min(72ch, 100%)`, TOC 14rem,
      breakpoints 64rem (drawer) and 80rem (TOC column); Shiki spans use `var(--shiki-light)` /
      `var(--shiki-dark)` through `light-dark()`.
- [ ] **Step 5: Commit** `✨ add the site shell and layout`.

### Task 8: Search dialog

**Files:** Create `src/app/SearchDialog.tsx` + test.

**Interfaces:** Consumes `loadIndex` (Task 4), `withBase`. Produces `SearchDialog(props: { base: string })`, mounted
by `Header`.

- [ ] **Step 1: Failing tests.** `⌘K`, `Ctrl+K` and `/` (not while typing in an input) open a ui `Dialog` titled
      `Search` with a combobox `Input` (`role="combobox"`, `aria-controls` the listbox, `aria-activedescendant`); the
      index is fetched from `withBase(base, 'search-index.json')` on first open only; ArrowDown/ArrowUp move the active
      option and wrap; Enter navigates to `route#anchor`; Escape closes and focus returns to the search button; results
      are grouped by page (`role="group"` with the page title as label); matches wrapped in `<mark>`; a fetch failure shows
      `Search is unavailable offline` in a `role="status"`; no results shows `No results for "<query>"`.
- [ ] **Step 2–4:** FAIL → implement → PASS. **Step 5: Commit** `✨ add the search dialog`.

### Task 9: Vite integration and dev server

**Files:** Create `src/node/{vite-config,virtual,dev}.ts`, `src/app/{entry-client,entry-server}.tsx`; test
`src/node/virtual.test.ts`.

**Interfaces (Produces):**

```ts
export function createViteConfig(config: ResolvedConfig, mode: 'dev' | 'client' | 'ssr'): InlineConfig;
// plugins: react(), mdx(mdxOptions(…)) with include /\.mdx?$/, nothingDocsPlugin(config);
// resolve.dedupe: ['react', 'react-dom']; resolve.alias: { 'storybook/test': <dist/stubs/storybook-test.js> };
// base: config.base; root: config.root; build.manifest (client) / ssr entry (ssr). No user Vite passthrough in v1.
export function nothingDocsPlugin(config: ResolvedConfig): Plugin;
// virtual:nothing-docs/site   → `export default <SiteData JSON>`
// virtual:nothing-docs/routes → `export const routes = { '<route>': () => import('<module>') , … }`
//   generated pages: a per-route virtual module `virtual:nothing-docs/page/<n>` that imports `module` and every
//   `imports` entry as a namespace and default-exports `(p) => <Page {...props} {...namespaces} {...p} />`
export async function dev(options: { root: string; port?: number }): Promise<{ url: string; close(): Promise<void> }>;
// entry-server: export async function render(route: string): Promise<{ html: string; toc: TocItem[];
//   status: 200 | 404 }>
// entry-client: reads <script id="nd-route" type="application/json">, awaits routes[route](), hydrateRoot(#nd-root)
```

- [ ] **Step 1: Failing tests.** `virtual.test.ts`: the routes module source contains one lazy import per page, the
      changelog route imports the changelog file, a generated page with `imports: { meta: 'src/x.meta.ts' }` produces a
      page module importing `* as meta`; `SiteData` JSON contains no function and no absolute path of the machine.
- [ ] **Step 2–4:** FAIL → implement → PASS. Dev server: Vite `middlewareMode`, `appType: 'custom'`, each HTML request
      → `ssrLoadModule(entry-server)` → `render(url)` → shell → `transformIndexHtml`; edits to content or
      `docs.config.ts` restart the resolution (full reload).
- [ ] **Step 5: Smoke check** `node dist/cli.js dev --root test/fixture` serves `/` and `/getting-started/` with
      HTTP 200 (scripted with `fetch` in the test of Task 10). **Commit** `✨ wire vite and the dev server`.

### Task 10: Build, prerender, generated files, CLI and preview

**Files:** Create `src/node/{build,prerender,files,links-check,preview}.ts`, `src/cli.ts`, `test/fixture/**`,
`test/build.test.ts`.

**Interfaces (Produces):**

```ts
export interface BuildResult {
  outDir: string;
  routes: string[];
  warnings: string[];
}
export async function build(options: { root: string; out?: string }): Promise<BuildResult>; // out default dist/site
export function shell(parts: {
  lang: 'en';
  title: string;
  description: string | null;
  base: string;
  theme: ThemeName;
  css: string[];
  preload: string[];
  entry: string;
  route: string;
  body: string;
}): string;
export function sitemap(siteUrl: string, base: string, routes: string[]): string;
export function llmsTxt(config: ResolvedConfig, pages: PageEntry[]): string;
export function checkLinks(
  pages: Array<{ route: string; html: string }>,
  base: string,
  files: Set<string>,
): Array<{ from: string; href: string }>;
// CLI: nothing-docs <dev|build|preview> [--root <dir>] [--out <dir>] [--port <n>]; unknown command → usage, exit 1
```

Fixture: `docs.config.ts` (project `docs`, `contentDir: 'docs'`, `changelog: './CHANGELOG.md'`, one generated page,
`static: [{ from: 'public-static', to: '.' }]`), pages `getting-started.mdx` (admonition, code, PackageManagerTabs,
link to `./guides/setup.md`, a `<Badge>` with no import), `guides/index.md`, `guides/setup.md`, `_partial.mdx`.

- [ ] **Step 1: Failing tests** in `test/build.test.ts` (build once per base in `beforeAll`, timeout 120 s):
  - Output has `index.html`, `getting-started/index.html`, `guides/setup/index.html`, `changelog/index.html`,
    `404.html`, `sitemap.xml`, `llms.txt`, `search-index.json`, `.nojekyll`, the static file; no `_partial`.
  - `getting-started/index.html` contains the page text, the Callout markup and highlighted code **inside the HTML**
    (readable without JavaScript); `<html lang="en" data-nt-theme="site" data-nt-mode="system">`; the theme script
    precedes the stylesheet links; a fixture copy with `accent: '#0e5a85'` puts `--nt-primary: #0e5a85` in the
    `<html>` style; `<Badge>` used in an MDX page without import renders `nt-badge`.
  - With `PAGES_BASE_PATH=/docs-fixture`: every `href`/`src` starting with `/` starts with `/docs-fixture/`; with
    `PAGES_BASE_PATH=''` they start with `/` and none with `//`.
  - `sitemap.xml` lists absolute URLs `https://getnothing.github.io/docs-fixture/…` for every non-hidden route.
  - A fixture copy with a link to `./nope.mdx` fails with an error listing `getting-started → …/nope…`.
  - A fixture copy whose `static` contains `llms.txt` while `llms` is true fails naming `llms.txt`; with `llms: false`
    the static `llms.txt` is kept byte-for-byte.
  - In a temp copy outside git, pages have no `Updated` text.
  - `nothing-docs build --root <fixture> --out <tmp>` exits 0; `nothing-docs nope` exits 1 and prints usage.
- [ ] **Step 2–4:** FAIL → implement → PASS. `build`: resolve config, collect pages, run generated `pages()`, Vite
      client build (manifest), Vite SSR build, import SSR entry, render each route, `checkLinks` (fail on any), write
      files, copy `static` (fail on collision with any written file), `.nojekyll`. `preview` uses Vite `preview()` with
      the same base.
- [ ] **Step 5: Commit** `✨ build and prerender static sites`.

### Task 11: Browser tests

**Files:** Create `test/browser.test.ts` (Vitest node environment driving `playwright` Chromium against `preview` of
the fixture built in Task 10), dev deps `playwright`, `axe-core`.

- [ ] **Step 1: Write the tests** (site directory from `DOCS_SITE_DIR`, default the fixture build, so project sites
      reuse them; base from `DOCS_SITE_BASE`): axe (`wcag2a`, `wcag2aa`, `wcag21aa`, `best-practice`) reports zero violations on
      `/`, `/getting-started/` and with the search dialog open, in light and dark; keyboard: Tab from the top focuses
      `Skip to content` first and Enter moves focus to `#nd-main`; `/` opens search, typing `setup` + Enter lands on
      `/guides/setup/`; at 390×844 the `Menu` button opens the drawer and Escape closes it with focus back on `Menu`; with
      JavaScript disabled the getting-started text is visible.
- [ ] **Step 2: Run** `pnpm --filter @getnothing/docs test:browser` → PASS (fix the app, not the test, on failures).
- [ ] **Step 3: Commit** `✅ add browser and accessibility tests`.

### Task 12: Dogfood site, docs mode in Pages, polish and release

**Files:** `packages/docs/{docs.config.ts,docs/**,README.md,docs/DECISIONS.md,.github/workflows/pages.yml}`, ui
`docs/DECISIONS.md` (new ADR), config `.github/workflows/package-pages.yml`, `.changeset/*.md`.

- [ ] **Step 1: Docs mode in `getnothing/config`'s `package-pages.yml`** (branch `feat/pages-docs-mode`): new input
      `docs: boolean` (default `false`). When true: checkout of the repo with `fetch-depth: 0`; run the optional `command`
      first (repo directory); then from the monorepo root
      `pnpm turbo run build --filter=@getnothing/docs... ${filters}` and
      `pnpm --filter @getnothing/docs exec nothing-docs build --root "$GITHUB_WORKSPACE/monorepo/<path>" --out
  "$GITHUB_WORKSPACE/monorepo/<path>/<output>"` with `PAGES_BASE_PATH`; skip the README renderer. PR
      `👷 add a docs mode to the pages workflow`, merge when green.
- [ ] **Step 2: The package's own site:** `docs.config.ts` (project `docs`, `nav` to GitHub and npm), pages: Getting
      started, Configuration (every `DocsConfig` field), Writing pages (frontmatter, admonitions, MDX components),
      Generated pages (`pages()`, `imports`, `StoryPreview`), Deploying to GitHub Pages, Changelog. `pages.yml` calls the
      workflow with `docs: true`.
- [ ] **Step 3: README** from `getnothing/readme`'s template (passes `check-readme.ts`); `docs/DECISIONS.md` with
      ADR-001 (Vite + React prerender over Next.js and Docusaurus) and the dependency list with one reason each; in ui, an
      ADR "Official site built with @getnothing/docs" superseding the Next.js ADR.
- [ ] **Step 4: Polish** with the `impeccable` skill against ui's `docs/DESIGN.md`; screenshots of home and a docs
      page in light and dark at 1440 and 390 px, attached to the PR.
- [ ] **Step 5: Release:** changeset `minor` "Add @getnothing/docs", PR `✨ add the docs generator`, CI green,
      squash-merge, Release workflow publishes `v0.1.0`, Pages live at `https://getnothing.github.io/docs/` (HTTP 200),
      monorepo submodule bumped (`⬆️ bump docs to 0.1.0`), vault log line, ui `docs/PROGRESS.md` entry.
