# Qup Space

Work management for small teams — projects, tasks and real-time collaboration on web and mobile.

| Part   | Folder            | Stack                                                 |
| ------ | ----------------- | ----------------------------------------------------- |
| API    | `apps/api`        | Node 22, Express 5, MongoDB (Mongoose), JWT           |
| Web    | `apps/web`        | Next.js 16, Tailwind CSS 4, TanStack Query, dnd-kit   |
| Mobile | `apps/mobile`     | Expo _(phase 5)_                                      |
| Shared | `packages/shared` | zod validation schemas and constants used by all apps |

## Getting started

```bash
nvm use                      # Node 22 (see .nvmrc)
npm install                  # installs every workspace
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
npm run dev:api              # API on http://localhost:4000
npm run dev:web              # web app on http://localhost:3000 (second terminal)
npm test                     # all tests (first run downloads a test MongoDB, ~100 MB)
```

You need a MongoDB for `dev:api`: a local one (`brew services start mongodb-community`)
or a free Atlas cluster. Put its URL in `apps/api/.env` as `MONGODB_URI`.

### Demo data

```bash
npm run seed                 # creates the demo account
npm run seed:reset           # deletes all demo content and creates it fresh (same as seed)
npm run seed:remove          # deletes all demo content and leaves it empty
npm run seed -- --large      # also a "Load test" project with 400 tasks (--large=1500 for more)
```

Log in as **demo@qupspace.com** / **demo1234** (Maja Lund). She owns _Northwind Studio_ (six
projects, one archived, about 120 tasks with subtasks, comments and history, seven teammates
including a guest), is an admin in _Fjord Bakery_ and has a personal workspace. Her Today screen
has overdue tasks, tasks due today and this week, and her inbox has seven unread notifications.
The teammates (`ida@demo.qupspace.com`, `jonas@…`, `sara@…`, `emil@…`, `nora@…`, `amir@…`,
`lars@…`) use the same password, so you can log in as two people to try real-time updates.

- Due dates and history are placed around today, so the data always looks current.
- It only touches the demo users and their workspaces; your own accounts stay as they are.
- It refuses to run against a database that isn't on your computer, unless you add
  `--allow-remote` or put `SEED_ALLOW_REMOTE=true` in your local `apps/api/.env` (never on the
  server). Set `SEED_PASSWORD` to use another password.

### Public demo

With `DEMO_ENABLED=true` on the API, `POST /api/v1/auth/demo` logs anyone in as the demo user
without a password, and the API rebuilds the demo data once a night after `DEMO_RESET_HOUR_UTC`.
`NEXT_PUBLIC_DEMO_ENABLED=true` (web) and `EXPO_PUBLIC_DEMO_ENABLED=true` (mobile) show the
**Try the demo** buttons; the user object has `demo: true`, and the apps show a banner. Actions
that would spoil the demo for the next visitor or send email are blocked with
`403 DEMO_READ_ONLY` (see `src/middleware/demoGuard.js`). Setup for production is in
[docs/DEPLOY.md](docs/DEPLOY.md#public-demo-account).

- The content lives in `apps/api/src/seed/content.js`; `demoData.js` turns it into documents and
  `tests/seed-unit.test.js` checks them against the real models.

In development, emails (verification, password reset) are printed in the API console
instead of being sent. Set `SMTP_HOST` etc. to send real email.

## Project layout

```
qup-space/
├── apps/
│   └── api/
│       ├── src/
│       │   ├── config/        env validation, database
│       │   ├── controllers/   request logic
│       │   ├── middleware/    auth, validation, rate limits, errors
│       │   ├── models/        Mongoose models
│       │   ├── routes/        route definitions only
│       │   ├── services/      tokens, email
│       │   ├── utils/
│       │   ├── app.js         Express app (no listen, used by tests)
│       │   └── server.js      connects to MongoDB and starts listening
│       └── tests/
└── packages/
    └── shared/                @qup-space/shared — schemas, roles
```

## Auth API

Base URL: `/api/v1/auth`

| Method | Path                   | Auth          | Body                    | Result                                      |
| ------ | ---------------------- | ------------- | ----------------------- | ------------------------------------------- |
| POST   | `/register`            | –             | `name, email, password` | `201 { user, accessToken }` + refresh token |
| POST   | `/login`               | –             | `email, password`       | `{ user, accessToken }` + refresh token     |
| POST   | `/refresh`             | refresh token | `refreshToken?`         | new `accessToken` + rotated refresh token   |
| POST   | `/logout`              | refresh token | `refreshToken?`         | `204`, token revoked                        |
| POST   | `/logout-all`          | Bearer        | –                       | `204`, every device signed out              |
| GET    | `/me`                  | Bearer        | –                       | `{ user }`                                  |
| POST   | `/verify-email`        | –             | `token`                 | `{ user }` with `emailVerified: true`       |
| POST   | `/resend-verification` | Bearer        | –                       | new verification email                      |
| POST   | `/forgot-password`     | –             | `email`                 | always `200` (doesn't reveal accounts)      |
| POST   | `/reset-password`      | –             | `token, password`       | password changed, all devices signed out    |
| POST   | `/confirm-email`       | –             | `token`                 | `{ email }`, the new address is now in use  |

**Tokens**

- **Access token:** JWT, 15 minutes, sent as `Authorization: Bearer <token>`.
- **Refresh token:** random, 30 days, stored hashed in MongoDB and rotated on every refresh.
  Reusing an old refresh token revokes the whole session family (stolen-token detection).
  - **Web** gets it as an `httpOnly` cookie (`qs_refresh`, path `/api/v1/auth`) and sends requests with `credentials: 'include'`.
  - **Mobile** sends `X-Client: mobile`, gets `refreshToken` in the JSON body, keeps it in SecureStore
    and sends it back in the body of `/refresh` and `/logout`.

**Ending sessions.** "Log out everywhere", a password change or reset and account deletion
revoke every refresh token, forget push devices and set `tokensValidAfter` on the user, so
access tokens issued before that moment get `401 SESSION_ENDED` at once instead of living out
their 15 minutes. Open sockets get `session:ended` (or `account:deleted`) and are closed.

## Account API

Base URL: `/api/v1/me`, all with `Authorization: Bearer`.

| Method | Path             | Body                           | Result                                             |
| ------ | ---------------- | ------------------------------ | -------------------------------------------------- |
| PATCH  | `/`              | `name`                         | `{ user }`                                         |
| POST   | `/password`      | `currentPassword, newPassword` | new session for this device, all others logged out |
| POST   | `/email`         | `email, password`              | `{ user }` with `pendingEmail`; link sent to it    |
| DELETE | `/email`         | –                              | `{ user }`, pending change cancelled               |
| GET    | `/export`        | –                              | JSON download of everything stored about you       |
| GET    | `/deletion-plan` | –                              | what happens to each workspace you own             |
| POST   | `/delete`        | `password`                     | `204`, account deleted                             |

A wrong password gives `400 WRONG_PASSWORD` (not 401, so clients don't try to refresh).

**Deleting an account** hands each workspace you own to its longest-serving admin, then
member. Workspaces with nobody else (or only guests) are deleted with everything in them. The
user document stays as an anonymous "Deleted user" (name, email and password replaced), so
comments and task history still make sense. Memberships, assignments, invites, sessions, push
devices and the inbox are removed, and a goodbye email goes to the old address.

**Errors** always look like:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": { "email": "Enter a valid email address" }
  }
}
```

## Workspaces API

Base URL: `/api/v1/workspaces` — all routes need `Authorization: Bearer <accessToken>`.
Every new user gets a personal workspace ("Jan's workspace") on sign-up.

| Method | Path                      | Min. role                    | Body           | Result                                               |
| ------ | ------------------------- | ---------------------------- | -------------- | ---------------------------------------------------- |
| GET    | `/`                       | –                            | –              | `{ workspaces: [{ …, role }] }` for the current user |
| POST   | `/`                       | –                            | `name`         | `201 { workspace }`, you become owner                |
| GET    | `/:id`                    | guest                        | –              | `{ workspace }` with `role` and `memberCount`        |
| PATCH  | `/:id`                    | admin                        | `name?`        | `{ workspace }`                                      |
| DELETE | `/:id`                    | owner                        | –              | `204`, also deletes members and invites              |
| POST   | `/:id/transfer-ownership` | owner                        | `userId`       | new owner; you become admin                          |
| GET    | `/:id/members`            | guest                        | –              | `{ members }` sorted by role, then name              |
| PATCH  | `/:id/members/:userId`    | admin                        | `role`         | `{ member }`                                         |
| DELETE | `/:id/members/:userId`    | admin (or yourself to leave) | –              | `204`                                                |
| GET    | `/:id/invites`            | admin                        | –              | pending invites                                      |
| POST   | `/:id/invites`            | admin                        | `email, role?` | `201 { invite }` + email with link                   |
| DELETE | `/:id/invites/:inviteId`  | admin                        | –              | `204`, invite revoked                                |

Invite links point to `WEB_URL/invite?token=…`:

| Method | Path                     | Auth   | Body    | Result                                             |
| ------ | ------------------------ | ------ | ------- | -------------------------------------------------- |
| GET    | `/api/v1/invites/:token` | –      | –       | public preview: workspace, inviter, role, `status` |
| POST   | `/api/v1/invites/accept` | Bearer | `token` | `{ workspace }`, you are now a member              |

**Roles:** `owner` > `admin` > `member` > `guest`.

- Non-members get `404` for a workspace (ids can't be probed); members with too low a role get `403`.
- Admins manage members and guests. Only the owner can invite, promote, demote or remove admins.
- The owner can't be removed or leave — transfer ownership or delete the workspace instead.
- An invite can only be accepted by a user logged in with the invited email, expires after 7 days,
  and a new invite to the same email replaces the old one.

## Projects and tasks API

All under `/api/v1/workspaces/:workspaceId` with `Authorization: Bearer <accessToken>`.

| Method | Path                            | Min. role | Body / query                                                                        | Result                                                   |
| ------ | ------------------------------- | --------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------- |
| GET    | `/projects`                     | guest     | `?archived=true`                                                                    | `{ projects }` with `taskCount: { total, done }`         |
| POST   | `/projects`                     | member    | `name, key?, description?, color?`                                                  | `201 { project }` with default columns                   |
| GET    | `/projects/:projectId`          | guest     | –                                                                                   | `{ project }` with `statusCounts`                        |
| PATCH  | `/projects/:projectId`          | member    | `name?, description?, color?, archived?`                                            | `{ project }`                                            |
| PUT    | `/projects/:projectId/statuses` | admin     | `statuses: [{ id?, name, category, color? }]`                                       | replaces the columns                                     |
| DELETE | `/projects/:projectId`          | admin     | –                                                                                   | `204`, deletes its tasks                                 |
| GET    | `/projects/:projectId/tasks`    | guest     | `?status= &assignee=me\|<id> &priority= &label= &q= &parentId=`                     | `{ tasks }` sorted by position                           |
| POST   | `/projects/:projectId/tasks`    | member    | `title, description?, status?, priority?, assignees?, labels?, dueDate?, parentId?` | `201 { task }`                                           |
| GET    | `/tasks/:taskId`                | guest     | –                                                                                   | `{ task }` with `subtasks` and `project` (incl. columns) |
| PATCH  | `/tasks/:taskId`                | member    | any task field (`dueDate: null` clears it)                                          | `{ task }`                                               |
| POST   | `/tasks/:taskId/move`           | member    | `status, afterId?, beforeId?`                                                       | `{ task }` in its new place                              |
| DELETE | `/tasks/:taskId`                | member    | –                                                                                   | `204`, deletes its subtasks                              |
| GET    | `/my-tasks`                     | guest     | –                                                                                   | open tasks assigned to you, soonest due first            |

**Projects** get a short key (`Qup Website` → `QW`, unique per workspace) and tasks are numbered
`QW-1`, `QW-2`, … Every project starts with the columns Backlog, To do, In progress, In review and Done.
Each column has a category (`todo`, `in_progress`, `done`, `canceled`); moving a task into a `done`
column sets `completedAt`, moving it out clears it. A column can't be removed while it has tasks.

**Drag and drop:** `POST /tasks/:id/move` with the target column and the ids of the task above
(`afterId`) and below (`beforeId`) the drop position. Tasks are ordered with fractional ranking,
so a move updates one task; the column is renumbered automatically when there's no room left.

**Subtasks:** create a task with `parentId` (one level deep). Task lists show top-level tasks
with `subtaskCount: { total, done }`; use `?parentId=<id>` to list a task's subtasks.

## Web app

`apps/web` is a Next.js App Router app in plain JavaScript.

| Route                                                                         | What                                                                                          |
| ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Auth pages                                                                                    |
| `/invite?token=…`                                                             | Invite preview and accept (sign up or log in first if needed)                                 |
| `/w/:workspaceId`                                                             | Home: stats, my tasks, projects                                                               |
| `/w/:workspaceId/projects/:projectId`                                         | Board, list or calendar (`?view=list` / `?view=calendar`); `?task=<id>` opens the task drawer |
| `/w/:workspaceId/members`                                                     | Members, roles and invites                                                                    |

- **Session:** the access token is kept in memory and the refresh token in the API's httpOnly cookie.
  On load the app calls `/auth/refresh`, and any `401` triggers one refresh and a retry.
- **Data:** TanStack Query hooks in `src/lib/queries.js`. Drag and drop updates the board
  immediately and sends `POST /tasks/:id/move`; on error the board reloads the real order.
- **Validation:** forms use the same zod schemas as the API (`@qup-space/shared`).
- **Project views:** Board · List · Calendar in the project header. The choice is in the URL
  (`?view=`) and remembered per project in the browser. The **list** sorts by any column (click
  again to reverse, a third time for board order), groups by status, and changes status or priority
  inline. The **calendar** shows a month of due dates (weeks start on Monday): drag a task to another
  day to reschedule it, onto "No due date" to clear it, or use `+` on a day to add a task due then.
  Status, priority and due date changes show at once and roll back if the server says no.
- **Search (⌘K):** press ⌘K (Ctrl K on Windows and Linux), or `/` when you're not typing, or click
  "Search…" in the sidebar. With nothing typed it lists your projects and quick actions; as you type it
  shows tasks, projects and people from `GET /search`. Arrow keys move, Enter opens (a task opens in
  the board's drawer), Esc closes. The palette lives in `src/components/CommandPalette.js`.
- **Design:** one dark "night" palette across the landing page, auth pages and the app (deep indigo,
  iris accent, Geist font, Bricolage Grotesque for big headlines). Tokens are in `src/app/globals.css`:
  inside the app use the semantic ones — `bg-surface` (page), `bg-panel` (cards, bars, modals),
  `bg-raised` (menus, focused inputs), `border-line` / `ring-line`, and `text-fg` → `text-fg-4` from
  headings down to placeholders. `iris` / `text-iris-soft` is the accent.
  `<NightSurface>` (`src/components/ui/Surface.js`) switches `Button`, `Input`, `Select`, `Field` and
  `FormError` to their dark styles; the auth layout and the workspace layout both use it. Only the
  privacy and terms pages are light.

### Pages

- `/` — landing page (public), `/privacy` and `/terms`
- `/login`, `/register` and the other auth pages
- `/app` — sends you to your last workspace
- `/w/:workspaceId/...` — the app itself

`robots.txt`, `sitemap.xml` and the share image (`/opengraph-image`) are generated from
`src/app`. Set `NEXT_PUBLIC_SITE_URL` so links in them use the real domain.

## Mobile app

`apps/mobile` is an Expo Router app in plain JavaScript (SDK 58).

```bash
cp apps/mobile/.env.example apps/mobile/.env   # set EXPO_PUBLIC_API_URL
npm run dev:api                                # terminal 1
npm run dev:mobile                             # terminal 2 (Expo Go), then press i (iOS), a (Android) or scan the QR code
```

`dev:mobile` opens the app in Expo Go. Once you have a development build installed (see push
notifications below), use `npm run dev:mobile:build` instead. Add `-c` after `npx expo start` in
`apps/mobile` to clear the Metro cache.

`EXPO_PUBLIC_API_URL` must be reachable from the phone: `localhost` works in the iOS simulator,
the Android emulator needs `10.0.2.2`, and a real phone with Expo Go needs your computer's LAN IP
(e.g. `http://192.168.1.20:4000/api/v1`). The API's CORS list only matters for browsers, so the app needs no extra setting.

| Screen                                 | What                                                                                                                                                                  |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Login, Create account, Forgot password | Same validation as the API and web                                                                                                                                    |
| Today                                  | Your open tasks grouped by Overdue / Today / Next 7 days / Later / No due date                                                                                        |
| Projects                               | Progress per project, create a project                                                                                                                                |
| Board                                  | Board · List · Dates. Board: one column per page, swipe or tap a chip; List: grouped by column; Dates: open tasks by when they're due. Long-press to move, `+` to add |
| Task                                   | Edit status, priority, due date, assignees, labels, description and subtasks (saves as you go)                                                                        |
| Team                                   | Members and roles; admins can invite                                                                                                                                  |
| Account                                | Switch or create workspaces, log out                                                                                                                                  |
| Search                                 | Search button on every tab: tasks, projects and people; type a key like `WEB-12` to jump to it                                                                        |

- **Session:** the app sends `X-Client: mobile`, so the API returns the refresh token in the body.
  It is stored in the device keychain (`expo-secure-store`) and rotated on every refresh.
- **Real-time:** same Socket.IO events as the web app, plus presence on the board; reconnects when
  the app returns to the foreground.
- **Design:** the same night palette as the landing page (deep indigo, iris accent), always dark.
  Colours live in `src/theme.js`; use `colors.brandText` for iris text and icons on dark surfaces
  and spread `inputProps` on any raw `TextInput` for the dark keyboard.
- **Releasing:** icons and the splash screen are in `apps/mobile/assets`, store graphics in
  `apps/mobile/store`. Store texts, reviewer notes, privacy answers and the EAS build and submit
  steps are in [docs/STORE.md](docs/STORE.md).
- **React version:** the root `package.json` pins React with `overrides`, so Expo and Next.js share
  one copy (`react@19.3.0`). Keep them in step when upgrading Expo.

## Search API

| Method | Path                                     | Min. role | Query             | Result                                |
| ------ | ---------------------------------------- | --------- | ----------------- | ------------------------------------- |
| GET    | `/api/v1/workspaces/:workspaceId/search` | guest     | `q, limit?` (≤20) | `{ query, tasks, projects, members }` |

- **Tasks** match on title, key and description; each result carries its status (name, colour,
  category) and project, so the apps can show it without another request. A task key in any form
  (`WEB-12`, `web 12`, `web12`) always comes first.
- **Ranking:** exact match, then "starts with", then a word that starts with the query, then
  anywhere; title before key before description; open tasks before finished ones, then most
  recently updated. The ranking is in `src/services/search.js` and has its own unit tests.
- **Projects** (name, key) and **members** (name, email) return up to 5 each. Archived projects
  and their tasks are included and marked `archived: true`.
- Input is matched literally (regex characters are escaped), and it is rate limited to 120
  requests a minute; the apps wait until you stop typing before they ask.

## Comments, activity and inbox

All under `/api/v1/workspaces/:workspaceId` (Bearer token). Guests can read and comment.

| Method | Path                      | Body   | Result                                                                                                |
| ------ | ------------------------- | ------ | ----------------------------------------------------------------------------------------------------- |
| GET    | `/tasks/:taskId/comments` | –      | `{ comments }` oldest first, with `author`                                                            |
| POST   | `/tasks/:taskId/comments` | `body` | `201 { comment }` with `mentions: [{ id, name }]`; notifies assignees, creator and earlier commenters |
| PATCH  | `/comments/:commentId`    | `body` | your own comments only; sets `editedAt`                                                               |
| DELETE | `/comments/:commentId`    | –      | your own, or any as admin                                                                             |
| GET    | `/tasks/:taskId/activity` | –      | `{ activity }`: created, title, status, priority, assignees, due, labels, description                 |

**@mentions.** A comment body stores a mention as `<@userId>`; the apps show it as a highlighted
"@Name" and turn "@Name" back into the token when you send. Type `@` in the comment box (web and
mobile) to pick someone. The API keeps only mentions of workspace members, returns them as
`mentions: [{ id, name }]`, and tells the people mentioned "X mentioned you on WEB-12" instead of the
usual comment notification. Editing a comment only notifies people who were added. The helpers
(`mentionIds`, `splitMentions`, `mentionsToText`, `textToMentions`, `mentionAtCursor`) live in
`@qup-space/shared`.

Activity stores names as they were (e.g. `{ type: 'status', data: { from: 'To do', to: 'Done' } }`),
so history still reads correctly after columns or people are renamed. Task lists include `commentCount`.

**Inbox** (`/api/v1/me`):

| Method | Path                  | Body / query                                         | Result                                        |
| ------ | --------------------- | ---------------------------------------------------- | --------------------------------------------- |
| GET    | `/notifications`      | `?workspaceId= &unread=true &before=<iso> &limit=30` | `{ notifications, unreadCount }` newest first |
| POST   | `/notifications/read` | `{ ids }` or `{ all: true, workspaceId? }`           | marks them read                               |

Every assignment, column change, comment and due-today reminder lands in the inbox (live via the
`notification:new` socket event). Push follows the per-kind settings; the inbox always gets it.
Notifications are deleted after 90 days.

## Push notifications

The API sends pushes through [Expo's push service](https://docs.expo.dev/push-notifications/sending-notifications/):

| When                                     | Who gets it                                                                             | Setting         |
| ---------------------------------------- | --------------------------------------------------------------------------------------- | --------------- |
| Someone assigns you a task               | the new assignees (not the person who assigned)                                         | `assigned`      |
| A task you're on moves to another column | its assignees (not the person who moved it)                                             | `statusChanged` |
| A task you're on is due today            | its assignees, once per day after `DUE_REMINDER_HOUR_UTC` (one summary push if several) | `dueToday`      |
| Someone @mentions you in a comment       | the people mentioned (instead of the usual comment notification)                        | `mentions`      |

Tapping a notification opens the task (or the Today screen for a summary), switching workspace if needed.

| Method | Path                               | Body                     | Result                                                                    |
| ------ | ---------------------------------- | ------------------------ | ------------------------------------------------------------------------- |
| POST   | `/api/v1/me/devices`               | `token, platform`        | save this device's Expo push token                                        |
| DELETE | `/api/v1/me/devices`               | `token`                  | forget it (the app does this on log out)                                  |
| GET    | `/api/v1/me/notification-settings` | –                        | `{ settings: { assigned, statusChanged, dueToday, comments, mentions } }` |
| PATCH  | `/api/v1/me/notification-settings` | any of the five booleans | updated settings                                                          |

Tokens that Expo reports as `DeviceNotRegistered` are deleted automatically. Pushes never slow down
or fail the request that caused them.

**Testing push on a phone.** Expo Go can't receive remote pushes (Expo SDK 53+), so use a development build:

```bash
cd apps/mobile
npx eas init                  # creates the EAS project and fills extra.eas.projectId in app.json
npm run build:dev:ios         # or build:dev:android; install the build on your phone
npm start                     # the dev build connects to Metro like Expo Go does
```

Everything else in the app keeps working in Expo Go; the Account screen just shows that push needs a development build.

## Real-time

The API runs a Socket.IO server on the same port. The web app connects with the access token,
joins the current workspace and the project you're looking at, and updates its cache when
someone else changes something — no reloads.

| Client → server  | Payload           | Notes                                       |
| ---------------- | ----------------- | ------------------------------------------- |
| `workspace:join` | `{ workspaceId }` | members only; leaves the previous workspace |
| `project:join`   | `{ projectId }`   | members only; ack returns current viewers   |
| `project:leave`  | `{ projectId }`   |                                             |

| Server → client                                             | Room      | Payload                                                |
| ----------------------------------------------------------- | --------- | ------------------------------------------------------ |
| `task:created`, `task:updated`                              | project   | `{ task }`                                             |
| `task:deleted`                                              | project   | `{ id, parent }`                                       |
| `tasks:changed`                                             | workspace | `{ projectId }` (refresh counts and My tasks)          |
| `project:created`, `project:updated`, `project:deleted`     | workspace | `{ project }` / `{ id }`                               |
| `members:changed`, `workspace:updated`, `workspace:deleted` | workspace |                                                        |
| `presence`                                                  | project   | `{ projectId, users }` — who is viewing right now      |
| `workspace:removed`                                         | user      | sent when you're removed; your sockets leave its rooms |

- **Auth:** `io(url, { auth: { token: accessToken } })`. Bad or expired tokens get `connect_error: unauthorized`;
  the web app refreshes the token and reconnects.
- **No echo:** requests carry `X-Socket-Id`, and the API skips that socket when broadcasting,
  so your own change isn't applied twice.
- **Missed events:** after a reconnect the web app refetches what's on screen.
- **Scaling:** one API instance needs nothing extra. For several instances, add the
  Socket.IO Redis adapter so events reach clients on every instance.

## Deployment

See [docs/DEPLOY.md](docs/DEPLOY.md): MongoDB Atlas, the API on DigitalOcean App Platform
(built with `apps/api/Dockerfile`), the web app on Vercel, email with Resend and the mobile
builds with EAS. CI runs in GitHub Actions (`.github/workflows/ci.yml`).

## Roadmap

1. ✅ Monorepo + auth API
2. ✅ Workspaces, members, invites, roles
3. ✅ Projects + tasks API, Next.js web app with Kanban board
4. ✅ Real-time updates and presence with Socket.IO
5. ✅ Expo mobile app with push notifications
6. ✅ Comments, activity history and inbox
7. ✅ Landing page, privacy and terms, production deployment
8. ✅ Account settings: name, email, password, log out everywhere, data export, account deletion
9. ✅ Search: ⌘K command palette on web, search screen on mobile
10. ✅ List and calendar views (web), Board · List · Dates on mobile
11. ✅ @mentions in comments, with their own notification setting
12. Public demo account ("Try the demo"), reset every night

Qup Space is free to use: no paid plans or subscriptions are planned.
