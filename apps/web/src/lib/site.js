// apps/web/src/lib/site.js
/** Public facts about the site, used by the landing page, legal pages and SEO files. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(
  /\/$/,
  '',
);
export const SITE_NAME = 'Qup Space';
export const SITE_TAGLINE = 'Projects, tasks and teamwork in one calm space.';
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || 'hello@qupspace.com';
export const COMPANY = {
  name: 'Qup DA',
  city: 'Oslo',
  country: 'Norway',
};
