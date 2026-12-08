# Demo integration: frontend changes

Companion file: `Matrixtrack-2.0-Backend/docs/DEMO_LOGIN_BACKEND.md`.
Do the backend first. Steps 1–4 below can start before it is live; step 5 needs it.

## Why

Today the demo lives in another repo (`C:\HMS 2\demo page\matrix-track-demo`). A pre-push hook there runs
`export:amplify`, which builds the demo into `public/demo`, copies its server code into `demo-server/`, generates
`app/api/demo/*`, and pushes a commit here (e.g. `4244e7c`: 39 renamed build files). Nobody else can follow that.

After this change:

- The demo's **source** lives in `demo/` in this repo and is built as part of `npm run build`.
- `public/demo` is build output only (not committed).
- `app/api/demo/*` are plain Next route handlers that ask the backend who is logged in.
- `demo-server/`, `USERS`, `SESSION_SECRET` and the export hook are gone.

## API contract (identical in both files)

| Endpoint | Request | Success | Failure |
|---|---|---|---|
| `POST /auth/demo-login` | JSON `{ email, password }` | `200 { token, email, role }` | `401 { error: "Invalid email or password" }`, `429` from the throttle |
| `GET /auth/demo-session` | `Authorization: Bearer <token>` | `200 { email, role }` | `401` |

- `role` is one of `admin`, `commissioner`, `ulb`, `viewer` (lowercase; the frontend's role list uses these exact strings).
- `token` is a JWT valid for **8 hours**. The frontend keeps it in an httpOnly cookie with the same lifetime.
- A demo token must never work on any real data route.

The browser-facing routes keep their current shape, so the demo app's `src/lib/auth.ts` and `src/data/index.ts` don't change:

| Route | Returns |
|---|---|
| `POST /api/demo/login` `{ id, password }` | `200 { id, role }`, `401`, `429` |
| `GET /api/demo/me` | `200 { id, role }` or `401` |
| `GET /api/demo/data?city=&file=` | the JSON file, trimmed for the role; `401` / `400` / `403` |
| `POST /api/demo/logout` | `200 { ok: true }`, cookie cleared |

## Checklist

Work on a branch off `demo-login-portal`.

### 1. Move the demo source into `demo/`

Use commit **`8560b9f`**, the version currently deployed. The demo repo's latest commit (`0689718`) reverted the login work, so don't use it.

```sh
mkdir demo
git -C "C:/HMS 2/demo page/matrix-track-demo" archive 8560b9f | tar -x -C demo
```

`git archive` copies tracked files only, so `node_modules`, `.env.local`, `brag-output`, `.claude` and similar stay behind.

- [ ] Delete from `demo/`: `api/` (after step 2), `scripts/amplify/`, `scripts/export-amplify.ts`, `scripts/user-add.ts`,
      `scripts/user-secret.ts`, `scripts/auth-selfcheck.ts`, `vercel.json`, `.env.example`.
- [ ] `demo/package.json`: remove the `user:add`, `user:secret`, `test:auth` and `export:amplify` scripts. Keep `dev`, `build`, `typecheck`, `data`.
- [ ] `demo/` keeps **its own** `package.json` / `package-lock.json`. Don't merge dependencies: `lucide-react` 1.x vs 0.546,
      TypeScript 7 vs 5, and router/recharts/i18n that this app doesn't use.

### 2. One shared access file

`api/_lib/access.ts` (roles, `ROLE_FILES`, `trimForRole`, `canOpen`, `isDemoId`, `safeNext`) is used by the demo UI,
the Next routes and `app/login/LoginClient.tsx`.

- [ ] Move it to `demo/src/lib/access.ts`.
- [ ] Move the `ROLES`, `Role` and `isRole` lines from `api/_lib/users.ts` into it; drop `findUser` and the rest of `users.ts`.
- [ ] Update the imports in the demo (all currently `../../api/_lib/...`):
      `src/components/layout/AppHeader.tsx`, `src/components/ui/StatLink.tsx`, `src/config.ts`,
      `src/features/auth/RequireLogin.tsx`, `src/features/inspection/UlbDecision.tsx`, `src/features/tour/Tour.tsx`,
      `src/features/welcome/ViewChoices.tsx`, `src/lib/auth.ts` (`Role`), `src/pages/CommissionerPage.tsx`,
      `src/pages/LoginPage.tsx`, `src/pages/WardPage.tsx`.
- [ ] `app/login/LoginClient.tsx`: `import { isDemoId } from '../../demo/src/lib/access';`
- [ ] Delete `demo/api/`.

### 3. Demo build and dev config (`demo/vite.config.ts`)

- [ ] Remove the `devApi()` plugin and the `process.loadEnvFile('.env.local')` line.
- [ ] Keep `base: '/demo/'`, the two inputs (`index.html`, `landing.html`) and the `fs.deny` list.
- [ ] `build: { outDir: '../public/demo', emptyOutDir: true, rollupOptions: { ... } }`
- [ ] `server: { port: 5173, proxy: { '/api/demo': 'http://localhost:3000' }, fs: { ... } }`
      so the Vite dev server uses the real Next routes.

### 4. Wire the build into this repo

- [ ] Root `package.json`:
      `"build:demo": "npm --prefix demo ci && npm --prefix demo run build"`,
      `"build": "npm run build:demo && next build"`.
- [ ] `.gitignore`: add `/public/demo/`, then `git rm -r --cached public/demo`.
- [ ] `tsconfig.json`: add `"demo"` to `exclude` (the root type check would otherwise check the demo with the wrong TS settings).
- [ ] `next.config.mjs`:
  - `outputFileTracingIncludes: { '/api/demo/data': ['./demo/api-data/**'] }`
  - add `DEMO_BACKEND_URL: backendOrigin` to `env`. Amplify console variables are not visible to route handlers at
    run time (that's why `write-env.sh` existed), so the backend URL is inlined at build time instead. It's a public URL, not a secret.
  - the rewrites (`/` → `/demo/landing.html`, `/demo/:path*` → `/demo/index.html`) stay as they are.
- [ ] `amplify.yml`: delete the `sh demo-server/write-env.sh` line. Nothing else changes in Amplify.

### 5. Rewrite `app/api/demo/*` (needs the backend live)

- [ ] `app/api/demo/_lib/session.ts` (folders starting with `_` are not routes):
  - `COOKIE = 'mt_session'`, `MAX_AGE = 8 * 60 * 60`
  - `cookie(request, value, maxAge)`: `mt_session=<value>; Max-Age=<n>; Path=/api/demo; HttpOnly; SameSite=Lax`, plus `; Secure`
    except on plain-http localhost (same rule as the old `sessionCookie`).
  - `demoSession(request)`: read the cookie → `GET ${process.env.DEMO_BACKEND_URL}/auth/demo-session` with the Bearer token
    → `{ id: email, role }` or `null` on any non-200 or network error.
- [ ] `login/route.ts` (`POST`):
  - body `{ id, password }`; same length checks as the old `login.ts`; `!isDemoId(id)` → 401.
  - `POST /auth/demo-login` with `{ email: id, password }`, forwarding the caller's `x-forwarded-for`.
  - backend 401 → `401 { error: 'Wrong user ID or password' }`; 429 → 429; anything else → 503.
  - 200 → set the cookie to `token`, return `{ id: email, role }`.
- [ ] `me/route.ts` (`GET`): `demoSession` → `200 { id, role }` or 401.
- [ ] `data/route.ts` (`GET`): `demoSession` (401 if null), then the old `demo-server/data.ts` logic unchanged:
      `isCityId` / `isDataFile` allow-lists, `ROLE_FILES[role]` → 403, read `demo/api-data/<city>/<file>.json`, `trimForRole`,
      `Cache-Control: private, no-store`.
- [ ] `logout/route.ts` (`POST`): clear the cookie (`Max-Age=0`), `200 { ok: true }`.
- [ ] All four keep `export const dynamic = 'force-dynamic'`.
- [ ] Delete `demo-server/` entirely (`adapt.ts`, `_lib/http.ts`, `_lib/rateLimit.ts`, `_lib/session.ts`, `_lib/users.ts`,
      `write-env.sh`, and the old handlers). Rate limiting now happens in the backend.

### 6. Verify locally

Run the backend locally with at least one demo user per role, and set `MATRIXTRACK_BACKEND_URL` to it.

- [ ] `npm run build` succeeds and produces `public/demo/index.html` and `landing.html`.
- [ ] `npm run lint` and `npm test` pass.
- [ ] `npm run dev`, then:
  - `/` signed out shows the landing page
  - `/login` with a demo email → `/demo/` works; with a real email → the real dashboard (unchanged)
  - each role sees the right pages; viewer sees only the sample ward
  - wrong password → "Wrong user ID or password"; 16 wrong tries on one account → locked message
  - logout → back to the site; `/api/demo/data` now returns 401
- [ ] Demo UI work: `npm run dev` at the root (port 3000) **and** `npm --prefix demo run dev` (port 5173).

### 7. Deploy and clean up (in this order)

1. [ ] Backend live and demo users created (backend file, step 8).
2. [ ] Deploy this branch. Check that the Amplify build log shows the demo build (Node 22; the demo uses TypeScript 7).
3. [ ] Log in to the deployed demo once per role.
4. [ ] Remove `USERS` and `SESSION_SECRET` from Amplify and from `.env.local`.
5. [ ] Retire the old pipeline in `matrix-track-demo`: `git config --unset core.hooksPath`, delete `.githooks/pre-push`,
       point its README to `Matrixtrack-2.0-Frontend/demo`, and archive the GitHub repo.

## Known limits

- When the backend is down, the demo login is down too.
- Each demo data request makes one backend call (`demo-session`). No cache for now.
- Moving the files with `git archive` drops the demo's git history. The old repo stays archived for reference.
