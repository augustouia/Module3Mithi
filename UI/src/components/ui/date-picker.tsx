/**
 * Date Picker Component
 * Simple date picker using native input with date type
 */

'use client';

import { forwardRef } from 'react';
import { cn } from '@/lib/utils';

interface DatePickerProps extends React.InputHTMLAttributes<HTMLInputElement> {
  selected?: Date;
  onSelect?: (date: Date | undefined) => void;
  placeholder?: string;
}

const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  ({ className, selected, onSelect, placeholder, ...props }, ref) => {
    return (
      <input
        type="date"
        ref={ref}
        className={cn(
          'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          className
        )}
        value={selected ? selected.toISOString().split('T')[0] : ''}
        onChange={(e) => {
          const value = e.target.value;
          onSelect?.(value ? new Date(value + 'T00:00:00') : undefined);
        }}
        placeholder={placeholder}
        {...props}
      />
    );
  }
);

DatePicker.displayName = 'DatePicker';

export { DatePicker };