# BOOKSCIAL Project Structure and Integration Audit

**Audit scope:** source/configuration files present in this checkout, as inspected on 2026-12-05. Excluded from the tree: `.git`, `node_modules`, build output (`dist`), coverage, generated Prisma Client, environment files, logs, and TypeScript build-info files. No application, database, deployment, or authentication changes were made for this audit.

## 1. Complete project tree

```text
booksocail/
├── .gitignore
├── DEPLOYMENT.md
├── docs/
│   └── PROJECT_STRUCTURE.md (this document)
├── package.json
├── package-lock.json
├── README.md
├── render.yaml
├── vercel.json
├── .vscode/settings.json
├── backend/
│   ├── eslint.config.js
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.scripts.json
│   ├── prisma/
│   │   ├── schema.prisma
│   │   └── migrations/
│   │       ├── migration_lock.toml
│   │       ├── 20261204130238_init/migration.sql
│   │       ├── 20261204140156_add_auth_sessions/migration.sql
│   │       ├── 20261205072956_add_user_roles_and_rights_moderation/migration.sql
│   │       └── 20261205120000_persistent_refresh_sessions/migration.sql
│   ├── scripts/
│   │   └── promote-first-admin.ts
│   └── src/
│       ├── app.ts
│       ├── server.ts
│       ├── config/env.ts
│       ├── lib/prisma.ts
│       ├── controllers/
│       │   ├── admin-controller.ts
│       │   ├── auth-controller.ts
│       │   ├── book-controller.ts
│       │   ├── chat-controller.ts
│       │   ├── favorite-controller.ts
│       │   ├── rating-controller.ts
│       │   └── user-controller.ts
│       ├── middleware/
│       │   ├── authenticate.ts
│       │   ├── error-handler.ts
│       │   ├── rate-limit.ts
│       │   ├── require-role.ts
│       │   └── validate.ts
│       ├── routes/
│       │   ├── admin.ts
│       │   ├── auth.ts
│       │   ├── books.ts
│       │   ├── chat.ts
│       │   ├── favorites.ts
│       │   ├── health.ts
│       │   ├── ratings.ts
│       │   └── users.ts
│       ├── services/
│       │   ├── auth-service.ts
│       │   ├── book-service.ts
│       │   ├── chat-service.ts
│       │   ├── favorite-service.ts
│       │   ├── moderation-service.ts
│       │   ├── rating-service.ts
│       │   └── user-service.ts
│       ├── types/express.d.ts
│       ├── utils/
│       │   ├── app-error.ts
│       │   ├── response.ts
│       │   └── session-cookie.ts
│       └── validators/
│           ├── admin.ts
│           ├── auth.ts
│           ├── books.ts
│           └── social.ts
└── frontend/
    ├── eslint.config.js
    ├── index.html
    ├── package.json
    ├── tsconfig.app.json
    ├── tsconfig.json
    ├── tsconfig.node.json
    ├── vite.config.ts
    ├── public/
    │   ├── bookscial.svg
    │   └── offline.html
    └── src/
        ├── main.tsx
        ├── vite-env.d.ts
        ├── app/App.tsx
        ├── auth/
        │   ├── AuthContext.tsx
        │   ├── RouteGuards.tsx
        │   ├── auth-context.ts
        │   └── useAuth.ts
        ├── components/
        │   ├── AddBookDialog.tsx
        │   ├── AppShell.tsx
        │   ├── BookCard.tsx
        │   ├── BookCover.tsx
        │   ├── BookDetailsDialog.tsx
        │   └── PostCard.tsx
        ├── features/library/model.ts
        ├── lib/offline-db.ts
        ├── pages/
        │   ├── AdminDashboardPage.tsx
        │   ├── DashboardPage.tsx
        │   ├── FavoritePage.tsx
        │   ├── HomePage.tsx
        │   └── LoginPage.tsx
        ├── services/api.ts
        └── styles/index.css
```

No test source files or test directories were found in the filtered project tree. `frontend/public/offline.html` is a hand-authored static offline page; Vite PWA plugin generates the service worker and manifest into build output.

## 2. Frontend architecture

The frontend is an npm workspace using React, TypeScript, Vite, Tailwind CSS, React Router, Axios, and Lucide icons. Its package scripts are `dev`, `build` (`tsc -b && vite build`), `typecheck` (`tsc -b --pretty`), and `lint` (`eslint .`). The `VITE_API_URL` variable is read by the API client; its default is the local API URL. Never place server credentials in Vite variables.

### Frontend source file responsibilities

| File | Purpose, important imports and related API |
|---|---|
| `src/main.tsx` | React entry point; mounts the app and auth provider; imports `App`, `AuthProvider`, and global CSS. No direct endpoint. |
| `src/app/App.tsx` | Router and shared reader state; fetches published books and current-user favorites, wires rating/favorite actions, renders dialogs/pages. Calls `GET /books`, `GET /favorites`, `GET /ratings/:bookId/mine`, `POST /favorites/:bookId`, and `DELETE /favorites/:bookId`, `POST /ratings/:bookId`. |
| `src/auth/AuthContext.tsx` | Central profile/session state, session restoration, login/register/logout/profile update. Calls `POST /auth/login`, `POST /auth/register`, `POST /auth/refresh`, `GET /users/me`, `POST /auth/logout`, `PATCH /users/me`. |
| `src/auth/auth-context.ts` | Context and request/profile types used by auth provider and hook. No direct API. |
| `src/auth/useAuth.ts` | Typed access to auth context. No direct API. |
| `src/auth/RouteGuards.tsx` | Waits for session restoration, protects reader routes, allows only ADMIN role to `/admin`, and redirects signed-in users away from login/register. No direct API. |
| `src/services/api.ts` | Typed Axios client; normalizes `/api/v1` base, sends credentialed requests, holds short-lived access token in memory, refreshes on 401 and dispatches auth-expired event. Routes are called by consumers rather than declared here. |
| `src/pages/LoginPage.tsx` | Login and registration UI, input validation, pending/error state; calls auth context methods, which map to `/auth/login` and `/auth/register`. Forgot-password control is UI-only; no password-recovery endpoint exists. |
| `src/pages/HomePage.tsx` | Reader home, categories/search, book cards, community post composer/cards. Book data passed by `App`; community notes are local state seeded from `starterPosts`, not an API. |
| `src/pages/FavoritePage.tsx` | Favorite books and saved community notes. Book favorites come from `/favorites`; saved/liked notes are in-memory only. |
| `src/pages/DashboardPage.tsx` | Reader profile display/edit and contributed book section. Profile updates call `PATCH /users/me` through props. Book listing and add callback are supplied by `App`; currently local-only, not saved through `POST /books`. |
| `src/pages/AdminDashboardPage.tsx` | Admin overview, user list/status, moderation list/rights, settings display and sidebar/logout. Calls `GET /admin/stats`, `GET /admin/users`, `GET /admin/books`, `PATCH /admin/users/:userId/status`, and `PATCH /admin/books/:bookId/rights`. “Settings” is informational UI; no settings API. |
| `src/components/AppShell.tsx` | Reader navigation, search, responsive shell and logout callback. Logout is handled by auth provider via `POST /auth/logout`. |
| `src/components/BookCard.tsx` | Book summary/card actions; receives callbacks from `App`, no direct API. |
| `src/components/BookCover.tsx` | Renders a supplied image or styled book-cover fallback. No API. |
| `src/components/BookDetailsDialog.tsx` | Book detail/rating/chat modal. Calls `GET /ratings/:bookId`, `GET /chat/books/:bookId/room`, `GET /chat/rooms/:roomId/messages`, `POST /chat/rooms/:roomId/messages`, and `DELETE /chat/messages/:messageId`; rating writes are delegated to `App`. |
| `src/components/AddBookDialog.tsx` | Book entry form and local cover preview. It creates a browser object URL and calls local `onAdd`; does not upload the file or call `POST /books`. |
| `src/components/PostCard.tsx` | Community post presentation/actions; callbacks affect local state only. |
| `src/features/library/model.ts` | Frontend `Book`/community types, category constants, cover tones and hard-coded `starterPosts`. No API. |
| `src/lib/offline-db.ts` | IndexedDB helper using `idb`; no imports from application consumers were found, so offline data persistence is not integrated. |
| `src/styles/index.css` | App-wide styling, Tailwind import and responsive design rules for public and admin UI. No API. |
| `src/vite-env.d.ts` | Vite client/environment TypeScript declarations. |
| `frontend/vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `package.json`, `index.html`, `public/bookscial.svg`, `public/offline.html` | Frontend build/PWA configuration, TypeScript/lint configuration, workspace scripts/dependencies, HTML shell, brand icon, and offline fallback. `vite.config.ts` imports React, Tailwind Vite plugin, and `vite-plugin-pwa`; these files do not call API endpoints. |

Root `package.json` defines the frontend/backend npm workspaces and shared build/typecheck/lint scripts. Root `package-lock.json` locks workspace dependencies. `.gitignore` excludes generated, local and secret material. `.vscode/settings.json` is editor workspace configuration. `README.md` is the project overview; `DEPLOYMENT.md`, `vercel.json`, and `render.yaml` document/configure deployment.

### Current routes and visible feature behavior

- Public: `/login`, `/register`.
- Authenticated reader: `/home`, `/favorite`, `/dashboard`.
- Admin: `/admin` (role checked client-side by `AdminRoute`; server authorization is separately enforced).
- Unknown paths redirect to `/home` for a signed-in user or `/login` otherwise.
- There is no public user profile route or book-detail URL; book details are a modal.
- Home route is currently behind `ProtectedRoute`, so book browsing is not public even though the listing API itself is public.
- Books load from `GET /books`; favorites, profile, ratings, chat and admin pages use live APIs. Community stream, post saves/likes, and post creation are local state.
- The profile's “Books shared” calculation only recognizes books whose mapped owner string is `You`; the app's API book conversion maps owner name, and the dashboard currently does not fetch `/books/mine`. Treat this display as unreliable until the frontend derives ownership by user ID and loads the user's books.
- Rating and favorite interactions update local state optimistically and revert on request failure; the add-book dialog does not persist a created book and does not upload its chosen cover.

## 3. Backend architecture

The backend workspace uses Express 5, TypeScript, Prisma 6.19, MySQL, Zod, bcrypt, and JWT. Scripts: `dev` (`tsx watch src/server.ts`), `build`, `typecheck`, `lint`, `start` (`node dist/server.js`), `prisma:generate`, `prisma:migrate`, `prisma:migrate:deploy`, and the explicit interactive `admin:promote-first` utility.

- `src/server.ts`: process entry; starts on configured `PORT` and `0.0.0.0`, closes Prisma on shutdown.
- `src/app.ts`: Express app; Helmet, exact-origin credentialed CORS, JSON body limit of 1 MB, health and versioned routes, JSON 404 and central error middleware.
- `src/config/env.ts`: validates env values with Zod (database URL scheme, JWT minimum length, URL, session duration bounds); reports invalid variable names without values.
- `src/lib/prisma.ts`: shared Prisma client.
- `src/routes/*`: HTTP mapping and route-level middleware; route table follows.
- `src/controllers/*`: parse request/params, call service layer, format status and response.
- `src/services/*`: Prisma-backed business logic for auth/session, user, books, favorites, ratings, chat, moderation.
- `src/middleware/authenticate.ts`: verifies bearer JWT plus live, unexpired, unrevoked DB session and enabled user; attaches identity/role.
- `src/middleware/require-role.ts`: enforces allowed role (admin routes use ADMIN).
- `src/middleware/validate.ts` and `src/validators/*`: Zod input schemas. Route query/parameter schemas are also parsed in controllers.
- `src/middleware/rate-limit.ts`: in-memory per-IP limiter; login/register limit is 10 per 15 minutes, refresh has 60 per 15 minutes.
- `src/middleware/error-handler.ts`: consistent safe errors for app, validation parsing, common Prisma conflicts and internal failures.
- `src/utils/response.ts`: standard `{success,message,data}` envelope; `app-error.ts` typed HTTP errors; `session-cookie.ts` controls HttpOnly refresh cookie.
- `src/types/express.d.ts`: adds authenticated principal type to Express request.
- `scripts/promote-first-admin.ts`: interactive, one-time promotion of an existing account if no ADMIN exists; not a public endpoint and not run as part of this audit.

### Backend API endpoint inventory

All endpoints are under `/api/v1`, except health at `/api/health`. “ADMIN” means authenticated and `role=ADMIN`; all other authenticated routes accept a signed-in enabled user. Successful responses use `{ success: true, message, data }`; errors use `{ success: false, message }`.

| Method | URL | Authentication | Purpose |
|---|---|---|---|
| GET | `/api/health` | No | Health check including a `SELECT 1` database check; returns 503 without details on DB failure. |
| POST | `/api/v1/auth/register` | No; rate-limited | Create USER account, issue short-lived access token and refresh cookie. |
| POST | `/api/v1/auth/login` | No; rate-limited | Authenticate credentials, issue access token and refresh cookie. |
| POST | `/api/v1/auth/refresh` | Refresh cookie | Rotate/refresh session and access token; clears invalid refresh cookie. |
| POST | `/api/v1/auth/logout` | Yes | Revoke current DB session and clear cookie. |
| PATCH | `/api/v1/auth/password` | Yes | Change password and revoke user sessions. |
| GET | `/api/v1/users/me` | Yes | Current user profile. |
| PATCH | `/api/v1/users/me` | Yes | Update allowed profile fields (name/bio); public validator does not permit role change. |
| GET | `/api/v1/books` | No | Published/authorized book search, category/filter and pagination. |
| GET | `/api/v1/books/mine` | Yes | Current user's books, paginated. |
| GET | `/api/v1/books/user/:userId` | No | Published books for a user. |
| GET | `/api/v1/books/:bookId` | No | One published book. |
| POST | `/api/v1/books` | Yes | Submit a book for rights review. |
| PATCH | `/api/v1/books/:bookId` | Yes; owner | Update own book. |
| DELETE | `/api/v1/books/:bookId` | Yes; owner | Delete own book. |
| GET | `/api/v1/favorites` | Yes | Current user's paginated favorites. |
| POST | `/api/v1/favorites/:bookId` | Yes | Add favorite; unique constraint prevents duplicates. |
| DELETE | `/api/v1/favorites/:bookId` | Yes | Remove own favorite. |
| GET | `/api/v1/ratings/:bookId` | No | Average and count for a book. |
| GET | `/api/v1/ratings/:bookId/mine` | Yes | Current user's rating for a book. |
| POST | `/api/v1/ratings/:bookId` | Yes | Create or upsert rating (1–3). |
| PUT | `/api/v1/ratings/:bookId` | Yes | Update/upsert rating (1–3). |
| DELETE | `/api/v1/ratings/:bookId` | Yes | Remove current user's rating. |
| GET | `/api/v1/chat/books/:bookId/room` | Yes | Get or create a book's chat room. |
| GET | `/api/v1/chat/rooms/:roomId/messages` | Yes | Paginated messages. |
| POST | `/api/v1/chat/rooms/:roomId/messages` | Yes | Send message. |
| DELETE | `/api/v1/chat/messages/:messageId` | Yes; author | Delete own message. |
| GET | `/api/v1/admin/stats` | ADMIN | Total users, total books, pending moderation counts. |
| GET | `/api/v1/admin/users` | ADMIN | Search/paginate users with safe fields. |
| GET | `/api/v1/admin/books` | ADMIN | Search/paginate rights moderation queue. |
| PATCH | `/api/v1/admin/books/:bookId/rights` | ADMIN | Change book rights status. |
| PATCH | `/api/v1/admin/users/:userId/status` | ADMIN | Disable/enable account; disabling revokes sessions. |

Admin authorization is installed once on the admin router via `authenticate` and `requireRole('ADMIN')`, so all listed admin routes are guarded. No endpoint grants ADMIN or exposes password hashes/session refresh secrets.

## 4. Database architecture

The schema datasource is MySQL and takes `DATABASE_URL` from the process environment. No database query or migration was run during this documentation task. Prisma schema models and declared fields:

| Model / MySQL table | Fields and constraints |
|---|---|
| `User` | `id` (cuid, varchar 30, PK), `name` (varchar 100), `email` (varchar 191, unique), `role` (`UserRole`, default USER), `isDisabled` (boolean), `passwordHash` (varchar 255), `bio` (nullable varchar 500), `createdAt`, `updatedAt`. Relations: publishedBooks, favorites, chatMessages, ratings, authSessions. Index: createdAt. |
| `AuthSession` | `id` (varchar 36, PK), `userId` (varchar 30), `refreshTokenHash` (nullable char 64, unique), `expiresAt`, `absoluteExpiresAt` (nullable), `lastUsedAt`, `revokedAt` (nullable), `createdAt`. `userId` references User with cascade delete. Indexes `(userId, revokedAt, expiresAt)` and `(expiresAt, absoluteExpiresAt)`. |
| `Book` | `id` (cuid, varchar 30, PK), `title` (varchar 255), `author` (varchar 160), nullable `publisher` (varchar 160), nullable `publishedYear`, `category` (varchar 80), `language` (default English, varchar 80), `description` (text), nullable `coverUrl` (varchar 2048), `rightsStatus` (`BookRightsStatus`, default PENDING_REVIEW), `ownerId` (varchar 30), `createdAt`, `updatedAt`. Owner references User (`BookOwner`, cascade); relations: favorites, optional chatRoom, ratings. Indexes title, author, category, `(ownerId, createdAt)`, rightsStatus. |
| `Favorite` | `id` (cuid, varchar 30, PK), `userId`, `bookId` (varchar 30), `createdAt`. User and Book foreign keys cascade on delete. Unique `(userId, bookId)`; indexes `(userId, createdAt)` and bookId. |
| `BookChatRoom` | `id` (cuid, varchar 30, PK), `bookId` (varchar 30, unique), `createdAt`, `updatedAt`. Book foreign key cascades; one room per book; relation to messages. |
| `ChatMessage` | `id` (cuid, varchar 30, PK), `roomId`, `userId` (varchar 30), `content` (text), `createdAt`. Room and User foreign keys cascade. Indexes `(roomId, createdAt)` and `(userId, createdAt)`. |
| `BookRating` | `id` (cuid, varchar 30, PK), `userId`, `bookId` (varchar 30), `value` (tinyint), `createdAt`, `updatedAt`. User and Book foreign keys cascade. Unique `(userId, bookId)`; index `(bookId, value)`. Application validator restricts value to 1–3. |

Enums: `UserRole` = `USER`, `ADMIN`; `BookRightsStatus` = `PENDING_REVIEW`, `AUTHORIZED`, `PUBLIC_DOMAIN`, `LICENSED`, `REMOVED`. Foreign key and unique details above reflect Prisma schema relations/constraints. MySQL indexes and FK constraints are produced by migrations; this task did not independently query a live database.

**Relationship summary:** User owns books, favorites, ratings, messages and sessions. Books may have one room, and have favorites and ratings. Chat messages belong to both a room and a user. Deleting a related user/book/room cascades according to declared relations. A rating and favorite is unique per user/book; a room is unique per book.

**Migration history found in source:** `20261204130238_init`, `20261204140156_add_auth_sessions`, `20261205072956_add_user_roles_and_rights_moderation`, `20261205120000_persistent_refresh_sessions`. `migration_lock.toml` records the provider. Migration files exist in the checkout; their applied state in the live MySQL database was not checked in this audit.

## 5. Authentication flow

1. Registration/login page (`LoginPage.tsx`) validates basic fields and calls `AuthContext.register/login`.
2. `api.ts` sends requests to configured `VITE_API_URL` with `withCredentials: true`. The auth controller calls `auth-service`; bcrypt verifies/hashes passwords, JWT signs a short-lived access token, and an `AuthSession` stores server-side session state and a refresh-token hash.
3. The refresh credential is placed only in an HttpOnly cookie by `session-cookie.ts` (Secure in production, configured SameSite, auth-path scoped); the access token is returned in response data and held in frontend memory only.
4. Auth provider then calls `GET /users/me`; startup first calls `POST /auth/refresh` to restore the cookie-backed session, then fetches the profile. Route guards wait for this restoration before deciding access.
5. On a 401 for an ordinary API request, Axios attempts one refresh and retries once. Expired refresh/session errors clear the in-memory token and notify auth context.
6. Logout calls `POST /auth/logout`, revokes the current session in MySQL, clears the cookie and in-memory token/profile. Password change and admin disable revoke sessions.

Relevant files: frontend `services/api.ts`, `auth/AuthContext.tsx`, `auth/auth-context.ts`, `auth/useAuth.ts`, `auth/RouteGuards.tsx`, `pages/LoginPage.tsx`; backend `routes/auth.ts`, `controllers/auth-controller.ts`, `services/auth-service.ts`, `middleware/authenticate.ts`, `utils/session-cookie.ts`, `config/env.ts`, Prisma `AuthSession`.

## 6. Admin dashboard architecture

`/admin` waits for auth restoration and redirects unauthenticated users to `/login`; authenticated USERs are redirected to `/home`. The server independently enforces ADMIN on all `/api/v1/admin/*` paths. Admin statistics count User and Book rows and PENDING_REVIEW books. User management searches/lists users and disables/enables accounts; disabling revokes sessions. Moderation lists books and changes rights status. Dashboard sections include Overview, Users, Books, Moderation, Settings and Logout. “Books” and “Moderation” use the same moderation books API with different status query filters. Settings currently displays account/settings information and does not configure server settings.

Relevant files: frontend `pages/AdminDashboardPage.tsx`, `auth/RouteGuards.tsx`; backend `routes/admin.ts`, `controllers/admin-controller.ts`, `services/moderation-service.ts`, `validators/admin.ts`, `middleware/authenticate.ts`, `middleware/require-role.ts`; models User, AuthSession, Book. The only first-admin mechanism found is the interactive backend script `backend/scripts/promote-first-admin.ts`. No public admin registration or role-change API exists. The script was not executed; no account was promoted.

## 7. API connection map

| Frontend feature | API client / endpoint | Backend route → controller → service | Prisma model/table |
|---|---|---|---|
| Login/register/session restore | `AuthContext` + `api.ts`; `/auth/register`, `/auth/login`, `/auth/refresh`, `/users/me` | auth/users routes → auth/user controllers → auth/user services | User, AuthSession |
| Profile edit | Dashboard → AuthContext; `PATCH /users/me` | users route → user controller → user service | User |
| Public book catalog | App → `GET /books` | books route → book controller → book service | Book, User, BookRating |
| Book details | App modal uses `GET /ratings/:bookId` | ratings route → rating controller → rating service | BookRating |
| Favorites | App/FavoritePage → `GET /favorites`, `POST/DELETE /favorites/:bookId` | favorites route → favorite controller → favorite service | Favorite, Book |
| Rating | App/modal → `GET /ratings/:bookId/mine`, `POST /ratings/:bookId` | ratings route → rating controller → rating service | BookRating |
| Book chat | BookDetailsDialog → `/chat/books/:bookId/room`, `/chat/rooms/:roomId/messages`, `/chat/messages/:messageId` | chat route → chat controller → chat service | BookChatRoom, ChatMessage, User |
| Admin overview | AdminDashboardPage → `GET /admin/stats` | admin route → admin controller → moderation service | User, Book |
| Admin user list/status | AdminDashboardPage → `GET /admin/users`, `PATCH /admin/users/:id/status` | admin route → admin controller → moderation service | User, AuthSession |
| Book rights moderation | AdminDashboardPage → `GET /admin/books`, `PATCH /admin/books/:id/rights` | admin route → admin controller → moderation service | Book, User |
| Community feed/actions | Home/Favorites/PostCard; local callbacks only | No route/controller/service | None |
| Add book/cover | Dashboard/AddBookDialog; local callback and object URL only | `POST /books` exists but is not called; no cover upload endpoint | No persisted change from UI |

## 8. Deployment architecture

### Vercel frontend

Root project configuration is repository root (`.`) because this is an npm workspace. `vercel.json` sets Vite, install `npm ci --include=dev`, build `npm run build --workspace frontend`, output `frontend/dist`, and a catch-all SPA rewrite to `/index.html`. Configure `VITE_API_URL` in Vercel Production (and Preview if needed), using the deployed backend origin plus `/api/v1`. Vite embeds this public URL at build time; rebuild after changes.

PWA is configured in `frontend/vite.config.ts` using `vite-plugin-pwa`: prompt registration, standalone manifest, root scope/start URL, SVG icon, offline navigation fallback. Production installation requires HTTPS (localhost is the development exception). Verify generated manifest/service worker and installed behavior after actual deployment. Only one SVG icon is declared; no conventional multiple-size PNG icons were found.

### Render backend

`render.yaml` describes a Node web service with root `.`; build command `npm ci --include=dev && npm run prisma:generate --workspace backend && npm run admin:promote-first:typecheck --workspace backend && npm run build --workspace backend`; start command `npm start --workspace backend`; health path `/api/health`; `autoDeploy: false`. No pre-deploy migration is configured.

Configure these variable **names** in Render: `DATABASE_URL`, `JWT_SECRET`, `CLIENT_URL`, `NODE_ENV`, `NODE_VERSION`, `ACCESS_TOKEN_TTL_SECONDS`, `SESSION_IDLE_DAYS`, `SESSION_MAX_DAYS`, `SESSION_COOKIE_SAME_SITE`. Configure `VITE_API_URL` only in Vercel. `PORT` is supplied by Render. Do not put database/JWT credentials in frontend configuration.

Backend CORS allows the exact `CLIENT_URL` with credentials. Cross-origin cookie auth requires frontend requests with credentials and cookie `SameSite=None; Secure` for cross-site hostnames. Browser third-party-cookie policy can still block cookies when the Vercel and Render domains are on different sites; custom frontend/API subdomains under the same registrable domain are the preferred production arrangement. Keep frontend origin exact; never use wildcard CORS with credentials. Deploy is not performed by this report. Production migration is not run; production migration requires separate explicit approval and target/backup confirmation.

## 9. Project health, gaps and risks

### Confirmed integration gaps

- Home is authenticated-only despite public book-list API; no public book-details route or user profile page is present.
- Community posts are seeded from `starterPosts`; adding, saving, and liking posts is local state only. No posts/community backend model or endpoints were found.
- Adding a book is local-only; selected cover uses `URL.createObjectURL`, is not uploaded, and the book is not persisted. `POST /books` exists and needs to be wired with an explicit cover storage strategy and rights declaration/consent suitable for copyrighted material.
- Dashboard does not use `GET /books/mine`; its “Books shared” list relies on owner display name matching `You`, which is not the stable user identity.
- Login “Forgot password?” control has no recovery workflow/API.
- `offline-db.ts` exists but has no application imports; PWA config precaches build assets and provides an offline page, but no offline book/favorite synchronization is implemented.
- Admin Settings has no corresponding settings API; it is informational UI.

### Security / operations observations

- Role enforcement exists on both frontend and backend. Backend uses an exact configured CORS origin, credentials, Helmet, Zod body validation, 1 MB JSON limit, HttpOnly refresh cookie, JWT plus database session checks, and does not expose secrets in error envelopes.
- The custom rate limiter stores counters in process memory; limits reset on restart and are not shared across multiple Render instances. Consider a shared store if scaling or distributed abuse resistance is required.
- Production cookies with `SameSite=None` are Secure, but third-party cookie blocking can prevent cross-site persistent sessions with default Vercel/Render hostnames. Validate with target browsers and use same-site custom domains.
- `trust proxy` is fixed to one proxy hop; validate against the actual production proxy topology.
- Admin first-account creation remains a manual operational step via the interactive script after owner email confirmation; do not expose or automate promotion.
- Deployment configuration files exist, but no production deployment/domain values were verified here. Live DB migration status and live service availability were not queried. `autoDeploy` is disabled and no deployment was triggered.

### Tests, duplicates, unused files

- No test files, test directories, or test scripts were found in the project tree. This audit did not run the test/build/typecheck commands because it was documentation-only.
- No duplicate source files were confirmed from the inspected tree. `offline-db.ts` appears unused by application imports; `frontend/src/features/library/model.ts` is both a type/model module and a source of mock posts, so it is not wholly unused.
- No broken imports were established by static tree inspection alone. Prior verification statements in conversation are not treated as a fresh test result in this audit.

### Recommended implementation order

1. Configure and deploy staging Vercel/Render domains and environment variables; verify cross-origin refresh-cookie behavior without exposing secrets.
2. Wire `/books/mine`, book create/update/delete, and define authorized durable cover storage before publishing uploads.
3. Decide whether community posts are a product requirement; if so design/persist them before replacing mock state.
4. Add route-level public book details/profile if public discovery is intended; add password recovery if the visible control remains.
5. Add backend/frontend automated tests for auth/session revocation, role authorization, rights moderation, CRUD ownership, favorites, ratings and chat.
6. After production database backup/approval, review migration status and use `prisma migrate deploy` only if needed; separately confirm the owner's existing account email before using the one-time admin promotion script.

## Audit boundary

This document is the only file created for the audit. No existing files, `.env` contents, database records, migrations, accounts, authentication settings, or deployment services were modified. No secrets or token values are included.
