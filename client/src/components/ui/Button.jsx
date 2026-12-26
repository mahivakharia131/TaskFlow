import React from 'react';
import { cn } from '../../lib/utils';

const VARIANT_CLASSES = {
  primary:
    'bg-navy-700 text-white border border-navy-700 hover:bg-navy-800 hover:border-navy-800 shadow-xs disabled:opacity-50',
  secondary:
    'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-navy-900 hover:border-slate-300 shadow-xs disabled:opacity-50',
  ghost:
    'bg-transparent text-slate-600 border border-transparent hover:bg-slate-100 hover:text-navy-900 disabled:opacity-50',
  danger:
    'bg-rose-600 text-white border border-rose-600 hover:bg-rose-700 hover:border-rose-700 shadow-xs disabled:opacity-50',
  'danger-outline':
    'bg-white text-rose-600 border border-rose-200 hover:bg-rose-50 hover:border-rose-300 disabled:opacity-50',
};

const SIZE_CLASSES = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-9 px-3.5 text-sm gap-2',
  lg: 'h-10 px-4 text-sm gap-2',
  icon: 'h-8 w-8 p-0 justify-center',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap select-none',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
