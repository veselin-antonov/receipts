import type { ComponentProps } from 'react';
import { Controller, type FieldValues } from 'react-hook-form';

import type { FormFieldProps } from '@/components/forms/types';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

type FormInputProps<
  T extends FieldValues,
  TContext,
  TOutput extends FieldValues,
> = FormFieldProps<T, TContext, TOutput> &
  Omit<ComponentProps<typeof Input>, 'form'> & {
    // Turns what was typed into the field's new value; return currentValue to
    // reject the keystroke.
    parseInput?: (input: string, currentValue: string) => string;
  };

const FormInput = <
  T extends FieldValues,
  TContext,
  TOutput extends FieldValues,
>({
  form,
  label,
  fieldName,
  parseInput,
  ...props
}: FormInputProps<T, TContext, TOutput>) => (
  <Controller
    name={fieldName}
    control={form.control}
    render={({ field, fieldState }) => (
      <Field data-invalid={fieldState.invalid}>
        <FieldLabel htmlFor={field.name} className="pl-1">
          {label}
        </FieldLabel>
        <Input
          id={field.name}
          {...field}
          onChange={(e) => {
            const input = e.target.value;
            field.onChange(
              parseInput ? parseInput(input, String(field.value ?? '')) : input
            );
          }}
          aria-invalid={fieldState.invalid}
          {...props}
        />
        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
      </Field>
    )}
  />
);

export default FormInput;
