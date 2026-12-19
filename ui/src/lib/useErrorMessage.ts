import { useTranslation } from 'react-i18next';

import { ApiError } from '@/lib/api';
import { isErrorCode } from '@/lib/error-codes';

// The text a user reads for a failed request: the catalog's text for the
// api's error code when there is one, else a line saying no response came,
// else the screen's own `fallback` (it says what failed, which a status
// alone cannot). The server's `detail`
// (ApiError.message) is never returned: it is English and meant for
// debugging, and apiFetch logs it.
export const useErrorMessage = () => {
  const { t } = useTranslation('errors');

  return (error: unknown, fallback: string): string => {
    if (!(error instanceof ApiError)) {
      return fallback;
    }
    const { code, status } = error;
    if (isErrorCode(code)) {
      return t(`codes.${code}`);
    }
    return status === undefined ? t('network') : fallback;
  };
};
