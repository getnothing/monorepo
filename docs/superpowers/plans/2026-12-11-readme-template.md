# README Template Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or
> superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** One README structure for every getnothing repository, published as a template in `getnothing/readme` and
enforced by a small checker, then applied to every repository.

**Architecture:** A dependency-free repository holding `TEMPLATE.md`, `GUIDE.md` and `scripts/check-readme.ts` (runs
on Node 26 without a build). Each repository's README is rewritten from the template and must pass the checker.

**Tech Stack:** Markdown, Node 26 (native TypeScript), `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-11-getnothing-docs-design.md`, section "Workstream 2 — README template".

## Global Constraints

- Everything in English; gitmoji commits and PR titles (`<emoji> <lowercase imperative subject ≤50 chars>`), no
  `Co-Authored-By` trailer, no AI attribution line.
- Canonical section order, exactly: centered header (logo, name, bold tagline, one-line description,
  `Website · Docs · Changelog` links, badges for release, license, CI, built by AI) → hero capture → status callout →
  `📖 Table of Contents` → `✨ What it is` → `🖼️ A look inside` → `⚙️ How it works` → `💾 Install` → `🚀 Usage` →
  `🛠️ Build from source` → `📂 Project layout` → `🤖 Built by AI` → `🤝 Contributing` → `📄 License` →
  `⭐ Star History`.
- Sections a project has nothing for are dropped, never reordered.
- Logo: `.github/logo.svg` in each repository (the monorepo's is the reference, from `🍱 add repository logo`).
- Captures: until the docs sites exist, use the current Storybook / Pages screenshots; the migration plan swaps them for
  captures of the new docs sites.
- No private data: no email, no personal paths in READMEs.

## Review Focus

1. A README that drops a section but keeps the TOC entry → the checker must fail (TOC lists exactly the h2 present).
2. Headings with variation selectors (`🖼️`, `🛠️` carry U+FE0F) typed without them → the checker must treat
   `🖼 A look inside` as the same section, not as unknown.
3. A repository with extra project-specific h2 (e.g. ui's `🎨 Themes`) → allowed only between `🚀 Usage` and
   `🛠️ Build from source`, never elsewhere; the checker reports the misplaced heading by name.
4. Badges pointing at a workflow file that does not exist in that repo (e.g. `ci.yml` in website) → the guide lists
   which badge to drop; the checker warns on `actions/workflows/<file>` not present when run inside a repo.
5. Relative links in a README (`docs/DESIGN.md`) → must still resolve on GitHub; the checker fails on a relative link
   whose target file is missing.

---

### Task 1: `getnothing/readme` repository with template, guide and checker

**Files:**

- Create: `TEMPLATE.md`, `GUIDE.md`, `README.md`, `LICENSE` (MIT), `package.json` (private, `"type": "module"`,
  scripts `test` = `node --test scripts/*.test.ts`, `check` = `node scripts/check-readme.ts`), `scripts/check-readme.ts`,
  `scripts/check-readme.test.ts`, `.github/workflows/ci.yml` (Node 26, `node --test`, then
  `node scripts/check-readme.ts README.md`), `.github/logo.svg` (copy of the monorepo's).

**Interfaces:**

- Produces: `checkReadme(markdown: string, options?: { repoDir?: string }): Problem[]` where
  `Problem = { level: 'error' | 'warning'; message: string }`; CLI `node scripts/check-readme.ts <README.md>...`
  exits 1 on any error and prints `path: level: message` lines. Exported `CANONICAL_SECTIONS: readonly string[]`
  (the 14 h2 titles above, with emoji) and `EXTRA_SLOT_AFTER = '🚀 Usage'`.

- [ ] **Step 1: Write the failing tests** in `scripts/check-readme.test.ts`:
  - `accepts the template itself` → `checkReadme(readFileSync('TEMPLATE.md'))` has no error.
  - `rejects reordered sections` → swapping `💾 Install` and `🚀 Usage` gives an error naming both.
  - `accepts dropped sections` → removing `⚙️ How it works` and its TOC line gives no error.
  - `rejects a stale table of contents` → removing a section but keeping its TOC entry gives an error naming it.
  - `ignores variation selectors` → `## 🖼 A look inside` (no U+FE0F) matches `🖼️ A look inside`.
  - `places extra sections only after usage` → `## 🎨 Themes` after `🚀 Usage` is fine; before `💾 Install` is an
    error naming `🎨 Themes`.
  - `requires the header` → missing `<p align="center">` header block or missing `<img` logo gives an error.
  - `checks relative links` → with `repoDir` a temp dir, `[x](docs/missing.md)` gives an error; an existing file
    passes; `http(s)://`, `#anchor` and `mailto:` links are skipped.
  - `warns on missing workflow badges` → with `repoDir` lacking `.github/workflows/ci.yml`, a badge URL containing
    `actions/workflows/ci.yml` gives a warning.
- [ ] **Step 2: Run** `node --test scripts/` → FAIL (`check-readme.ts` missing).
- [ ] **Step 3: Implement** `checkReadme` in `scripts/check-readme.ts`: parse `^## ` lines outside fenced code,
      normalise by stripping `️` and trimming; TOC = the list under `## 📖 Table of Contents`, compared by link text.
      No dependency. CLI entry guarded by `import.meta.main`.
- [ ] **Step 4: Write `TEMPLATE.md`**: every canonical section with `{{placeholders}}` (`{{name}}`, `{{tagline}}`,
      `{{description}}`, `{{repo}}`, `{{site}}`), the badge row (shields.io: release, license, CI workflow, `built by AI`),
      a `> [!NOTE]` status callout, a two-column screenshot table, and a Star History image
      (`https://api.star-history.com/svg?repos=getnothing/{{repo}}&type=Date`).
- [ ] **Step 5: Write `GUIDE.md`**: how to fill each section, the drop-never-reorder rule, the extra-section slot,
      which badges to drop when a workflow is absent, capture sizes (1600×1000, light and dark pair), and how to run the
      checker from a repository (`node ../readme/scripts/check-readme.ts README.md` in the monorepo).
- [ ] **Step 6: Write `README.md` from the template** (this repo is its own first user) and run
      `node --test scripts/ && node scripts/check-readme.ts README.md TEMPLATE.md` → all pass, exit 0.
- [ ] **Step 7: Create the repository and push**:
      `gh repo create getnothing/readme --public --description "One README structure for every getnothing project"`,
      commit `🎉 add the readme template and checker`, push, wait for CI green. Add it to the monorepo as submodule
      `tools/readme` (`.gitmodules`, not a pnpm workspace member), commit `➕ add the readme template submodule`.

### Task 2: Library READMEs — ui, icons, config

**Files:** `README.md` in `packages/ui`, `packages/icons`, `packages/config` (one branch `docs/readme` and one PR per
repository). For icons, the orchestrator edits only `README.md` and `.github/logo.svg` (Codex owns the sources).

**Interfaces:** Consumes `check-readme.ts` from Task 1.

- [ ] **Step 1: Rewrite each README from `TEMPLATE.md`**, using the current README as the source of facts (install
      commands, usage snippets, layout). ui keeps `🎨 Themes` and `🤖 For agents (registry, llms.txt, MCP)` in the extra
      slot; icons keeps `🎨 Styles`; config keeps `🔁 Reusable workflows`.
- [ ] **Step 2: Run** `node ../../tools/readme/scripts/check-readme.ts README.md` in each repo → exit 0, no warning.
- [ ] **Step 3: Check rendering** with `gh api markdown -f text=@README.md -f mode=gfm -f context=getnothing/<repo>`
      (or the PR's rich diff): header centered, badges resolve (HTTP 200), images load.
- [ ] **Step 4: One PR per repo** titled `📝 rewrite the readme from the template`, CI green, squash-merge with
      `--subject "📝 rewrite the readme from the template (#<real PR number>)" --body ""`.

### Task 3: Tool READMEs — cli, mcp, skills

Same steps as Task 2 for `packages/cli`, `packages/mcp` and `getnothing/skills` (cloned into the scratchpad; not a
submodule). cli keeps `📟 Commands` in the extra slot; mcp keeps `🔌 Setup per agent` and `🧰 Tools`; skills keeps
`🧩 Skills`.

### Task 4: App and workspace READMEs — storybook, website, boilerplate, monorepo

Same steps as Task 2 for `apps/storybook`, `apps/website`, `apps/boilerplate` and the monorepo root. website's README
describes the org landing (spec goal 7), not the Next.js site its `package.json` description still names: update that
description to `The getnothing org landing, built with @getnothing/docs.` in the same PR. The monorepo keeps
`🗂️ Projects` (the submodule table) in the extra slot.

- [ ] **Final step:** append to the vault log `projects/n-thing/log/2026-12-11.md` (or the day's file) one line per
      merged PR, and update `docs/PROGRESS.md` in ui with a line for the README template.
