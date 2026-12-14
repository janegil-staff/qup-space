// apps/web/src/app/sitemap.js
import { SITE_URL } from '@/lib/site';

export default function sitemap() {
  const page = (path, priority) => ({
    url: `${SITE_URL}${path}`,
    lastModified: new Date('2026-12-13'),
    changeFrequency: 'monthly',
    priority,
  });
  return [
    page('/', 1),
    page('/register', 0.6),
    page('/login', 0.5),
    page('/privacy', 0.3),
    page('/terms', 0.3),
    page('/delete-account', 0.2),
  ];
}
