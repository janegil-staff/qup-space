// apps/web/src/app/(legal)/terms/page.js
import Link from 'next/link';
import { COMPANY, CONTACT_EMAIL, SITE_NAME } from '@/lib/site';

export const metadata = {
  title: 'Terms of service',
  description: `The terms for using ${SITE_NAME}.`,
  alternates: { canonical: '/terms' },
};

const UPDATED = '13 December 2026';

export default function TermsPage() {
  const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  return (
    <>
      <h1>Terms of service</h1>
      <p className="text-sm text-slate-400">Last updated {UPDATED}</p>

      <p>
        These terms are an agreement between you and {COMPANY.name}, {COMPANY.city},{' '}
        {COMPANY.country}, for using {SITE_NAME} on the web and in the mobile apps. By creating an
        account you accept them. How we handle personal data is described in the{' '}
        <Link href="/privacy">privacy policy</Link>.
      </p>

      <h2>The beta</h2>
      <p>
        {SITE_NAME} is in beta and free to use. Features may change, and the service may
        occasionally be unavailable. If we introduce paid plans, we will tell you in advance, and
        nothing you already use will be charged without your clear consent.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>You must be at least 13 years old and give a real email address.</li>
        <li>Keep your password safe. You are responsible for what happens in your account.</li>
        <li>Tell us right away at {mail} if you think someone else has access to it.</li>
      </ul>

      <h2>Your content</h2>
      <p>
        You own what you put into {SITE_NAME}. You give us permission to store, copy and show it
        only as needed to run the service for you and the people you share a workspace with.
        Workspace owners and admins decide who can see a workspace and can remove members and
        content.
      </p>

      <h2>Acceptable use</h2>
      <p>Don&apos;t use {SITE_NAME} to:</p>
      <ul>
        <li>break the law or anyone else&apos;s rights;</li>
        <li>store or share malware, spam or content that harasses or threatens others;</li>
        <li>try to get into accounts or data that aren&apos;t yours;</li>
        <li>overload, scrape or reverse engineer the service.</li>
      </ul>
      <p>We may suspend accounts that break these rules.</p>

      <h2>Ending your account</h2>
      <p>
        You can stop using {SITE_NAME} at any time and ask us to delete your account. We may close
        accounts that break these terms, and if we ever shut the service down, we will give you at
        least 30 days&apos; notice and a way to export your data.
      </p>

      <h2>No warranty and limited liability</h2>
      <p>
        The service is provided “as is” during the beta. To the extent Norwegian law allows, we are
        not liable for indirect losses or lost data, and our total liability is limited to NOK
        1,000. Nothing in these terms limits rights you have as a consumer under mandatory law.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        We will tell you about important changes by email or in the app at least 14 days before they
        apply. If you keep using {SITE_NAME} after that, the new terms apply.
      </p>

      <h2>Law and disputes</h2>
      <p>
        These terms are governed by Norwegian law. Disputes go to Oslo District Court (Oslo
        tingrett), unless mandatory consumer rules say otherwise.
      </p>

      <h2>Contact</h2>
      <p>
        {COMPANY.name}, {COMPANY.city}, {COMPANY.country} · {mail}
      </p>
    </>
  );
}
