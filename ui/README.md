# Receipts UI

[![UI](https://github.com/veselin-antonov/receipts/actions/workflows/ui.yml/badge.svg)](https://github.com/veselin-antonov/receipts/actions/workflows/ui.yml)
[![Release](https://github.com/veselin-antonov/receipts/actions/workflows/release.yml/badge.svg)](https://github.com/veselin-antonov/receipts/actions/workflows/release.yml)

React/Vite frontend for the Home App / ReceiptsApp project.

The UI lets users authenticate, browse purchases, upload receipts, review parsed purchase rows, manually match products, and submit purchases to the backend.

## Documentation model

To avoid duplicate and stale docs:

- Spec, roadmap, decisions, API contracts and cross-cutting flows live in [`../docs`](../docs).
- Backend setup, OCR/Tesseract/Spring AI config live in [`../api`](../api).
- UI setup, scripts, environment variables, and UI-specific behavior live here.

This README intentionally references backend endpoints but does not duplicate backend internals.

## Tech stack

- Vite
- React 19
- React Router 8
- React Compiler (through `@vitejs/plugin-react` and Babel)
- TypeScript, strict (new files; existing JSX is converted later)
- Tailwind CSS 4
- shadcn/Radix-style UI primitives
- Vitest + Testing Library
- ESLint 10 (typescript-eslint, @eslint-react, react-hooks) + Prettier

## Local setup

Install dependencies:

```bash
npm install
```

Run dev server:

```bash
npm run dev
```

Build:

```bash
npm run build
```

Run tests:

```bash
npm test
```

Lint:

```bash
npm run lint
```

## Environment

The API base URL is configured by `VITE_API_URL` and defaults to `/api`.

```bash
export VITE_API_URL='/api'
```

For local development with Vite proxy/backend setup, keep the UI and API aligned so browser calls reach the backend's `/api/*` routes.

## Auth convention

The backend sets an HttpOnly JWT cookie after login. The UI should call backend APIs with same-origin credentials and should not store JWT bearer tokens in localStorage.

Important behavior:

- `POST /api/auth/token` logs in and returns token lifetime seconds.
- `GET /api/auth/status` verifies whether the cookie session is still valid.
- A `403` login response can mean the account exists but is inactive/unverified.
- Inactive users are navigated to `/not-verified`.
- Verification resend uses `POST /api/users/resend-verification`.

## Main UI areas

```text
src/components/auth/       auth provider and route guards
src/components/layout/     the signed-in frame and its Search / Add / Purchases navigation
src/components/login/      login form behavior
src/components/receipts/   receipt scan/review/submit panel
src/components/ui/         shared UI primitives
src/lib/                   API, fetch hooks, and display formatting (format.js)
src/pages/                 route pages
src/lib/routes.ts          every path the app links or redirects to
public/                    logo, home-screen icons and the web app manifest
```

## Receipt scanning UI flow

```text
Add page
→ choose receipt file
→ POST /api/receipts/scan
→ render parsed purchases for review
→ manually match or edit product rows
→ POST /api/receipts/submit
→ clear review state
→ refresh purchases and open the purchases list
```

The backend owns OCR, parsing, normalization, matching, and persistence. The UI owns file upload, review/edit state, manual matching interactions, submit behavior, and user-facing errors.

## Backend endpoints used by the UI

```text
POST /api/auth/token
GET  /api/auth/status
POST /api/users/register
POST /api/users/verify
POST /api/users/resend-verification
GET  /api/products
GET  /api/purchases
POST /api/purchases
POST /api/receipts/scan
POST /api/receipts/submit
```

Keep endpoint contracts in [`docs/API_CONTRACTS.md`](../docs/API_CONTRACTS.md) and update this list only when the UI starts or stops using an endpoint.

## Verification before committing UI changes

```bash
npm test
npm run lint
npm run typecheck
npm run format:check
npm run build
```

