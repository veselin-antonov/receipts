import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ApiError } from '@/lib/api';
import { useErrorMessage } from '@/lib/useErrorMessage';

const FALLBACK = 'Screen fallback';

const problem = (status: number, body: Record<string, unknown>) =>
  new ApiError('English detail for debugging', {
    status,
    body: JSON.stringify({ status, detail: 'English detail', ...body }),
  });

const messageFor = (error: unknown) => {
  const { result } = renderHook(() => useErrorMessage());
  return result.current(error, FALLBACK);
};

describe('useErrorMessage', () => {
  it('returns the catalog text for a known error code', () => {
    expect(messageFor(problem(404, { error: 'BARCODE_NOT_LINKED' }))).toBe(
      'Няма продукт с този баркод.'
    );
  });

  it('returns the fallback for an unknown code, never the detail', () => {
    expect(messageFor(problem(400, { error: 'NOT_IN_THE_CATALOG' }))).toBe(
      FALLBACK
    );
  });

  it('returns the fallback for a server error without a code', () => {
    expect(messageFor(problem(500, {}))).toBe(FALLBACK);
  });

  it('says there is no connection when no response arrived', () => {
    expect(messageFor(new ApiError('No response from purchases'))).toBe(
      'Няма връзка със сървъра. Проверете интернет връзката си.'
    );
  });

  it('returns the fallback for an error that is not from the api', () => {
    expect(messageFor(new Error('boom'))).toBe(FALLBACK);
  });
});
