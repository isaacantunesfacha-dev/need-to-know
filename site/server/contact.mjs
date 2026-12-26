/* Contact endpoint. Takes a web Request and returns a web Response, so any host with fetch can run it. */
import {randomUUID} from 'node:crypto';

const LIMITS = {fullName: 90, email: 180, company: 120};
const MAX_BYTES = 4096;
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@<>,;:"()[\]\\]+@[^\s@<>,;:"()[\]\\]+\.[^\s@<>,;:"()[\]\\.]{2,}$/;

/** Allows `max` calls per key in each window. Counts live in this process only. */
export function limiter({max = 5, windowMs = 600_000, maxKeys = 5000, now = Date.now} = {}) {
  const seen = new Map();
  return key => {
    const time = now();
    if (seen.size >= maxKeys) for (const [k, v] of seen) if (v.until <= time) seen.delete(k);
    const entry = seen.get(key);
    if (!entry || entry.until <= time) {
      if (!entry && seen.size >= maxKeys) return false;
      seen.set(key, {count: 1, until: time + windowMs});
      return true;
    }
    return ++entry.count <= max;
  };
}

export function validate(input) {
  const lead = {}, invalid = [];
  for (const [name, max] of Object.entries(LIMITS)) {
    const value = typeof input[name] === 'string' ? input[name].trim() : '';
    if (value.length > max || /\p{Cc}/u.test(value)) invalid.push(name);
    lead[name] = value;
  }
  if (!lead.fullName) invalid.push('fullName');
  if (!EMAIL.test(lead.email)) invalid.push('email');
  return {lead, invalid: [...new Set(invalid)]};
}

async function readBody(request) {
  const reader = request.body?.getReader(), chunks = [];
  let size = 0;
  while (reader) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * @param deliver async lead => void. Must throw when the message was not accepted.
 * @param origin  public origin of the site, such as https://example.com
 */
export function contactHandler({deliver, origin, allow = limiter(), log = console.error}) {
  return async (request, {ip = 'unknown'} = {}) => {
    const type = (request.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const isForm = type === 'application/x-www-form-urlencoded';
    const reply = (status, code, extra = {}, headers = {}) => new Response(
      isForm ? 'Your request was not sent. Go back and check the form, or email Isaac instead.' : JSON.stringify({code, ...extra}),
      {status, headers: {'content-type': isForm ? 'text/plain; charset=utf-8' : 'application/json', 'cache-control': 'no-store', ...headers}});

    if (request.method !== 'POST') return reply(405, 'method', {}, {allow: 'POST'});
    if (request.headers.get('origin') !== origin) return reply(403, 'origin');
    if (!isForm && type !== 'application/json') return reply(415, 'type');
    if (!allow(ip)) return reply(429, 'limit', {}, {'retry-after': '600'});

    let input;
    try {
      const text = await readBody(request);
      if (text === null) return reply(413, 'size');
      input = isForm ? Object.fromEntries(new URLSearchParams(text)) : JSON.parse(text);
    } catch { return reply(400, 'body'); }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return reply(400, 'body');

    // A field people never see. A filled one is refused openly, so nobody loses a message without knowing.
    if (input.leaveEmpty) return reply(422, 'invalid', {fields: []});
    const {lead, invalid} = validate(input);
    if (invalid.length) return reply(422, 'invalid', {fields: invalid});

    const id = UUID.test(input.id) ? input.id : randomUUID();
    try { await deliver({...lead, id}); }
    catch (error) {
      log(`contact ${id} not delivered: ${error.code || error.name}`);
      return reply(502, 'delivery');
    }
    return isForm ? new Response(null, {status: 303, headers: {location: '/index.html#sent', 'cache-control': 'no-store'}}) : reply(200, 'sent');
  };
}

export function message({fullName, email, company}) {
  return {
    subject: `CRM access audit call: ${fullName}`,
    text: [`${fullName} asked for a 30-minute CRM access audit call.`, '', `Name: ${fullName}`, ...(company ? [`Company: ${company}`] : []), `Email: ${email}`, '', 'Reply to this message to answer them.'].join('\n'),
  };
}

/** Sends through the Resend email API. The message id stops a retry from sending twice. */
export function emailDelivery({apiKey, from, to, fetch = globalThis.fetch, timeoutMs = 8000}) {
  for (const [name, value] of Object.entries({RESEND_API_KEY: apiKey, CONTACT_FROM: from, CONTACT_TO: to})) if (!value) throw new Error(`${name} is not set`);
  return async lead => {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {authorization: `Bearer ${apiKey}`, 'content-type': 'application/json', 'idempotency-key': lead.id},
      body: JSON.stringify({from, to: [to], reply_to: lead.email, ...message(lead)}),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) throw Object.assign(new Error('Email service refused the message'), {code: `HTTP_${response.status}`});
  };
}
