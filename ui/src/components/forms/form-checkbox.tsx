import { Controller, type FieldValues } from 'react-hook-form';

import type { FormFieldProps } from '@/components/forms/types';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';

const FormCheckbox = <
  T extends FieldValues,
  TContext,
  TOutput extends FieldValues,
>({
  form,
  label,
  fieldName,
}: FormFieldProps<T, TContext, TOutput>) => (
  <Controller
    control={form.control}
    name={fieldName}
    render={({ field, fieldState }) => (
      <Field orientation="horizontal" data-invalid={fieldState.invalid}>
        <Checkbox
          id={fieldName}
          name={field.name}
          ref={field.ref}
          onBlur={field.onBlur}
          disabled={field.disabled}
          checked={!!field.value}
          onCheckedChange={field.onChange}
          aria-invalid={fieldState.invalid}
        />
        <FieldLabel htmlFor={fieldName}>{label}</FieldLabel>
        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
      </Field>
    )}
  />
);

export default FormCheckbox;
