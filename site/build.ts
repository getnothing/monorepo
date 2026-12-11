// Builds the getnothing org landing into site/dist: index.html, llms.txt and the nothing ui CSS it is styled with.
// Usage, from the monorepo root: node site/build.ts (needs packages/ui built: pnpm --filter @getnothing/ui build).
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

const SITE = import.meta.dirname;
const ROOT = resolve(SITE, '..');
const OUT = join(SITE, 'dist');
const UI_DIST = join(ROOT, 'packages/ui/dist');

const ORG = 'https://github.com/getnothing';

type Status = 'live' | 'development' | 'planned';

interface Project {
  repo: string;
  name: string;
  /** Path in the monorepo, also used to read the version from package.json. */
  path?: string;
  /** Package whose version is shown, relative to `path`. */
  versionFrom?: string;
  packages?: string[];
  description: string;
  status: Status;
  site?: { href: string; label: string };
}

interface Group {
  title: string;
  projects: Project[];
}

const GROUPS: Group[] = [
  {
    title: 'Libraries',
    projects: [
      {
        repo: 'ui',
        name: 'nothing ui',
        path: 'packages/ui',
        packages: ['@getnothing/ui'],
        description:
          'Accessible React 19 design system: headless primitives, styled components, and themes that are one CSS file of custom properties. Ships a component registry and `llms.txt` for agents.',
        status: 'live',
        site: { href: 'https://getnothing.github.io/ui/', label: 'getnothing.github.io/ui' },
      },
      {
        repo: 'icons',
        name: 'nothing icons',
        path: 'packages/icons',
        packages: ['@getnothing/icons'],
        description:
          '{icons} icons in six styles, as tree-shakable React components that render on the server. One provider sets the style for a whole app.',
        status: 'live',
        site: { href: 'https://getnothing.github.io/icons/', label: 'getnothing.github.io/icons' },
      },
      {
        repo: 'config',
        name: 'nothing config',
        path: 'packages/config',
        versionFrom: 'typescript',
        packages: ['@getnothing/typescript', '@getnothing/oxlint', '@getnothing/oxfmt'],
        description:
          'Shared TypeScript presets, oxlint and oxfmt rules, and the reusable CI, release and Pages workflows every repository runs.',
        status: 'live',
        site: { href: 'https://getnothing.github.io/config/', label: 'getnothing.github.io/config' },
      },
    ],
  },
  {
    title: 'Tools',
    projects: [
      {
        repo: 'cli',
        name: 'nothing cli',
        path: 'packages/cli',
        packages: ['@getnothing/cli'],
        description:
          'The `nothing` command: add components to your project as source you own, apply a theme from one file, and update components without losing local edits.',
        status: 'live',
        site: { href: 'https://getnothing.github.io/cli/', label: 'getnothing.github.io/cli' },
      },
      {
        repo: 'mcp',
        name: 'nothing mcp',
        path: 'packages/mcp',
        packages: ['@getnothing/mcp'],
        description:
          'A read-only MCP server that lets coding agents search components, read their API, examples and sources, and look up themes, tokens and icons.',
        status: 'live',
        site: { href: 'https://getnothing.github.io/mcp/', label: 'getnothing.github.io/mcp' },
      },
    ],
  },
  {
    title: 'Sites and starters',
    projects: [
      {
        repo: 'storybook',
        name: 'Storybook',
        description:
          'The living catalogue of nothing ui: every component story, with theme, mode, density and icon-style switchers. Every story is also an accessibility test.',
        status: 'live',
        site: { href: 'https://getnothing.github.io/storybook/', label: 'getnothing.github.io/storybook' },
      },
      {
        repo: 'website',
        name: 'nothing ui website',
        description:
          'The documentation site of nothing ui, built with nothing ui: a page per component, themes, the theme builder and the icon catalogue. It will live at ui.getnothing.dev.',
        status: 'development',
      },
      {
        repo: 'boilerplate',
        name: 'Boilerplate',
        description:
          'A starter app with nothing ui, nothing icons and nothing config already wired together, so day one is spent on the product.',
        status: 'development',
      },
    ],
  },
  {
    title: 'Workspace',
    projects: [
      {
        repo: 'monorepo',
        name: 'Monorepo',
        description:
          'The development workspace: every project here as a git submodule, linked together by pnpm and Turborepo. It also publishes this landing page.',
        status: 'live',
        site: { href: './', label: 'This page' },
      },
      {
        repo: 'sdk',
        name: 'SDK',
        description: 'A backend kit to pair with the front-end libraries. Not started yet.',
        status: 'planned',
      },
    ],
  },
];

const STATUS_LABEL: Record<Status, string> = { live: 'Live', development: 'In development', planned: 'Planned' };
const STATUS_TONE: Record<Status, string> = { live: 'success', development: 'info', planned: 'neutral' };

// Icons from nothing icons (Phosphor 2.1.1, MIT), regular style, inlined so the page needs no script to draw them.
const ICON_PATHS = {
  github:
    'M208.31,75.68A59.78,59.78,0,0,0,202.93,28,8,8,0,0,0,196,24a59.75,59.75,0,0,0-48,24H124A59.75,59.75,0,0,0,76,24a8,8,0,0,0-6.93,4,59.78,59.78,0,0,0-5.38,47.68A58.14,58.14,0,0,0,56,104v8a56.06,56.06,0,0,0,48.44,55.47A39.8,39.8,0,0,0,96,192v8H72a24,24,0,0,1-24-24A40,40,0,0,0,8,136a8,8,0,0,0,0,16,24,24,0,0,1,24,24,40,40,0,0,0,40,40H96v16a8,8,0,0,0,16,0V192a24,24,0,0,1,48,0v40a8,8,0,0,0,16,0V192a39.8,39.8,0,0,0-8.44-24.53A56.06,56.06,0,0,0,216,112v-8A58.14,58.14,0,0,0,208.31,75.68ZM200,112a40,40,0,0,1-40,40H112a40,40,0,0,1-40-40v-8a41.74,41.74,0,0,1,6.9-22.48A8,8,0,0,0,80,73.83a43.81,43.81,0,0,1,.79-33.58,43.88,43.88,0,0,1,32.32,20.06A8,8,0,0,0,119.82,64h32.35a8,8,0,0,0,6.74-3.69,43.87,43.87,0,0,1,32.32-20.06A43.81,43.81,0,0,1,192,73.83a8.09,8.09,0,0,0,1,7.65A41.72,41.72,0,0,1,200,104Z',
  copy: 'M216,32H88a8,8,0,0,0-8,8V80H40a8,8,0,0,0-8,8V216a8,8,0,0,0,8,8H168a8,8,0,0,0,8-8V176h40a8,8,0,0,0,8-8V40A8,8,0,0,0,216,32ZM160,208H48V96H160Zm48-48H176V88a8,8,0,0,0-8-8H96V48H208Z',
  check:
    'M229.66,77.66l-128,128a8,8,0,0,1-11.32,0l-56-56a8,8,0,0,1,11.32-11.32L96,188.69,218.34,66.34a8,8,0,0,1,11.32,11.32Z',
};

function icon(name: keyof typeof ICON_PATHS, className = ''): string {
  return `<svg${className ? ` class="${className}"` : ''} viewBox="0 0 256 256" width="20" height="20" fill="currentColor" aria-hidden="true" focusable="false"><path d="${ICON_PATHS[name]}"/></svg>`;
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char] ?? char);
}

/** Escapes text and turns `backticks` into <code>. */
function inline(text: string): string {
  return escapeHtml(text).replace(/`([^`]+)`/g, '<code>$1</code>');
}

function readJson(path: string): Record<string, unknown> | undefined {
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Record<string, unknown>) : undefined;
}

function versionOf(project: Project): string | undefined {
  if (!project.path) return undefined;
  const pkg = readJson(join(ROOT, project.path, project.versionFrom ?? '', 'package.json'));
  const version = typeof pkg?.version === 'string' ? pkg.version : undefined;
  return version && version !== '0.0.0' ? version : undefined;
}

function iconCount(): string {
  const metadata = readJson(join(ROOT, 'packages/icons/dist/metadata.json'));
  const count = Array.isArray(metadata) ? metadata.length : 1512;
  return count.toLocaleString('en-GB');
}

/** Inlines relative @import rules so the library CSS ships as one file. */
function inlineImports(file: string): string {
  const css = readFileSync(file, 'utf8');
  return css.replace(/@import\s+['"](\.[^'"]+)['"]\s*;/g, (_, path: string) =>
    inlineImports(resolve(dirname(file), path)),
  );
}

// ---------------------------------------------------------------------------------------------------------------------

if (!existsSync(join(UI_DIST, 'styles.css')) || !existsSync(join(UI_DIST, 'themes/site.css'))) {
  console.error('packages/ui/dist is missing. Check out packages/ui and run: pnpm --filter @getnothing/ui build');
  process.exit(1);
}

const ICONS = iconCount();
const projects = GROUPS.flatMap((group) => group.projects);
const count = (status: Status) => projects.filter((project) => project.status === status).length;
const describe = (project: Project) => project.description.replace('{icons}', ICONS);

function projectRow(project: Project): string {
  const version = versionOf(project);
  const packages = project.packages?.map((name) => `<code>${escapeHtml(name)}</code>`).join(' ') ?? '';
  const site = project.site
    ? `<a class="project-link" href="${project.site.href}">${escapeHtml(project.site.label)}</a>`
    : '<span class="project-none">No site yet</span>';
  return `
          <li class="project" id="project-${project.repo}">
            <div class="project-main">
              <h4 class="project-name">${escapeHtml(project.name)}</h4>
              ${packages ? `<p class="project-packages">${packages}</p>` : ''}
              <p class="project-description">${inline(describe(project))}</p>
            </div>
            <div class="project-status">
              <span class="nt-badge" data-variant="soft" data-tone="${STATUS_TONE[project.status]}" data-size="sm"><span class="nt-badge-dot" aria-hidden="true"></span>${STATUS_LABEL[project.status]}</span>
              ${version ? `<span class="project-version">Version ${version}</span>` : ''}
            </div>
            <ul class="project-links" aria-label="${escapeHtml(project.name)} links">
              <li><a class="project-link" href="${ORG}/${project.repo}">${icon('github', 'project-link-icon')}getnothing/${project.repo}</a></li>
              <li>${site}</li>
            </ul>
          </li>`;
}

function codeBlock(code: string, label: string): string {
  return `<div class="code">
                <pre><code>${escapeHtml(code).replaceAll('/', '/<wbr>')}</code></pre>
                <button type="button" class="nt-button code-copy" data-variant="ghost" data-tone="neutral" data-size="sm" data-icon-only aria-label="Copy: ${escapeHtml(label)}" hidden>${icon('copy', 'code-copy-idle')}${icon('check', 'code-copy-done')}</button>
              </div>`;
}

const STEPS: { title: string; code: string; label: string; note: string }[] = [
  {
    title: 'Clone the workspace',
    code: 'git clone https://github.com/getnothing/monorepo.git\ncd monorepo',
    label: 'clone the workspace',
    note: 'The clone is small: projects are submodules, and none of them is checked out yet.',
  },
  {
    title: 'Check out only the projects you work on',
    code: 'git submodule update --init packages/ui apps/storybook',
    label: 'check out projects',
    note: 'The projects you check out are linked to each other; the others resolve from the registry. `pnpm sync` checks out every project.',
  },
  {
    title: 'Install',
    code: 'pnpm install',
    label: 'install',
    note: 'Node 26 and pnpm 12, pinned in `.nvmrc` and `package.json`.',
  },
  {
    title: 'Run it',
    code: 'pnpm dev',
    label: 'run the dev servers',
    note: 'Turborepo builds what each project depends on, then starts every dev task. `pnpm check` runs format, lint, types, tests and build before a pull request.',
  },
];

const AGENT_LINKS: { href: string; label: string; description: string; external?: boolean }[] = [
  {
    href: 'llms.txt',
    label: 'getnothing llms.txt',
    description: 'This page as plain text: every project, its status, its repository and its site.',
  },
  {
    href: 'https://getnothing.github.io/ui/llms.txt',
    label: 'nothing ui llms.txt',
    description: 'The components, themes and tokens of nothing ui, with a link to the machine-readable page of each.',
  },
  {
    href: 'https://getnothing.github.io/ui/llms-full.txt',
    label: 'nothing ui llms-full.txt',
    description: 'Everything in one file: every component’s props, keyboard map, examples, theming and install.',
  },
  {
    href: 'https://getnothing.github.io/ui/r/index.json',
    label: 'Registry index',
    description: 'The registry the CLI reads: components, themes and primitives, with their sources and dependencies.',
  },
];

// Mirrors the real layout of the monorepo. Each line is padded so the comments align.
const TREE = [
  ['monorepo/', ''],
  ['├── packages/', ''],
  ['│   ├── ui/', 'design system'],
  ['│   ├── icons/', `${ICONS} icons`],
  ['│   ├── config/', 'shared tooling'],
  ['│   ├── cli/', 'nothing CLI'],
  ['│   └── mcp/', 'MCP server'],
  ['├── apps/', ''],
  ['│   ├── storybook/', 'living catalogue'],
  ['│   ├── website/', 'ui docs site'],
  ['│   └── boilerplate/', 'starter app'],
  ['└── site/', 'this page'],
]
  .map(([path, comment]) =>
    comment
      ? `${escapeHtml(path.padEnd(21))}<span class="tree-comment"># ${escapeHtml(comment)}</span>`
      : escapeHtml(path),
  )
  .join('\n');

const html = `<!doctype html>
<html lang="en" data-nt-theme="site" data-nt-mode="system">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>getnothing: open-source libraries to go from idea to product</title>
    <meta
      name="description"
      content="getnothing publishes small open-source libraries (a React design system, icons, shared tooling, a CLI, an MCP server, a starter app) so a team can go from an idea to a product in hours."
    />
    <meta name="color-scheme" content="light dark" />
    <meta name="theme-color" media="(prefers-color-scheme: light)" content="#e9ebea" />
    <meta name="theme-color" media="(prefers-color-scheme: dark)" content="#1b1d1f" />
    <link rel="alternate" type="text/plain" href="llms.txt" title="llms.txt" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Recursive:slnt,wght,CASL,CRSV,MONO@-15..0,300..1000,0..1,0..1,0..1&amp;display=swap"
    />
    <link rel="stylesheet" href="assets/nothing-ui.css" />
    <link rel="stylesheet" href="assets/site.css" />
    <script src="assets/site.js" defer></script>
  </head>
  <body>
    <a class="skip-link nt-button" data-variant="solid" href="#main">Skip to content</a>
    <header class="site-header">
      <div class="container site-header-inner">
        <a class="wordmark" href="./" aria-label="getnothing, home">nothing</a>
        <nav class="site-nav" aria-label="Main">
          <ul>
            <li><a href="#projects">Projects</a></li>
            <li><a href="#develop">Develop</a></li>
            <li><a href="#agents">Agents</a></li>
          </ul>
          <a class="nt-button site-nav-github" data-variant="ghost" data-tone="neutral" data-icon-only href="${ORG}" aria-label="getnothing on GitHub">${icon('github')}</a>
        </nav>
      </div>
    </header>

    <main id="main">
      <section class="hero container" aria-labelledby="hero-title">
        <div class="hero-copy">
          <h1 id="hero-title" class="display">Start from nothing.</h1>
          <p class="lead">
            getnothing is a set of open-source libraries for going from an idea to a working product in hours: a
            design system, an icon set, shared tooling, a command line, an MCP server for coding agents and a starter
            app.
          </p>
          <p class="lead-secondary">
            Every project stands on its own, with its own repository, version and releases, and installs without the
            others. All of them are developed together in one monorepo.
          </p>
          <div class="hero-actions">
            <a class="nt-button" data-variant="solid" data-size="lg" href="#projects">Browse the projects</a>
            <a class="nt-button" data-variant="outline" data-tone="neutral" data-size="lg" href="#develop">Set up the workspace</a>
          </div>
        </div>
        <figure class="hero-tree">
          <pre class="tree" aria-hidden="true">${TREE}</pre>
          <figcaption>
            The workspace. Every folder is a git submodule with its own repository, cloned only when you need it.
          </figcaption>
          <ul class="visually-hidden">
            <li>packages: ui, icons, config, cli, mcp</li>
            <li>apps: storybook, website, boilerplate</li>
            <li>site: this page</li>
          </ul>
        </figure>
      </section>

      <section id="projects" class="section container" aria-labelledby="projects-title">
        <div class="section-head">
          <h2 id="projects-title">Projects</h2>
          <p>
            ${projects.length} repositories under <a href="${ORG}">github.com/getnothing</a>: ${count('live')} live,
            ${count('development')} in development, ${count('planned')} planned. Take one, or take them all.
          </p>
        </div>
        <div class="groups">
${GROUPS.map(
  (group) => `        <section class="group" aria-labelledby="group-${group.title.toLowerCase().replace(/\W+/g, '-')}">
          <h3 class="group-title" id="group-${group.title.toLowerCase().replace(/\W+/g, '-')}">${escapeHtml(group.title)}</h3>
          <ul class="projects">${group.projects.map(projectRow).join('')}
          </ul>
        </section>`,
).join('\n')}
        </div>
      </section>

      <section id="develop" class="section container split" aria-labelledby="develop-title">
        <div class="section-head">
          <h2 id="develop-title">Develop</h2>
          <p>
            The monorepo clones every project into one workspace, so a change that spans the design system, the icons
            and the docs is one branch per repository and one <code>pnpm dev</code>.
          </p>
        </div>
        <div class="split-body">
          <ol class="steps">
${STEPS.map(
  (step) => `            <li class="step">
              <h3 class="step-title">${escapeHtml(step.title)}</h3>
              ${codeBlock(step.code, step.label)}
              <p class="step-note">${inline(step.note)}</p>
            </li>`,
).join('\n')}
          </ol>
          <p class="after-steps">
            Each project keeps its own pull requests and releases: commit inside its folder and push to its repository.
            <code>pnpm status</code> lists the branch and pending changes of every project.
          </p>
          <p class="copy-status visually-hidden" role="status" aria-live="polite"></p>
        </div>
      </section>

      <section id="agents" class="section container split" aria-labelledby="agents-title">
        <div class="section-head">
          <h2 id="agents-title">For coding agents</h2>
          <p>
            Agents read the same sources as people, generated from the same metadata. Point yours at these files before
            it writes a component that already exists.
          </p>
        </div>
        <div class="split-body">
          <ul class="resources">
${AGENT_LINKS.map(
  (link) => `            <li class="resource">
              <a class="resource-link" href="${link.href}">${escapeHtml(link.label)}</a>
              <p>${inline(link.description)}</p>
            </li>`,
).join('\n')}
            <li class="resource">
              <span class="resource-link resource-link-pending">MCP server</span>
              <span class="nt-badge" data-variant="soft" data-tone="info" data-size="sm"><span class="nt-badge-dot" aria-hidden="true"></span>In development</span>
              <p>Search components, read their API and sources from your agent. Until it ships, use the files above. <a href="${ORG}/mcp">getnothing/mcp</a></p>
            </li>
          </ul>
        </div>
      </section>
    </main>

    <footer class="site-footer">
      <div class="container site-footer-inner">
        <div>
          <p class="wordmark" aria-hidden="true">nothing</p>
          <p class="footer-note">Open-source libraries, MIT licence. Built in the open, by people and coding agents.</p>
        </div>
        <ul class="footer-links" aria-label="Footer">
          <li><a href="${ORG}">GitHub</a></li>
          <li><a href="${ORG}/monorepo">Monorepo</a></li>
          <li><a href="${ORG}/.github/blob/main/CONTRIBUTING.md">Contributing</a></li>
          <li><a href="llms.txt">llms.txt</a></li>
        </ul>
      </div>
    </footer>
  </body>
</html>
`;

const llms = `# getnothing

> getnothing publishes small, independent open-source libraries so a team can go from an idea to a working product in hours. Every project has its own repository, version and releases and installs on its own; all of them are developed together in one monorepo (github.com/getnothing/monorepo), where each one is a git submodule.

${GROUPS.map(
  (group) =>
    `## ${group.title}\n\n${group.projects
      .map((project) => {
        const version = versionOf(project);
        const status = `${STATUS_LABEL[project.status]}${version ? ` ${version}` : ''}`;
        const site = project.site && project.site.href.startsWith('http') ? ` Site: ${project.site.href}` : '';
        const packages = project.packages ? ` Packages: ${project.packages.map((name) => `\`${name}\``).join(', ')}.` : '';
        return `- [${project.name}](${ORG}/${project.repo}): ${describe(project)} Status: ${status}.${packages}${site}`;
      })
      .join('\n')}`,
).join('\n\n')}

## For agents

- [nothing ui llms.txt](https://getnothing.github.io/ui/llms.txt): components, themes and tokens of nothing ui
- [nothing ui llms-full.txt](https://getnothing.github.io/ui/llms-full.txt): every component's API, examples and accessibility notes in one file
- [Registry index](https://getnothing.github.io/ui/r/index.json): components, themes and primitives as JSON

## Develop

\`\`\`sh
${STEPS.map((step) => step.code).join('\n')}
\`\`\`
`;

rmSync(OUT, { recursive: true, force: true });
mkdirSync(join(OUT, 'assets'), { recursive: true });
writeFileSync(
  join(OUT, 'assets/nothing-ui.css'),
  `/* nothing ui ${versionOf({ path: 'packages/ui' } as Project) ?? ''}: styles.css and the site theme, inlined by site/build.ts. */\n` +
    inlineImports(join(UI_DIST, 'styles.css')) +
    '\n' +
    readFileSync(join(UI_DIST, 'themes/site.css'), 'utf8'),
);
copyFileSync(join(SITE, 'src/site.css'), join(OUT, 'assets/site.css'));
copyFileSync(join(SITE, 'src/site.js'), join(OUT, 'assets/site.js'));
writeFileSync(join(OUT, 'index.html'), html);
writeFileSync(join(OUT, 'llms.txt'), llms);
writeFileSync(join(OUT, '.nojekyll'), '');
console.log(`Built ${OUT}: index.html, llms.txt, assets/`);
