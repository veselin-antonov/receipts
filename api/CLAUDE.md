# api

Spring Boot 4 on Java 25 with MongoDB; versions live in `build.gradle`.
`./gradlew build` from `api/` builds and runs the tests, and needs Docker
running for the MongoDB container. The `test` profile supplies keys and
credentials, so tests need no `.env`.

## Layout

Code is grouped by module, then by layer: `receipts/<module>/` holds
`api/controllers`, `api/request` (`Req*` records), `api/response` (`Res*`
records), `model/` and `services/`. Shared config, the repositories and
`matching/` live in `receipts/common/`. A new feature goes into the module that
owns its noun in `CONTEXT.md`, in those same layer folders.

## Controllers and services

- Controllers stay thin: resolve the user with `AuthenticatedUserService`,
  validate the request with `@Valid`, call one service method, map the result.
- Every purchase read and write takes the user's id and filters on `userId`.
  A query without it leaks data between users.
- Responses carry data, not presentation (SPEC §9.1): amounts are numbers with
  the currency in the field name (`priceEur`), dates are ISO-8601, moments are
  `Instant`.
- `price` and `discountAmount` stay in the purchase's `currency` as stored;
  convert to EUR on read with `Currency.toEur`, at full precision (SPEC §9.5).

## Errors

A failure the client can cause is a typed exception from the service. The
module's `@RestControllerAdvice` maps it to a `ProblemDetail` with a title and
an `error` property holding a stable UPPER_SNAKE code, which is what the ui
branches on (see `BarcodeControllerAdvice`).

- Unknown id: 404. Malformed input: 400. Well-formed input the domain rejects:
  422. A clash with existing data: 409.
- Each new typed exception gets a test asserting the status and the `error`
  code. A bare `RuntimeException` surfaces as a 500, so it is never the way to
  report bad input.

## Matching

Names are compared only in normalized form
(`NormalizationService.normalizeStoreName` / `normalizeProductName`) and ranked
only with `common/matching/TokenSetScorer`. Look stores and products up by
their normalized name, including where existing code
(`PurchaseService.resolveStore`, `resolveProduct`) still uses the raw one.

## Tests

- Anything that touches MongoDB or needs the application context extends
  `MongoTestSupport` and declares no context annotations of its own: the JVM
  holds one application context, and a second fails at startup (the class
  comment explains why).
- Repository queries and aggregations run against that real MongoDB, not a
  mocked repository.
- Everything else is a plain unit test with `MockitoExtension`.
