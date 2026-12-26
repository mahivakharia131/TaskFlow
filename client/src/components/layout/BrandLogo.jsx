import React from 'react';
import { CheckSquare } from 'lucide-react';
import { cn } from '../../lib/utils';

export function BrandLogo({ className, compact = false }) {
  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy-700 text-white shadow-xs">
        <CheckSquare className="h-4.5 w-4.5 stroke-[2.2]" />
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-sm font-bold tracking-tight text-navy-900">TaskFlow</span>
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wider text-slate-400">
            Workspace
          </span>
        </div>
      )}
    </div>
  );
}
