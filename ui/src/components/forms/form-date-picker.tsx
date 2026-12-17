import { Controller, type FieldValues } from 'react-hook-form';

import type { FormFieldProps } from '@/components/forms/types';
import { DatePicker, type DatePickerProps } from '@/components/ui/date-picker';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';

const FormDatePicker = <
  T extends FieldValues,
  TContext,
  TOutput extends FieldValues,
>({
  form,
  label,
  fieldName,
  ...props
}: FormFieldProps<T, TContext, TOutput> &
  Omit<DatePickerProps, 'onSelect' | 'isInvalid'>) => (
  <Controller
    control={form.control}
    name={fieldName}
    render={({ field, fieldState }) => (
      <Field data-invalid={fieldState.invalid} orientation="vertical">
        <FieldLabel htmlFor={fieldName} className="pl-1">
          {label}
        </FieldLabel>
        <DatePicker
          onSelect={field.onChange}
          isInvalid={fieldState.invalid}
          {...props}
        />
        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
      </Field>
    )}
  />
);

export default FormDatePicker;
