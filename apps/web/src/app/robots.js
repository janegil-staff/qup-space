// apps/web/src/app/robots.js
import { SITE_URL } from '@/lib/site';

/** Public pages can be indexed; the app itself can't. */
export default function robots() {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/app', '/w/', '/invite', '/verify-email', '/confirm-email', '/reset-password'],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
