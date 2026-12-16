import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

// The props every form field wrapper takes: the form from useForm, and the
// name of the field it renders. TContext and TOutput are useForm's other type
// parameters (a Zod resolver makes the output differ from the input).
export interface FormFieldProps<
  T extends FieldValues,
  TContext,
  TOutput extends FieldValues,
> {
  form: UseFormReturn<T, TContext, TOutput>;
  fieldName: Path<T>;
  label?: string;
}
