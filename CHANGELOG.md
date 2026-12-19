# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).
The api and the ui are versioned together: one [`VERSION`](VERSION), one
release, both images tagged with it ([ADR-0002](docs/adr/0002-single-repo.md)).
Releases up to 0.0.6 were separate; their notes are in
[`api/CHANGELOG.md`](api/CHANGELOG.md) and [`ui/CHANGELOG.md`](ui/CHANGELOG.md).

## [Unreleased]

### Repository

- **Guidelines for coding agents:** `CONTEXT.md` (the domain glossary) and
  `CLAUDE.md`, `api/CLAUDE.md`, `ui/CLAUDE.md` (how a task becomes a pull
  request, and the rules for each layer) replace the out-of-date Copilot files
  in `.github/instructions/`. Pull requests get a template, and a `PR title`
  check requires `<type>: <CODE> <summary>`
- **ui toolchain:** ESLint 10 (typescript-eslint and `@eslint-react` replace
  eslint-plugin-react; Prettier runs on its own), the React Compiler through
  `@vitejs/plugin-react` 6, a strict TypeScript setup with `npm run typecheck`
  in CI, React Router 8, Vitest 5, jsdom 31, tailwind-merge 3 and lucide 1.
  Development needs Node 22.22 or newer
- **ui in TypeScript and TanStack Query:** every ui source file is strict
  TypeScript, and server data goes through TanStack Query hooks
  (`src/lib/queries.ts`) in place of the hand-written `useFetchResource` and
  `usePaginatedResource`. Products and stores are fetched once and shared by
  the purchase form and the receipt review, and saving purchases refetches
  them. A 401 from any request signs the user out and drops every cached
  response. Tests mock the api with MSW
- **Production runs a release:** `deploy/compose.yaml` pins `receipts-api` and
  `receipts-ui` to `0.1.0` and publishes only the ui, on 7820; the api and
  MongoDB are internal, with healthchecks, `restart: unless-stopped`,
  `TZ=Europe/Sofia` on the api. `deploy/README.md` defines the image tags
- **Least-privilege database logins in production:** the api logs in as its
  own `receipts-api` (`readWrite` on its database), copies read as
  `receipts-reader` (`read`), and root is for administration only. MongoDB
  creates all three on an empty data directory (`create-users.js`, inline in
  `deploy/compose.yaml`)
- `make db-refresh` replaces the dev database with a copy of production's, and
  `make preview` fills the preview database from production
  (`scripts/db-copy.sh`, read-only on the source)

### API

- **Spring AI 2.1.0 GA on Spring Boot 4.2.0** (from the 2.1.0-M1 milestone on
  Boot 4.1.2), with Gradle 9.9.3. The requests sent to OpenAI are unchanged
  ([ADR-0008](docs/adr/0008-spring-ai-2.1-milestone.md), Outcome)
- Problem details no longer carry an `instance` member: Spring Framework 7.1
  stopped filling it with the request path. Clients key off `error`, which is
  unchanged
- **Typing a store or product by hand no longer creates a duplicate:** manual
  entry looks the name up in normalized form, as scanning does, so "LIDL" or
  "lidl " links to the existing "Lidl". A new store or product keeps the name
  as typed

### UI

- **Made for the phone:** the signed-in pages share a navigation, Search /
  Add / Purchases, as a tab bar along the bottom of a phone and a bar along
  the top of a wider screen. Receipt scanning and manual entry move from the
  purchases list to their own Add page, which shows the purchases list once
  they are saved. On a phone, the purchases list shows each purchase as two
  lines instead of a six-column table, and every page, the login and register
  pages included, fits a 360px-wide screen. The manual-entry form's button
  says "Запази" instead of "Submit"
- **Installable to the home screen:** a web app manifest with icons from the
  logo lets a phone add Receipts as an app that opens without the browser bar.
  It needs a connection, as before
- **A product page that answers "is this a good price?":** tapping a search
  result shows the typical (median) price, the lowest and the last price with
  store and date, the usual store and each store's typical price, all per
  kilogram, litre or piece. Below it, a graph of unit prices over time, one
  dot per purchase in its store's logo colour (tap a dot for its price), and every
  purchase, newest first. Old purchases whose quantity was assumed are marked.
  The page loads by the id in its link, so a new tab or a shared link works,
  and an unknown product shows "not found"
- **The app opens on search:** after login, the first page is a search box.
  Typing a product's name lists the matching products as you type, each with
  the last price paid, the store and the date; products never bought say so.
  Tapping one opens its product page. Purchases stay one link away. The page fits a 360px-wide phone screen
- **Account verification no longer spins forever:** when the request fails on
  the network, or the server answers 429, the page shows the error state and
  the button for a new link. Only a 400-409 says the link is expired or invalid
- A login that fails on the network says, in Bulgarian, that there is no
  connection to the server, instead of the browser's English message
- **Error messages in Bulgarian, chosen by the api's error code:** a failed
  request no longer shows the server's English `detail` (the purchases list
  did). The message comes from the error code, or says there is no connection,
  or is the screen's own line; the detail goes to the browser console at debug
  level. The receipt scan shows the text for `RECEIPT_PARSING_ERROR`
- **Translation catalog:** on-screen texts move into a typed catalog
  (react-i18next, `src/i18n/`), starting with the error messages; the rest
  follows as screens are worked on
- A 401 while saving a purchase or scanning a receipt signs the user out, as
  one while loading data already did
- The product field and the discount checkbox in the new purchase form, and
  the product field of each receipt review row, now have accessible names, so
  screen readers announce their labels

### Removed

- `api/docker-compose.yml`, the old api repository's deployment file

## [0.1.0] - 2026-11-02

The first release from this repository: the api and the ui, versioned and
released together.

### Repository

- `receipts-api` and `receipts-ui` merged into this repository as `api/` and
  `ui/`, with full history (ADR-0002)
- One `VERSION` and one `CHANGELOG.md` for both
- CI rewritten with path filters: an api change runs only the api checks and
  image, a ui change only the ui's. Both now run on pull requests; the api had
  no pull request CI before
- Pull requests go through one workflow, `ci.yml`, which runs only the checks
  a change needs and reports once as `ci-summary`, so that one check can be
  required despite the path filters
- End-to-end smoke (`e2e/`): both images, MongoDB, MailHog and an OpenAI stub,
  driven by Playwright from registration to a saved purchase, on every pull
  request touching the api or the ui
- `MongoIntegrationTest` runs the api against a real MongoDB with auth
- The upload-limit test (`scripts/test-upload-limits.sh`) runs in CI whenever
  the nginx config, the ui Dockerfile or the api's `application.yaml` changes
- The deployment compose file is versioned in `deploy/`
- Containers and compose projects are named `receipts`, not `homeapp`: the
  dev stack is project `receipts-dev` with `receipts-ui-dev`, and
  `deploy/compose.yaml` sets `name: receipts` and runs `receipts-ui`. A running
  stack has to be taken down under its old project name once, then brought up
  again
- Dev stack (`api/docker-compose.dev.yml`): the ui container now reaches the
  natively running api (it proxied to itself and returned 502), `UI_TAG`
  selects a pull request's `pr-<n>` preview image, mongo is pinned to 8.2, and
  `dev.env` is gone in favour of interpolating from `api/.env`
- Pull requests from this repository that touch the api publish a
  `receipts-api:pr-<n>` preview image, as ui pull requests already did for the
  ui, built from the jar the api checks tested. One bot comment lists the
  preview images a pull request has, and is updated on later pushes instead of
  a new comment per push. The dev stack runs the api image as the optional
  `receipts-api` service (profile `api`, `API_TAG`, port 7003), and
  `UI_BACKEND` points the ui at it, so a pull request touching both sides can
  be tried with two tags (docs/DEV_SETUP.md, "Testing a pull request")
- **The dev stack moved to the root** (M1b): `compose.dev.yaml` runs MongoDB
  and MailHog only, and one root `.env` serves compose and `bootRun` (via
  `springdotenv.directory`); `example.env` moved there too. The dev ui and api
  containers are gone: the ui is developed on vite, and a ui preview image runs
  with `docker run`. `scripts/dev-setup.sh` moves an existing `api/.env`,
  rewriting a relative `MONGODB_DATAPATH`, dropping `UI_PORT` and
  `BACKEND_HOST`, and switching the old default ports
- **Ports follow one block per environment** (ROADMAP M1b decision 21): dev
  vite 7800, api 7802, MailHog web 7805, MongoDB bound to `127.0.0.1`; e2e ui
  7830 and MailHog 7835
- vite reads the root `.env`: `UI_API_TARGET` (default
  `http://localhost:SERVER_PORT`) and `UI_ALLOWED_HOSTS` (default
  `receipts-dev.vasoft.dev`), so it can be served through a proxy host with hot
  reload
- A root `Makefile`: `setup`, `dev` (db and MailHog, then the api and vite in
  the foreground; Ctrl-C stops both), `down`, `test`, `e2e` and `db-restore`.
  `dev-setup.sh` ends by pointing at `make dev`
- Each e2e run is a compose project of its own, with per-run keys and results,
  so two runs on one host no longer tear each other down
- The preview stack: `make preview PR=<n> [REFRESH=1]` runs a pull request's
  images (`:dev` for an untouched side) at `receipts-test.vasoft.dev`, ui 7810,
  api 7812, MailHog 7815, on a MongoDB of its own copied from the dev database
- One dev guide: `api/docs/DEVELOPMENT_SETUP.md` and the api README's
  quickstart are folded into `docs/DEV_SETUP.md`, written around `make`, and
  `api/docs/PRODUCTION_SETUP.md` into `deploy/README.md`; the
  `.github/instructions` setup steps point at them
- `make setup` checks the Node version: the major in `.nvmrc` (22 without
  one), at least 22.12

### API

#### Added
- Barcodes on products, linked on the first scan of a pack:
  `GET /api/products/by-barcode/{barcode}`, `PUT` and `DELETE
  /api/products/{id}/barcodes/{barcode}`. EAN-8, UPC-A, EAN-13 and GTIN-14
  with a check-digit test; UPC-A and GTIN-14 are stored as EAN-13. One product
  per barcode, enforced by a partial unique index (`barcodes_unique`)
- `currency` (`BGN` | `EUR`) stored on every purchase; optional on requests,
  defaulting to `EUR`
- `LegacyCurrencyBackfill`: at startup, tags currency-less purchases `BGN`, and
  fails startup rather than guess for one dated 2026-01-01 or later
- `LegacyDataGuard`: refuses to start against unmigrated purchase data, i.e.
  dates not at midnight UTC (they would read as the previous day) or purchases
  without a `userId` (they would be invisible), and points at
  `migrate-backups.py`. Runs before the currency backfill
- `quantity`, `quantityUnit` and `quantityAssumed` stored on every purchase
  and returned by every purchase response (D1). `POST /api/purchases` and
  `POST /api/receipts/submit` reject a purchase without a positive quantity
  and a unit with `400`. `price` stays the line total
- `LegacyQuantityMigration`: at startup, gives purchases recorded before
  quantities existed quantity 1 in their product's unit, marked
  `quantityAssumed` (Q2). The first run only writes a per-product unit
  proposal guessed from the names and logs a dry-run report; it applies a
  reviewed copy of that file on the next start (deploy/README.md)
- `deploy/compose.yaml` mounts `migrated/` beside it at `/app/.migrated`, where
  the api keeps one-off migrations' review files (deploy/README.md)
- `GET /api/products/search?q=`: product search over names and aliases, word
  order free, case and accent folded, typo and prefix tolerant, Bulgarian
  matched in Latin letters too. Ranked by relevance, then by how often and
  recently the user buys the product; each result carries the user's last paid
  price in EUR, its date and store
- `TokenSetScorer`, the word-by-word name scorer behind it, kept free of
  Spring so that receipt matching can adopt it
- `GET /api/products/{id}/prices`: a product's purchases newest first, with
  the typical (median), lowest and last unit price with store and date, the
  usual store, a per-store comparison and a dated series for the history
  graph. Unit prices are EUR per kilogram, litre or piece, computed on each
  request from `price / quantity`; purchases without a quantity are listed but
  not counted (D4)

#### Changed
- **Spring Boot 3.5.6 → 4.1.1** (Jackson 3, Spring Security 7) and **Spring AI
  1.1.4 → 2.1.0-M1**, a milestone chosen for its Responses API support
  (ADR-0008). Still on Chat Completions; same model, temperature and reasoning
  effort. Renamed config: `spring.mongodb.*`, `spring.ai.openai.chat.*`,
  `spring.jackson.datatype.datetime.*`
- `ParsedReceipt` states `required = true` on every field, because Spring AI 2
  stopped marking structured-output fields required by default
- A request that omits a numeric field (`quantity`, `discountAmount`) still
  reads it as 0, as the ui's manual form relies on; Jackson 3 would reject it
- spring-dotenv → `springboot4-dotenv` 5.1.0; devtools is no longer packaged
  in the jar; Gradle 9.7.1; Lombok, Caffeine, bucket4j and metadata-extractor
  bumped. Tess4J stays at 5.14.0: 5.20 needs leptonica ≥ 1.83 and changes the
  OCR input path
- **Breaking:** purchase responses carry numeric `priceEur` and
  `discountAmountEur` (full precision, converted at 1 EUR = 1.95583 BGN)
  instead of the formatted `price` string and `discountAmount`
- **Breaking:** every date on the wire is ISO-8601 in both directions. Purchase
  requests (`POST /api/purchases`, `/api/receipts/submit`) now take
  `yyyy-MM-dd` and reject `dd/MM/yyyy` with 400. One global Jackson setting
  replaces the per-DTO `@JsonFormat` patterns
- `POST /api/purchases` resolves product and store the same way as submit: a
  submitted id wins, the name is the fallback
- Verification token expiry is an `Instant`, not a zoneless `LocalDateTime`
- Dates are stored in UTC regardless of the JVM's timezone: `MongoConfig`
  switches to the MongoDB driver's java.time codecs, so a purchase date is
  always midnight UTC of its day. The JVM's zone now affects only log
  timestamps; `docker-compose.yml` sets `TZ` (default `Europe/Sofia`) for that
- **Breaking:** `POST /api/auth/token` for an unverified account answers 403
  with a `ProblemDetail` carrying `error: ACCOUNT_NOT_VERIFIED`, instead of the
  token lifetime as a bare number, so clients can tell it from other 403s
  such as a CORS rejection (D15). It still sets the limited cookie

#### Fixed
- **Security:** the JWT signing key (`certs/private.pem`) and any `*.env` in
  the resources were packaged into the jar, and so into any image built from a
  developer checkout (D10). Dev keys now live in `api/certs/` and the `dev`
  profile reads them as `file:./certs/*.pem` (overridable with
  `JWT_PRIVATE_KEY` / `JWT_PUBLIC_KEY`); the build excludes key and env files,
  and `verifyNoSecretsInJar` fails `build` if a jar contains one.
  `example.env` moved to `api/example.env`. Existing checkouts: re-run
  `scripts/dev-setup.sh`, which moves the keys
- A null parser result gave a 500; it now takes the 422 "no purchases" path
- The OCR debug image path used the client's filename unsanitised, so a name
  with path separators could write outside the debug directory
- Raw OCR text of a receipt was logged at DEBUG, which the dev profile enables;
  it is now TRACE
- Docs gave a 10MB upload limit and `gpt-5-mini`; the defaults are 25MB
  (`MAX_UPLOAD_MB`) and `gpt-6-luna`
- `POST /api/purchases` with ids and no names created a product and a store
  with empty names
- Legacy BGN prices were served as euros, ~2x overstated, after the JDK's
  bg-BG locale switched to EUR (D11)
- Purchase search matched nothing: it filtered on the product's and store's
  `name`, renamed to `canonicalName`. It now matches either name as literal,
  case-insensitive text, so regex syntax in the query (`(`, `.*`) neither
  errors nor matches everything

#### Removed
- `Formatter`; formatting belongs to the UI (D2)
- The unused `Statistics` entity, `StatisticsRepository`, `ResStatistics` and
  `ResProductDetails`, and `Product.statistics`; statistics are computed on
  demand (D3)
- `ResParsedPurchase` and `PurchaseMapper.toResParsedPurchases`, unused

### UI

#### Added

- `src/lib/format.js`: `formatEur` and `formatDate`. The API now sends numbers
  and ISO dates, so the UI owns rounding and localisation
- The manual purchase form has a quantity (default 1) and a unit (default
  бр.), and labels the price as the total. The purchases table has a quantity
  column; a migrated legacy quantity is shown as `≈ 1 кг`, greyed out
- The scan review shows each row's quantity and unit for correction, and labels
  the price as the line total

#### Changed

- The page title is `Receipts`, not `Home App`
- The purchases table renders `priceEur` / `discountAmountEur` and ISO dates
  from the API's new wire format (requires the matching API change)
- Price inputs in the manual form and the scan review are labelled `(€)`
- Dates go to the API as ISO `yyyy-MM-dd`, built by `toIsoDate` in
  `src/lib/format.js` from the local calendar day (not `toISOString()`, which
  shifts to UTC). The scan panel passes the scan's ISO date through untouched
  instead of rewriting it to `dd/MM/yyyy`
- The manual purchase form sends `productName`, `storeName` and a numeric
  `price`, which is what the API reads; it no longer sends a stale
  `Authorization: Bearer` header from `localStorage`

#### Fixed

- Login errors (wrong password, rate limit, server refusal) were never shown:
  a login attempt set the app-wide auth status to pending, so `PublicRoute`
  swapped the page for its loader and the form, with its error, was remounted
  empty. The form now keeps its own submitting state
- A failed rescan left the previous receipt's rows on screen, submittable as
  if they belonged to the new one; scanning now clears them first
- A review price typed with a comma (`2,49`) became `NaN`, sent as `null`, and
  the API would store 0. `parseDecimal` in `format.js` accepts either
  separator, and an unreadable amount blocks the submit with an error
- Login treated every 403 as "account not verified" and sent the user to the
  resend-verification page, even when the 403 was a CORS rejection of a
  healthy account. It now goes there only on the API's `ACCOUNT_NOT_VERIFIED`
  code and shows a generic error for any other 403 (D15; requires the matching
  API change)
- README and copilot instructions: test counts, and the API proxy is plain
  HTTP (the API has had no TLS since 0.0.6)
- The manual purchase form sent `product` / `store`, which the API does not
  read, so every manual entry would have created a nameless product and store
- The discount icon read `purchase.discount`, which the API never sent, so it
  was always off; it now reads `discountAmountEur`

## [0.0.6] - 19.01.2026 (api) / 03.01.2026 (ui)

Last separate releases. See [`api/CHANGELOG.md`](api/CHANGELOG.md#006---19012026)
and [`ui/CHANGELOG.md`](ui/CHANGELOG.md#006---03012026).
