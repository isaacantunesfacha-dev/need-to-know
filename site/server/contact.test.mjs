import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, readFile, stat} from 'node:fs/promises';
import {request as httpRequest} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {contactHandler, emailDelivery, limiter} from './contact.mjs';
import {fileDelivery, start} from './serve.mjs';

const origin = 'https://gina.test', good = {fullName: 'Test Person', email: 'test@example.com', company: 'Example'};
const id = '11111111-2222-4333-8444-555555555555';
const post = (body, headers = {}) => new Request(origin + '/api/contact', {method: 'POST', headers: {origin, 'content-type': 'application/json', ...headers}, body: typeof body === 'string' ? body : JSON.stringify(body)});
const setup = (options = {}) => { const sent = [], logs = []; return {sent, logs, handle: contactHandler({origin, deliver: async lead => { sent.push(lead); }, log: line => logs.push(line), ...options})}; };

test('delivers a trimmed request with its id', async () => {
  const {handle, sent} = setup();
  assert.equal((await handle(post({...good, fullName: '  Test Person ', id}))).status, 200);
  assert.deepEqual(sent, [{...good, id}]);
});
test('names the fields that need fixing and delivers nothing', async () => {
  const {handle, sent} = setup({allow: () => true});
  for (const [change, field] of [[{fullName: ' '}, 'fullName'], [{email: 'nope'}, 'email'], [{email: 'a@b.com,c@d.com'}, 'email'], [{fullName: 'A\r\nBcc: x@y.com'}, 'fullName'], [{company: 'x'.repeat(121)}, 'company'], [{email: {}}, 'email']]) {
    const response = await handle(post({...good, ...change}));
    assert.equal(response.status, 422); assert.deepEqual((await response.json()).fields, [field]);
  }
  assert.equal((await handle(post({...good, leaveEmpty: 'x'}))).status, 422);
  assert.equal(sent.length, 0);
});
test('refuses other sites, methods, types, sizes and broken bodies', async () => {
  const {handle, sent} = setup({allow: () => true});
  const codes = [];
  for (const r of [post(good, {origin: 'https://evil.test'}), new Request(origin), post('x', {'content-type': 'text/plain'}), post({...good, pad: 'x'.repeat(5000)}), post('{'), post('null')]) codes.push((await handle(r)).status);
  assert.deepEqual(codes, [403, 405, 415, 413, 400, 400]); assert.equal(sent.length, 0);
});
test('limits each visitor and opens again later', () => {
  let time = 0; const allow = limiter({max: 2, windowMs: 100, now: () => time});
  assert.deepEqual([allow('a'), allow('a'), allow('a'), allow('b')], [true, true, false, true]);
  time = 101; assert.equal(allow('a'), true);
});
test('reports a failed delivery and keeps personal details out of the log', async () => {
  const {handle, logs} = setup({deliver: async () => { throw new Error('test@example.com refused'); }});
  assert.equal((await handle(post(good))).status, 502);
  assert.equal(logs.length, 1); assert.doesNotMatch(logs[0], /example\.com|Test Person/);
});
test('a form sent without JavaScript lands on the confirmation', async () => {
  const {handle, sent} = setup();
  const response = await handle(post(new URLSearchParams(good).toString(), {'content-type': 'application/x-www-form-urlencoded'}));
  assert.equal(response.status, 303); assert.equal(response.headers.get('location'), '/index.html#sent'); assert.equal(sent.length, 1);
});
test('email goes to the chosen inbox, replies to the visitor, and fails loudly', async () => {
  const calls = [], config = {apiKey: 'test-key', from: 'Gina <site@gina.test>', to: 'inbox@gina.test'};
  await emailDelivery({...config, fetch: async (url, options) => { calls.push({url, ...options}); return new Response('{}'); }})({...good, id});
  const body = JSON.parse(calls[0].body);
  assert.deepEqual([body.to, body.reply_to, calls[0].headers['idempotency-key']], [['inbox@gina.test'], good.email, id]);
  await assert.rejects(emailDelivery({...config, fetch: async () => new Response('', {status: 403})})({...good, id}), {code: 'HTTP_403'});
  assert.throws(() => emailDelivery({...config, to: ''}), /CONTACT_TO/);
});
test('the local server saves one private copy and hides everything but the site', async t => {
  const path = join(await mkdtemp(join(tmpdir(), 'gina-contact-')), 'inbox.jsonl');
  const {server, origin: local} = await start({port: 0, deliver: fileDelivery(path)});
  t.after(() => { server.close(); server.closeAllConnections(); });
  const send = () => fetch(local + '/api/contact', {method: 'POST', headers: {origin: local, 'content-type': 'application/json'}, body: JSON.stringify({...good, id})});
  assert.deepEqual([(await send()).status, (await send()).status], [200, 200]);
  const lines = (await readFile(path, 'utf8')).trim().split('\n');
  assert.equal(lines.length, 1); assert.equal(JSON.parse(lines[0]).email, good.email); assert.equal((await stat(path)).mode & 0o777, 0o600);
  const raw = target => new Promise((done, fail) => httpRequest(local, {path: target}, r => { r.resume(); done(r.statusCode); }).on('error', fail).end());
  assert.equal(await raw('/index.html'), 200);
  for (const target of ['/../../package.json', '/%2e%2e/%2e%2e/package.json', '/%2e%2e/gina-site-server/serve.mjs', '/tests/site.test.mjs', '/tools/build-art.mjs', '/%', '/.env']) assert.equal(await raw(target), 404, target);
});
