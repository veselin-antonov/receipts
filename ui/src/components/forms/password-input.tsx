import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState } from 'react';
import { Controller, type FieldValues } from 'react-hook-form';

import type { FormFieldProps } from '@/components/forms/types';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

interface PasswordFieldOptions<T extends FieldValues> {
  label: string;
  fieldName: FormFieldProps<T, unknown, T>['fieldName'];
  containerClassName?: string;
  forgotPassword?: boolean;
}

const PasswordField = <
  T extends FieldValues,
  TContext,
  TOutput extends FieldValues,
>({
  form,
  containerClassName,
  label,
  fieldName,
  hidden,
  toggleVisibility,
  forgotPassword = false,
}: FormFieldProps<T, TContext, TOutput> &
  PasswordFieldOptions<T> & {
    hidden: boolean;
    toggleVisibility: () => void;
  }) => {
  return (
    <Controller
      control={form.control}
      name={fieldName}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid} className={containerClassName}>
          <div className="flex justify-between">
            <FieldLabel htmlFor={fieldName} className="pl-1">
              {label}
            </FieldLabel>
            {/* <Link to='/forgot-password' className='text-primary'>
                Забравена парола?
              </Link> */}
            {forgotPassword && (
              <span className="text-border text-nowrap">Забравена парола?</span>
            )}
          </div>
          <div className="relative">
            <Input
              id={fieldName}
              type={hidden ? 'password' : 'text'}
              aria-invalid={fieldState.invalid}
              {...field}
            />
            <div
              className="absolute top-2.5 right-4"
              onClick={toggleVisibility}
            >
              {hidden ? (
                <EyeOffIcon size={'1.2rem'} />
              ) : (
                <EyeIcon size={'1.2rem'} />
              )}
            </div>
          </div>
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
};

const PasswordInput = <
  T extends FieldValues,
  TContext,
  TOutput extends FieldValues,
>({
  form,
  inputProps,
  confirmationInputProps,
}: {
  form: FormFieldProps<T, TContext, TOutput>['form'];
  inputProps: PasswordFieldOptions<T>;
  // A second field, to confirm the password, sharing the visibility toggle.
  confirmationInputProps?: PasswordFieldOptions<T>;
}) => {
  const [hidden, setHidden] = useState(true);
  const toggleVisibility = () => setHidden((current) => !current);

  return (
    <>
      <PasswordField
        form={form}
        hidden={hidden}
        toggleVisibility={toggleVisibility}
        {...inputProps}
      />
      {confirmationInputProps && (
        <PasswordField
          form={form}
          hidden={hidden}
          toggleVisibility={toggleVisibility}
          {...confirmationInputProps}
        />
      )}
    </>
  );
};

export default PasswordInput;
