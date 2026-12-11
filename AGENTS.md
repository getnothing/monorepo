# AGENTS.md

Guide for every agent and human working in the getnothing workspace. Each project has its own `AGENTS.md` (or
README) with its rules: read it before editing that project. `packages/ui/AGENTS.md` is the most complete.

## Ground rules

- **Everything is in English**: code, comments, docs, commits, pull requests, task descriptions.
- One repository per project. A change is committed and pushed **in the submodule** and reviewed as a pull request
  on that project's repository; this monorepo only records submodule pointers and workspace tooling.
- Never re-create what exists: check `packages/ui/src` (primitives, components), `packages/icons`, then npm.
- No new runtime dependency without an ADR in the project's `docs/DECISIONS.md`.
- Accessibility and robustness are never traded for speed.
- No secrets, private data or proprietary code from other projects.

## Commands

```sh
pnpm install                                  # Node 26, pnpm 12
pnpm check                                    # format, build, lint, types, tests of every present project
pnpm test:stories                             # Storybook story tests (Chromium)
pnpm --filter @getnothing/ui test             # one project
pnpm changeset packages/ui minor "Add Dialog" # record a release note (never run Changesets' own CLI here)
```

## Layout

```text
packages/
├── config/      @getnothing/typescript, @getnothing/oxlint, @getnothing/oxfmt + reusable workflows
├── ui/          @getnothing/ui (runtime) + registry/ (registry JSON, llms.txt)
├── icons/       @getnothing/icons (owned by the Codex icon agent)
├── charts/      @getnothing/charts: charts on our own SVG, built on ui
├── cli/         @getnothing/cli
├── mcp/         @getnothing/mcp
└── docs/        @getnothing/docs: every project's Pages site
apps/
├── storybook/   Storybook of nothing ui
├── website/     the org landing, built with @getnothing/docs
└── boilerplate/ starter app
site/redirect/   this repository's Pages site: a redirect to the org landing
```

## Versions and dependencies

- Each publishable package has its own version and Changesets (`.changeset/` in its repository).
- Between projects, before 1.0, depend on `>=X.Y.Z <1`: `X.Y.Z` is the lowest version really needed (the release
  that added what you use), up to the next major. A caret refuses the next 0.x minor (`^0.1.4` refuses `0.2.0`) and
  breaks the monorepo install. From 1.0 on, `^X.Y.Z`. `*` only in private apps. Never `workspace:` across
  repositories: it cannot resolve when a repository is cloned alone. (ui ADR-021, amending ADR-017.)
- `engines.node` is `>=` the current Node LTS (`>=26` today) in every package that declares it.
- `pnpm check` enforces both rules on every present project (`scripts/version-ranges.test.ts`).
- Pull requests that change a published package carry a changeset.
