# getnothing monorepo

The development workspace of [getnothing](https://github.com/getnothing): every project lives in its own repository,
with its own CI, releases, versions and site, and this repository brings them together as git submodules, so you
work on several at once with one install and live reload across packages.

**Site:** [getnothing.dev](https://getnothing.github.io/monorepo/) — what getnothing is and every resource it offers.

## Projects

| Path | Repository | What it is |
| --- | --- | --- |
| `packages/ui` | [getnothing/ui](https://github.com/getnothing/ui) | nothing ui: accessible React 19 primitives and components, themes from one CSS file, registry and llms.txt for agents |
| `packages/icons` | [getnothing/icons](https://github.com/getnothing/icons) | 1,512 icons in six styles as tree-shakable React components |
| `packages/config` | [getnothing/config](https://github.com/getnothing/config) | TypeScript presets, oxlint and oxfmt rules, reusable CI, release and Pages workflows |
| `packages/cli` | [getnothing/cli](https://github.com/getnothing/cli) | `nothing` CLI: add components as source, apply themes (in development) |
| `packages/mcp` | [getnothing/mcp](https://github.com/getnothing/mcp) | MCP server for coding agents (in development) |
| `apps/storybook` | [getnothing/storybook](https://github.com/getnothing/storybook) | Storybook of nothing ui, with story tests in Chromium |
| `apps/website` | [getnothing/website](https://github.com/getnothing/website) | nothing ui documentation site (in development) |
| `apps/boilerplate` | [getnothing/boilerplate](https://github.com/getnothing/boilerplate) | Starter app (in development) |

## Start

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

| Command | Does |
| --- | --- |
| `pnpm check` | Format, build, lint, type-check and test every present project (Storybook story tests apart) |
| `pnpm test:stories` | Storybook story tests in headless Chromium (`pnpm --filter @getnothing/storybook exec playwright install chromium` once) |
| `pnpm --filter <package> <script>` | Any script of one project |
| `pnpm changeset <path> <patch\|minor\|major> "<summary>"` | Record a change for the next release of one project |
| `pnpm sync` | Pull the latest `main` of every submodule, then install |
| `pnpm status` | Branch and pending changes of every submodule |

## Working across repositories

Each submodule is a full git repository: branch, commit, push and open the pull request **inside the submodule**,
in its own repository. Commit the new submodule pointers here only when you want the workspace to remember a
combination (`git add packages/ui && git commit`). CI never depends on these pointers: every project's workflows
check out this repository with all siblings at their latest `main`, then test the project in its slot.

## Releases

Every project is versioned on its own with Changesets. On merge to `main`, its Release workflow applies pending
changesets, publishes to npm (once the `NPM_TOKEN` secret exists), tags and creates a GitHub Release with the
package tarball. See [getnothing/config](https://github.com/getnothing/config#reusable-workflows).

## License

MIT
