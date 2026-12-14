// apps/web/src/components/ui/Avatar.js
import clsx from 'clsx';
import { initials } from '@/lib/format';

// Solid fills (not translucent) so overlapping avatars in a stack stay clean.
const palette = [
  'bg-[#3a3290] text-[#d4cfff]',
  'bg-[#10405e] text-[#9ddcff]',
  'bg-[#0f4a45] text-[#8ff0dc]',
  'bg-[#5a3d0e] text-[#ffd08a]',
  'bg-[#5c1f33] text-[#ffb3c2]',
  'bg-[#47277a] text-[#dac8ff]',
  'bg-[#14472f] text-[#94efb9]',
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
      className={clsx('rounded-full object-cover ring-2 ring-panel', sizes[size], className)}
    />
  ) : (
    <span
      title={name}
      className={clsx(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold ring-2 ring-panel',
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
            'inline-flex items-center justify-center rounded-full bg-white/[.06] font-medium text-fg-2 ring-2 ring-panel',
            sizes[size],
          )}
        >
          +{rest}
        </span>
      )}
    </div>
  );
}
