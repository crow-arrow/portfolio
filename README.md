# amal-yuldashev.com

Personal website of Amal Yuldashev, DevOps engineer. Live at
[amal-yuldashev.com](https://amal-yuldashev.com/).

A static, bilingual page (English and German) with a few serverless functions. No
framework: plain HTML, CSS and JavaScript, built with Vite and deployed on Vercel.

## Structure

| Path | What it holds |
|---|---|
| `index.html` | Page structure. Texts are referenced by key, not written here |
| `src/i18n/en.json`, `src/i18n/de.json` | All texts. Keep the keys of both files the same |
| `src/css/`, `src/js/` | Styles and behaviour: language, theme, contact form, screenshot gallery |
| `api/` | Serverless functions: contact form, spam protection, CV download, visit statistics |
| `vite.config.js` | Puts the English texts into the page at build time and serves `api/` in development |

The build fails if a text key used in `index.html` is missing in `en.json`.

## Development

Needs Node.js 22 and pnpm.

```bash
pnpm install
pnpm dev
```

`pnpm build` writes the production build to `dist/`, and `pnpm preview` serves it.

## Configuration

The functions read environment variables. Locally they come from `.env`, which is not in git.

| Variable | Used by |
|---|---|
| `ALTCHA_HMAC_KEY` | Spam protection of the contact form |
| `EMAIL_USER`, `EMAIL_PASS`, `CLIENT_ID`, `CLIENT_SECRET`, `REFRESH_TOKEN`, `REDIRECT_URI` | Contact form, sends mail through Gmail |
| `DATABASE_URL` | Visit statistics (Neon Postgres) |
| `CV_BASE_URL`, `CV_FILENAME_PREFIX` | CV download, optional |

## Deployment

Vercel builds and deploys every push to `main`.
