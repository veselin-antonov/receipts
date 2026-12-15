# ui

React 19 and Vite, in plain JavaScript (JSX): no TypeScript. Versions and
scripts live in `package.json`; before a PR run `npm test`, `npm run lint` and
`npm run format:check`.

Visual and interaction rules for screens are not settled yet; follow the
existing components until they are.

## Layout

- `src/pages/`: one component per route, wired in `src/App.jsx`.
- `src/components/<area>/`: feature components; `src/components/ui/` holds the
  shadcn/ui primitives.
- `src/lib/`: the API client, data hooks and formatting.
- Tests sit beside the file they cover.
- Internal imports use the `@/` alias (`@/lib/api`).

## Talking to the api

- Every request goes through `apiFetchJson` in `src/lib/api.js`, or a hook
  built on it, so credentials and the `ApiError` shape stay in one place. Some
  components still call `fetch` directly; move them over when you touch them.
- The browser carries auth as the HttpOnly `JWT` cookie, and `useAuth()` is the
  only source of who is signed in. Tokens never go in storage or an
  `Authorization` header.
- On an error, branch on the ProblemDetail `error` code in the body (for
  example `ACCOUNT_NOT_VERIFIED`), not on the HTTP status alone, and show the
  server's `detail` when there is one.

## Data and formatting

The api sends full-precision EUR numbers (`priceEur`) and ISO `yyyy-MM-dd`
dates. All display formatting and date conversion lives in `src/lib/format.js`:
`formatEur` is the only place amounts are rounded, and `toIsoDate` builds every
request date (`toISOString()` shifts the picked day to UTC).

## Forms

React Hook Form with a Zod schema and the field wrappers in
`src/components/forms/`. Validation lives in the schema.

## Tests

Test behaviour through the rendered component, with Testing Library queries by
role or label, and mock at `fetch`, not at the hook or the API module.
