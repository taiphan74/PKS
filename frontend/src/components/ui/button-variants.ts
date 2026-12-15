import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control text-sm font-medium transition-[color,background-color,border-color,box-shadow,transform] duration-200 ease-soft motion-reduce:transition-none motion-safe:enabled:active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-brand-600 text-white shadow-action active:shadow-none hover:bg-brand-700 active:bg-brand-900',
        secondary:
          'bg-surface-subtle text-ink hover:bg-slate-200/80 border border-border',
        outline:
          'border border-border bg-surface text-ink hover:bg-surface-subtle hover:border-border-strong',
        ghost: 'text-ink-muted hover:bg-surface-subtle hover:text-ink',
        destructive: 'bg-rose-600 text-white hover:bg-rose-700 active:bg-rose-800',
      },
      size: {
        default: 'h-11 px-4 py-2',
        sm: 'h-11 px-3 text-xs',
        lg: 'h-12 px-5 text-base',
        icon: 'size-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);
