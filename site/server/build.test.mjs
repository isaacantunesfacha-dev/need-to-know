import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {build} from './build.mjs';

test('the package holds the site, the endpoint and nothing private', async t => {
  const out = await build(join(await mkdtemp(join(tmpdir(), 'gina-build-')), 'site'));
  const files = (await readdir(out, {recursive: true, withFileTypes: true})).filter(f => f.isFile()).map(f => join(f.parentPath, f.name).slice(out.length + 1));
  assert.deepEqual(files.filter(f => f.endsWith('.html')).sort(), [
    'public/desk.html', 'public/executive.html', 'public/index.html',
    'public/intro.html', 'public/lab.html', 'public/system.html',
  ]);
  for (const name of ['public/index.html', 'public/assets/gina.svg', 'api/contact.js', 'lib/contact.mjs', 'vercel.json']) assert.ok(files.includes(name), name);
  assert.deepEqual(files.filter(f => /\.env|\.jsonl|test|tools|serve/.test(f)), []);
  for (const f of files.filter(f => /\.(html|css|js|mjs|json)$/.test(f))) assert.doesNotMatch(await readFile(join(out, f), 'utf8'), /re_[A-Za-z0-9_]{16,}/, f);

  Object.assign(process.env, {VERCEL_ENV: 'production', SITE_ORIGIN: 'https://gina.test', RESEND_API_KEY: 'test', CONTACT_FROM: 'a@gina.test', CONTACT_TO: 'b@gina.test'});
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => { calls.push(JSON.parse(options.body)); return new Response('{}'); });
  const {default: api} = await import(pathToFileURL(join(out, 'api/contact.js')));
  const post = origin => api.fetch(new Request('https://gina.test/api/contact', {method: 'POST', headers: {origin, 'content-type': 'application/json'}, body: JSON.stringify({fullName: 'Test Person', email: 'test@example.com'})}));
  assert.equal((await post('https://evil.test')).status, 403);
  assert.equal((await post('https://gina.test')).status, 200);
  assert.deepEqual(calls.map(c => c.to), [['b@gina.test']]);
});
