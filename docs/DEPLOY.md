# Deploying Qup Space

The production setup, all in the EU:

| Part     | Where                                 | Address                       |
| -------- | ------------------------------------- | ----------------------------- |
| Database | MongoDB Atlas, Frankfurt              | private                       |
| API      | DigitalOcean App Platform, Amsterdam  | `https://api.space.qupda.com` |
| Web      | Vercel                                | `https://space.qupda.com`     |
| Email    | Resend (SMTP)                         | `no-reply@qupda.com`          |
| Mobile   | EAS Build → App Store and Google Play |                               |

Using another domain? Replace `space.qupda.com` everywhere below, and also in `.do/app.yaml`,
`apps/mobile/eas.json` and `.github/workflows/ci.yml`.

Web and API must share a domain (`space.qupda.com` + `api.space.qupda.com`). Then the login cookie
is "same-site" and works with `COOKIE_SAMESITE=lax`. If you test on the default
`*.vercel.app` and `*.ondigitalocean.app` addresses first, set `COOKIE_SAMESITE=none` on the API
until the real domain is connected.

## 1. MongoDB Atlas

1. Create a project, then a cluster: **M0 (free)**, provider **AWS**, region
   **Frankfurt (eu-central-1)**.
2. **Database Access** → add a user with a long generated password and the
   "Read and write to any database" role.
3. **Network Access** → add `0.0.0.0/0`. App Platform has no fixed outgoing IP unless you buy
   dedicated egress, so the strong password is what protects the database.
4. **Connect → Drivers** → copy the connection string and add the database name:

   ```
   mongodb+srv://qupspace:<password>@cluster0.xxxxx.mongodb.net/qup-space?retryWrites=true&w=majority
   ```

## 2. Email with Resend

1. Sign up at resend.com and add the domain `qupda.com`.
2. Add the DNS records Resend shows (SPF, DKIM and MX for the `send` subdomain) at your domain
   registrar, and wait until the domain shows **Verified**.
3. Create an API key with "Sending access". That key is the SMTP password:

   | Variable    | Value                  |
   | ----------- | ---------------------- |
   | `SMTP_HOST` | `smtp.resend.com`      |
   | `SMTP_PORT` | `465`                  |
   | `SMTP_USER` | `resend`               |
   | `SMTP_PASS` | the API key (`re_...`) |

Any other SMTP provider works too; only these four variables change.

## 3. API on DigitalOcean App Platform

The API is built with `apps/api/Dockerfile`, which installs only the API and the shared
package (about 130 packages instead of the whole monorepo).

**With the dashboard:** Create App → GitHub → `janegil-staff/qup-space`, branch `main`, then:

| Setting          | Value                 |
| ---------------- | --------------------- |
| Source directory | `/`                   |
| Build            | Dockerfile            |
| Dockerfile path  | `apps/api/Dockerfile` |
| HTTP port        | `4000`                |
| Health check     | HTTP, path `/health`  |
| Region           | Frankfurt             |
| Instance         | 1 × the smallest size |

**Or with doctl:** `doctl apps create --spec .do/app.yaml`.

Environment variables (mark the last three as **Encrypted**):

```
NODE_ENV=production
PORT=4000
WEB_URL=https://space.qupda.com
CORS_ORIGINS=https://space.qupda.com
COOKIE_SAMESITE=lax
EMAIL_FROM=Qup Space <no-reply@qupda.com>
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_USER=resend
DUE_REMINDER_HOUR_UTC=6
MONGODB_URI=<from step 1>
JWT_ACCESS_SECRET=<see below>
SMTP_PASS=<from step 2>
```

Generate the JWT secret on your Mac:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Keep **one instance**. Real-time events and the "due today" job run inside the API process. To
run several instances later, add the Socket.IO Redis adapter and move the job to a separate
worker.

Then **Settings → Domains → Add domain** `api.space.qupda.com`. DigitalOcean shows a CNAME record
to add at your registrar and issues the HTTPS certificate itself.

Check it:

```bash
curl https://api.space.qupda.com/health
# {"status":"ok","db":"up"}
```

The runtime log starts with ⚠ lines if a production setting looks wrong (for example
`WEB_URL` still pointing to localhost). A clean start has none.

## 4. Web on Vercel

Add New → Project → import `janegil-staff/qup-space`, then:

| Setting                                  | Value                                      |
| ---------------------------------------- | ------------------------------------------ |
| Root directory                           | `apps/web`                                 |
| Framework                                | Next.js (detected)                         |
| Include files outside the root directory | on (default; needed for `packages/shared`) |

Environment variables (Production):

```
NEXT_PUBLIC_API_URL=https://api.space.qupda.com/api/v1
NEXT_PUBLIC_SITE_URL=https://space.qupda.com
NEXT_PUBLIC_CONTACT_EMAIL=hello@qupda.com
NEXT_PUBLIC_DEMO_ENABLED=true
```

`NEXT_PUBLIC_*` values are built into the pages, so **redeploy** after changing them.

Then **Settings → Domains → Add Existing**: `space.qupda.com`. The nameservers of `qupda.com`
point to Vercel, so Vercel creates the DNS record by itself. The API's record lives on the same
DNS page (Vercel → Domains → `qupda.com` → DNS Records):

| Type  | Name        | Value                                   |
| ----- | ----------- | --------------------------------------- |
| CNAME | `api.space` | `seashell-app-7hg3s.ondigitalocean.app` |
| TXT   | `_dmarc`    | `v=DMARC1; p=none;`                     |

The install command lives in `apps/web/vercel.json`: it installs from the repo root with
`npm ci -w @qup-space/web`, which avoids npm's "Tracker idealTree already exists" error with
Vercel's default `npm install --prefix=../..` and skips the mobile app's packages.

## 5. Mobile builds

`apps/mobile/eas.json` already points the `preview` and `production` builds at
`https://api.space.qupda.com/api/v1`.

```bash
cd apps/mobile
eas build --profile production --platform all
eas submit --profile production --platform ios
eas submit --profile production --platform android
```

The store listings need the privacy policy URL: `https://space.qupda.com/privacy`. Store texts,
reviewer notes and privacy answers are in [STORE.md](STORE.md).

## Public demo account

Visitors can click **Try the demo** on the landing page, the login page or the app's login
screen and land in the seeded _Northwind Studio_ workspace without an account.

| Where        | Setting                    | Value                          |
| ------------ | -------------------------- | ------------------------------ |
| API (DO)     | `DEMO_ENABLED`             | `true`                         |
| API (DO)     | `DEMO_RESET_HOUR_UTC`      | `2` (03:00 in Oslo in winter)  |
| Web (Vercel) | `NEXT_PUBLIC_DEMO_ENABLED` | `true`, then redeploy          |
| Mobile (EAS) | `EXPO_PUBLIC_DEMO_ENABLED` | `true` (already in `eas.json`) |

- The first "Try the demo" creates the demo data; after that the API rebuilds it once a night,
  so whatever visitors change is gone by morning.
- Visitors can do almost everything, but the demo user can't change its name, email or password,
  delete the account, log out everyone, send invites (real emails), delete or give away a
  workspace, or remove people. Push registration is ignored so visitors don't get each other's
  pushes.
- In production the seeded users get a random password, so the only way in is the button. Set
  `SEED_PASSWORD` on the API if you want to log in with a password too.
- To turn the demo off, set `DEMO_ENABLED=false` (and the two public flags) and run
  `npm run seed:remove -- --allow-remote` against the production database.

## 6. Check that everything works

1. Open `https://space.qupda.com`. The landing page loads, and **Get started** opens sign-up.
2. Register. The verification email arrives from `no-reply@qupda.com` and its link opens
   `https://space.qupda.com/verify-email`.
3. Reload the app: you stay logged in (the refresh cookie works).
4. Invite a second email address and accept the invite in a private window.
5. With both windows on the same board, move a task: it moves in the other window too.
6. On a phone with a production or preview build: log in, allow notifications, assign
   yourself a task from the web and check that the push arrives.
7. Share `https://space.qupda.com` in a chat app and check the preview image.

## Continuous integration

`.github/workflows/ci.yml` runs the API and shared tests (with an in-memory MongoDB) and builds
the web app on every push and pull request. App Platform and Vercel deploy `main` on their own.
