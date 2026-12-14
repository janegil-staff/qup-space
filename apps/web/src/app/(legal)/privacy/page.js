// apps/web/src/app/(legal)/privacy/page.js
import Link from 'next/link';
import { COMPANY, CONTACT_EMAIL, SITE_NAME } from '@/lib/site';

export const metadata = {
  title: 'Privacy policy',
  description: `How ${SITE_NAME} collects, uses and protects your data.`,
  alternates: { canonical: '/privacy' },
};

const UPDATED = '13 December 2026';

export default function PrivacyPage() {
  const mail = <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;
  return (
    <>
      <h1>Privacy policy</h1>
      <p className="text-sm text-slate-400">Last updated {UPDATED}</p>

      <p>
        {SITE_NAME} is run by {COMPANY.name}, {COMPANY.city}, {COMPANY.country} (“we”). We are the
        data controller for the personal data described here. This policy covers the website, the
        web app and the iOS and Android apps. Questions? Write to {mail}.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Your account:</strong> name, email address and password. We never store the
          password itself, only a secure hash of it.
        </li>
        <li>
          <strong>What you create:</strong> workspaces, projects, tasks, comments, invites (the
          email address and role of the person you invite) and the history of changes to tasks.
        </li>
        <li>
          <strong>Your devices:</strong> if you allow notifications in the mobile app, we store a
          push token for the device, the platform (iOS or Android) and your notification settings.
        </li>
        <li>
          <strong>Technical data:</strong> IP address, browser or app version and request logs,
          which we use to keep the service secure and to stop abuse such as password guessing.
        </li>
      </ul>
      <p>
        We do not use analytics, advertising or tracking cookies, and we do not sell or share your
        data for marketing.
      </p>

      <h2>Cookies and local storage</h2>
      <p>
        The web app sets one cookie: a strictly necessary, httpOnly cookie that keeps you logged in.
        It is only sent to our API. The browser also remembers which workspace you used last.
        Neither is used for tracking, so we don&apos;t ask for cookie consent.
      </p>

      <h2>Why we use it, and our legal basis</h2>
      <ul>
        <li>
          To provide the service you signed up for: your account, workspaces, notifications and
          emails such as verification, password reset and invites (GDPR article 6(1)(b), contract).
        </li>
        <li>
          To keep the service secure and working, including logs and rate limits (article 6(1)(f),
          legitimate interest).
        </li>
      </ul>

      <h2>Who processes data for us</h2>
      <p>We use these providers, who only process data on our instructions:</p>
      <ul>
        <li>
          <strong>DigitalOcean</strong>: runs our API (Frankfurt, Germany).
        </li>
        <li>
          <strong>MongoDB Atlas</strong>: our database (Frankfurt, Germany).
        </li>
        <li>
          <strong>Vercel</strong>: serves the website and web app.
        </li>
        <li>
          <strong>Expo</strong>: delivers push notifications to Apple and Google.
        </li>
        <li>
          <strong>Our email provider</strong>: sends account and invite emails.
        </li>
      </ul>
      <p>
        Some of these companies are based in the United States. Where data leaves the EU/EEA, the
        transfer is covered by the EU–US Data Privacy Framework or the EU standard contractual
        clauses.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Your account and content: until you delete them or ask us to.</li>
        <li>
          When you delete your account, your name, email, password, inbox and devices are removed
          right away. Comments and task history you added to shared workspaces stay, shown as
          “Deleted user”.
        </li>
        <li>Inbox notifications: deleted automatically after 90 days.</li>
        <li>Login sessions: expire after 30 days without use.</li>
        <li>Server logs: kept for a short period for security, then deleted.</li>
      </ul>
      <h2>Your rights</h2>
      <p>
        You can ask for a copy of your data, have it corrected or deleted, ask us to limit how we
        use it, or object to it, and you can take your data with you. Most of this you can do
        yourself under <strong>Account</strong> in the app: change your name and email, download
        your data, or delete your account (see{' '}
        <Link href="/delete-account">how to delete your account</Link>). For anything else, email{' '}
        {mail} and we will reply within 30 days.
      </p>
      <p>
        If you think we handle your data wrongly, you can complain to the Norwegian Data Protection
        Authority, <a href="https://www.datatilsynet.no/">Datatilsynet</a>.
      </p>

      <h2>Security</h2>
      <p>
        All traffic is encrypted with HTTPS. Passwords are hashed with bcrypt, sessions use
        short-lived access tokens, and refresh tokens are stored hashed and rotated on every use.
      </p>

      <h2>Children</h2>
      <p>
        {SITE_NAME} is not meant for children under 13, and we don&apos;t knowingly collect their
        data.
      </p>

      <h2>Changes</h2>
      <p>
        If we change this policy in a way that matters, we will tell you by email or in the app
        before the change takes effect.
      </p>
    </>
  );
}
