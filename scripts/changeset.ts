// Records a changeset in one project of the monorepo: `pnpm changeset <project> <patch|minor|major> "<summary>"`.
// <project> is a submodule path (packages/ui, apps/storybook) or a package inside one (packages/config/typescript).
// Changesets' own CLI would resolve the monorepo as its root; versions are applied by each repository's Release
// workflow, in a standalone checkout.
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';

const [project, bump, ...words] = process.argv.slice(2);
const summary = words.join(' ').trim();
if (!project || !bump || !['patch', 'minor', 'major'].includes(bump) || !summary) {
  console.error('usage: pnpm changeset <project> <patch|minor|major> "<summary>"');
  process.exit(1);
}
const manifestPath = join(project, 'package.json');
if (!existsSync(manifestPath)) throw new Error(`${manifestPath} not found`);
const manifest: unknown = JSON.parse(readFileSync(manifestPath, 'utf8'));
if (typeof manifest !== 'object' || manifest === null || !('name' in manifest) || typeof manifest.name !== 'string') {
  throw new Error(`${manifestPath} has no name`);
}

// The repository root is the closest directory, from the project up, that holds a .changeset folder.
let repo = project;
while (!existsSync(join(repo, '.changeset')) && repo !== '.' && repo !== dirname(repo)) repo = dirname(repo);
if (!existsSync(join(repo, '.changeset'))) throw new Error(`no .changeset folder above ${project}`);

const file = join(repo, '.changeset', `${randomBytes(4).toString('hex')}.md`);
mkdirSync(dirname(file), { recursive: true });
writeFileSync(file, `---\n'${manifest.name}': ${bump}\n---\n\n${summary}\n`);
console.log(`wrote ${relative('.', file)}`);
