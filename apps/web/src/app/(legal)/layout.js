// apps/web/src/app/(legal)/layout.js
import { SiteFooter } from '@/components/marketing/SiteFooter';
import { SiteHeader } from '@/components/marketing/SiteHeader';

export default function LegalLayout({ children }) {
  return (
    <>
      <SiteHeader />
      <main className="bg-white px-5 pb-24 pt-32 sm:px-8">
        <article className="mx-auto max-w-2xl text-[15px] leading-relaxed text-slate-600 [&_a]:font-medium [&_a]:text-brand-600 [&_a:hover]:underline [&_h1]:text-3xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-slate-900 sm:[&_h1]:text-4xl [&_h2]:mt-10 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-slate-900 [&_li]:mt-1.5 [&_p]:mt-4 [&_strong]:font-semibold [&_strong]:text-slate-800 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
          {children}
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
