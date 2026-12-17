import { type ComponentProps, useRef, useState } from 'react';

import {
  Command,
  CommandGroup,
  CommandInputClean,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { cn } from '@/lib/utils';

export interface AutocompleteOption {
  // The text matched against what is typed, and put in the input on select.
  value: string;
  label: string;
  key: string;
  onSelect?: (value: string) => void;
}

const OptionItem = ({
  option,
  onItemSelect,
}: {
  option: AutocompleteOption;
  onItemSelect: (value: string) => void;
}) => (
  <CommandItem
    value={option.value}
    onSelect={(value) => {
      option.onSelect?.(value);
      onItemSelect(value);
    }}
  >
    {option.label}
  </CommandItem>
);

type AutocompleteProps = Omit<
  ComponentProps<typeof CommandInputClean>,
  'value' | 'onValueChange' | 'onFocus' | 'onBlur'
> & {
  // The input's accessible name. cmdk sets the input's id and
  // aria-labelledby itself, so a <label htmlFor> or an aria-label never
  // reaches it; this goes to cmdk's own (visually hidden) label instead.
  label?: string;
  value?: string;
  options?: AutocompleteOption[];
  onInputChange?: (value: string) => void;
};

const Autocomplete = ({
  label,
  placeholder,
  options = [],
  onInputChange,
  value,
  ...props
}: AutocompleteProps) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const [search, setSearch] = useState(value ?? '');
  const [showOptions, setShowOptions] = useState(false);

  // A new value from the parent replaces what is typed. Adjusted during
  // render rather than in an effect, so the input never shows a stale value.
  const [prevValue, setPrevValue] = useState(value);
  if (value !== prevValue) {
    setPrevValue(value);
    setSearch(value ?? '');
  }

  const filteredOptions = search
    ? options.filter((o) =>
        o.value.toLowerCase().includes(search.toLowerCase())
      )
    : options;

  const handleInput = (input: string) => {
    setSearch(input);
    setShowOptions(true);
    onInputChange?.(input);
  };

  const handleItemSelect = (selected: string) => {
    setShowOptions(false);
    setSearch(selected);
  };

  const handleFocus = () => {
    setShowOptions(true);
    if (!search) {
      setSearch(inputRef.current?.value ?? '');
    }
  };

  return (
    <div className="flex-row space-y-2">
      <Command
        label={label}
        shouldFilter={false}
        className="relative overflow-visible bg-transparent"
      >
        <CommandInputClean
          {...props}
          ref={inputRef}
          className="border-input placeholder:text-muted-foreground focus-visible:ring-ring flex h-9 w-full rounded-md border px-3 py-1 text-sm shadow-xs transition-colors focus-visible:ring-1 focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50"
          onValueChange={handleInput}
          value={search}
          placeholder={placeholder}
          onFocus={handleFocus}
          onBlur={() => setShowOptions(false)}
        />
        <div className={cn('absolute top-8 mt-2 overflow-visible')}>
          <div
            className={cn(
              'border-input bg-background animate-in fade-in-0 zoom-in-95 relative z-10 w-full overflow-hidden rounded-lg border',
              showOptions && filteredOptions.length > 0 ? 'block' : 'hidden'
            )}
            onMouseDown={(e) => e.preventDefault()}
          >
            <CommandList>
              <CommandGroup>
                {filteredOptions.map((o) => (
                  <OptionItem
                    key={o.key}
                    option={o}
                    onItemSelect={handleItemSelect}
                  />
                ))}
              </CommandGroup>
            </CommandList>
          </div>
        </div>
      </Command>
    </div>
  );
};

export default Autocomplete;
