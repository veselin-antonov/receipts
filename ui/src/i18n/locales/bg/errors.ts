import type { ErrorCode } from '@/lib/error-codes';

// What the user reads when a request fails. `codes` is chosen by the api's
// ProblemDetail `error`; the server's `detail` is never shown.
const codes = {
  ACCOUNT_NOT_VERIFIED: 'Профилът още не е потвърден.',
  RECEIPT_PARSING_ERROR:
    'Касовата бележка не можа да бъде разчетена. Проверете файла и опитайте отново.',
  INVALID_BARCODE: 'Баркодът е невалиден. Сканирайте го отново.',
  BARCODE_NOT_LINKED: 'Няма продукт с този баркод.',
  BARCODE_ALREADY_LINKED: 'Баркодът вече е свързан с друг продукт.',
  PRODUCT_NOT_FOUND: 'Продуктът не беше намерен.',
} satisfies Record<ErrorCode, string>;

export const errors = {
  codes,
  network: 'Няма връзка със сървъра. Проверете интернет връзката си.',
  tryAgainLater: 'Моля, опитайте отново по-късно.',
};
