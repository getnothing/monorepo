// The monorepo's Pages site only sends readers to the org landing, which moved to getnothing/website. GitHub Pages
// serves 404.html for every unknown path, so /monorepo/ and /monorepo/<anything> land on one of these two files.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const TARGET = 'https://getnothing.github.io/website/';

for (const file of ['index.html', '404.html']) {
  const html = readFileSync(new URL(`redirect/${file}`, import.meta.url), 'utf8');

  test(`${file} sends every path to the website root, once`, () => {
    assert.match(html, /<meta http-equiv="refresh" content="0; url=https:\/\/getnothing\.github\.io\/website\/">/);
    assert.match(html, /<link rel="canonical" href="https:\/\/getnothing\.github\.io\/website\/">/);
    // The script replaces the location with the fixed root: no path, query or hash is carried over, so no loop.
    assert.match(html, /location\.replace\('https:\/\/getnothing\.github\.io\/website\/'\)/);
    assert.doesNotMatch(html, /location\.(pathname|search|hash)/);
    // Every URL in the page is the target: nothing points back into /monorepo/.
    for (const [, url] of html.matchAll(/(?:href|url)=["']?([^"'>\s]+)/g)) assert.equal(url, TARGET);
  });

  test(`${file} has a visible link for readers without JavaScript`, () => {
    assert.match(html, /<a href="https:\/\/getnothing\.github\.io\/website\/">getnothing\.github\.io\/website<\/a>/);
    assert.match(html, /<html lang="en">/);
    assert.match(html, /<title>[^<]+<\/title>/);
  });
}
