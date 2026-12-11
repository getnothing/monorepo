// Checks the version rule of AGENTS.md ("Versions and dependencies") on every project present in the workspace:
// between getnothing packages, `>=X.Y.Z <1` before 1.0 and `^X.Y.Z` from 1.0, never `workspace:`, `*` only in
// private apps, each range satisfied by the version in the workspace, and `engines.node` at the current Node LTS.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

/** The current Node LTS major: move it, and every `engines.node`, when the LTS moves. */
const NODE_LTS = 26;
const ROOT = join(import.meta.dirname, '..');
const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'] as const;

interface Manifest {
  name: string;
  version?: string;
  private?: boolean;
  engines?: { node?: string };
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
}

/** The workspace's package.json files: the root and those of the submodules that are checked out. */
function manifests(): { path: string; manifest: Manifest }[] {
  const paths = ['package.json'];
  for (const dir of ['packages', 'packages/config', 'apps', 'tools']) {
    if (!existsSync(join(ROOT, dir))) continue;
    for (const entry of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
      const path = join(dir, entry.name, 'package.json');
      if (entry.isDirectory() && existsSync(join(ROOT, path))) paths.push(path);
    }
  }
  return paths.map((path) => ({ path, manifest: JSON.parse(readFileSync(join(ROOT, path), 'utf8')) as Manifest }));
}

type Version = [number, number, number];

function parse(version: string): Version {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) throw new Error(`not a plain X.Y.Z version: ${version}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function compare(a: Version, b: Version): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/**
 * Why `range` breaks the rule, or null when it follows it. `workspaceVersion` is the dependency's version when the
 * dependency is checked out in this workspace.
 */
export function rangeProblem(range: string, dependentIsPrivate: boolean, workspaceVersion?: string): string | null {
  if (range.startsWith('workspace:')) return 'workspace: cannot resolve when the repository is cloned alone';
  if (range === '*') return dependentIsPrivate ? null : '* is only for private apps';
  let floor: Version;
  let ceiling: number;
  const zero = /^>=(\d+\.\d+\.\d+) <(\d+)$/.exec(range);
  const caret = /^\^(\d+\.\d+\.\d+)$/.exec(range);
  if (zero) {
    floor = parse(zero[1]);
    ceiling = Number(zero[2]);
    if (floor[0] !== 0 || ceiling !== 1) return `>=X.Y.Z <1 is for 0.x versions: from 1.0 write ^${zero[1]}`;
  } else if (caret) {
    floor = parse(caret[1]);
    if (floor[0] === 0) return `^${caret[1]} refuses the next 0.x minor: write >=${caret[1]} <1`;
    ceiling = floor[0] + 1;
  } else {
    return 'write >=X.Y.Z <1 before 1.0, ^X.Y.Z from 1.0';
  }
  if (workspaceVersion !== undefined) {
    const version = parse(workspaceVersion);
    if (compare(version, floor) < 0 || version[0] >= ceiling) {
      return `the workspace has ${workspaceVersion}, outside ${range}`;
    }
  }
  return null;
}

/** Why an `engines.node` range breaks the rule, or null when it asks for the current LTS or later. */
export function engineProblem(range: string): string | null {
  const match = /^>=(\d+)(?:\.\d+){0,2}$/.exec(range);
  if (!match) return `write >=${NODE_LTS}`;
  return Number(match[1]) === NODE_LTS ? null : `the current Node LTS is ${NODE_LTS}: write >=${NODE_LTS}`;
}

test('rangeProblem follows the rule', () => {
  assert.equal(rangeProblem('>=0.2.0 <1', false, '0.2.4'), null);
  assert.equal(rangeProblem('>=0.2.0 <1', false, '0.9.0'), null);
  assert.equal(rangeProblem('^1.2.0', false, '1.9.0'), null);
  assert.equal(rangeProblem('*', true), null);
  assert.match(rangeProblem('*', false) ?? '', /private/);
  assert.match(rangeProblem('workspace:^', false) ?? '', /cloned alone/);
  assert.match(rangeProblem('^0.1.4', false) ?? '', /next 0\.x minor/);
  assert.match(rangeProblem('>=1.0.0 <2', false) ?? '', /from 1\.0/);
  assert.match(rangeProblem('>=0.2.0 <1', false, '0.1.9') ?? '', /outside/);
  assert.match(rangeProblem('>=0.2.0 <1', false, '1.0.0') ?? '', /outside/);
  assert.match(rangeProblem('^1.2.0', false, '2.0.0') ?? '', /outside/);
  assert.match(rangeProblem('~0.1.0', false) ?? '', /write/);
});

test('engineProblem follows the rule', () => {
  assert.equal(engineProblem(`>=${NODE_LTS}`), null);
  assert.equal(engineProblem(`>=${NODE_LTS}.13.0`), null);
  assert.match(engineProblem('>=22') ?? '', /current Node LTS/);
  assert.match(engineProblem('^26.0.0') ?? '', /write/);
});

const all = manifests();
const versions = new Map(all.map(({ manifest }) => [manifest.name, manifest.version]));

for (const { path, manifest } of all) {
  test(`${path}: getnothing dependencies use the version rule`, () => {
    const problems: string[] = [];
    for (const field of DEPENDENCY_FIELDS) {
      for (const [name, range] of Object.entries(manifest[field] ?? {})) {
        if (!name.startsWith('@getnothing/')) continue;
        const problem = rangeProblem(range, manifest.private === true, versions.get(name));
        if (problem) problems.push(`${field}.${name} "${range}": ${problem}`);
      }
    }
    assert.deepEqual(problems, []);
  });

  if (manifest.engines?.node !== undefined) {
    test(`${path}: engines.node asks for the current Node LTS`, () => {
      assert.equal(engineProblem(manifest.engines?.node ?? ''), null);
    });
  }
}
