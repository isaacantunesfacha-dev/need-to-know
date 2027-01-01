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

// Style declarations with their selector. Quoted text goes first, because the frames hold ; and : inside a url.
const declarations = source => [...source.replace(/\/\*[^]*?\*\//g, '').replace(/"[^"]*"/g, '""').matchAll(/([^{};]+)\{([^{}]*)\}/g)]
  .flatMap(([, selector, body]) => body.split(';').filter(d => d.includes(':')).map(d => ({selector: selector.trim(), property: d.slice(0, d.indexOf(':')).trim(), value: d.slice(d.indexOf(':') + 1).trim()})));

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
test('cards are lighter than the page and stand out without a shadow', () => {
  assert.ok(light(token.card) > light(token.paper));
  assert.ok(contrast('card', 'paper') >= 1.04, contrast('card', 'paper').toFixed(3));
  for (const text of ['ink', 'soft', 'action', 'clay', 'petal-ink']) for (const surface of ['paper', 'card', 'shade'])
    assert.ok(contrast(text, surface) >= 4.5, `${text} on ${surface}: ${contrast(text, surface).toFixed(2)}`);
  for (const page of pages) assert.ok(read(page).includes(`<meta name="theme-color" content="${token.paper}">`), page);
});
test('the drawings take every color from the stylesheet', () => {
  const engine = read('gina.js'), names = new Set([...engine.match(/const \{([^}]*)\} = hue;/)[1].matchAll(/(\w+)(?:: \w+)?,/g)].map(m => m[1]));
  for (const f of ['gina.js', 'gina-sets.js']) {
    assert.doesNotMatch(read(f), /#[0-9a-f]{3,8}\b/i, f);
    for (const [, name] of read(f).matchAll(/\bhue\.(\w+)/g)) names.add(name);
  }
  const kebab = name => name.replace(/[A-Z]/g, c => '-' + c.toLowerCase());
  for (const name of names) assert.ok(token[kebab(name)], `--${kebab(name)} is in gina.css`);
  for (const name of Object.keys(token).filter(n => n.startsWith('art-'))) assert.ok([...names].some(n => kebab(n) === name), `--${name} is drawn`);
  assert.equal([engine, read('gina-sets.js')].join().match(/getPropertyValue/g).length, 1, 'one place reads the tokens');
});
test('dark tokens reach their contrast on deep, and the system page shows each one with its ratio', () => {
  const inverse = Object.keys(token).filter(name => name.endsWith('-inv')), lines = ['edge-inv', 'hair-inv', 'moss-inv'];
  const system = read('system.html'), dark = css.match(/\.night,\.window\{([^}]*)\}/)[1];
  assert.ok(inverse.length);
  assert.equal(token['ink-inv'], token.paper, 'text on deep mirrors the page color');
  for (const name of inverse) {
    const ratio = contrast(name, 'deep'), role = name.slice(0, -4);
    assert.ok(ratio >= (lines.includes(name) ? 3 : 4.5), `${name}: ${ratio.toFixed(2)}`);
    assert.ok(dark.includes(`--${role}:var(--${name})`), `${name} is used in dark areas`);
    assert.match(system, new RegExp(`data-token="${name}"><i></i><b>${name}</b>[^<]*, ${ratio.toFixed(1)}:1<`), name);
    assert.ok(css.includes(`.swatches [data-token=${name}]{--v:var(--${name})}`), name);
  }
  for (const marker of ['leaf', 'sprout', 'petal']) assert.ok(contrast(marker, 'deep') >= 3, marker);
});
test('pixel type uses its named sizes', () => {
  for (const [rule] of css.matchAll(/[^{}]*\.says[^{}]*\{[^}]*\}/g)) assert.doesNotMatch(rule, /font(?:-size)?:[^;}]*\dpx/, rule.trim());
});
test('frame colors match their tokens', () => {
  for (const [, name, hex] of css.matchAll(/--f-([\w-]+):url\("[^"]*?fill='%23([0-9a-f]{6})'/g)) {
    const expected = {quiet: 'card', ok: 'ok-tint', clay: 'clay-tint'}[name] || name;
    assert.equal('#' + hex, token[expected], name);
  }
});
test('frames have two weights, and a state never changes the weight of its component', () => {
  const size = name => Number(css.match(new RegExp(`--frame-${name}:(\\d+)`))[1]);
  assert.equal(size('slice'), 3);
  for (const weight of ['heavy', 'light']) assert.equal(size(weight) % size('slice'), 0, weight);
  // Read every declaration, so a width counts whether it sits in the shorthand or in a property of its own.
  const weights = {};
  for (const {selector, property, value} of declarations(css).filter(d => d.property.startsWith('border-image') && d.value !== 'none')) {
    const where = `${selector} { ${property}: ${value} }`;
    if (property === 'border-image-source') { assert.match(value, /^var\(--[\w-]+\)$/, where); continue; }
    if (property === 'border-image-slice') { assert.match(value, /^var\(--frame-slice\)( fill)?$/, where); continue; }
    const width = property === 'border-image-width' ? value : property === 'border-image' && value.match(/^var\(--[\w-]+\) var\(--frame-slice\) fill\s*\/\s*(.+)$/)?.[1];
    const weight = width && width.match(/^var\(--frame-(heavy|light)\)$/)?.[1];
    assert.ok(weight, `${where} needs --frame-heavy or --frame-light`);
    for (const part of selector.split(',')) (weights[part.trim()] ??= new Set()).add(weight);
  }
  assert.deepEqual(Object.fromEntries(Object.entries(weights).map(([part, set]) => [part, [...set].join()])), {
    '.btn': 'heavy', '.note': 'heavy', '.window-app': 'heavy',
    '.btn.outline': 'light', '.switch input': 'light', '.sheet': 'light', '.field input': 'light', textarea: 'light', '.choice': 'light', '.queue button[aria-current]': 'light',
  });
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
  for (const page of pages) {
    assert.match(read(page), /<html[^>]+lang="en(?:-US)?"/, page);
    assert.doesNotMatch(read(page), /\b(?:TODO|FIXME|AGENTS\.md|CLAUDE\.md|pnpm approvals)\b|\d+ of \d+ core tests/i, page);
  }
  assert.doesNotMatch(read('index.html'), /\b(?:core|site) tests[^<]*<\/th>\s*<td>\d+/i);
  assert.match(read('index.html'), /docs\/TESTING\.md/);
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

test('case results pair visible words with distinct shapes', () => {
  const lab = read('lab.js'), styles = read('gina.css');
  for (const word of ['Matched', 'Missed', 'Current', 'Pending']) assert.ok(lab.includes(`'${word}'`));
  assert.match(lab, /'aria-current', 'step'/);
  assert.match(styles, /data-mark=match\] .symbol::after\{content:"✓"/);
  assert.match(styles, /data-mark=miss\] .symbol::after\{content:"✕"/);
  assert.match(styles, /data-mark=miss\]\{background:repeating-linear-gradient/);
  assert.match(styles, /data-mark=now\]\{outline:2px solid var\(--ink\)/);
  assert.ok(contrast('ink', 'paper') >= 4.5);
});

test('cover claims require measured, passing permission checks', async () => {
  const { proofLine } = await import('../../../design/illustrations/cover.mjs');
  const report = { scenarioCount: 42, leakage: { count: 0 } };
  const gates = [{ status: 'pass' }];
  assert.equal(proofLine({ report, gates }), '0 leaks in 42 synthetic permission scenarios');
  for (const input of [{}, { report, gates: [] }, { report, gates: [{ status: 'fail' }] },
    { report: { ...report, scenarioCount: 0 }, gates }, { report: { ...report, leakage: { count: 1 } }, gates }]) {
    assert.throws(() => proofLine(input), /pnpm eval/);
  }
});
