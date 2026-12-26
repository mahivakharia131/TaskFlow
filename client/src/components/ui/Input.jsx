import React from 'react';
import { cn } from '../../lib/utils';

const baseControl =
  'w-full rounded-lg border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 transition-colors duration-150 hover:border-slate-300 focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15 disabled:bg-slate-50 disabled:text-slate-400';

export function Field({ label, htmlFor, error, hint, required, children, className }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="block text-xs font-medium text-slate-700"
        >
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs text-rose-600">{error}</p>
      ) : hint ? (
        <p className="text-xs text-slate-500">{hint}</p>
      ) : null}
    </div>
  );
}

export function Input({ className, error, ...props }) {
  return (
    <input
      className={cn(
        baseControl,
        'h-9 px-3',
        error && 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15',
        className
      )}
      aria-invalid={error ? 'true' : undefined}
      {...props}
    />
  );
}

export function Textarea({ className, error, rows = 3, ...props }) {
  return (
    <textarea
      rows={rows}
      className={cn(
        baseControl,
        'px-3 py-2 resize-y',
        error && 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15',
        className
      )}
      aria-invalid={error ? 'true' : undefined}
      {...props}
    />
  );
}

export function Select({ className, wrapperClassName = 'w-full', error, children, ...props }) {
  return (
    <div className={cn('relative', wrapperClassName)}>
      <select
        className={cn(
          baseControl,
          'h-9 px-3 pr-7 cursor-pointer',
          error && 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/15',
          className
        )}
        aria-invalid={error ? 'true' : undefined}
        {...props}
      >
        {children}
      </select>
    </div>
  );
}
