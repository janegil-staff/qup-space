// apps/web/src/app/page.js
import { CalendarClock, GitBranch, History, ListChecks, ShieldCheck, Tags } from 'lucide-react';
import Link from 'next/link';
import { LiveBoard } from '@/components/marketing/LiveBoard';
import { PhonePreview } from '@/components/marketing/PhonePreview';
import { InboxShot, TaskShot } from '@/components/marketing/ProductShots';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { TryDemoButton } from '@/components/TryDemoButton';
import { SITE_NAME } from '@/lib/site';

export const metadata = {
  title: { absolute: `${SITE_NAME}: a shared board for small teams` },
  description:
    'Qup Space is a shared board for small teams. When someone moves a task, everyone sees it land, on the web and on their phone. Free to use.',
  alternates: { canonical: '/' },
};

const rows = [
  {
    title: 'Everyone looks at the same board',
    text: 'Changes appear for the whole team the moment they happen. You can see who is online, who is in the same project and who is writing a comment, so nobody has to ask what the latest is.',
    shot: <TaskShot />,
  },
  {
    title: 'One inbox for what needs you',
    text: 'Assignments, status changes and comments land in a single inbox, newest first. Read them there, or open the task they belong to in one click.',
    shot: <InboxShot />,
  },
  {
    title: 'Your phone knows what is due',
    text: 'The iOS and Android apps send a short reminder in the morning for tasks due today. Everything else reaches your phone only if you turn it on.',
    shot: (
      <div className="flex justify-center py-6">
        <PhonePreview />
      </div>
    ),
  },
];

const extras = [
  {
    icon: ShieldCheck,
    title: 'Roles that fit real teams',
    text: 'Owners, admins, members and guests. Guests can read and comment but not change the plan.',
  },
  {
    icon: GitBranch,
    title: 'Subtasks',
    text: 'Break a task into steps and see the progress on its card.',
  },
  {
    icon: History,
    title: 'Full history',
    text: 'Every change to a task is kept, with who made it and when.',
  },
  {
    icon: CalendarClock,
    title: 'Due dates and priorities',
    text: 'Sort out what matters this week without a separate planning tool.',
  },
  {
    icon: Tags,
    title: 'Labels and filters',
    text: 'Filter a board by person, priority, label or text in a second.',
  },
  {
    icon: ListChecks,
    title: 'My tasks',
    text: 'Everything assigned to you across projects, soonest due first.',
  },
];

const steps = [
  {
    title: 'Create a workspace',
    text: 'Give it a name. Your first project is ready straight away.',
  },
  { title: 'Invite your team', text: 'Send invites by email and pick a role for each person.' },
  { title: 'Move work together', text: 'Add tasks, drag them along, and watch the board keep up.' },
];

const faqs = [
  {
    q: 'What does it cost?',
    a: 'Nothing. Qup Space is free to use, with no paid plans and no card needed to sign up.',
  },
  {
    q: 'Who is it for?',
    a: 'Small teams who want something lighter than enterprise tools: startups, agencies, student groups, volunteers and anyone who plans work with other people.',
  },
  {
    q: 'Is there a mobile app?',
    a: 'Yes. The iOS and Android apps have the same workspaces and boards as the web, plus push notifications that you choose.',
  },
  {
    q: 'Where is my data stored?',
    a: 'In the EU, in Frankfurt. Passwords are hashed, sessions use short-lived tokens and all traffic is encrypted. You can download your data or delete your account at any time.',
  },
];

function PrimaryButton({ href, children }) {
  return (
    <Link
      href={href}
      className="inline-flex h-12 items-center rounded-xl bg-iris px-6 text-[15px] font-semibold text-white shadow-[0_10px_30px_-10px_rgba(109,94,252,.9)] transition-colors hover:bg-[#7d70ff] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-iris-soft"
    >
      {children}
    </Link>
  );
}

export default function LandingPage() {
  return (
    <div className="bg-night-950 text-paper">
      <SiteHeader dark />

      <main>
        {/* Hero: the live board is the one thing that moves on this page */}
        <section className="relative overflow-hidden pb-24 pt-32 sm:pt-40 lg:pb-32">
          <div
            aria-hidden
            className="pointer-events-none absolute right-[-10%] top-[8%] h-[720px] w-[900px] rounded-full opacity-50 blur-[120px]"
            style={{ background: 'radial-gradient(closest-side, #4c3fd6, transparent)' }}
          />

          <div className="relative mx-auto grid max-w-7xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-10">
            <div className="max-w-xl">
              <h1 className="display text-[56px] font-semibold text-paper sm:text-[80px] xl:text-[92px]">
                Watch the work move.
              </h1>
              <p className="mt-7 max-w-md text-lg leading-relaxed text-haze">
                Qup Space is a shared board for small teams. When someone drags a task, everyone
                sees it land, on the web and on their phone.
              </p>
              <div className="mt-10 flex flex-wrap items-center gap-3">
                <PrimaryButton href="/register">Create a free workspace</PrimaryButton>
                <TryDemoButton className="h-12 px-5 text-[15px]" />
                <Link
                  href="/login"
                  className="inline-flex h-12 items-center rounded-xl px-5 text-[15px] font-medium text-haze transition-colors hover:text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-iris-soft"
                >
                  Log in
                </Link>
              </div>
              <p className="mt-5 text-sm text-haze-dim">Free to use. No card needed.</p>
            </div>

            <div className="relative lg:-mr-8 xl:-mr-20">
              <div className="[perspective:1800px]">
                <div className="overflow-hidden rounded-[22px] border border-white/10 bg-night-900/90 shadow-[0_60px_120px_-40px_rgba(0,0,0,.9)] backdrop-blur lg:[transform:rotateY(-11deg)_rotateX(5deg)]">
                  <div className="flex items-center gap-4 border-b border-white/10 px-5 py-4">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-iris text-xs font-bold text-white">
                      N
                    </span>
                    <div className="min-w-0">
                      <p className="text-[11px] text-haze-dim">Northwind</p>
                      <p className="text-sm font-semibold text-paper">Website</p>
                    </div>
                    <div className="ml-auto flex items-center gap-2 text-xs text-haze">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 motion-safe:animate-ping" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                      </span>
                      3 people here
                    </div>
                  </div>
                  <div className="p-4 sm:p-5">
                    <LiveBoard />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Three things it does well */}
        <section id="features" className="scroll-mt-20 border-t border-white/[.06]">
          {rows.map((row, i) => (
            <div
              key={row.title}
              className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-24 lg:py-28"
            >
              <div className={i % 2 ? 'lg:order-2' : undefined}>
                <h2 className="display max-w-md text-[40px] font-semibold sm:text-[52px]">
                  {row.title}
                </h2>
                <p className="mt-6 max-w-md text-[17px] leading-relaxed text-haze">{row.text}</p>
              </div>
              <div id={i === 2 ? 'mobile' : undefined} className="scroll-mt-24">
                {row.shot}
              </div>
            </div>
          ))}
        </section>

        {/* Everything else, quietly */}
        <section className="border-t border-white/[.06]">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <h2 className="display max-w-xl text-[36px] font-semibold sm:text-[44px]">
              Also in every workspace
            </h2>
            <dl className="mt-14 grid gap-x-16 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {extras.map(({ icon: Icon, title, text }) => (
                <div key={title} className="border-t border-white/10 pt-6">
                  <dt className="flex items-center gap-3 text-[16px] font-semibold text-paper">
                    <Icon className="h-5 w-5 text-iris-soft" strokeWidth={1.8} />
                    {title}
                  </dt>
                  <dd className="mt-2 text-[15px] leading-relaxed text-haze">{text}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* Getting started really is three steps in order */}
        <section className="border-t border-white/[.06] bg-night-900/40">
          <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
            <h2 className="display text-[36px] font-semibold sm:text-[44px]">Start in a minute</h2>
            <ol className="relative mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
              <span
                aria-hidden
                className="absolute left-5 right-[16%] top-5 hidden h-px bg-gradient-to-r from-iris/70 to-white/10 md:block"
              />
              {steps.map((s, i) => (
                <li key={s.title} className="relative">
                  <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-iris text-sm font-bold text-white ring-8 ring-night-950">
                    {i + 1}
                  </span>
                  <h3 className="mt-6 text-lg font-semibold text-paper">{s.title}</h3>
                  <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-haze">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 border-t border-white/[.06]">
          <div className="mx-auto grid max-w-7xl gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:py-28">
            <h2 className="display text-[36px] font-semibold sm:text-[44px]">Questions</h2>
            <div className="divide-y divide-white/10 border-y border-white/10">
              {faqs.map((f) => (
                <details
                  key={f.q}
                  className="group py-6 [&_summary::-webkit-details-marker]:hidden"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded text-[17px] font-medium text-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-iris-soft">
                    {f.q}
                    <span
                      aria-hidden
                      className="relative h-4 w-4 shrink-0 text-haze-dim before:absolute before:left-0 before:top-1/2 before:h-px before:w-4 before:bg-current after:absolute after:left-1/2 after:top-0 after:h-4 after:w-px after:bg-current after:transition-transform group-open:after:scale-y-0"
                    />
                  </summary>
                  <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-haze">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Closing */}
        <section className="relative overflow-hidden border-t border-white/[.06]">
          <div
            aria-hidden
            className="pointer-events-none absolute bottom-[-60%] left-1/2 h-[600px] w-[1100px] -translate-x-1/2 rounded-full opacity-40 blur-[120px]"
            style={{ background: 'radial-gradient(closest-side, #4c3fd6, transparent)' }}
          />
          <div className="relative mx-auto max-w-7xl px-5 py-28 sm:px-8 lg:py-36">
            <h2 className="display max-w-4xl text-[52px] font-semibold sm:text-[80px]">
              Give your team one calm place to plan.
            </h2>
            <div className="mt-10">
              <div className="flex flex-wrap gap-3">
                <PrimaryButton href="/register">Create a free workspace</PrimaryButton>
                <TryDemoButton className="h-12 px-5 text-[15px]">
                  Look around the demo first
                </TryDemoButton>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter dark />
    </div>
  );
}
