# Releasing the mobile app

Texts and answers for App Store Connect and Google Play Console, and the release steps.
The app is free, has no ads, no in-app purchases and no tracking.

## Before the first build

1. `https://api.space.qupda.com/health` answers `{"status":"ok","db":"up"}`. The API address is
   built into the app (`apps/mobile/eas.json`), so it has to be final.
2. `https://space.qupda.com/privacy` and `/terms` load.
3. On the API: `DEMO_ENABLED=true`, so reviewers can use **Try the demo**.

## Build and submit

```bash
cd apps/mobile
npx eas login
npx eas init                                       # first time: links the project, sets projectId
npx eas build --platform ios --profile production
npx eas build --platform android --profile production
npx eas submit --platform ios                      # uploads to App Store Connect / TestFlight
npx eas submit --platform android                  # needs the first upload done by hand, see below
```

- **iOS:** answer "yes" when EAS offers to create the distribution certificate, provisioning
  profile and the **push notification key**. Builds land in TestFlight; test there before you
  submit for review.
- **Android:** Google requires the **first** upload of a new app to be done by hand. Download the
  `.aab` from the EAS build page and upload it in Play Console → Testing → **Internal testing** →
  Create new release. After that, `eas submit` works (it needs a Google service account key;
  EAS explains the steps the first time). `eas.json` sends to the internal track as a draft.
- Build numbers count up by themselves (`autoIncrement`, `appVersionSource: remote`). Change
  `version` in `app.json` (now `1.0.0`) for each release users see.
- iPad is turned off (`supportsTablet: false`), so App Store Connect only asks for iPhone
  screenshots. Turn it on later together with iPad screenshots.

## Listing

**App name:** Qup Space

**Subtitle (iOS, 30 characters):** Shared boards for small teams

**Short description (Google Play, 80 characters):**
A shared board for small teams. See every change the moment it happens.

**Promotional text (iOS, 170 characters):**
Plan projects together on a live board. Assign tasks, comment and @mention people, and get a
short reminder for what's due today. Free to use, no ads.

**Description:**

> Qup Space is a shared board for small teams. When someone moves a task, everyone sees it land,
> on the web and on their phone.
>
> • Boards, lists and due dates: one column per screen on your phone, swipe between them, or see
> your open tasks grouped by when they're due.
> • Today: everything assigned to you across projects, overdue first.
> • Tasks with priorities, labels, subtasks, due dates and a full history of changes.
> • Comments with @mentions, so the right person is told.
> • One inbox for assignments, moves, comments and mentions, with push notifications you choose.
> • Search across tasks, projects and people. Type a key like WEB-12 to jump straight to a task.
> • Roles for real teams: owners, admins, members and guests.
> • The same workspaces on the web at space.qupda.com.
>
> Free to use, no ads and no tracking. You can export your data or delete your account at any
> time from the app.
>
> Just looking? Tap "Try the demo" on the login screen to explore a sample workspace without an
> account.

**Keywords (iOS, 100 characters):**
kanban,tasks,projects,team,board,todo,planner,collaboration,productivity,workflow

**Category:** Productivity (secondary: Business)

**What's new (1.0.0):** First release.

**URLs**

| Field              | Value                             |
| ------------------ | --------------------------------- |
| Support URL        | `https://space.qupda.com`         |
| Marketing URL      | `https://space.qupda.com`         |
| Privacy policy URL | `https://space.qupda.com/privacy` |
| Contact email      | `hello@qupda.com`                 |

**Copyright:** © 2026 Qup DA

## Notes for the reviewers

App Store Connect → App Review Information, Google Play → App access:

> No account is needed to review the app: tap **"Try the demo, no account needed"** on the login
> screen. It opens a shared sample workspace with projects, tasks, comments and notifications.
> The demo account can't change its email or password or be deleted (it is shared and reset every
> night); to test sign-up, email change and account deletion, create a normal account with any
> email address you can read. Account deletion: Account tab → Delete account.

Both stores also have a field for a username and password. If it is required, create a normal
account for the reviewers (e.g. `review@qupda.com`) and give them that, plus the note above.

## Privacy answers

**Apple (App Privacy)** and **Google (Data safety)** ask the same questions:

| Data                           | Collected | Linked to the user | Used for                          | Tracking |
| ------------------------------ | --------- | ------------------ | --------------------------------- | -------- |
| Name                           | Yes       | Yes                | App functionality                 | No       |
| Email address                  | Yes       | Yes                | App functionality                 | No       |
| User content (tasks, comments) | Yes       | Yes                | App functionality                 | No       |
| Device ID (push token)         | Yes       | Yes                | App functionality (notifications) | No       |

- No location, contacts, photos, health, payment, browsing or advertising data.
- No third-party analytics or ads SDKs.
- Data is encrypted in transit (HTTPS).
- Users can request deletion: in the app (Account → Delete account) and on the web.
- Google: "Is all of the user data collected by your app encrypted in transit?" → Yes.
  "Do you provide a way for users to request that their data is deleted?" → Yes.

**Export compliance (iOS):** the app only uses standard HTTPS, so
`ITSAppUsesNonExemptEncryption` is `false` in `app.json`, and App Store Connect won't ask again.

**Content rating:** no violence, no sexual content, users can communicate with each other inside
a workspace (comments). Google's questionnaire: "Users can interact" → Yes (limited to invited
workspace members). Expected rating: 4+ / Everyone.

## Screenshots

Take them from the demo account (Try the demo) so they show real content:

1. Today (greeting, stats, tasks by due date)
2. A project board with cards
3. A task with subtasks, comments and an @mention
4. Inbox with unread notifications
5. Search with results

Sizes: iPhone 6.9" (1320 × 2868) is enough for iOS; Google Play takes phone screenshots between
1080 × 1920 and 1440 × 3120. The Google Play **feature graphic** (1024 × 500) and the 512 × 512
**app icon** for the listing are in `apps/mobile/store/`.
