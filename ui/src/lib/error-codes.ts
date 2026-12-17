// Every ProblemDetail `error` code the api sends, as listed in
// docs/API_CONTRACTS.md. The `errors` catalog has a text for each one, so a
// code added here without its text fails the typecheck.
export const ERROR_CODES = [
  'ACCOUNT_NOT_VERIFIED',
  'RECEIPT_PARSING_ERROR',
  'INVALID_BARCODE',
  'BARCODE_NOT_LINKED',
  'BARCODE_ALREADY_LINKED',
  'PRODUCT_NOT_FOUND',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export const isErrorCode = (code: unknown): code is ErrorCode =>
  (ERROR_CODES as readonly unknown[]).includes(code);
