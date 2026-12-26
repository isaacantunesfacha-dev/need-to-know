/* Serves the site and the contact endpoint on this computer. Messages go to a local file unless --send is given. */
import {createServer} from 'node:http';
import {appendFile, mkdir, readFile} from 'node:fs/promises';
import {dirname, extname, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {contactHandler, emailDelivery} from './contact.mjs';

const SITE = fileURLToPath(new URL('../pages/', import.meta.url));
const INBOX = fileURLToPath(new URL('../../.gina/contact-inbox.jsonl', import.meta.url));
const TYPES = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.mp4': 'video/mp4', '.webm': 'video/webm'};
const PRIVATE = /^(tests|tools)$/;

export function fileDelivery(path) {
  const saved = new Set();
  return async lead => {
    if (saved.has(lead.id)) return;
    await mkdir(dirname(path), {recursive: true});
    await appendFile(path, JSON.stringify({at: new Date().toISOString(), ...lead}) + '\n', {mode: 0o600});
    saved.add(lead.id);
  };
}

async function sendFile(request, response, pathname) {
  let path;
  try { path = resolve(SITE, '.' + decodeURIComponent(pathname === '/' ? '/intro.html' : pathname)); } catch { path = ''; }
  const inside = path.startsWith(SITE), parts = inside ? path.slice(SITE.length).split(sep) : [];
  const type = TYPES[extname(path)];
  try {
    if (!inside || !type || PRIVATE.test(parts[0]) || !['GET', 'HEAD'].includes(request.method)) throw 0;
    const data = await readFile(path);
    response.writeHead(200, {'content-type': type, 'content-length': data.length, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff'});
    response.end(request.method === 'HEAD' ? undefined : data);
  } catch { response.writeHead(404, {'content-type': 'text/plain'}).end('Not found'); }
}

export function start({port = 4173, deliver, log} = {}) {
  let handle;
  const server = createServer(async (request, response) => {
    const url = new URL(request.url, 'http://localhost');
    if (url.pathname !== '/api/contact') return sendFile(request, response, url.pathname);
    const hasBody = !['GET', 'HEAD'].includes(request.method);
    const result = await handle(new Request(new URL(url.pathname, origin()), {method: request.method, headers: request.headers, ...(hasBody && {body: request, duplex: 'half'})}), {ip: request.socket.remoteAddress});
    response.writeHead(result.status, Object.fromEntries(result.headers));
    response.end(Buffer.from(await result.arrayBuffer()));
  });
  const origin = () => `http://127.0.0.1:${server.address().port}`;
  return new Promise((done, fail) => server.once('error', fail).listen(port, '127.0.0.1', () => {
    handle = contactHandler({deliver, origin: origin(), log});
    done({server, origin: origin()});
  }));
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const send = process.argv.includes('--send'), env = process.env;
  let deliver;
  try { deliver = send ? emailDelivery({apiKey: env.RESEND_API_KEY, from: env.CONTACT_FROM, to: env.CONTACT_TO}) : fileDelivery(INBOX); }
  catch (error) { console.error(`${error.message}. See site/README.md for the settings.`); process.exit(1); }
  const {origin} = await start({port: Number(env.PORT) || 4173, deliver});
  console.log(`${origin}/index.html#audit\n${send ? 'Messages are sent by email.' : `Messages are saved in ${INBOX}`}`);
}
