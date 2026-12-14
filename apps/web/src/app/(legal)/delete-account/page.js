// apps/web/src/app/(legal)/delete-account/page.js
import Link from 'next/link';
import { COMPANY, CONTACT_EMAIL, SITE_NAME } from '@/lib/site';

export const metadata = {
  title: 'Delete your account',
  description: `How to delete your ${SITE_NAME} account and what happens to your data.`,
  alternates: { canonical: '/delete-account' },
};

const SUBJECT = encodeURIComponent(`Delete my ${SITE_NAME} account`);

export default function DeleteAccountPage() {
  const mail = <a href={`mailto:${CONTACT_EMAIL}?subject=${SUBJECT}`}>{CONTACT_EMAIL}</a>;
  return (
    <>
      <h1>Delete your account</h1>
      <p>
        You can delete your {SITE_NAME} account at any time, from the app, the web or by email.{' '}
        {SITE_NAME} is run by {COMPANY.name}.
      </p>

      <h2>In the iOS or Android app</h2>
      <ul>
        <li>Open {SITE_NAME} and log in.</li>
        <li>
          Go to the <strong>Account</strong> tab and tap <strong>Delete account</strong>.
        </li>
        <li>Confirm with your password.</li>
      </ul>

      <h2>On the web</h2>
      <ul>
        <li>
          <Link href="/login">Log in</Link> at {SITE_NAME}.
        </li>
        <li>
          Open <strong>Account</strong> from the menu and choose <strong>Delete account</strong>.
        </li>
        <li>Confirm with your password.</li>
      </ul>

      <h2>By email</h2>
      <p>
        Can&apos;t log in? Write to {mail} from the email address on your account and ask us to
        delete it. We delete it within 30 days and confirm by email.
      </p>

      <h2>What is deleted</h2>
      <ul>
        <li>
          Right away: your name, email address, password, login sessions, inbox and the devices
          registered for push notifications.
        </li>
        <li>
          Workspaces you own: if there are other members, ownership passes to one of them. If you
          are the only member, the workspace is deleted with all its projects, tasks and comments.
        </li>
      </ul>

      <h2>What is kept</h2>
      <ul>
        <li>
          Comments and task history you added to workspaces shared with others stay, shown as
          “Deleted user”, so the rest of the team doesn&apos;t lose their work.
        </li>
        <li>Server logs are kept for a short period for security, then deleted.</li>
      </ul>

      <p>
        Want to keep your data first? Choose <strong>Download your data</strong> under Account
        before you delete. Want only some data removed, such as a task or a comment? You can delete
        those yourself, or ask us at {mail}. See the <Link href="/privacy">privacy policy</Link> for
        more.
      </p>
    </>
  );
}
