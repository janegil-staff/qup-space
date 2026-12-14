// apps/web/src/components/Presence.js
'use client';

import clsx from 'clsx';
import { Avatar } from './ui/Avatar';
import { useAuth } from '@/lib/auth';
import { useRealtimeStatus } from '@/lib/realtime';

/** "Live" when the socket is connected, "Reconnecting…" otherwise. */
export function LiveBadge() {
  const status = useRealtimeStatus();
  const live = status === 'live';
  return (
    <span
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset',
        live
          ? 'bg-emerald-500/10 text-emerald-300 ring-emerald-400/25'
          : 'bg-amber-500/10 text-amber-300 ring-amber-400/25',
      )}
      title={live ? 'Changes from others appear instantly' : 'Trying to reconnect'}
    >
      <span className="relative flex h-1.5 w-1.5">
        {live && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={clsx(
            'relative inline-flex h-1.5 w-1.5 rounded-full',
            live ? 'bg-emerald-500' : 'bg-amber-500',
          )}
        />
      </span>
      {live ? 'Live' : 'Reconnecting…'}
    </span>
  );
}

/** Avatars of everyone viewing this page right now (you last). */
export function PresenceStack({ users, max = 4 }) {
  const { user: me } = useAuth();
  const others = users.filter((u) => u.id !== me?.id);
  if (others.length === 0) return null;
  const shown = others.slice(0, max);
  const names = others.map((u) => u.name.split(' ')[0]);
  const label =
    names.length === 1
      ? `${names[0]} is here`
      : `${names.slice(0, -1).join(', ')} and ${names.at(-1)} are here`;

  return (
    <div className="flex items-center gap-2" title={label}>
      <div className="flex -space-x-1.5">
        {shown.map((u) => (
          <span key={u.id} className="relative">
            <Avatar user={u} size="md" />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-panel" />
          </span>
        ))}
        {others.length > max && (
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[.06] text-xs font-medium text-fg-2 ring-2 ring-panel">
            +{others.length - max}
          </span>
        )}
      </div>
      <span className="hidden text-[13px] text-fg-3 xl:inline">{label}</span>
    </div>
  );
}
