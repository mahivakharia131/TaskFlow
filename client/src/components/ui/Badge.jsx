import React from 'react';
import { cn, STATUS_META, PRIORITY_META, ROLE_META } from '../../lib/utils';

export function Badge({ children, className }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        className
      )}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }) {
  const meta = STATUS_META[status] || STATUS_META.todo;
  return (
    <Badge className={cn(meta.badgeClass, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} />
      {meta.label}
    </Badge>
  );
}

export function PriorityBadge({ priority, className }) {
  const meta = PRIORITY_META[priority] || PRIORITY_META.medium;
  return (
    <Badge className={cn(meta.badgeClass, className)}>
      <span className={cn('h-1.5 w-1.5 rounded-full', meta.dotClass)} />
      {meta.label}
    </Badge>
  );
}

export function RoleBadge({ role, className }) {
  const meta = ROLE_META[role] || ROLE_META.member;
  return <Badge className={cn(meta.badgeClass, className)}>{meta.label}</Badge>;
}
