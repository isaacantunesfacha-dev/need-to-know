# Gina site

Six static pages and one contact endpoint. No runtime dependencies and no build step for the pages.

| Path | What it holds |
| --- | --- |
| `pages/` | Intro, landing, desk, Decision Lab, executive brief and design system |
| `pages/desk.html` | Gina's desk: four simulated requests |
| `pages/gina.css` | Design tokens and components. `pages/system.html` shows them in use |
| `pages/gina-sets.js` | One pixel backdrop for each state |
| `pages/gina.js` | Draws Gina and her six states, with a pause control and a still image as fallback |
| `server/` | Contact endpoint, local server and hosting package |

The demos use fictional records and connect to no CRM.

## Run it

```sh
pnpm site
```

Contact requests are saved in `.gina/contact-inbox.jsonl`, which Git ignores.

## Send requests by email

Put these settings in `.gina/contact.env`:

| Setting | What it is |
| --- | --- |
| `CONTACT_TO` | Inbox that receives requests |
| `CONTACT_FROM` | Sender on a domain verified with Resend |
| `RESEND_API_KEY` | Key with sending access only |

```sh
node --env-file=.gina/contact.env site/server/serve.mjs --send
```

The public address appears once, in the `address` link in `pages/index.html`.

## Host it

```sh
node site/server/build.mjs
```

This fills `dist/gina-site` with a Vercel project that holds only the files the pages use. The host needs the three settings above, plus `SITE_ORIGIN` with the public address of the site.

The endpoint allows five requests per visitor in ten minutes. That count is kept in memory, so a host with several instances also needs its own rate limit.

## Test it

```sh
pnpm test:site
```

After changing a drawing in `pages/assets`, run `node site/pages/tools/build-art.mjs`. The pixel typeface comes from `site/pages/tools/build-pixel-font.py`.

## Artwork

Gina's drawings and pixel typeface are not covered by the code license. See [LICENSE-ART.md](../LICENSE-ART.md).
