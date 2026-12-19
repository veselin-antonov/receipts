# ui

React 19 and Vite 8, with React Router 8 and Tailwind 4. Versions and scripts
live in `package.json`; before a PR run `npm test`, `npm run lint`,
`npm run typecheck` and `npm run format:check`.

Visual and interaction rules for screens are not settled yet; follow the
existing components until they are.

## Language

- All code is TypeScript (`.ts`, `.tsx`), checked strictly by `tsc`
  (TypeScript 7); `tsconfig.app.json` does not allow JavaScript files.
- `typescript` in `package.json` is an alias for TypeScript 6, which only
  typescript-eslint uses: TypeScript 7 has no API for tools yet. Do not
  replace it with plain `typescript@7`.
- Do not add `any` or `@ts-ignore` to get past an error; narrow the type or
  fix the code.

## React

- The [React Compiler](https://react.dev/learn/react-compiler) memoizes
  components and hooks at build time. Do not add `useMemo`, `useCallback` or
  `memo` for performance; the react-hooks lint rules report code the compiler
  cannot optimise, so fix what they report rather than disable them.
- Follow [You Might Not Need an Effect](https://react.dev/learn/you-might-not-need-an-effect):
  derive values during render instead of syncing state in an effect.
- React 19 style: `ref` is a prop (no `forwardRef`), `use(Context)` rather
  than `useContext`, and `<Context value>` rather than `<Context.Provider>`.
- Declare components at module level, never inside another component or
  inline in props.
- Lint is ESLint 10 with typescript-eslint, `@eslint-react`, react-hooks and
  the Vitest and TanStack Query plugins. Formatting is Prettier's alone. CI
  fails only on lint errors; warnings are allowed but must not grow.

## Layout

- `src/pages/`: one component per route, wired in `src/App.tsx`. Paths come
  from `src/lib/routes.ts`, never a string literal. Signed-in pages render
  inside `AppLayout` (`src/components/layout/`), which adds the navigation:
  a page is a `<main>` that does not set its own full-screen height.
- Phone first: every page works at 360px wide with no horizontal scroll
  (`e2e/tests/phone.spec.js` and the end of `smoke.spec.js` measure it). Use
  Tailwind's `md` breakpoint for wider screens; when markup, not only
  styles, differs, `useMediaQuery(PHONE_QUERY)` from
  `src/lib/useMediaQuery.ts` picks it.
- `src/components/<area>/`: feature components; `src/components/ui/` holds the
  shadcn/ui primitives.
- `src/lib/`: the API client (`api.ts`), the query hooks (`queries.ts`), the
  wire types (`types.ts`) and formatting.
- `src/i18n/`: the translation catalog and its setup.
- `src/test/`: the MSW server and render helpers for tests.
- Tests sit beside the file they cover.
- Internal imports use the `@/` alias (`@/lib/api`).

## Talking to the api

- Server data goes through [TanStack Query](https://tanstack.com/query/latest):
  a `useQuery` hook per resource and a `useMutation` per change, in
  `src/lib/queries.ts` with their query keys. A request used by one component
  only may be a `useMutation` there. Never copy server data into component
  state, and never fetch in an effect: a request that a page sends when it
  opens (verifying a mail link) is a `useQuery`, so it is sent once.
- Every request goes through `apiFetch` or `apiFetchJson` in `src/lib/api.ts`,
  so credentials and the `ApiError` shape stay in one place. Never call
  `fetch` directly.
- A mutation that changes server data invalidates the queries it affects in
  its `onSuccess` (saving a purchase refetches purchases, products and stores).
- The browser carries auth as the HttpOnly `JWT` cookie, and `useAuth()` is the
  only source of who is signed in. Its status is the `['auth', 'status']`
  query: a login sets it, and a 401 from any other query or mutation clears it
  and every cached response (`clearSession` in `src/lib/query-client.ts`),
  which sends the user to the login page. The session token never goes in
  storage or a header; only the login request itself sends the e-mail and
  password, as Basic auth.
- On an error, branch on the ProblemDetail `error` code in the body
  (`ApiError.code`, for example `ACCOUNT_NOT_VERIFIED`), not on the HTTP status
  alone. Endpoints that send no code (login's 401 and 429, register, verify)
  branch on the status.
- Never render `ApiError.message`: it is the server's `detail`, English and
  meant for debugging, and `apiFetch` already logs it with `logger.debug`
  (`src/lib/logger.ts`, where new logs go too).
  Show `useErrorMessage()(error, fallback)` from `src/lib/useErrorMessage.ts`:
  the catalog's text for the error code, a "no connection" line when no
  response came (`ApiError.status` is undefined), else the screen's own
  `fallback`. The fallback, or an alert title beside it, says what failed
  ("Неуспешно търсене"): the status alone cannot. A code the api adds goes
  into `ERROR_CODES` in `src/lib/error-codes.ts` and
  `docs/API_CONTRACTS.md`; the typecheck then asks for its text in
  `errors.codes`.

## Text on screen

Every text the user reads comes from the translation catalog through
[react-i18next](https://react.i18next.com) (`useTranslation`), never a string
literal in a component, a Zod message included.

- The catalog is TypeScript in `src/i18n/locales/bg/`, one file and namespace
  per area (`auth`, `errors`, `product`, `purchases`, `receipts`, `search`), listed in
  its `index.ts`. Texts shared by several screens go in `common`, the default
  namespace. Keys are typed: one that does not exist fails the typecheck.
- Bulgarian is the only language for now. Resources are bundled and load
  synchronously, so nothing suspends.
- Older screens still hold literal Bulgarian strings, and the catalog grows
  as they are worked on: a string you add or change goes into the catalog,
  and moving the rest of that component's strings with it is welcome.

## Data and formatting

The api sends full-precision EUR numbers (`priceEur`) and ISO `yyyy-MM-dd`
dates. All display formatting and date conversion lives in `src/lib/format.ts`:
`formatEur` is the only place amounts are rounded, and `toIsoDate` builds every
request date (`toISOString()` shifts the picked day to UTC).

## Forms

React Hook Form with a Zod schema and the field wrappers in
`src/components/forms/`. Validation lives in the schema.

## Tests

Test behaviour through the rendered component, with Testing Library queries by
role or label. Mock the api at the network with [MSW](https://mswjs.io): add
handlers with `server.use(...)` from `src/test/server.ts` (shared ones are in
`src/test/handlers.ts`), never by stubbing `fetch`, a hook or the API module.
A request no handler answers fails the test. Render with `renderWithClient`
from `src/test/render.tsx`, so each test has its own query cache.
Mocks are cleared between tests (`clearMocks`), and an `expect(...).resolves` or
`.rejects` must be awaited.
