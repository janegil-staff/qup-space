// apps/web/src/components/ui/Avatar.js
import clsx from 'clsx';
import { initials } from '@/lib/format';

const palette = [
  'bg-indigo-100 text-indigo-700',
  'bg-sky-100 text-sky-700',
  'bg-teal-100 text-teal-700',
  'bg-amber-100 text-amber-800',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
  'bg-emerald-100 text-emerald-700',
];

function colourFor(seed = '') {
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return palette[h % palette.length];
}

const sizes = {
  xs: 'h-5 w-5 text-[9px]',
  sm: 'h-6 w-6 text-[10px]',
  md: 'h-8 w-8 text-xs',
  lg: 'h-10 w-10 text-sm',
};

export function Avatar({ user, size = 'md', className }) {
  const name = user?.name ?? '?';
  return user?.avatarUrl ? (
    <img
      src={user.avatarUrl}
      alt={name}
      className={clsx('rounded-full object-cover ring-2 ring-white', sizes[size], className)}
    />
  ) : (
    <span
      title={name}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-white',
        sizes[size],
        colourFor(user?.id ?? name),
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}

export function AvatarStack({ users = [], max = 3, size = 'sm' }) {
  const shown = users.slice(0, max);
  const rest = users.length - shown.length;
  return (
    <div className="flex -space-x-1.5">
      {shown.map((u) => (
        <Avatar key={u.id} user={u} size={size} />
      ))}
      {rest > 0 && (
        <span
          className={clsx(
            'inline-flex items-center justify-center rounded-full bg-slate-100 font-medium text-slate-600 ring-2 ring-white',
            sizes[size],
          )}
        >
          +{rest}
        </span>
      )}
    </div>
  );
}
