// apps/web/src/app/layout.js
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import Script from 'next/script';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import './globals.css';
import { SITE_NAME, SITE_TAGLINE, SITE_URL } from '@/lib/site';
import Providers from './providers';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  description: SITE_TAGLINE,
  applicationName: SITE_NAME,
  icons: { icon: '/favicon.svg' },
  openGraph: { type: 'website', siteName: SITE_NAME, locale: 'en_US' },
  twitter: { card: 'summary_large_image' },
};

export const viewport = { themeColor: '#0b0d12' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans">
        <Providers>{children}</Providers>
        {/* Visit counts for admin.qupda.com (no cookies) */}
        <Script src="https://admin.qupda.com/t.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
