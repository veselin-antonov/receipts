import { formatDate, type FormatOptions } from 'date-fns';
import { CalendarDaysIcon } from 'lucide-react';
import { useState } from 'react';
import type { Locale, Matcher } from 'react-day-picker';

import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export interface DatePickerProps {
  placeholder?: string;
  onSelect: (date: Date | undefined) => void;
  // A date-fns format for the picked date on the button.
  format?: string;
  formatOptions?: FormatOptions;
  isInvalid?: boolean;
  locale?: Partial<Locale>;
  disabled?: Matcher | Matcher[];
}

export function DatePicker({
  placeholder,
  onSelect,
  format = 'PPP',
  formatOptions,
  isInvalid,
  locale,
  disabled,
}: DatePickerProps) {
  const [date, setDate] = useState<Date>();
  const [open, setOpen] = useState(false);

  const handleSelect = (picked: Date | undefined) => {
    setDate(picked);
    onSelect(picked);
    // Close once a day is picked, so the calendar doesn't keep covering the
    // rest of the form (D20).
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={'outline'}
          className={cn(
            'justify-start pl-3 text-left font-normal',
            !date && 'text-muted-foreground'
          )}
          aria-invalid={isInvalid}
        >
          <CalendarDaysIcon className="mr-2 h-4 w-4" />
          {date ? (
            formatDate(date, format, formatOptions)
          ) : (
            <span>{placeholder}</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={date}
          autoFocus
          onSelect={handleSelect}
          locale={locale}
          disabled={disabled}
        />
      </PopoverContent>
    </Popover>
  );
}
