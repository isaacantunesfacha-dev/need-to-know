/* Collects the site and the contact endpoint into dist/gina-site, ready to upload. Only files the pages use are copied. */
import {cp, mkdir, readFile, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const here = path => fileURLToPath(new URL(path, import.meta.url));

export async function build(out = here('../../dist/gina-site')) {
  const site = here('../pages/');
  const files = [
    'intro.html', 'index.html', 'desk.html', 'lab.html', 'executive.html', 'system.html',
    'gina.css', 'gina-art.js', 'gina-sets.js', 'gina.js', 'landing.js', 'desk.js',
    'lab.js', 'executive.js', 'system.js',
  ];
  const text = (await Promise.all(files.map(name => readFile(join(site, name), 'utf8')))).join('\n');
  const assets = new Set(text.match(/assets\/[\w.-]+\.\w+/g));
  assets.add('assets/mozillatext-LICENSE.txt');
  await rm(out, {recursive: true, force: true});
  await mkdir(join(out, 'public/assets'), {recursive: true});
  await cp(here('vercel'), out, {recursive: true});
  await cp(here('contact.mjs'), join(out, 'lib/contact.mjs'));
  for (const file of [...files, ...assets]) await cp(join(site, file), join(out, 'public', file));
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) console.log(await build());
