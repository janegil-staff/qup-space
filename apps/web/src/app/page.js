// apps/web/src/app/page.js
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  History,
  KanbanSquare,
  Plus,
  Radio,
  Smartphone,
  UsersRound,
} from 'lucide-react';
import Link from 'next/link';
import { BoardPreview } from '@/components/marketing/BoardPreview';
import { PhonePreview } from '@/components/marketing/PhonePreview';
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';
import { SITE_NAME, SITE_TAGLINE } from '@/lib/site';

export const metadata = {
  title: { absolute: `${SITE_NAME} · Plan, track and ship together` },
  description:
    'Qup Space brings projects, boards and tasks into one calm workspace for small teams — on the web, iOS and Android. Free while in beta.',
  alternates: { canonical: '/' },
};

const features = [
  {
    icon: KanbanSquare,
    title: 'Boards that keep up',
    text: 'Drag tasks between columns, set priorities and due dates, and break big work into subtasks.',
  },
  {
    icon: Radio,
    title: 'Real-time by default',
    text: 'Changes show up for everyone instantly. See who is online and who is looking at the same project.',
  },
  {
    icon: UsersRound,
    title: 'Workspaces and roles',
    text: 'Invite your team by email. Owners, admins, members and guests each see exactly what they should.',
  },
  {
    icon: Bell,
    title: 'An inbox, not a firehose',
    text: 'Assignments, status changes and comments land in one inbox. Choose what reaches your phone.',
  },
  {
    icon: History,
    title: 'Comments and history',
    text: 'Discuss work where it lives, and see every change to a task in a clear timeline.',
  },
  {
    icon: Smartphone,
    title: 'A real mobile app',
    text: 'Native apps for iOS and Android with push notifications and a “Due today” reminder each morning.',
  },
];

const steps = [
  {
    title: 'Create a workspace',
    text: 'One for your team, your side project or your household. It takes ten seconds.',
  },
  {
    title: 'Invite people',
    text: 'Send invites by email and pick a role for each person. They join with one click.',
  },
  {
    title: 'Plan and ship',
    text: 'Add projects, fill the board and watch work move — together, in real time.',
  },
];

const faqs = [
  {
    q: 'What does it cost?',
    a: 'Nothing. Qup Space is free while it is in beta, with no credit card and no trial clock. If paid plans arrive later, there will still be a free plan, and you will hear about it well in advance.',
  },
  {
    q: 'Who is it for?',
    a: 'Small teams who want something lighter than enterprise tools: startups, agencies, student groups, volunteers and anyone who plans work with other people.',
  },
  {
    q: 'Is there a mobile app?',
    a: 'Yes. The iOS and Android apps have the same projects and tasks as the web, plus push notifications for assignments, comments and tasks due today.',
  },
  {
    q: 'Where is my data stored?',
    a: 'In the EU (Frankfurt). Passwords are hashed, sessions use short-lived tokens, and all traffic is encrypted. Read the privacy policy for the details.',
  },
];

export default function LandingPage() {
  return (
    <>
      <SiteHeader dark />

      <main>
        {/* Hero */}
        <section className="relative overflow-hidden bg-ink-950 pt-32 sm:pt-40">
          <div
            className="pointer-events-none absolute -left-40 -top-32 h-[560px] w-[560px] rounded-full opacity-40 blur-3xl"
            style={{ background: 'radial-gradient(closest-side, #6366f1, transparent)' }}
          />
          <div
            className="pointer-events-none absolute right-[-160px] top-24 h-[480px] w-[480px] rounded-full opacity-25 blur-3xl"
            style={{ background: 'radial-gradient(closest-side, #0ea5e9, transparent)' }}
          />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(rgb(255 255 255) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255) 1px, transparent 1px)',
              backgroundSize: '56px 56px',
              maskImage: 'radial-gradient(ellipse at top, black 30%, transparent 70%)',
            }}
          />

          {/* White strip behind the lower part of the board, so it sits across both sections */}
          <div className="absolute inset-x-0 bottom-0 h-28 bg-white sm:h-44" />

          <div className="relative mx-auto max-w-6xl px-5 text-center sm:px-8">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs font-medium text-ink-300 ring-1 ring-inset ring-white/10">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Free while in beta
            </span>
            <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-6xl">
              Plan, track and ship together,{' '}
              <span className="bg-gradient-to-r from-brand-200 to-sky-300 bg-clip-text text-transparent">
                in one calm space.
              </span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-ink-300 sm:text-lg">
              Projects, boards and tasks for small teams, with real-time updates on the web and your
              phone. No clutter, no setup, no bill.
            </p>
            <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/register"
                className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-600 px-6 text-[15px] font-medium text-white shadow-lg shadow-brand-600/30 transition-colors hover:bg-brand-500"
              >
                Get started free <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/login"
                className="inline-flex h-12 items-center rounded-xl px-6 text-[15px] font-medium text-ink-300 ring-1 ring-inset ring-white/15 transition-colors hover:bg-white/5 hover:text-white"
              >
                Log in
              </Link>
            </div>
            <p className="mt-4 text-xs text-ink-400">No credit card · Web, iOS and Android</p>

            <div className="relative mx-auto mt-16 max-w-5xl sm:mt-20">
              <BoardPreview />
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 bg-white pb-24 pt-20 sm:pb-28 sm:pt-24">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold text-brand-600">Everything in one place</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                The parts of Notion, Linear and Trello your team actually uses.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-500">
                Qup Space keeps the essentials and drops the setup. Everyone knows what to do next,
                and nobody has to ask for a status update.
              </p>
            </div>
            <div className="mt-14 grid gap-px overflow-hidden rounded-2xl bg-slate-200 ring-1 ring-slate-200 sm:grid-cols-2 lg:grid-cols-3">
              {features.map(({ icon: Icon, title, text }) => (
                <div key={title} className="bg-white p-7">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-5 text-[15px] font-semibold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="bg-canvas py-24 sm:py-28">
          <div className="mx-auto max-w-6xl px-5 sm:px-8">
            <h2 className="text-center text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Up and running in a minute
            </h2>
            <ol className="mt-14 grid gap-6 md:grid-cols-3">
              {steps.map((s, i) => (
                <li
                  key={s.title}
                  className="rounded-2xl bg-white p-7 shadow-card ring-1 ring-slate-200/70"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink-950 text-sm font-semibold text-white">
                    {i + 1}
                  </span>
                  <h3 className="mt-5 text-[15px] font-semibold text-slate-900">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">{s.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Mobile */}
        <section id="mobile" className="scroll-mt-20 overflow-hidden bg-white py-24 sm:py-28">
          <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 sm:px-8 lg:grid-cols-2">
            <div>
              <p className="text-sm font-semibold text-brand-600">On the go</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
                Your tasks, in your pocket.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-500">
                The mobile app is built for quick check-ins: see what is due, move a task along,
                reply to a comment and get back to your day.
              </p>
              <ul className="mt-8 space-y-3">
                {[
                  'Push notifications you control, per type',
                  'A “Due today” reminder every morning',
                  'Live updates while the app is open',
                  'The same workspaces and roles as on the web',
                ].map((p) => (
                  <li key={p} className="flex items-center gap-3 text-[15px] text-slate-700">
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-brand-600" />
                    {p}
                  </li>
                ))}
              </ul>
              <p className="mt-8 text-sm text-slate-400">
                Coming to the App Store and Google Play.
              </p>
            </div>
            <div className="relative py-6">
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-3xl"
                style={{ background: 'radial-gradient(closest-side, #c7d2fe, transparent)' }}
              />
              <div className="relative">
                <PhonePreview />
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 bg-canvas py-24 sm:py-28">
          <div className="mx-auto max-w-3xl px-5 sm:px-8">
            <h2 className="text-center text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Questions, answered
            </h2>
            <div className="mt-12 divide-y divide-slate-200 rounded-2xl bg-white shadow-card ring-1 ring-slate-200/70">
              {faqs.map((f) => (
                <details
                  key={f.q}
                  className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium text-slate-900">
                    {f.q}
                    <Plus className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-open:rotate-45" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-slate-500">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-white px-5 py-24 sm:px-8">
          <div className="relative mx-auto max-w-5xl overflow-hidden rounded-3xl bg-ink-950 px-6 py-16 text-center sm:px-16">
            <div
              className="pointer-events-none absolute -top-40 left-1/2 h-[420px] w-[620px] -translate-x-1/2 rounded-full opacity-40 blur-3xl"
              style={{ background: 'radial-gradient(closest-side, #6366f1, transparent)' }}
            />
            <h2 className="relative text-3xl font-semibold tracking-tight text-white sm:text-4xl">
              Give your team one calm space.
            </h2>
            <p className="relative mx-auto mt-4 max-w-md text-ink-300">{SITE_TAGLINE}</p>
            <Link
              href="/register"
              className="relative mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-[15px] font-medium text-slate-900 transition-colors hover:bg-brand-50"
            >
              Create your workspace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
