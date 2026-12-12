// apps/web/src/app/(auth)/layout.js
import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';

const points = [
  'Boards, lists and your own task inbox',
  'Invite your team in seconds, with clear roles',
  'Real-time updates on web and mobile',
];

export default function AuthLayout({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-ink-950 p-12 lg:flex lg:flex-col">
        <div
          className="pointer-events-none absolute -left-40 -top-40 h-[520px] w-[520px] rounded-full opacity-40 blur-3xl"
          style={{ background: 'radial-gradient(closest-side, #6366f1, transparent)' }}
        />
        <div
          className="pointer-events-none absolute -bottom-48 right-[-120px] h-[460px] w-[460px] rounded-full opacity-25 blur-3xl"
          style={{ background: 'radial-gradient(closest-side, #0ea5e9, transparent)' }}
        />
        <Link href="/" className="relative w-fit">
          <Logo dark />
        </Link>
        <div className="relative mt-auto max-w-md">
          <h1 className="text-4xl font-semibold leading-tight tracking-tight text-white">
            One calm space for your team&apos;s work.
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-ink-300">
            Plan projects, track every task and see who&apos;s doing what — without the noise.
          </p>
          <ul className="mt-8 space-y-3">
            {points.map((p) => (
              <li key={p} className="flex items-center gap-3 text-sm text-ink-300">
                <CheckCircle2 className="h-4 w-4 text-brand-500" />
                {p}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-16 text-xs text-ink-400">© {new Date().getFullYear()} Qup DA</p>
      </aside>

      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-[380px]">
          <Link href="/" className="mb-10 block w-fit lg:hidden">
            <Logo />
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}
