// Run from the repository root: pnpm test:site
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
const root = new URL('../', import.meta.url);
const read = f => readFileSync(new URL(f, root), 'utf8');
const pages = readdirSync(root).filter(f => f.endsWith('.html'));
const code = ['gina.js', 'landing.js', 'lab.js', 'executive.js', 'system.js', 'desk.js', 'gina-sets.js'];
const css = read('gina.css');
const token = Object.fromEntries([...css.matchAll(/--([\w-]+):(#[0-9a-f]{6})/g)].map(m => [m[1], m[2]]));
const light = hex => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const contrast = (a, b) => { const [x, y] = [light(token[a]), light(token[b])].sort((m, n) => n - m); return (x + .05) / (y + .05); };

test('every local link, image and script exists, including anchors', () => {
  for (const page of pages) for (const [, url] of read(page).matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https:|mailto:)/.test(url)) continue;
    const [file, hash] = url.split('#');
    assert.ok(existsSync(new URL(file || page, root)), `${page}: ${url}`);
    if (hash) assert.match(read(file || page), new RegExp(`id="${hash}"`), `${page}: ${url}`);
  }
});
test('scripts only ask for elements their page has', () => {
  for (const [script, page] of [['landing.js', 'index.html'], ['lab.js', 'lab.html'], ['executive.js', 'executive.html'], ['desk.js', 'desk.html']])
    for (const [, id] of read(script).matchAll(/\b(?:by|set)\('(\w+)'/g)) assert.match(read(page), new RegExp(`id="${id}"`), `${script}: ${id}`);
});
test('text pairs reach 4.5:1 and control edges reach 3:1', () => {
  for (const [a, b] of [['ink', 'paper'], ['soft', 'paper'], ['soft', 'shade'], ['action', 'paper'], ['paper', 'action'], ['paper', 'deep'], ['sprout', 'deep'], ['petal-ink', 'card'], ['clay', 'card'], ['clay', 'clay-tint'], ['ink', 'ok-tint']])
    assert.ok(contrast(a, b) >= 4.5, `${a} on ${b}: ${contrast(a, b).toFixed(2)}`);
  for (const [a, b] of [['edge', 'paper'], ['edge', 'card'], ['clay', 'paper'], ['moss', 'paper']]) assert.ok(contrast(a, b) >= 3, `${a} on ${b}: ${contrast(a, b).toFixed(2)}`);
});
test('frame colors match their tokens', () => {
  for (const [, name, hex] of css.matchAll(/--f-(\w+):url\("[^"]*?fill='%23([0-9a-f]{6})'/g)) {
    const expected = {quiet: 'card', ok: 'ok-tint', clay: 'clay-tint'}[name] || name;
    assert.equal('#' + hex, token[expected], name);
  }
});
test('the six states share one vocabulary', () => {
  const states = ['listening', 'review', 'waiting', 'approved', 'blocked', 'closed'];
  const window = {}; new Function('window', read('gina-art.js'))(window);
  assert.deepEqual(Object.keys(window.GINA_ART.faces).sort(), [...states].sort());
  for (const s of states) { assert.ok(css.includes(`.state[data-state=${s}]`)); assert.match(read('system.html'), new RegExp(`data-gina="${s}"`)); }
});
test('each state has one backdrop, and pages that use it load it first', () => {
  const window = {}; new Function('window', read('gina-art.js') + read('gina-sets.js'))(window);
  assert.deepEqual(Object.keys(window.GINA_SETS).sort(), Object.keys(window.GINA_ART.faces).sort());
  for (const page of pages.filter(p => / data-set[ >]/.test(read(p)))) assert.match(read(page), /src="gina-sets\.js"[^]*src="gina\.js"/, page);
});
test('every page shares the same navigation', () => {
  const nav = page => [...read(page).match(/<nav class="site"[^]*?<\/nav>/)[0].matchAll(/href="([^"]+)"[^>]*>([^<]+)/g)].map(m => m[1] + ' ' + m[2]);
  for (const page of pages) assert.deepEqual(nav(page), nav('index.html'), page);
});
test('pages stay self-contained, with no inline styles or duplicated type', () => {
  for (const page of pages) { assert.doesNotMatch(read(page), /<style|\sstyle="/, page); assert.doesNotMatch(read(page), /(?:src|href)="https:[^"]+\.(?:js|css|woff2?|ttf)/, page); }
  for (const f of code) assert.doesNotMatch(read(f).replace("fetch('/api/contact'", ''), /fetch\(|XMLHttpRequest|https?:/, f);
  assert.equal(code.filter(f => read(f).includes("fetch('/api/contact'")).join(), 'landing.js');
  assert.equal([...read('index.html').matchAll(/href="mailto:/g)].length, 1, 'the public address lives in one link');
});
test('public copy follows the house rules', () => {
  for (const f of [...pages, 'landing.js', 'lab.js', 'executive.js', 'desk.js']) assert.doesNotMatch(read(f), /\u2014/, f);
  for (const page of pages) { assert.equal([...read(page).matchAll(/<h1[\s>]/g)].length, 1, page); assert.match(read(page), /<title>[^<]+Gina|<title>Gina/); }
});
test('the artwork notice names every drawing, and every path in it exists', () => {
  const repo = new URL('../../', root), notice = readFileSync(new URL('LICENSE-ART.md', repo), 'utf8');
  const paths = [...notice.matchAll(/`([^`]+)`/g)].map(m => m[1]);
  const covers = file => paths.some(p => p.includes('*') ? new RegExp('^' + p.replaceAll('.', '\\.').replace('*', '[^/]*') + '$').test(file) : p === file);
  for (const p of paths) if (!p.includes('*')) assert.ok(existsSync(new URL(p, repo)), p);
  for (const file of readdirSync(new URL('assets/', root)).filter(f => !/mozilla/i.test(f))) assert.ok(covers('site/pages/assets/' + file), file);
  assert.ok(covers('site/pages/gina-art.js'));
});
