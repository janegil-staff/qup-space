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

**Tokens**

- **Access token:** JWT, 15 minutes, sent as `Authorization: Bearer <token>`.
- **Refresh token:** random, 30 days, stored hashed in MongoDB and rotated on every refresh.
  Reusing an old refresh token revokes the whole session family (stolen-token detection).
  - **Web** gets it as an `httpOnly` cookie (`qs_refresh`, path `/api/v1/auth`) and sends requests with `credentials: 'include'`.
  - **Mobile** sends `X-Client: mobile`, gets `refreshToken` in the JSON body, keeps it in SecureStore
    and sends it back in the body of `/refresh` and `/logout`.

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

| Route                                                                         | What                                                                |
| ----------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Auth pages                                                          |
| `/invite?token=…`                                                             | Invite preview and accept (sign up or log in first if needed)       |
| `/w/:workspaceId`                                                             | Home: stats, my tasks, projects                                     |
| `/w/:workspaceId/projects/:projectId`                                         | Kanban board with drag and drop; `?task=<id>` opens the task drawer |
| `/w/:workspaceId/members`                                                     | Members, roles and invites                                          |

- **Session:** the access token is kept in memory and the refresh token in the API's httpOnly cookie.
  On load the app calls `/auth/refresh`, and any `401` triggers one refresh and a retry.
- **Data:** TanStack Query hooks in `src/lib/queries.js`. Drag and drop updates the board
  immediately and sends `POST /tasks/:id/move`; on error the board reloads the real order.
- **Validation:** forms use the same zod schemas as the API (`@qup-space/shared`).
- **Design:** dark sidebar, light content, Geist font, indigo accent. Theme tokens are in `src/app/globals.css`.

### Deploying the web app to Vercel

| Setting        | Value                                                    |
| -------------- | -------------------------------------------------------- |
| Root directory | `apps/web`                                               |
| Framework      | Next.js (auto-detected; installs from the repo root)     |
| Environment    | `NEXT_PUBLIC_API_URL=https://api.your-domain.com/api/v1` |

On the API, set `CORS_ORIGINS` to the web URL and `WEB_URL` to the same (used in email links).
Host web and API on the same site (e.g. `qupspace.com` + `api.qupspace.com`) so the refresh
cookie works with `COOKIE_SAMESITE=lax`.

## Mobile app

`apps/mobile` is an Expo Router app in plain JavaScript (SDK 58).

```bash
cp apps/mobile/.env.example apps/mobile/.env   # set EXPO_PUBLIC_API_URL
npm run dev:api                                # terminal 1
npm run dev:mobile                             # terminal 2, then press i (iOS), a (Android) or scan the QR code
```

`EXPO_PUBLIC_API_URL` must be reachable from the phone: `localhost` works in the iOS simulator,
the Android emulator needs `10.0.2.2`, and a real phone with Expo Go needs your computer's LAN IP
(e.g. `http://192.168.1.20:4000/api/v1`). The API's CORS list only matters for browsers, so the app needs no extra setting.

| Screen                                 | What                                                                                            |
| -------------------------------------- | ----------------------------------------------------------------------------------------------- |
| Login, Create account, Forgot password | Same validation as the API and web                                                              |
| Today                                  | Your open tasks grouped by Overdue / Today / Next 7 days / Later / No due date                  |
| Projects                               | Progress per project, create a project                                                          |
| Board                                  | One column per page: swipe or tap a column chip. Long-press a card to move it, `+` to add tasks |
| Task                                   | Edit status, priority, due date, assignees, labels, description and subtasks (saves as you go)  |
| Team                                   | Members and roles; admins can invite                                                            |
| Account                                | Switch or create workspaces, log out                                                            |

- **Session:** the app sends `X-Client: mobile`, so the API returns the refresh token in the body.
  It is stored in the device keychain (`expo-secure-store`) and rotated on every refresh.
- **Real-time:** same Socket.IO events as the web app, plus presence on the board; reconnects when
  the app returns to the foreground.
- **React version:** the root `package.json` pins React with `overrides`, so Expo and Next.js share
  one copy (`react@19.3.0`). Keep them in step when upgrading Expo.

## Comments, activity and inbox

All under `/api/v1/workspaces/:workspaceId` (Bearer token). Guests can read and comment.

| Method | Path                      | Body   | Result                                                                                |
| ------ | ------------------------- | ------ | ------------------------------------------------------------------------------------- |
| GET    | `/tasks/:taskId/comments` | –      | `{ comments }` oldest first, with `author`                                            |
| POST   | `/tasks/:taskId/comments` | `body` | `201 { comment }`; notifies assignees, creator and earlier commenters                 |
| PATCH  | `/comments/:commentId`    | `body` | your own comments only; sets `editedAt`                                               |
| DELETE | `/comments/:commentId`    | –      | your own, or any as admin                                                             |
| GET    | `/tasks/:taskId/activity` | –      | `{ activity }`: created, title, status, priority, assignees, due, labels, description |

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

Tapping a notification opens the task (or the Today screen for a summary), switching workspace if needed.

| Method | Path                               | Body                      | Result                                                |
| ------ | ---------------------------------- | ------------------------- | ----------------------------------------------------- |
| POST   | `/api/v1/me/devices`               | `token, platform`         | save this device's Expo push token                    |
| DELETE | `/api/v1/me/devices`               | `token`                   | forget it (the app does this on log out)              |
| GET    | `/api/v1/me/notification-settings` | –                         | `{ settings: { assigned, statusChanged, dueToday } }` |
| PATCH  | `/api/v1/me/notification-settings` | any of the three booleans | updated settings                                      |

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

## Deploying the API to DigitalOcean App Platform

The API imports `packages/shared`, so it is deployed from the repo root:

| Setting          | Value                         |
| ---------------- | ----------------------------- |
| Source directory | `/`                           |
| Build command    | `npm ci`                      |
| Run command      | `npm start -w @qup-space/api` |
| HTTP port        | `4000` (or set `PORT`)        |
| Health check     | `/health`                     |

Environment variables: everything in `apps/api/.env.example`, with `NODE_ENV=production`,
a MongoDB Atlas `MONGODB_URI` and a long random `JWT_ACCESS_SECRET`.

## Roadmap

1. ✅ Monorepo + auth API
2. ✅ Workspaces, members, invites, roles
3. ✅ Projects + tasks API, Next.js web app with Kanban board
4. ✅ Real-time updates and presence with Socket.IO
5. ✅ Expo mobile app with push notifications
6. ✅ Comments, activity history and inbox
7. Marketing site, Stripe billing, deployment
