// apps/web/src/components/marketing/SiteHeader.js
'use client';

import clsx from 'clsx';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Logo } from '@/components/ui/Logo';
import { useAuth } from '@/lib/auth';

const links = [
  { href: '/#features', label: 'Features' },
  { href: '/#mobile', label: 'Mobile' },
  { href: '/#faq', label: 'FAQ' },
];

/** Top bar for the public pages. Shows "Open app" when you're already logged in. */
export function SiteHeader({ dark = false }) {
  const { status } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // Shown once after an account is deleted (the app sends you to /?deleted=1).
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get('deleted') !== '1') return;
    toast.success('Your account was deleted. Sorry to see you go.');
    url.searchParams.delete('deleted');
    window.history.replaceState(null, '', url.pathname + url.hash);
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const solid = scrolled || open;
  // The landing page stays dark when you scroll; the legal pages turn white.
  const onDark = dark;

  return (
    <header
      className={clsx(
        'fixed inset-x-0 top-0 z-40 transition-colors duration-200',
        solid &&
          (dark
            ? 'border-b border-white/10 bg-night-950/80 backdrop-blur-md'
            : 'border-b border-slate-200/80 bg-white/85 backdrop-blur-md'),
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-5 sm:px-8">
        <Link href="/" aria-label="Qup Space home" onClick={() => setOpen(false)}>
          <Logo dark={onDark} />
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className={clsx(
                'text-sm font-medium transition-colors',
                onDark ? 'text-haze hover:text-paper' : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto hidden items-center gap-2 md:flex">
          {status === 'authenticated' ? (
            <CtaLink href="/app">Open app</CtaLink>
          ) : (
            <>
              <Link
                href="/login"
                className={clsx(
                  'rounded-lg px-3.5 py-2 text-sm font-medium transition-colors',
                  onDark
                    ? 'text-haze hover:bg-white/5 hover:text-paper'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                )}
              >
                Log in
              </Link>
              <CtaLink href="/register">Get started</CtaLink>
            </>
          )}
        </div>

        <button
          type="button"
          className={clsx(
            'ml-auto rounded-lg p-2 md:hidden',
            onDark ? 'text-white hover:bg-white/10' : 'text-slate-700 hover:bg-slate-100',
          )}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div
          className={clsx(
            'border-t px-5 pb-5 pt-2 md:hidden',
            dark ? 'border-white/10' : 'border-slate-200/80',
          )}
        >
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className={clsx(
                'block rounded-lg px-2 py-2.5 text-[15px] font-medium',
                dark ? 'text-haze hover:bg-white/5' : 'text-slate-700 hover:bg-slate-100',
              )}
            >
              {l.label}
            </a>
          ))}
          <div className="mt-3 grid grid-cols-2 gap-2">
            {status === 'authenticated' ? (
              <CtaLink href="/app" className="col-span-2 justify-center">
                Open app
              </CtaLink>
            ) : (
              <>
                <Link
                  href="/login"
                  className={clsx(
                    'flex h-10 items-center justify-center rounded-lg text-sm font-medium ring-1 ring-inset',
                    dark ? 'text-paper ring-white/15' : 'text-slate-700 ring-slate-200',
                  )}
                >
                  Log in
                </Link>
                <CtaLink href="/register" className="justify-center">
                  Get started
                </CtaLink>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

function CtaLink({ href, className, children }) {
  return (
    <Link
      href={href}
      className={clsx(
        'inline-flex h-10 items-center rounded-lg bg-iris px-4 text-sm font-medium text-white transition-colors hover:bg-[#7d70ff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris-soft',
        className,
      )}
    >
      {children}
    </Link>
  );
}
