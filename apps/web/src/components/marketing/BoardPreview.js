// apps/web/src/components/marketing/BoardPreview.js
import { CalendarDays, MessageSquare, Plus } from 'lucide-react';
import { Avatar, AvatarStack } from '@/components/ui/Avatar';
import { LogoMark } from '@/components/ui/Logo';
import { PriorityIcon } from '@/components/ui/Priority';

const people = {
  ida: { id: 'ida', name: 'Ida Berg' },
  jonas: { id: 'jonas', name: 'Jonas Lie' },
  sara: { id: 'sara', name: 'Sara Ali' },
  mats: { id: 'mats', name: 'Mats Holm' },
};

const columns = [
  {
    name: 'To do',
    dot: 'bg-slate-400',
    tasks: [
      { key: 'WEB-24', title: 'Pricing page copy', priority: 'medium', who: 'sara', due: 'Fri' },
      { key: 'WEB-27', title: 'Empty states for inbox', priority: 'low', who: 'mats' },
      { key: 'APP-9', title: 'Dark mode on iOS', priority: 'none', who: 'jonas', comments: 2 },
    ],
  },
  {
    name: 'In progress',
    dot: 'bg-amber-400',
    tasks: [
      {
        key: 'WEB-21',
        title: 'Drag and drop between projects',
        priority: 'high',
        who: 'ida',
        due: 'Today',
        comments: 5,
        live: true,
      },
      { key: 'APP-7', title: 'Push for comments', priority: 'medium', who: 'jonas', due: 'Thu' },
    ],
  },
  {
    name: 'Done',
    dot: 'bg-emerald-500',
    tasks: [
      { key: 'WEB-18', title: 'Invite links with roles', priority: 'urgent', who: 'sara' },
      { key: 'WEB-15', title: 'Activity timeline', priority: 'low', who: 'mats', comments: 3 },
    ],
  },
];

/** A static picture of the board, drawn with the app's own components. */
export function BoardPreview() {
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-2xl bg-white text-left shadow-[0_40px_80px_-24px_rgb(0_0_0/0.55)] ring-1 ring-white/10"
    >
      <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="mx-auto rounded-md bg-white px-10 py-1 text-[11px] text-slate-400 ring-1 ring-slate-200">
          space.qupda.com
        </span>
      </div>

      <div className="flex">
        <div className="hidden w-48 shrink-0 flex-col gap-1 bg-ink-950 p-3 text-[12px] lg:flex">
          <div className="mb-3 flex items-center gap-2 px-1.5 py-1">
            <LogoMark className="h-6 w-6" />
            <span className="font-semibold text-white">Northwind</span>
          </div>
          {['My tasks', 'Inbox', 'Members'].map((l) => (
            <span key={l} className="rounded-md px-2 py-1.5 text-ink-300">
              {l}
            </span>
          ))}
          <span className="mt-4 px-2 text-[10px] font-semibold uppercase tracking-wider text-ink-400">
            Projects
          </span>
          <span className="flex items-center gap-2 rounded-md bg-white/10 px-2 py-1.5 font-medium text-white">
            <span className="h-2 w-2 rounded-sm bg-brand-500" /> Website
          </span>
          <span className="flex items-center gap-2 rounded-md px-2 py-1.5 text-ink-300">
            <span className="h-2 w-2 rounded-sm bg-teal-400" /> Mobile app
          </span>
        </div>

        <div className="min-w-0 flex-1 bg-canvas">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-3">
            <div>
              <p className="text-[11px] text-slate-400">Northwind / Projects</p>
              <p className="text-sm font-semibold text-slate-900">Website</p>
            </div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                </span>
                3 online
              </span>
              <AvatarStack users={[people.ida, people.jonas, people.sara]} size="sm" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3">
            {columns.map((col, i) => (
              <div key={col.name} className={i === 2 ? 'hidden sm:block' : undefined}>
                <div className="mb-2 flex items-center gap-2 px-1 text-[12px] font-medium text-slate-600">
                  <span className={`h-2 w-2 rounded-full ${col.dot}`} />
                  {col.name}
                  <span className="text-slate-400">{col.tasks.length}</span>
                  <Plus className="ml-auto h-3.5 w-3.5 text-slate-400" />
                </div>
                <div className="space-y-2">
                  {col.tasks.map((t) => (
                    <div
                      key={t.key}
                      className={
                        t.live
                          ? 'rounded-lg bg-white p-2.5 shadow-pop ring-2 ring-brand-500/70'
                          : 'rounded-lg bg-white p-2.5 shadow-card ring-1 ring-slate-200/70'
                      }
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                        <PriorityIcon priority={t.priority} className="h-3.5 w-3.5" />
                        <span className="whitespace-nowrap font-mono">{t.key}</span>
                        {t.live && (
                          <span className="ml-auto hidden whitespace-nowrap rounded bg-brand-50 px-1.5 py-0.5 font-medium text-brand-700 sm:inline">
                            Ida is editing
                          </span>
                        )}
                      </div>
                      <p
                        className={
                          col.name === 'Done'
                            ? 'mt-1 text-[12px] font-medium leading-snug text-slate-400 line-through'
                            : 'mt-1 text-[12px] font-medium leading-snug text-slate-800'
                        }
                      >
                        {t.title}
                      </p>
                      <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-400">
                        {t.due && (
                          <span
                            className={
                              t.due === 'Today'
                                ? 'flex items-center gap-1 font-medium text-amber-600'
                                : 'flex items-center gap-1'
                            }
                          >
                            <CalendarDays className="h-3 w-3" /> {t.due}
                          </span>
                        )}
                        {t.comments && (
                          <span className="flex items-center gap-1">
                            <MessageSquare className="h-3 w-3" /> {t.comments}
                          </span>
                        )}
                        <Avatar user={people[t.who]} size="xs" className="ml-auto" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
