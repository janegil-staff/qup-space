// apps/web/src/app/layout.js
import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import './globals.css';
import Providers from './providers';

export const metadata = {
  title: { default: 'Qup Space', template: '%s · Qup Space' },
  description: 'Projects, tasks and teamwork in one calm space.',
  icons: { icon: '/favicon.svg' },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
