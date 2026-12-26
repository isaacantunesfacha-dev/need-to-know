/* Runs the contact endpoint on Vercel. Vercel sets x-real-ip itself, so visitors can't fake it. */
import {contactHandler, emailDelivery} from '../lib/contact.mjs';

const env = process.env;
const handle = contactHandler({
  origin: env.VERCEL_ENV === 'production' ? env.SITE_ORIGIN : `https://${env.VERCEL_URL}`,
  deliver: emailDelivery({apiKey: env.RESEND_API_KEY, from: env.CONTACT_FROM, to: env.CONTACT_TO}),
});

export default {fetch: request => handle(request, {ip: request.headers.get('x-real-ip') || 'unknown'})};
