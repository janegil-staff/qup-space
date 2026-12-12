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
  const onDark = dark && !solid;

  return (
    <header
      className={clsx(
        'fixed inset-x-0 top-0 z-40 transition-colors duration-200',
        solid && 'border-b border-slate-200/80 bg-white/85 backdrop-blur-md',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-5 sm:px-8">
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
                onDark ? 'text-ink-300 hover:text-white' : 'text-slate-600 hover:text-slate-900',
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
                    ? 'text-ink-300 hover:bg-white/5 hover:text-white'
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
        <div className="border-t border-slate-200/80 px-5 pb-5 pt-2 md:hidden">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-2 py-2.5 text-[15px] font-medium text-slate-700 hover:bg-slate-100"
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
                  className="flex h-10 items-center justify-center rounded-lg text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-200"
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
        'inline-flex h-10 items-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brand-700',
        className,
      )}
    >
      {children}
    </Link>
  );
}
