# BOOKSCIAL deployment preparation

Deployment is intentionally manual. No Vercel or Render deployment, Git push, production database change, or migration is performed by these instructions.

## Vercel frontend

Import the repository `asadbarak117-droid/booksocail` as a Vercel project and use:

- Root Directory: repository root (`.`). The frontend is an npm workspace and depends on the root lockfile.
- Framework preset: Vite.
- Install Command: `npm ci --include=dev`
- Build Command: `npm run build --workspace frontend`
- Output Directory: `frontend/dist`
- Environment variable for Production (and Preview if previews should reach the API): `VITE_API_URL=https://YOUR-RENDER-BACKEND-DOMAIN/api/v1`

The root `vercel.json` configures these build values and rewrites SPA routes, including `/admin`, to the frontend entry point. `VITE_API_URL` is public build configuration, not a secret; Vite embeds it in the generated frontend. Redeploy after changing it.

## Render backend

Create a Node web service from the same repository. `render.yaml` contains the prepared commands and environment variable names. Its auto-deploy setting is disabled.

- Root Directory: repository root (`.`), so npm can access the root workspace lockfile and both packages.
- Build Command: `npm ci --include=dev && npm run prisma:generate --workspace backend && npm run admin:promote-first:typecheck --workspace backend && npm run build --workspace backend`
- Start Command: `npm start --workspace backend`
- Health Check Path: `/api/health`
- Do not configure a Pre-Deploy Command for migrations until production migration approval is given.

Set these variables in the Render service dashboard:

- `DATABASE_URL`: the existing production MySQL connection string, kept private.
- `JWT_SECRET`: a newly generated random value of at least 32 characters; Render's generated value is suitable.
- `CLIENT_URL`: the exact deployed frontend origin, including scheme and hostname but no path (for example, `https://www.example.com`). Do not use `*` with credentialed CORS.
- `NODE_ENV=production`
- `NODE_VERSION=24.22.1`
- `SESSION_COOKIE_SAME_SITE=none`
- `ACCESS_TOKEN_TTL_SECONDS=900`
- `SESSION_IDLE_DAYS=30`
- `SESSION_MAX_DAYS=90`

Render supplies `PORT`; the backend binds to `0.0.0.0` and honors that variable. Production cookies are HttpOnly and Secure. Do not place `DATABASE_URL` or `JWT_SECRET` in Vercel or the frontend environment.

## Cross-origin sessions

The frontend sends credentialed requests and the backend allows one exact `CLIENT_URL`. For Vercel and Render default hostnames, configure production cookies as `SameSite=None; Secure`; browsers may still block third-party cookies. A custom frontend/API pair under the same site (for example `www.example.com` and `api.example.com`) is the safer long-term setup. Keep CORS restricted to the exact frontend origin.

## Production database migrations

The Render blueprint deliberately does not run migrations. After reviewing a production backup and confirming the target database, a separately approved operator can run `npm run prisma:migrate:deploy --workspace backend` against the Render production environment. Do not run `prisma migrate dev` against production.

## First administrator

There is no public admin registration route. After the owner confirms the email address of their existing account, run `npm run admin:promote-first --workspace backend` from an interactive terminal connected to the intended production database. The command prompts for the email and requires typing `PROMOTE <email>` exactly. It only works while no ADMIN account exists, rejects disabled or missing users, updates the existing account in a transaction, and revokes its existing sessions. The account must sign in again. This command has not been run.

## Routes and feature scope

- Public: `/login`, `/register`; Vercel serves SPA routes from the frontend build.
- Authenticated reader: `/home`, `/favorite`, `/dashboard`.
- Administrator: `/admin`.
- API health: `/api/health`; versioned API prefix: `/api/v1`.

Before a public launch, review the remaining frontend prototype features noted in the handoff report; deployment configuration does not add missing product APIs or persistent file storage.
