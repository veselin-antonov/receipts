import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { z } from 'zod';

import { AccountFormCard } from '@/components/auth/AccountCards';
import FormInput from '@/components/forms/form-input';
import PasswordInput from '@/components/forms/password-input';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ApiError, apiFetch, jsonBody } from '@/lib/api';
import { routes } from '@/lib/routes';
import { useErrorMessage } from '@/lib/useErrorMessage';

const formSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
  passwordConfirmation: z.string().min(1),
});

type RegisterValues = z.infer<typeof formSchema>;

// The register endpoint sends no error code yet (C17), so a rejected request
// (400) is told apart by its status.
const isRejected = (error: Error) =>
  error instanceof ApiError && error.status === 400;

export const Register = () => {
  const { t } = useTranslation('auth');
  const errorMessage = useErrorMessage();
  const form = useForm<RegisterValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
      passwordConfirmation: '',
    },
    reValidateMode: 'onChange',
  });

  const registration = useMutation({
    mutationFn: (values: RegisterValues) =>
      apiFetch('users/register', { method: 'POST', ...jsonBody(values) }),
    onMutate: () => form.clearErrors(),
    onError: (error) => {
      console.error('Error:', error);
      // A form-level error, shown above the fields
      form.setError('root', {
        message: isRejected(error)
          ? t('registrationRejected')
          : errorMessage(error, t('registrationFailed')),
      });
    },
  });

  const renderContent = () => {
    if (registration.isSuccess) {
      return (
        <div className="grid gap-4 text-center">
          <p className="text-lg">
            Регистрацията е успешна! Потвърдителен линк е изпратен на вашия
            имейл.
          </p>
          <p>
            Моля проверете вашата пощенска кутия и последвайте инструкциите в
            полученото съобщение, за да завършите регистрацията.
          </p>
          <Separator />
          <div className="w-full text-center">
            <Link to={routes.login} className="text-primary">
              Обратно към вход
            </Link>
          </div>
        </div>
      );
    }

    return (
      <form
        onSubmit={form.handleSubmit((values) => registration.mutate(values))}
        className="flex w-full max-w-sm flex-col gap-4"
      >
        {form.formState.errors.root && (
          <div className="text-destructive text-center text-sm">
            {form.formState.errors.root.message}
          </div>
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
          }}
          confirmationInputProps={{
            label: 'Потвърдете паролата',
            fieldName: 'passwordConfirmation',
          }}
        />
        <Button
          type="submit"
          className="text-lg"
          disabled={registration.isPending}
        >
          {registration.isPending ? (
            <Loader2 className="animate-spin" />
          ) : (
            'Регистриране'
          )}
        </Button>
      </form>
    );
  };

  return (
    <AccountFormCard
      title="Регистрация"
      footer={
        <span>
          Имате акаунт?{' '}
          <Link to={routes.login} className="text-primary">
            Влезте
          </Link>
        </span>
      }
    >
      {renderContent()}
    </AccountFormCard>
  );
};

export default Register;
