import { CheckIcon, ChevronsUpDown, PlusIcon } from 'lucide-react';
import { useRef, useState } from 'react';
import { Controller, type FieldValues, type PathValue } from 'react-hook-form';

import FormInput from '@/components/forms/form-input';
import type { FormFieldProps } from '@/components/forms/types';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Field, FieldError, FieldLabel } from '@/components/ui/field';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Spinner } from '@/components/ui/spinner';
import StoreIcon from '@/components/ui/store-icon';
import { cn } from '@/lib/utils';

export interface ComboboxOption {
  value: string;
  key: string;
  iconID?: string | null;
}

const FormCombobox = <
  T extends FieldValues,
  TContext,
  TOutput extends FieldValues,
>({
  form,
  fieldName,
  options,
  optionsLoading,
  label,
  placeholder,
  searchPlaceholder,
  newOptionLabel,
  noResultsMessage,
}: FormFieldProps<T, TContext, TOutput> & {
  options: ComboboxOption[];
  optionsLoading?: boolean;
  placeholder?: string;
  searchPlaceholder?: string;
  newOptionLabel?: string;
  noResultsMessage?: string;
}) => {
  const [showNewOptionInput, setShowNewOptionInput] = useState(false);

  const newOptionInputRef = useRef<HTMLInputElement>(null);

  const { trigger, control, setValue } = form;

  const buttonLabel = (fieldValue: string | undefined) => {
    if (showNewOptionInput) {
      return newOptionLabel;
    } else if (fieldValue) {
      return fieldValue;
    } else {
      return placeholder;
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Controller
        name={fieldName}
        control={control}
        render={({ field, fieldState }) => (
          <Field data-invalid={fieldState.invalid}>
            <FieldLabel htmlFor={field.name} className="pl-1">
              {label}
            </FieldLabel>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className={cn(
                    'w-full justify-between',
                    !field.value &&
                      !showNewOptionInput &&
                      'text-muted-foreground',
                    showNewOptionInput && 'text-foreground'
                  )}
                  aria-invalid={fieldState.invalid}
                >
                  <div className="flex flex-row items-center gap-2">
                    {field.value && !showNewOptionInput && (
                      <StoreIcon
                        iconId={
                          options.find((o) => o.value === field.value)?.iconID
                        }
                      />
                    )}
                    {buttonLabel(field.value)}
                  </div>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[200px] p-0">
                {optionsLoading ? (
                  <Spinner />
                ) : (
                  <Command>
                    <CommandInput
                      placeholder={searchPlaceholder}
                      className="h-9"
                    />
                    <CommandEmpty>{noResultsMessage}</CommandEmpty>
                    <CommandList>
                      <CommandGroup>
                        <Button
                          variant="ghost"
                          type="button"
                          onClick={() => {
                            setValue(
                              field.name,
                              '' as PathValue<T, typeof field.name>
                            );
                            setShowNewOptionInput(true);
                            setTimeout(
                              () => newOptionInputRef.current?.focus(),
                              100
                            );
                          }}
                          className="my-1 w-full justify-center text-sm font-normal"
                        >
                          <PlusIcon size={15} className="text-primary mr-1" />
                          Добави
                        </Button>
                        {options.map((option) => (
                          <CommandItem
                            value={option.value}
                            key={option.key}
                            onSelect={() => {
                              setValue(
                                field.name,
                                option.value as PathValue<T, typeof field.name>
                              );
                              trigger(field.name);
                              setShowNewOptionInput(false);
                            }}
                          >
                            <div className="flex flex-row items-center gap-2">
                              <StoreIcon iconId={option.iconID} />
                              {option.value || placeholder}
                            </div>
                            <CheckIcon
                              className={cn(
                                'ml-auto h-4 w-4',
                                option.value === field.value
                                  ? 'opacity-100'
                                  : 'opacity-0'
                              )}
                            />
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                )}
              </PopoverContent>
            </Popover>
            {showNewOptionInput && (
              <FormInput
                form={form}
                fieldName={fieldName}
                placeholder={placeholder}
                ref={newOptionInputRef}
              />
            )}
            {!showNewOptionInput && fieldState.invalid && (
              <FieldError errors={[fieldState.error]} />
            )}
          </Field>
        )}
      />
    </div>
  );
};

export default FormCombobox;
