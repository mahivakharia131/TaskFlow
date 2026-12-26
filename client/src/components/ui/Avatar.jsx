import React from 'react';
import { cn, getInitials } from '../../lib/utils';

const SIZE_MAP = {
  xs: 'h-5 w-5 text-[10px]',
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-10 w-10 text-sm',
  xl: 'h-14 w-14 text-lg',
};

export function Avatar({ user, name, color = '#1E3A5F', size = 'md', className, showTitle = true }) {
  const displayName = user?.fullName || name || 'User';
  const bg = user?.avatarColor || color;

  return (
    <span
      title={showTitle ? displayName : undefined}
      style={{ backgroundColor: bg }}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white select-none',
        SIZE_MAP[size],
        className
      )}
    >
      {getInitials(displayName)}
    </span>
  );
}

export function AvatarGroup({ users = [], max = 4, size = 'sm' }) {
  const visible = users.slice(0, max);
  const overflow = users.length - visible.length;

  return (
    <div className="flex items-center -space-x-1.5">
      {visible.map((u) => (
        <Avatar key={u.id} user={u} size={size} />
      ))}
      {overflow > 0 && (
        <span
          className={cn(
            'inline-flex shrink-0 items-center justify-center rounded-full bg-slate-100 font-semibold text-slate-600 ring-2 ring-white',
            SIZE_MAP[size]
          )}
        >
          +{overflow}
        </span>
      )}
    </div>
  );
}
