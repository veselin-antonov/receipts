import { Controller, type FieldValues } from 'react-hook-form';

import type { FormFieldProps } from '@/components/forms/types';
import Autocomplete, {
  type AutocompleteOption,
} from '@/components/ui/autocomplete';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';

const FormAutocomplete = <
  T extends FieldValues,
  TContext,
  TOutput extends FieldValues,
>({
  form,
  label,
  fieldName,
  placeholder,
  options,
}: FormFieldProps<T, TContext, TOutput> & {
  placeholder?: string;
  options: AutocompleteOption[];
}) => (
  <Controller
    name={fieldName}
    control={form.control}
    render={({ field, fieldState }) => (
      <Field data-invalid={fieldState.invalid}>
        {/* No htmlFor: cmdk owns the input's id; `label` below names it. */}
        <FieldLabel className="pl-1">{label}</FieldLabel>
        <Autocomplete
          label={label}
          name={field.name}
          ref={field.ref}
          disabled={field.disabled}
          value={field.value}
          onInputChange={field.onChange}
          aria-invalid={fieldState.invalid}
          placeholder={placeholder}
          options={options}
        />
        {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
      </Field>
    )}
  />
);

export default FormAutocomplete;
