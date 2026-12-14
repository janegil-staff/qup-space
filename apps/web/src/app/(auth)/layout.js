// apps/web/src/app/(auth)/layout.js
import Link from 'next/link';
import { LiveBoard } from '@/components/marketing/LiveBoard';
import { Logo } from '@/components/ui/Logo';
import { NightSurface } from '@/components/ui/Surface';

/*
 * Login, sign-up and the other account pages share the landing page's night look.
 * On wide screens the left half shows the same live board as the hero, so the step from
 * "Create a free workspace" to the form feels like one place.
 */
export default function AuthLayout({ children }) {
  return (
    <div className="relative min-h-screen overflow-hidden bg-night-950 text-paper">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-[15%] top-[-20%] h-[720px] w-[900px] rounded-full opacity-40 blur-[120px]"
        style={{ background: 'radial-gradient(closest-side, #4c3fd6, transparent)' }}
      />

      <div className="relative grid min-h-screen lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <aside className="hidden flex-col px-12 py-10 lg:flex xl:px-16">
          <Link
            href="/"
            aria-label="Qup Space home"
            className="w-fit rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-iris-soft"
          >
            <Logo dark />
          </Link>

          <div className="my-auto max-w-[640px] py-12">
            <div className="overflow-hidden rounded-[22px] border border-white/10 bg-night-900/80 shadow-[0_60px_120px_-40px_rgba(0,0,0,.9)] backdrop-blur">
              <div className="flex items-center gap-3 border-b border-white/10 px-5 py-3.5">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-iris text-[11px] font-bold text-white">
                  N
                </span>
                <p className="text-sm font-semibold text-paper">Northwind · Website</p>
                <span className="ml-auto flex items-center gap-2 text-xs text-haze">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-60 motion-safe:animate-ping" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
                  </span>
                  3 people here
                </span>
              </div>
              <div className="p-4">
                <LiveBoard />
              </div>
            </div>
            <p className="display mt-12 max-w-lg text-[44px] font-semibold xl:text-[52px]">
              Watch the work move.
            </p>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-haze">
              One shared board for your team, live on the web and on every phone.
            </p>
          </div>

          <p className="text-xs text-haze-dim">
            © {new Date().getFullYear()} Qup DA ·{' '}
            <Link href="/privacy" className="hover:text-paper">
              Privacy
            </Link>{' '}
            ·{' '}
            <Link href="/terms" className="hover:text-paper">
              Terms
            </Link>
          </p>
        </aside>

        <main className="flex flex-col px-6 py-8 sm:px-10 lg:border-l lg:border-white/[.06] lg:bg-night-950/60 lg:py-10 lg:backdrop-blur-xl">
          <Link
            href="/"
            aria-label="Qup Space home"
            className="w-fit rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-iris-soft lg:hidden"
          >
            <Logo dark />
          </Link>
          <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center py-12">
            <NightSurface>{children}</NightSurface>
          </div>
          <p className="text-center text-xs text-haze-dim lg:hidden">
            © {new Date().getFullYear()} Qup DA
          </p>
        </main>
      </div>
    </div>
  );
}
