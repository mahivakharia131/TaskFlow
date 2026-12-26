import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { cn } from '../../lib/utils';

const STYLES = {
  success: {
    icon: CheckCircle2,
    classes: 'border-emerald-200 bg-white text-slate-800',
    iconClass: 'text-emerald-600',
  },
  error: {
    icon: AlertCircle,
    classes: 'border-rose-200 bg-white text-slate-800',
    iconClass: 'text-rose-600',
  },
  info: {
    icon: Info,
    classes: 'border-slate-200 bg-white text-slate-800',
    iconClass: 'text-navy-700',
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 lg:left-64 z-[60] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 pointer-events-none">
      {toasts.map((toast) => {
        const cfg = STYLES[toast.type] || STYLES.success;
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className={cn(
              'pointer-events-auto flex items-center gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm shadow-lg',
              cfg.classes
            )}
          >
            <Icon className={cn('h-4 w-4 shrink-0', cfg.iconClass)} />
            <span className="flex-1 text-xs font-medium">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
