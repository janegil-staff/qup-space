// apps/web/src/components/marketing/SiteFooter.js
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
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/" aria-label="Qup Space home">
            <Logo />
          </Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-500">{SITE_TAGLINE}</p>
        </div>
        {columns.map((col) => (
          <div key={col.title}>
            <h3 className="text-sm font-semibold text-slate-900">{col.title}</h3>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-slate-500 hover:text-slate-900">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-100">
        <p className="mx-auto max-w-6xl px-5 py-6 text-xs text-slate-400 sm:px-8">
          © {new Date().getFullYear()} {COMPANY.name}, {COMPANY.city}, {COMPANY.country}
        </p>
      </div>
    </footer>
  );
}
