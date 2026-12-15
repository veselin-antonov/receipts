# ui

React 19, Vite, React Router 7, Tailwind CSS 4 with shadcn/ui primitives,
React Hook Form with Zod, Vitest with Testing Library. Plain JavaScript (JSX),
no TypeScript. Versions live in `package.json`. From `ui/`: `npm test`,
`npm run lint`, `npm run format:check`; CI runs all three.

Visual and interaction rules for screens are not settled yet; follow the
existing components until they are.

## Layout

- `src/pages/`: one component per route, wired in `src/App.jsx`.
- `src/components/<area>/`: feature components (`auth`, `login`, `receipts`,
  `forms`); `src/components/ui/` holds the shadcn/ui primitives.
- `src/lib/`: the API client (`api.js`), data hooks (`useFetchResource`,
  `usePaginatedResource`) and formatting (`format.js`).
- Tests sit beside the file they cover, as `*.test.jsx` / `*.test.js`.
- Import internal modules through the `@/` alias (`@/lib/api`), never a
  relative path that climbs out of the folder.

## Talking to the api

- Every request goes through `apiFetchJson` in `src/lib/api.js`, or a hook
  built on it. It sets the base URL, sends the auth cookie
  (`credentials: 'same-origin'`) and turns a failed response into an
  `ApiError` with `status` and the raw `body`.
- Auth is the HttpOnly `JWT` cookie. Never store a token or send an
  `Authorization` header. `useAuth()` from `AuthContext` is the only source of
  who is signed in.
- On an error, branch on the ProblemDetail `error` code in the body (for
  example `ACCOUNT_NOT_VERIFIED`), not on the HTTP status alone, and show the
  server's `detail` rather than a generic message when there is one.
- A few components still call `fetch` directly; move them to `apiFetchJson`
  when you touch them.

## Data and formatting

- The api sends data, not presentation: amounts are full-precision EUR numbers
  (`priceEur`), dates are ISO `yyyy-MM-dd`.
- All display formatting and date conversion lives in `src/lib/format.js`:
  `formatEur` is the only place amounts are rounded, `formatDate` shows a date,
  and `toIsoDate` builds a request date. `toISOString()` shifts the picked day
  to UTC, so it never builds a request date.
- Unit price is `price / quantity`; a per-piece price compares only within one
  package size (`CONTEXT.md`).

## Forms

Forms use React Hook Form with a Zod schema and the field wrappers in
`src/components/forms/` (`FormInput`, `FormDatePicker`, `FormAutocomplete`,
`FormCombobox`, `FormCheckbox`). Validate in the schema, not in submit handlers.

## Tests

Test behaviour through the rendered component with Testing Library queries by
role or label, and mock at `fetch`, not at the hook or the API module.
