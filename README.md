# Qup Space

Work management for small teams — projects, tasks and real-time collaboration on web and mobile.

| Part   | Folder            | Stack                                                 |
| ------ | ----------------- | ----------------------------------------------------- |
| API    | `apps/api`        | Node 22, Express 5, MongoDB (Mongoose), JWT           |
| Web    | `apps/web`        | Next.js _(phase 3)_                                   |
| Mobile | `apps/mobile`     | Expo _(phase 5)_                                      |
| Shared | `packages/shared` | zod validation schemas and constants used by all apps |

## Getting started

```bash
nvm use                      # Node 22 (see .nvmrc)
npm install                  # installs every workspace
cp apps/api/.env.example apps/api/.env
npm run dev:api              # http://localhost:4000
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
2. Workspaces, members, invites, roles
3. Projects + tasks API, Next.js web app with Kanban board
4. Real-time updates with Socket.IO
5. Expo mobile app
6. Comments, activity, notifications, My Work dashboard
7. Marketing site, Stripe billing, deployment
