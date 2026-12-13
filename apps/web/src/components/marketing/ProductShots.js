// apps/web/src/components/marketing/ProductShots.js
// Static pictures of the product for the feature rows, drawn in the site's night palette.
import { AtSign, CheckCircle2, CircleDot, MessageSquare, UserPlus } from 'lucide-react';

const people = {
  ida: { name: 'Ida Berg', short: 'I', color: '#9d93ff' },
  jonas: { name: 'Jonas Lie', short: 'J', color: '#5eead4' },
  sara: { name: 'Sara Ali', short: 'S', color: '#ffb547' },
};

function Dot({ who, size = 28, ring }) {
  const p = people[who];
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full font-bold text-night-950"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.4,
        background: p.color,
        boxShadow: ring ? `0 0 0 2px #17143a, 0 0 0 4px ${p.color}` : undefined,
      }}
    >
      {p.short}
    </span>
  );
}

/** A task open by two people at once, with a comment thread. */
export function TaskShot() {
  return (
    <div
      aria-hidden
      className="rounded-[20px] border border-white/10 bg-night-900 p-6 shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)]"
    >
      <div className="flex items-center gap-3 text-[12px] text-haze-dim">
        <span className="font-mono">WEB-21</span>
        <span className="rounded-md bg-signal/15 px-2 py-0.5 font-medium text-signal">
          In progress
        </span>
        <span className="ml-auto flex items-center -space-x-1.5">
          <Dot who="ida" size={24} ring />
          <Dot who="jonas" size={24} ring />
        </span>
      </div>
      <h3 className="mt-4 text-[19px] font-semibold leading-snug text-paper">
        Drag tasks between projects
      </h3>
      <p className="mt-2 text-[13.5px] leading-relaxed text-haze">
        Dropping a task on a project in the sidebar moves it there and gives it a new key.
      </p>

      <div className="mt-6 space-y-4 border-t border-white/10 pt-5">
        <div className="flex gap-3">
          <Dot who="sara" />
          <div className="min-w-0 text-[13px]">
            <p className="text-haze-dim">
              <span className="font-semibold text-paper">Sara Ali</span>
              <span className="ml-2">10 min ago</span>
            </p>
            <p className="mt-1 text-haze">Should subtasks move with it?</p>
          </div>
        </div>
        <div className="flex gap-3">
          <Dot who="ida" />
          <div className="min-w-0 text-[13px]">
            <p className="text-haze-dim">
              <span className="font-semibold text-paper">Ida Berg</span>
              <span className="ml-2">just now</span>
            </p>
            <p className="mt-1 text-haze">Yes, they keep their order too.</p>
          </div>
        </div>
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-night-950/60 px-3 py-2.5 text-[13px] text-haze-dim">
          <Dot who="jonas" size={22} />
          <span>Jonas is writing a comment</span>
          <span className="ml-auto flex gap-1" aria-hidden>
            <span className="h-1.5 w-1.5 rounded-full bg-haze-dim" />
            <span className="h-1.5 w-1.5 rounded-full bg-haze-dim/70" />
            <span className="h-1.5 w-1.5 rounded-full bg-haze-dim/40" />
          </span>
        </div>
      </div>
    </div>
  );
}

const inbox = [
  {
    icon: UserPlus,
    who: 'ida',
    text: (
      <>
        <b>Ida</b> assigned you <b>WEB-31</b> Onboarding checklist
      </>
    ),
    time: '2m',
    unread: true,
  },
  {
    icon: MessageSquare,
    who: 'sara',
    text: (
      <>
        <b>Sara</b> commented on <b>WEB-21</b>: “Should subtasks move with it?”
      </>
    ),
    time: '10m',
    unread: true,
  },
  {
    icon: CircleDot,
    who: 'jonas',
    text: (
      <>
        <b>Jonas</b> moved <b>APP-7</b> to In review
      </>
    ),
    time: '1h',
  },
  {
    icon: CheckCircle2,
    who: 'ida',
    text: (
      <>
        <b>Ida</b> finished <b>WEB-18</b> Invite links with roles
      </>
    ),
    time: '3h',
  },
  {
    icon: AtSign,
    who: 'sara',
    text: (
      <>
        <b>Sara</b> invited you to <b>Northwind</b> as a member
      </>
    ),
    time: 'Mon',
  },
];

/** The inbox: what needs you, newest first. */
export function InboxShot() {
  return (
    <div
      aria-hidden
      className="overflow-hidden rounded-[20px] border border-white/10 bg-night-900 shadow-[0_40px_80px_-30px_rgba(0,0,0,.8)]"
    >
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
        <p className="text-[15px] font-semibold text-paper">Inbox</p>
        <span className="rounded-full bg-iris px-2 py-0.5 text-[11px] font-semibold text-white">
          2 new
        </span>
      </div>
      <ul>
        {inbox.map((n, i) => (
          <li
            key={i}
            className={`flex items-start gap-3 px-5 py-3.5 ${i > 0 ? 'border-t border-white/[.06]' : ''} ${n.unread ? 'bg-iris/[.07]' : ''}`}
          >
            <Dot who={n.who} size={26} />
            <p className="min-w-0 flex-1 text-[13px] leading-snug text-haze [&_b]:font-semibold [&_b]:text-paper">
              {n.text}
            </p>
            <span className="flex shrink-0 items-center gap-2 text-[11.5px] text-haze-dim">
              {n.time}
              <span
                className={`h-2 w-2 rounded-full ${n.unread ? 'bg-iris-soft' : 'bg-transparent'}`}
              />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
