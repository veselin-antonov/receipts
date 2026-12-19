import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { z } from 'zod';

import { useAuth } from '@/components/auth/useAuth';
import FormInput from '@/components/forms/form-input';
import PasswordInput from '@/components/forms/password-input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ApiError, apiFetch } from '@/lib/api';
import type { ErrorCode } from '@/lib/error-codes';
import { landingPath, routes } from '@/lib/routes';
import { useErrorMessage } from '@/lib/useErrorMessage';

const formSchema = z.object({
  email: z.string().min(1, 'Имейлът е задължителен').email('Невалиден имейл'),
  password: z.string().min(1, 'Паролата е задължителна'),
});

type LoginValues = z.infer<typeof formSchema>;

// The API's ProblemDetail code for a correct login to an unverified account.
// Typed, so a renamed code fails the typecheck here too.
const ACCOUNT_NOT_VERIFIED: ErrorCode = 'ACCOUNT_NOT_VERIFIED';

// Only the error code says the account is unverified; a bare 403 does not (D15).
const isAccountNotVerified = (error: unknown) =>
  error instanceof ApiError &&
  error.status === 403 &&
  error.code === ACCOUNT_NOT_VERIFIED;

// The login endpoint sends no error code for these yet (C17), so the status
// picks the text; anything else goes through useErrorMessage.
const loginErrorKey = (error: unknown) => {
  const status = error instanceof ApiError ? error.status : undefined;
  switch (status) {
    case 403:
      // Not the account: a CORS rejection, for one, is also a 403 (D15)
      return 'forbidden';
    case 401:
      return 'wrongCredentials';
    case 429:
      return 'tooManyAttempts';
    default:
      return null;
  }
};

// Resolves to the session's lifetime in milliseconds.
const requestToken = async ({ email, password }: LoginValues) => {
  const response = await apiFetch('auth/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Basic ' + btoa(email + ':' + password),
    },
  });
  return Number.parseInt(await response.text(), 10);
};

const LoginForm = () => {
  const { saveAuthExpiration } = useAuth();
  const { t } = useTranslation('auth');
  const errorMessage = useErrorMessage();
  const navigate = useNavigate();

  // A login attempt is local to this form: the app-wide auth status stays
  // as it is until the attempt succeeds. Setting it to PENDING would make
  // PublicRoute swap the page for its loader, unmounting this form and losing
  // the error it is about to show.
  const login = useMutation({
    mutationFn: requestToken,
    onSuccess: (expirationPeriod) => {
      saveAuthExpiration(expirationPeriod);
      navigate(landingPath);
    },
    onError: (error) => {
      if (isAccountNotVerified(error)) {
        navigate(routes.notVerified);
      } else {
        console.error('Login error:', error);
      }
    },
  });

  const loginErrorText = (error: unknown) => {
    const key = loginErrorKey(error);
    return key ? t(key) : errorMessage(error, t('unknownError'));
  };
  const loginError =
    login.isError && !isAccountNotVerified(login.error)
      ? loginErrorText(login.error)
      : null;
  // From the request until the page changes, so the button cannot be pressed
  // again while the app navigates away.
  const isSubmitting = login.isPending || login.isSuccess;

  const form = useForm<LoginValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
    reValidateMode: 'onChange',
  });

  return (
    <form
      onSubmit={form.handleSubmit((values) => login.mutate(values))}
      className="flex w-sm flex-col gap-4"
    >
      {loginError && (
        <Alert variant="destructive" className="mb-2 border-2 text-center">
          <AlertDescription className="font-semibold">
            {loginError}
          </AlertDescription>
        </Alert>
      )}
      <FormInput
        form={form}
        label="Имейл"
        fieldName="email"
        autoComplete="username"
      />
      <PasswordInput
        form={form}
        inputProps={{
          label: 'Парола',
          fieldName: 'password',
          forgotPassword: true,
        }}
      />
      <Button disabled={isSubmitting} type="submit" className="text-lg">
        {isSubmitting ? <Loader2 className="animate-spin" /> : 'Влизане'}
      </Button>
    </form>
  );
};

export default LoginForm;
