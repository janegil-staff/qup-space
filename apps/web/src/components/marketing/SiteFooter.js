// apps/web/src/components/marketing/SiteFooter.js
import clsx from 'clsx';
import Link from 'next/link';
import { Logo } from '@/components/ui/Logo';
import { COMPANY, CONTACT_EMAIL, SITE_TAGLINE } from '@/lib/site';

const columns = [
  {
    title: 'Product',
    links: [
      { href: '/#features', label: 'Features' },
      { href: '/#mobile', label: 'Mobile app' },
      { href: '/#faq', label: 'FAQ' },
      { href: '/register', label: 'Get started' },
    ],
  },
  {
    title: 'Company',
    links: [
      { href: `mailto:${CONTACT_EMAIL}`, label: 'Contact' },
      { href: '/privacy', label: 'Privacy' },
      { href: '/terms', label: 'Terms' },
      { href: '/delete-account', label: 'Delete account' },
    ],
  },
];

export function SiteFooter({ dark = false }) {
  return (
    <footer
      className={clsx(
        'border-t',
        dark ? 'border-white/10 bg-night-950' : 'border-slate-200 bg-white',
      )}
    >
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label="Qup Space home">
            <Logo dark={dark} />
          </Link>
          <p
            className={clsx(
              'mt-4 max-w-xs text-sm leading-relaxed',
              dark ? 'text-haze-dim' : 'text-slate-500',
            )}
          >
            {SITE_TAGLINE}
          </p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h3 className={clsx('text-sm font-semibold', dark ? 'text-paper' : 'text-slate-900')}>
              {col.title}
            </h3>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link
                    href={l.href}
                    className={clsx(
                      'text-sm',
                      dark
                        ? 'text-haze-dim hover:text-paper'
                        : 'text-slate-500 hover:text-slate-900',
                    )}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className={clsx('border-t', dark ? 'border-white/[.06]' : 'border-slate-100')}>
        <p
          className={clsx(
            'mx-auto max-w-7xl px-5 py-6 text-xs sm:px-8',
            dark ? 'text-haze-dim' : 'text-slate-400',
          )}
        >
          © {new Date().getFullYear()} {COMPANY.name}, {COMPANY.city}, {COMPANY.country}
        </p>
      </div>
    </footer>
  );
}
