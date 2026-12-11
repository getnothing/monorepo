<div align="center">
  <img src=".github/logo.svg" width="96" alt="getnothing monorepo" />
  <h1>getnothing monorepo</h1>
  <p><strong>Every getnothing project in one workspace.</strong></p>
  <p>Each project is its own repository; this one brings them together as git submodules, with one install and live reload.</p>
  <p><a href="https://getnothing.dev/">Website</a> · <a href="https://docs.getnothing.dev/">Docs</a> · <a href="https://github.com/getnothing/monorepo/commits/main">Changelog</a></p>

[![License: MIT](https://img.shields.io/badge/license-MIT-44474a)](LICENSE)
[![CI](https://github.com/getnothing/monorepo/actions/workflows/ci.yml/badge.svg)](https://github.com/getnothing/monorepo/actions/workflows/ci.yml)
[![Built by AI](https://img.shields.io/badge/built%20by-AI%20agents-8ccfe8)](#-built-by-ai)

</div>

> [!NOTE]
> The org landing is at [getnothing.dev](https://getnothing.dev/); every project's site is built with
> [@getnothing/docs](https://docs.getnothing.dev/), on its own subdomain (`ui.getnothing.dev`, `cli.getnothing.dev`, …).

## 📖 Table of Contents

- [✨ What it is](#-what-it-is)
- [⚙️ How it works](#%EF%B8%8F-how-it-works)
- [💾 Install](#-install)
- [🚀 Usage](#-usage)
- [🗂️ Projects](#%EF%B8%8F-projects)
- [🔖 Releases](#-releases)
- [🤖 Built by AI](#-built-by-ai)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)
- [⭐ Star History](#-star-history)

## ✨ What it is

The development workspace of [getnothing](https://github.com/getnothing): every project lives in its own repository,
with its own CI, releases, versions and site, and this repository brings them together as git submodules, so you
work on several at once with one install and live reload across packages.

## ⚙️ How it works

Each submodule is a full git repository: branch, commit, push and open the pull request **inside the submodule**,
in its own repository. Commit the new submodule pointers here only when you want the workspace to remember a
combination (`git add packages/ui && git commit`). CI never depends on these pointers: every project's workflows
check out this repository with all siblings at their latest `main`, then test the project in its slot.

## 💾 Install

Node 26 and pnpm 12.

```sh
git clone https://github.com/getnothing/monorepo.git getnothing && cd getnothing
git submodule update --init                                   # everything
# or only what you need, plus config (every project builds with it):
git submodule update --init packages/config packages/ui apps/storybook
pnpm install
pnpm dev                                                      # every present project in watch mode
```

pnpm links the projects that are present to each other (`linkWorkspacePackages`), so a change in `packages/ui`
shows up live in `apps/storybook`. A dependency that is not cloned is installed from npm instead.

## 🚀 Usage

| Command | Does |
| --- | --- |
| `pnpm check` | Format, build, lint, type-check and test every present project (Storybook story tests apart) |
| `pnpm test:stories` | Storybook story tests in headless Chromium (`pnpm --filter @getnothing/storybook exec playwright install chromium` once) |
| `pnpm --filter <package> <script>` | Any script of one project |
| `pnpm changeset <path> <patch\|minor\|major> "<summary>"` | Record a change for the next release of one project |
| `pnpm sync` | Pull the latest `main` of every submodule, then install |
| `pnpm status` | Branch and pending changes of every submodule |

## 🗂️ Projects

| Path | Repository | What it is |
| --- | --- | --- |
| `packages/ui` | [getnothing/ui](https://github.com/getnothing/ui) | nothing ui: accessible React 19 primitives and components, themes from one CSS file, registry and llms.txt for agents |
| `packages/icons` | [getnothing/icons](https://github.com/getnothing/icons) | 1,512 icons in six styles as tree-shakable React components |
| `packages/charts` | [getnothing/charts](https://github.com/getnothing/charts) | Accessible charts for nothing ui on our own SVG (in development) |
| `packages/config` | [getnothing/config](https://github.com/getnothing/config) | TypeScript presets, oxlint and oxfmt rules, reusable CI, release and Pages workflows |
| `packages/cli` | [getnothing/cli](https://github.com/getnothing/cli) | `nothing` CLI: add components as source, apply themes (in development) |
| `packages/mcp` | [getnothing/mcp](https://github.com/getnothing/mcp) | MCP server for coding agents (in development) |
| `apps/storybook` | [getnothing/storybook](https://github.com/getnothing/storybook) | Storybook of nothing ui, with story tests in Chromium |
| `apps/website` | [getnothing/website](https://github.com/getnothing/website) | The getnothing org landing (in development) |
| `tools/readme` | [getnothing/readme](https://github.com/getnothing/readme) | README template, guide and checker |
| `apps/boilerplate` | [getnothing/boilerplate](https://github.com/getnothing/boilerplate) | Starter app (in development) |

## 🔖 Releases

Every project is versioned on its own with Changesets. On merge to `main`, its Release workflow applies pending
changesets, publishes to npm (once the `NPM_TOKEN` secret exists), tags and creates a GitHub Release with the
package tarball. See [getnothing/config](https://github.com/getnothing/config#-reusable-workflows).

## 🤖 Built by AI

getnothing is written by AI coding agents: [Claude Code](https://claude.com/claude-code) orchestrates and writes most
projects, a [Codex](https://openai.com/codex) agent builds the icons, and the maintainer decides what gets built and
reviews the work. Each project's `AGENTS.md` holds the rules agents and humans follow.

## 🤝 Contributing

Open issues and pull requests in the project's own repository. Commits follow [gitmoji](https://gitmoji.dev); README
changes follow [getnothing/readme](https://github.com/getnothing/readme).

## 📄 License

[MIT](LICENSE)

## ⭐ Star History

[![Star History Chart](https://api.star-history.com/svg?repos=getnothing/monorepo&type=Date)](https://star-history.com/#getnothing/monorepo&Date)
