# api

Spring Boot 4, Java 25, MongoDB, Gradle. Versions live in `build.gradle`.
From the repository root, `make test` runs everything; from `api/`,
`./gradlew build` builds and runs the tests (Docker must be running).

## Layout

Code is grouped by module, then by layer, under `dev.vasoft.homeapp`:

- `auth/`, `users/`: login, JWT cookie, registration and verification.
- `receipts/<module>/` for `products`, `stores`, `purchases`, `prices`,
  `barcodes`, `scanning`, each with `api/controllers`, `api/request`
  (`Req*` records), `api/response` (`Res*` records), `model/` and `services/`.
- `receipts/common/`: shared config (`MongoConfig`, `WebConfig`), `ResPage`,
  the repositories, and `matching/` (`TokenSetScorer`, `Transliteration`).

A new feature goes into the module that owns its noun from `CONTEXT.md`, in
the same layer folders. Tests mirror the main package.

## Controllers and services

- Controllers stay thin: resolve the user with `AuthenticatedUserService`,
  validate the request with `@Valid`, call one service method, map the result.
- Every purchase read and write takes the user's id and filters on `userId`.
  A query without it is a data leak between users.
- Responses carry data, not presentation (SPEC §9.1): amounts are numbers with
  the currency in the field name (`priceEur`), dates are ISO-8601, moments are
  `Instant`. Formatting is the ui's job.
- Money: `price` and `discountAmount` are stored in the purchase's `currency`
  and never rewritten; convert to EUR on read with `Currency.toEur`, at full
  precision (SPEC §9.5).

## Errors

A failure the client can cause is a typed exception from the service, mapped
by the module's `@RestControllerAdvice` to a `ProblemDetail` with a title and
an `error` property holding a stable UPPER_SNAKE code (see
`BarcodeControllerAdvice`). The ui branches on `error`, never on the status
alone.

- Bad input or an unknown id is 400 or 404; well-formed input the domain
  rejects is 422; a clash with existing data is 409.
- `throw new RuntimeException(...)` surfaces as a 500. Throw a typed exception
  instead, and add a test that asserts the status and the `error` code.

## Matching

Normalization (`NormalizationService.normalizeStoreName` and
`normalizeProductName`) and scoring (`common/matching/TokenSetScorer`) are the
only ways to compare names. Look stores and products up by their normalized
form, and build any new matching on these two rather than a new comparison.
The scan, search and submit paths still match differently today; that is
tracked in Dart.

## Tests

- Unit tests: plain JUnit 5 with `@ExtendWith(MockitoExtension.class)`.
- Anything that touches MongoDB, or needs the whole application, extends
  `MongoTestSupport` and adds no `@SpringBootTest`, `@ActiveProfiles` or
  `@DynamicPropertySource` of its own. The suite can hold only one full
  application context per JVM; a second one fails at startup on the rate-limit
  caches. The class comment explains why.
- Repository queries and aggregations are tested against the real MongoDB
  container, never a mocked repository.
- Tests need no `.env` or certificates: the `test` profile supplies them.
