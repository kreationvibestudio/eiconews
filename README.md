# EicoNews Monorepo

This workspace contains:

- `apps/web`: Next.js frontend (public site)
- `apps/cms`: Strapi CMS (admin + API)

## Quick start

Strapi expects **PostgreSQL**. Pick one of these:

### Option A — Docker (if you have Docker Desktop)

From the repo root:

```bash
docker compose up -d
```

If you see `docker: command not found`, install [Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/), restart the machine, then open **Git Bash** or **PowerShell** and try again.

### Option B — PostgreSQL installed on Windows (no Docker)

1. Install PostgreSQL from [postgresql.org/download/windows](https://www.postgresql.org/download/windows/) (remember the password you set for the `postgres` user).
2. Create a database named `eiconews_cms` (e.g. with pgAdmin or `psql`: `CREATE DATABASE eiconews_cms;`).
3. Edit `apps/cms/.env` and set `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USERNAME`, and `DATABASE_PASSWORD` to match your install (defaults in the file assume `localhost`, `5432`, user `postgres`, password `postgres`).

### Install dependencies

```bash
cd apps/cms && npm install
cd ../web && npm install
```

### Run the apps (two terminals, from repo root `m:\eiconews`)

```bash
npm run dev:cms
```

```bash
npm run dev:web
```

Or from each app folder: `npm run dev`.

### Troubleshooting

- **`Cannot reach Strapi` / `ECONNREFUSED`**: The Next app calls Strapi at `http://127.0.0.1:1337` by default. Start the CMS in a **second** terminal (`npm run dev:cms`) and wait until it prints that the server is listening. Only running `dev:web` is not enough.
- **`403` from Strapi** (if you see it in logs): In **development**, Strapi enables **Public** read access for articles on startup so the homepage can load without an API token. Restart Strapi after pulling the latest code. For production, use a **read-only API token** in `apps/web/.env.local` as `STRAPI_TOKEN` and lock the Public role in Strapi Admin.
- **Slow Next.js on `M:\`**: If `M:` is a network drive, move the repo to a local SSD folder (e.g. `C:\dev\eiconews`) for faster dev builds.

## WordPress import (eiconews.com → Strapi)

1. Start Strapi (`npm run dev:cms`) so the API is up.
2. In **Strapi Admin** → **Settings** → **API Tokens** → **Create new API Token**  
   - Name: `wp-import`  
   - Token type: **Full access** (import creates/updates many content types)  
   - Duration: **Unlimited** (or long enough to finish the run)  
   - Copy the token.
3. Set the token for the script (pick one):
   - Add to `apps/cms/.env`: `STRAPI_API_TOKEN=paste_token_here`  
   - Or export in the shell: `export STRAPI_API_TOKEN=...` (Git Bash) / `set STRAPI_API_TOKEN=...` (cmd).
4. Optional: `WORDPRESS_URL=https://eiconews.com` (default) and `STRAPI_URL=http://127.0.0.1:1337` (default).

**Dry run** (counts only, no Strapi token needed):

```bash
npm run wp:import:dry
```

**Import everything** (can take a while: hundreds of tags + posts):

```bash
npm run wp:import
```

**Test with a few posts** (no images, faster):

```bash
node scripts/wp-import/index.mjs --limit=10 --skip-media
```

Notes:

- The public WordPress REST API only returns **published** posts. Drafts/private posts need a [WordPress Application Password](https://wordpress.org/documentation/article/application-passwords/) and future script support.
- Re-running the import **updates** existing Strapi rows matched by `wpId` (idempotent).
- `--skip-media` skips downloading featured images (much faster).

## Posting new stories (editor workflow)

You post stories in **Strapi** (the WordPress-like admin), and they appear on the site (Next.js) once published.

### 1) Open the Strapi Admin

- Strapi Admin: `http://127.0.0.1:1337/admin`

Log in with your Strapi admin user.

### 2) Create (or pick) an Author

Every article requires an **Author**.

- Go to **Content Manager → Author**
- Create an author (name + slug), or select an existing author.

### 3) Create the Article

- Go to **Content Manager → Article → Create new entry**

Fill in:

- **Title**: headline
- **Slug**: URL part (keep it short and readable). The site URL will be `/{slug}/`.
- **Excerpt**: short summary used on cards and lists
- **Content (HTML)**: your story body (you can paste formatted HTML)
- **Featured image**: the main image for thumbnails + article hero
- **Categories/Tags**: optional but recommended for section pages
- **Author**: required

### 4) Publish it (important)

The site only shows articles where:

- `status` is **`published`**
- `publishedAt` is set

So set:

- **Status**: `published`
- **Published at**: set the date/time (sorting uses this)

### 5) Optional: editorial flags (CNN-style homepage modules)

- **Breaking**: set `isBreaking = true` (shows in the Breaking strip)
- **Featured**: set `isFeatured = true` and set `featuredRank` (1,2,3...) to control ordering

### 6) Image quality guidelines (avoid pixelation)

If an uploaded image is too small, it will look blurry when shown as a hero or thumbnail.

Recommended minimums:

- **Featured image (hero)**: **1600px wide** (or larger)
- **Thumbnails**: **800–1200px wide**

### 7) Verify it on the site

- Home: `http://localhost:3000/`
- Article: `http://localhost:3000/{slug}/`
- Category: `http://localhost:3000/category/{slug}/`
- Tag: `http://localhost:3000/tag/{slug}/`
- Author: `http://localhost:3000/author/{slug}/`

Repository: [github.com/kreationvibestudio/eiconews](https://github.com/kreationvibestudio/eiconews)
