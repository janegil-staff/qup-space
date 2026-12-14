// apps/web/src/components/marketing/PhonePreview.js
import { Bell, CalendarDays, CheckCircle2, Circle } from 'lucide-react';
import { PriorityIcon } from '@/components/ui/Priority';

const tasks = [
  { key: 'WEB-21', title: 'Drag and drop between projects', priority: 'high', due: 'Today' },
  { key: 'APP-7', title: 'Push for comments', priority: 'medium', due: 'Thu' },
  { key: 'WEB-24', title: 'Pricing page copy', priority: 'medium', due: 'Fri' },
  { key: 'WEB-15', title: 'Activity timeline', priority: 'low', done: true },
];

/** A static phone showing "My tasks" in the dark mobile app, with a push notification on top. */
export function PhonePreview() {
  return (
    <div aria-hidden className="relative mx-auto w-[270px]">
      <div className="absolute -inset-x-6 top-10 z-10 rounded-2xl bg-[#26214f]/90 p-3 shadow-float ring-1 ring-white/10 backdrop-blur-md">
        <div className="flex items-start gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-iris text-white">
            <Bell className="h-4 w-4" />
          </span>
          <div className="min-w-0 text-[12px] leading-snug">
            <p className="flex justify-between font-semibold text-paper">
              Qup Space <span className="font-normal text-haze-dim">now</span>
            </p>
            <p className="text-haze">Ida assigned you WEB-21 · Drag and drop between projects</p>
          </div>
        </div>
      </div>

      <div className="rounded-[2.6rem] bg-[#05040f] p-2.5 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.9)] ring-1 ring-white/10">
        <div className="overflow-hidden rounded-[2.1rem] bg-surface">
          <div className="flex justify-center pt-2.5">
            <span className="h-5 w-24 rounded-full bg-[#05040f]" />
          </div>
          <div className="px-4 pb-6 pt-14">
            <p className="text-[11px] font-medium text-fg-3">Northwind</p>
            <p className="text-[22px] font-extrabold tracking-[-0.03em] text-fg">My tasks</p>
            <div className="mt-4 space-y-2">
              {tasks.map((t) => (
                <div
                  key={t.key}
                  className="flex items-start gap-2.5 rounded-xl bg-panel p-3 shadow-lift ring-1 ring-line"
                >
                  {t.done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-fg-4" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p
                      className={
                        t.done
                          ? 'text-[12.5px] font-medium text-fg-3 line-through'
                          : 'text-[12.5px] font-medium text-fg'
                      }
                    >
                      {t.title}
                    </p>
                    <div className="mt-1 flex items-center gap-2 text-[10.5px] text-fg-3">
                      <PriorityIcon priority={t.priority} className="h-3 w-3" />
                      <span className="font-mono">{t.key}</span>
                      {t.due && (
                        <span
                          className={
                            t.due === 'Today'
                              ? 'ml-auto flex items-center gap-1 font-medium text-signal'
                              : 'ml-auto flex items-center gap-1'
                          }
                        >
                          <CalendarDays className="h-3 w-3" /> {t.due}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
