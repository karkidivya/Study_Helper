import * as React from 'react';
import { cn } from '@/lib/utils';

const field =
  'flex w-full rounded-lg border border-input bg-card px-3 py-2 text-sm shadow-[inset_0_1px_1px_hsl(222_40%_14%/0.03)] placeholder:text-muted-foreground/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50 transition-colors';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => <input ref={ref} className={cn(field, 'h-10', className)} {...props} />
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(field, 'min-h-[110px] leading-relaxed', className)} {...props} />
));
Textarea.displayName = 'Textarea';
