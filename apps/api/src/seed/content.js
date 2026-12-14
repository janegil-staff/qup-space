// apps/api/src/seed/content.js
// What the demo account contains: people, workspaces, projects and tasks.
// Edit freely; demoData.js turns this into documents with dates relative to "now".

export const DEMO_EMAIL = 'demo@qupspace.com';
export const DEMO_PASSWORD = 'demo1234';

/** Everyone the seed creates. `key` is how the rest of this file refers to them. */
export const PEOPLE = [
  { key: 'maja', name: 'Maja Lund', email: DEMO_EMAIL },
  { key: 'ida', name: 'Ida Berg', email: 'ida@demo.qupspace.com' },
  { key: 'jonas', name: 'Jonas Lie', email: 'jonas@demo.qupspace.com' },
  { key: 'sara', name: 'Sara Holm', email: 'sara@demo.qupspace.com' },
  { key: 'emil', name: 'Emil Hansen', email: 'emil@demo.qupspace.com' },
  { key: 'nora', name: 'Nora Bakke', email: 'nora@demo.qupspace.com' },
  { key: 'amir', name: 'Amir Haddad', email: 'amir@demo.qupspace.com' },
  { key: 'lars', name: 'Lars Moen', email: 'lars@demo.qupspace.com' },
];

/*
 * Tasks: [title, options]. Options (all optional):
 *   s:  status id (backlog, todo, in_progress, in_review, done); otherwise picked by the seed
 *   p:  priority (none, low, medium, high, urgent)
 *   l:  labels
 *   d:  description
 *   a:  assignee keys
 *   due: days from today (negative = overdue); null = no date
 *   sub: subtask titles; a leading "x " marks one as done
 *   c:  comments as [authorKey, text]; "@ida" in the text becomes a real @mention
 */
export const WORKSPACES = [
  {
    key: 'northwind',
    name: 'Northwind Studio',
    slug: 'northwind-studio-demo',
    color: '#6d5efc',
    owner: 'maja',
    members: {
      ida: 'admin',
      jonas: 'member',
      sara: 'member',
      emil: 'member',
      nora: 'member',
      amir: 'member',
      lars: 'guest',
    },
    projects: [
      {
        name: 'Website relaunch',
        key: 'WEB',
        color: '#6d5efc',
        description: 'New marketing site for the spring launch: design, copy, CMS and performance.',
        team: ['maja', 'ida', 'jonas', 'nora'],
        tasks: [
          [
            'Write the pricing page',
            {
              s: 'in_progress',
              p: 'high',
              l: ['copy'],
              a: ['maja', 'nora'],
              due: 0,
              d: 'Three plans side by side, the free plan first. Keep it short enough to read on a phone without scrolling twice.',
              sub: ['x Draft the copy', 'Compare-plans table', 'Review with Nora'],
              c: [
                ['nora', '@maja I moved the free plan to the left, it reads better.'],
                ['maja', 'Agree. Can we add the FAQ under it?'],
                ['nora', 'Done, three questions for now. @ida can you check it on mobile?'],
              ],
            },
          ],
          [
            'Drag tasks between projects',
            {
              s: 'in_progress',
              p: 'urgent',
              l: ['frontend'],
              a: ['ida'],
              due: -2,
              c: [
                ['ida', 'Blocked on the API change for moving tasks across projects.'],
                ['jonas', 'Pushing that today.'],
              ],
            },
          ],
          [
            'Empty state for the inbox',
            { s: 'in_review', p: 'medium', l: ['design'], a: ['nora'], due: 3 },
          ],
          [
            'Hero illustration for the home page',
            { s: 'in_progress', p: 'medium', l: ['design'], a: ['nora'], due: 4 },
          ],
          [
            'Lighthouse score above 95 on mobile',
            {
              s: 'todo',
              p: 'high',
              l: ['performance'],
              a: ['jonas'],
              due: 6,
              d: 'Main issues: the hero image is 1.4 MB and the font loads late. Try AVIF and preload.',
            },
          ],
          [
            'Cookie banner that respects "no"',
            { s: 'todo', p: 'high', l: ['legal', 'frontend'], a: ['ida'], due: 2 },
          ],
          [
            'Set up the CMS for blog posts',
            { s: 'done', p: 'medium', l: ['backend'], a: ['jonas'] },
          ],
          [
            'Migrate old blog posts',
            {
              s: 'in_progress',
              p: 'low',
              l: ['content'],
              a: ['maja'],
              due: 9,
              sub: [
                'x Export from WordPress',
                'x Fix image links',
                'Redirects for old URLs',
                'Spot-check 20 posts',
              ],
            },
          ],
          ['Customer logos strip', { s: 'todo', p: 'low', l: ['design'], a: ['nora'], due: 12 }],
          [
            'Contact form with spam protection',
            { s: 'done', p: 'medium', l: ['frontend', 'backend'], a: ['ida'] },
          ],
          ['404 page with search', { s: 'backlog', p: 'low', l: ['frontend'] }],
          [
            'Write case study: Fjord Bakery',
            {
              s: 'todo',
              p: 'medium',
              l: ['copy'],
              a: ['maja'],
              due: 14,
              c: [['sara', 'Happy to send numbers from the shop launch.']],
            },
          ],
          [
            'Open Graph images for every page',
            { s: 'in_review', p: 'low', l: ['seo'], a: ['jonas'], due: 1 },
          ],
          ['Sitemap and robots.txt', { s: 'done', p: 'low', l: ['seo'], a: ['jonas'] }],
          ['Dark mode for the docs', { s: 'backlog', p: 'none', l: ['design', 'idea'] }],
          [
            'Accessibility pass (WCAG AA)',
            {
              s: 'todo',
              p: 'high',
              l: ['a11y'],
              a: ['ida', 'nora'],
              due: 7,
              sub: [
                'Colour contrast',
                'Keyboard navigation',
                'Screen reader labels',
                'Reduced motion',
              ],
            },
          ],
          ['Newsletter signup in the footer', { s: 'done', p: 'low', l: ['frontend'], a: ['ida'] }],
          [
            'Pick a font for headlines',
            {
              s: 'done',
              p: 'medium',
              l: ['design'],
              a: ['nora'],
              c: [
                ['nora', 'Going with Bricolage Grotesque. Free, variable, lots of character.'],
                ['maja', 'Love it.'],
              ],
            },
          ],
          [
            'Translate the site to Norwegian',
            { s: 'backlog', p: 'medium', l: ['content', 'i18n'] },
          ],
          [
            'Image CDN and responsive sizes',
            { s: 'in_progress', p: 'medium', l: ['performance'], a: ['jonas'], due: 5 },
          ],
          [
            'Analytics without cookies',
            { s: 'todo', p: 'medium', l: ['legal', 'backend'], a: ['jonas'], due: 10 },
          ],
          ['Team page with photos', { s: 'backlog', p: 'low', l: ['content'] }],
          ['Fix footer links', { s: 'todo', p: 'none', l: ['bug'], a: ['maja'], due: null }],
          [
            'Launch checklist',
            {
              s: 'todo',
              p: 'high',
              a: ['maja'],
              due: 16,
              sub: [
                'DNS and SSL',
                'Redirects',
                'Analytics',
                'Announce on LinkedIn',
                'Tell the newsletter',
              ],
            },
          ],
          ['Hover states for buttons', { s: 'done', p: 'low', l: ['design'], a: ['nora'] }],
          ['Remove jQuery', { s: 'done', p: 'medium', l: ['frontend', 'performance'], a: ['ida'] }],
          ['Blog: RSS feed', { s: 'backlog', p: 'low', l: ['backend'] }],
          [
            'Mobile menu closes on route change',
            { s: 'in_review', p: 'medium', l: ['bug', 'frontend'], a: ['ida'], due: -1 },
          ],
        ],
      },
      {
        name: 'Mobile app',
        key: 'APP',
        color: '#14b8a6',
        description: 'iOS and Android app built with Expo. Offline first, push notifications.',
        team: ['maja', 'jonas', 'amir', 'emil'],
        tasks: [
          [
            'Push for new comments',
            { s: 'in_progress', p: 'medium', l: ['push'], a: ['amir'], due: 3 },
          ],
          [
            'Dark mode on iOS',
            {
              s: 'done',
              p: 'medium',
              l: ['design'],
              a: ['amir'],
              c: [
                ['amir', 'Everything uses the theme tokens now.'],
                ['maja', 'Looks great on my phone.'],
              ],
            },
          ],
          [
            'Offline queue for task edits',
            {
              s: 'in_progress',
              p: 'high',
              l: ['sync'],
              a: ['jonas'],
              due: 8,
              d: 'Store changes while offline and replay them in order when the connection comes back. Show a small "Saved offline" hint.',
              sub: [
                'x Queue in SQLite',
                'Replay on reconnect',
                'Conflict when the task changed',
                'UI hint',
              ],
            },
          ],
          [
            'App Store screenshots',
            { s: 'todo', p: 'medium', l: ['release'], a: ['emil'], due: 11 },
          ],
          [
            'Crash on Android 12 when opening a task',
            {
              s: 'todo',
              p: 'urgent',
              l: ['bug', 'android'],
              a: ['amir'],
              due: -1,
              c: [
                ['emil', 'Happens on my Pixel 4 every time. @amir can you look?'],
                ['amir', 'Looking at it now.'],
                ['emil', '@maja should we hold the TestFlight build until this is fixed?'],
              ],
            },
          ],
          ['Haptics when moving a card', { s: 'done', p: 'low', l: ['ux'], a: ['amir'] }],
          ['Widget for "Today"', { s: 'backlog', p: 'low', l: ['ios', 'idea'] }],
          ['Sign in with Apple', { s: 'backlog', p: 'medium', l: ['auth'] }],
          ['Pull to refresh on every list', { s: 'done', p: 'low', l: ['ux'], a: ['amir'] }],
          [
            'Deep links from emails',
            { s: 'in_review', p: 'medium', l: ['navigation'], a: ['jonas'], due: 2 },
          ],
          ['Board: swipe between columns', { s: 'done', p: 'medium', l: ['ux'], a: ['amir'] }],
          [
            'TestFlight build for the team',
            { s: 'todo', p: 'high', l: ['release'], a: ['emil'], due: 1 },
          ],
          ['Reduce bundle size', { s: 'backlog', p: 'low', l: ['performance'] }],
          ['Biometric unlock', { s: 'backlog', p: 'low', l: ['auth', 'idea'] }],
          [
            'Accessibility labels on icons',
            { s: 'todo', p: 'medium', l: ['a11y'], a: ['amir'], due: 13 },
          ],
          [
            'Privacy manifest for iOS',
            { s: 'done', p: 'high', l: ['release', 'ios'], a: ['emil'] },
          ],
          ['Android adaptive icon', { s: 'done', p: 'low', l: ['android', 'design'], a: ['emil'] }],
          ['Typing indicator in comments', { s: 'backlog', p: 'none', l: ['idea'] }],
          [
            'Notification settings per type',
            { s: 'in_progress', p: 'medium', l: ['push'], a: ['amir'], due: 6 },
          ],
          [
            'Fix keyboard covering the comment box',
            { s: 'in_review', p: 'high', l: ['bug', 'ios'], a: ['amir'], due: 0 },
          ],
          [
            'Play Store listing',
            { s: 'todo', p: 'medium', l: ['release', 'android'], a: ['emil'], due: 15 },
          ],
          [
            'Onboarding: three short screens',
            { s: 'todo', p: 'medium', l: ['ux'], a: ['maja'], due: 9 },
          ],
        ],
      },
      {
        name: 'Marketing',
        key: 'MKT',
        color: '#f59e0b',
        description: 'Launch campaign, newsletter and social.',
        team: ['maja', 'sara', 'nora'],
        tasks: [
          [
            'Launch announcement for LinkedIn',
            {
              s: 'in_progress',
              p: 'high',
              l: ['social'],
              a: ['sara'],
              due: 4,
              c: [
                ['sara', 'First draft is in the doc.'],
                ['maja', 'Shorter, and lead with the problem.'],
              ],
            },
          ],
          ['Weekly digest email', { s: 'todo', p: 'medium', l: ['email'], a: ['maja'], due: 0 }],
          [
            'Product Hunt launch plan',
            {
              s: 'todo',
              p: 'high',
              l: ['launch'],
              a: ['sara'],
              due: 20,
              sub: [
                'Find a hunter',
                'Gallery images',
                'Maker comment',
                'Ask friends to try it, not to upvote',
              ],
            },
          ],
          [
            'Short demo video (60 s)',
            { s: 'in_progress', p: 'medium', l: ['video'], a: ['nora'], due: 10 },
          ],
          ['Newsletter: December issue', { s: 'done', p: 'medium', l: ['email'], a: ['sara'] }],
          ['Press kit', { s: 'backlog', p: 'low', l: ['launch'] }],
          [
            'Case study interviews',
            { s: 'todo', p: 'medium', l: ['content'], a: ['sara'], due: 12 },
          ],
          [
            'Comparison page: Qup Space vs spreadsheets',
            { s: 'backlog', p: 'low', l: ['content', 'seo'] },
          ],
          ['Instagram templates', { s: 'done', p: 'low', l: ['social', 'design'], a: ['nora'] }],
          ['Budget for Q1 ads', { s: 'in_review', p: 'medium', l: ['ads'], a: ['maja'], due: -3 }],
          ['Podcast guest pitch', { s: 'backlog', p: 'none', l: ['pr'] }],
          ['Referral programme idea', { s: 'backlog', p: 'low', l: ['growth', 'idea'] }],
          ['Holiday card for clients', { s: 'done', p: 'low', l: ['clients'], a: ['nora'] }],
          ['Update the brand guide', { s: 'todo', p: 'low', l: ['design'], a: ['nora'], due: 25 }],
        ],
      },
      {
        name: 'Customer support',
        key: 'SUP',
        color: '#38bdf8',
        description: 'Questions and bugs from customers. Answer within one working day.',
        team: ['maja', 'emil', 'ida'],
        tasks: [
          [
            'Invoice shows the wrong VAT',
            {
              s: 'in_progress',
              p: 'urgent',
              l: ['billing', 'bug'],
              a: ['emil'],
              due: 0,
              c: [
                ['emil', 'Only for customers in Sweden, 25% instead of 0% reverse charge.'],
                ['ida', 'Found it, the country code was missing. @emil can you tell the customer?'],
                ['emil', 'Done. @maja we should refund the difference, ok?'],
              ],
            },
          ],
          [
            'Cannot accept invite on Safari',
            { s: 'in_review', p: 'high', l: ['bug', 'auth'], a: ['ida'], due: 1 },
          ],
          [
            'Export a board as CSV',
            { s: 'todo', p: 'medium', l: ['feature-request'], a: ['emil'], due: 8 },
          ],
          [
            'Password reset email lands in spam',
            { s: 'done', p: 'high', l: ['email'], a: ['emil'] },
          ],
          ['How do guests work?', { s: 'done', p: 'low', l: ['question'], a: ['emil'] }],
          [
            'Calendar view',
            {
              s: 'backlog',
              p: 'medium',
              l: ['feature-request'],
              c: [['emil', 'Third request this month.']],
            },
          ],
          [
            'Delete account confirmation is unclear',
            { s: 'todo', p: 'medium', l: ['ux'], a: ['ida'], due: 5 },
          ],
          [
            'Slow board with 500 tasks',
            { s: 'todo', p: 'high', l: ['performance', 'bug'], a: ['ida'], due: 3 },
          ],
          [
            'Change the owner of a workspace',
            { s: 'done', p: 'low', l: ['question'], a: ['emil'] },
          ],
          ['Keyboard shortcuts', { s: 'backlog', p: 'low', l: ['feature-request'] }],
          [
            'Time zone wrong in due reminders',
            { s: 'in_progress', p: 'medium', l: ['bug', 'push'], a: ['emil'], due: -4 },
          ],
          ['Two-factor login', { s: 'backlog', p: 'medium', l: ['feature-request', 'auth'] }],
          ['Refund for duplicate payment', { s: 'done', p: 'high', l: ['billing'], a: ['emil'] }],
          [
            'Can we import from Trello?',
            { s: 'backlog', p: 'low', l: ['question', 'feature-request'] },
          ],
          ['Avatar upload', { s: 'backlog', p: 'low', l: ['feature-request'] }],
        ],
      },
      {
        name: 'Hiring',
        key: 'HIRE',
        color: '#ec4899',
        description: 'Frontend developer and a designer, spring 2027.',
        team: ['maja', 'ida'],
        tasks: [
          ['Job ad: frontend developer', { s: 'done', p: 'high', l: ['ad'], a: ['maja'] }],
          [
            'Job ad: product designer',
            { s: 'in_review', p: 'high', l: ['ad'], a: ['maja'], due: 2 },
          ],
          [
            'Take-home task for developers',
            {
              s: 'in_progress',
              p: 'medium',
              a: ['ida'],
              due: 6,
              d: 'Small and paid. Two hours at most. A form with validation and one API call.',
              c: [['ida', '@maja does two hours feel right to you?']],
            },
          ],
          [
            'Book interviews for week 3',
            { s: 'todo', p: 'medium', l: ['interviews'], a: ['maja'], due: 9 },
          ],
          ['Onboarding plan for new hires', { s: 'backlog', p: 'low' }],
          ['Salary bands', { s: 'todo', p: 'medium', a: ['maja'], due: 11 }],
        ],
      },
      {
        name: 'Q3 offsite',
        key: 'OFF',
        color: '#64748b',
        description: 'Two days in Lofoten. Archived after the trip.',
        team: ['maja', 'sara', 'jonas'],
        archivedDaysAgo: 40,
        tasks: [
          ['Book the cabins', { s: 'done', a: ['sara'] }],
          ['Ferry tickets', { s: 'done', a: ['sara'] }],
          ['Agenda for day one', { s: 'done', a: ['maja'] }],
          ['Hiking route with a backup for rain', { s: 'done', a: ['jonas'] }],
          ['Collect receipts', { s: 'done', a: ['sara'] }],
          ['Write up decisions', { s: 'done', a: ['maja'] }],
        ],
      },
    ],
  },
  {
    key: 'bakery',
    name: 'Fjord Bakery',
    slug: 'fjord-bakery-demo',
    color: '#f97316',
    owner: 'sara',
    members: { maja: 'admin', lars: 'member', jonas: 'guest' },
    projects: [
      {
        name: 'Online shop',
        key: 'SHOP',
        color: '#f97316',
        description: 'Pre-orders for pickup, Vipps payment, opening hours.',
        team: ['sara', 'maja', 'lars'],
        tasks: [
          [
            'Pre-order cut-off at 18:00',
            { s: 'in_progress', p: 'high', l: ['checkout'], a: ['maja'], due: 1 },
          ],
          ['Vipps payment', { s: 'done', p: 'urgent', l: ['checkout'], a: ['maja'] }],
          [
            'Photos of the cinnamon buns',
            {
              s: 'todo',
              p: 'medium',
              l: ['content'],
              a: ['lars'],
              due: 3,
              c: [
                ['lars', 'Morning light is best, Thursday?'],
                ['sara', 'Thursday works.'],
              ],
            },
          ],
          ['Christmas menu', { s: 'in_review', p: 'high', l: ['content'], a: ['sara'], due: 0 }],
          [
            'Allergen labels on every product',
            { s: 'todo', p: 'high', l: ['legal'], a: ['lars'], due: 5 },
          ],
          ['Opening hours for holidays', { s: 'todo', p: 'medium', a: ['sara'], due: 2 }],
          ['Gift cards', { s: 'backlog', p: 'low', l: ['idea'] }],
          ['SMS when the order is ready', { s: 'backlog', p: 'medium', l: ['notifications'] }],
          ['Fix map on the contact page', { s: 'done', p: 'low', l: ['bug'], a: ['maja'] }],
          ['Weekly sales report', { s: 'todo', p: 'low', a: ['maja'], due: 8 }],
        ],
      },
    ],
  },
  {
    key: 'personal',
    name: "Maja's workspace",
    slug: 'maja-personal-demo',
    color: '#8b5cf6',
    owner: 'maja',
    members: {},
    projects: [
      {
        name: 'Personal',
        key: 'ME',
        color: '#8b5cf6',
        description: 'Things that are not work.',
        team: ['maja'],
        tasks: [
          ['Renew passport', { s: 'todo', p: 'high', a: ['maja'], due: 4 }],
          ['Book dentist', { s: 'todo', p: 'medium', a: ['maja'], due: -1 }],
          ['Winter tyres', { s: 'done', a: ['maja'] }],
          ['Read "Shape Up"', { s: 'in_progress', p: 'low', a: ['maja'], due: null }],
          [
            'Christmas presents',
            {
              s: 'in_progress',
              p: 'medium',
              a: ['maja'],
              due: 7,
              sub: ['x Mum', 'Dad', 'x Ida', 'Secret Santa at work'],
            },
          ],
          ['Learn to make sourdough', { s: 'backlog', p: 'none', a: ['maja'] }],
        ],
      },
    ],
  },
];

/** Short replies used to give tasks without scripted comments some conversation. */
export const COMMENT_POOL = [
  'Looks good to me.',
  'I can take this after lunch.',
  'Pushed a first version, have a look.',
  'Can we talk about this in stand-up?',
  'Added a screenshot in the description.',
  'Blocked until we hear back from the client.',
  'This is done on my side.',
  'Moving this to next week.',
  'Nice work!',
  'I left two small notes in the doc.',
  'Tested it on my phone too, works.',
  'Should this be its own task?',
];
