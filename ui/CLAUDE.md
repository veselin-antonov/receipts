# ui

React 19 and Vite 8, with React Router 8 and Tailwind 4. Versions and scripts
live in `package.json`; before a PR run `npm test`, `npm run lint`,
`npm run typecheck` and `npm run format:check`.

Visual and interaction rules for screens are not settled yet; follow the
existing components until they are.

## Language

- New files are TypeScript (`.ts`, `.tsx`), checked strictly by `tsc`
  (TypeScript 7). Existing `.js`/`.jsx` files are converted as a separate
  piece of work; leave them as they are unless you are converting them.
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
Mocks are cleared between tests (`clearMocks`), and an `expect(...).resolves` or
`.rejects` must be awaited.
