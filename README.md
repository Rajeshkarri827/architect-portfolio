# Architecture Portfolio — full-stack version

A portfolio site for an architect, with a real backend: Node.js + Express API,
SQLite database, and password-protected admin editing with JWT sessions.
The frontend is a React (Vite + Tailwind) app styled like an architectural
drawing set — sheet numbers, coordinate labels, hairline rules.

```
architect-site/
  server/     Express API + SQLite database + image uploads
  client/     React frontend (Vite)
```

## How it works

- **Public visitors** see the site and hit "Message on WhatsApp" — no login
  needed, nothing exposed.
- **The admin** (your friend) reveals a hidden settings icon by adding
  `?admin=1` to the URL, or typing the word `admin` anywhere on the page.
  Clicking it asks for the site password, which logs her in with a token
  that lasts 12 hours. From there she can edit every text field, swap
  images (upload or paste a URL), add/remove projects and services, and
  change her password.
- All content lives in a SQLite file (`server/data.db`) — no external
  database service to pay for or configure.
- Uploaded images are saved to `server/uploads/` and served back at
  `/uploads/<filename>`.

## 1. Local setup

You'll need [Node.js](https://nodejs.org) 18+ installed.

### Backend

```bash
cd server
cp .env.example .env
```

Open `.env` and fill in:
- `JWT_SECRET` — a long random string. Generate one with:
  `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
- `ADMIN_PASSWORD` — the password your friend will use to log in the first
  time (she can change it later from the admin panel).

Then:

```bash
npm install
npm run dev      # or: npm start
```

The API runs at `http://localhost:4000`. The first time it starts, it
creates `data.db` and seeds it with placeholder content and the admin
password from `.env`.

### Frontend

In a second terminal:

```bash
cd client
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173`). It automatically
proxies `/api` and `/uploads` requests to the backend on port 4000, so you
don't need to configure anything else for local dev.

## 2. Replacing the placeholder content

Everything shown on load (name, projects, photos, bio, contact info) is
placeholder text meant to be replaced. The easiest way is through the admin
panel itself:

1. Go to the site, type `admin` anywhere on the page (or add `?admin=1` to
   the URL).
2. Click the gear icon, log in with `ADMIN_PASSWORD` from your `.env`.
3. Edit every section, upload real photos, fill in her real WhatsApp number
   (with country code, digits only — e.g. `919876543210`) and message.
4. Click **Save changes**.
5. Click **Password** in the admin bar to set a password only she knows.

## 3. Deploying

The simplest approach is **one service that does both**: Express serves the
built React app *and* the API, so you only deploy and pay for one thing.

### Single-service deploy (recommended — Render or Railway)

1. Build the frontend and copy it next to the server:
   ```bash
   cd client
   npm install
   npm run build
   ```
   This outputs `client/dist/`. The server (`server/index.js`) is already
   set up to serve it automatically if that folder exists — nothing else
   to wire up.

2. Push the whole `architect-site/` folder to a GitHub repo.

3. On [Render](https://render.com) or [Railway](https://railway.app):
   - Create a new **Web Service** from your repo.
   - **Root directory**: repository root.
   - **Build command**:
     `cd client && npm install && npm run build && cd ../server && npm install`
   - **Start command**: `cd server && npm start`
   - **Environment variables**: set `JWT_SECRET`, `ADMIN_PASSWORD`, and `PORT`
     (Render/Railway usually inject `PORT` automatically — leave it if so).
   - Deploy. Your friend's whole site — frontend, API, and database — is now
     one URL.

   ⚠️ One caveat with this approach: SQLite is a *file* on disk. Render's and
   Railway's free tiers use ephemeral storage by default, meaning `data.db`
   and uploaded images can be wiped on redeploy. For anything beyond a demo,
   add a **persistent disk/volume** in your service settings and point it at
   the `server/` folder (both platforms support this on paid tiers; Render
   calls it "Persistent Disk", Railway calls it "Volumes").

### Split deploy (frontend on Vercel, backend on Render/Railway)

If you'd rather use Vercel for the frontend:

1. Deploy `server/` to Render/Railway as above (skip the frontend build
   step — just the API).
2. Deploy `client/` to Vercel as a normal Vite project. In Vercel's project
   settings, set the environment variable `VITE_API_URL` to your backend's
   URL (e.g. `https://your-api.onrender.com`).
3. In the backend's `.env`, set `CLIENT_ORIGIN` to your Vercel URL so CORS
   allows it.

## 4. Security notes (read this before handing it off)

- This is app-level security (password + JWT), not enterprise-grade — fine
  for a personal portfolio, not for anything storing sensitive data.
- Change `ADMIN_PASSWORD` and `JWT_SECRET` before deploying — don't ship
  the example values.
- The "hidden" admin icon (`?admin=1` / typing "admin") is a UI convenience
  to keep casual visitors from seeing an admin button, not real access
  control — the password is what actually protects editing.
- Back up `server/data.db` periodically if you don't set up a persistent
  disk — it's the only copy of her content.

## 5. Tech stack

- **Backend**: Node.js, Express, better-sqlite3, bcryptjs (password hashing),
  jsonwebtoken (sessions), multer (image uploads).
- **Frontend**: React 18, Vite, Tailwind CSS, lucide-react (icons).
- **Fonts**: Big Shoulders Display, Inter, IBM Plex Mono (Google Fonts).
