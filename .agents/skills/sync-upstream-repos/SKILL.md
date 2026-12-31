---
name: sync-upstream-repos
description: >-
  Sync recent changes from Jcalder13's private upstream repositories
  (Jcalder13/zan-artcc-api and Jcalder13/ZAN-ARTCC-SITE) into this combined
  vatusa/zan repository while preserving local VATUSA customizations,
  validating both apps, and creating a co-authored commit. Use when the user
  asks to pull, review, or sync updates from Jason Calder's upstream repos.
---

# Sync Upstream ZAN Repositories

This repository combines two separate private upstream repositories maintained
by `Jcalder13`:

- `github:Jcalder13/zan-artcc-api` -> `api/`
- `github:Jcalder13/ZAN-ARTCC-SITE` -> `site/`

Follow this workflow to bring `api/` and `site/` up to date without losing
VATUSA-specific customizations.

## 1. Clone Both Upstream Repositories

Clone both private repos into a temporary or scratch directory outside the
workspace repo (using the user's SSH alias `github:`):

```sh
git clone github:Jcalder13/zan-artcc-api <scratch>/zan-artcc-api
git clone github:Jcalder13/ZAN-ARTCC-SITE <scratch>/ZAN-ARTCC-SITE
```

## 2. Find the Sync Range and Inspect Changes

1. Check this repo's `git log` for the most recent upstream sync commit to get
   the previously synced upstream SHAs for `zan-artcc-api` and `ZAN-ARTCC-SITE`.
2. Review all new upstream commits and changed files in each upstream repo:
   ```sh
   git -C <scratch>/zan-artcc-api log --stat <prev-api-sha>..main
   git -C <scratch>/zan-artcc-api diff --name-status <prev-api-sha>..main

   git -C <scratch>/ZAN-ARTCC-SITE log --stat <prev-site-sha>..main
   git -C <scratch>/ZAN-ARTCC-SITE diff --name-status <prev-site-sha>..main
   ```
3. Compare this repo's `api/` and `site/` against the previous upstream base
   commits (using `diff -rq`, excluding `.git`, `node_modules`, `dist`,
   `uploads`, `zan.db`) to confirm the full list of local customizations before
   applying anything.

## 3. Preserve Local VATUSA Customizations

Never overwrite or revert these local differences when merging upstream changes:

### Repository & Deployment
- Keep root `.github/workflows/`, `.dockerignore`, `compose.local.yml`,
  `AGENTS.md`, `README.md`, and the repo-root-context `api/Dockerfile` and
  `site/Dockerfile`.
- Do not restore upstream `api/.github/`, `site/.github/`, `api/.dockerignore`,
  `site/.dockerignore`, or `site/README.md`.

### API (`api/`)
- `api/db.js`: keep `process.env.DB_PATH || 'zan.db'` and keep the
  `discord_links` table and helpers removed.
- `api/index.js`: keep `discordRoutes` removed and do not restore
  `api/routes/discord.js`.
- `api/.env.example`: keep `DB_PATH` documentation.
- `api/routes/files.js`, `api/utils/files.js`, `api/utils/files.test.js`,
  `api/scripts/import-legacy-files.js`: preserve the `Policies` and `Resources`
  public categories, `.zip` upload support, and the legacy document import
  script.

### Site (`site/`)
- **Lightweight logos**: keep `site/public/ZAN-ARTCC-logo.png`,
  `site/public/favicon.png`, and `site/index.html`.
  - Do **not** restore `site/public/logo-no-text.png`.
  - Grep upstream `src/` for `logo-no-text.png` and `ZAN-ARTCC-logo-hires.png`
    (for example in `Navbar.jsx`, `Footer.jsx`, and `UserBadge.jsx`) and ensure
    all references use `/ZAN-ARTCC-logo.png`.
- **Files section**: keep `FilesPolicies` (`/files/policies`) and
  `FilesResources` (`/files/resources`) in `site/src/App.jsx`,
  `site/src/components/FilesTabs.jsx`, and `site/src/pages/Files*.jsx`, and
  keep `site/src/pages/FilesSops.jsx` linking to `https://sops.zanartcc.org/`.

## 4. Apply Upstream Changes

1. Delete any files deleted in `<prev-sha>..main` in either upstream repo.
2. Copy all non-overlapping added and modified files into `api/` and `site/`
   (skipping upstream CI/Docker files and `public/logo-no-text.png`).
3. Manually merge every file modified on both sides (commonly `api/db.js`,
   `api/index.js`, `site/src/App.jsx`, `site/src/components/Footer.jsx`,
   `site/src/components/Navbar.jsx`, and any file referencing removed logos).
4. Audit the result against upstream `main`:
   ```sh
   diff -rq --exclude=.git --exclude=node_modules --exclude=uploads --exclude=zan.db api <scratch>/zan-artcc-api
   diff -rq --exclude=.git --exclude=node_modules --exclude=dist site <scratch>/ZAN-ARTCC-SITE
   ```
   Verify with `diff -u` on each differing file that only intentional local
   customizations remain.

## 5. Validate Both Apps

Install dependencies (if needed) and verify tests, lint, and production build:

```sh
npm --prefix api ci
npm --prefix api test

npm --prefix site ci
npm --prefix site run lint
npm --prefix site run build
```

All API tests, ESLint checks, and the Vite production build must pass with zero
errors before committing.

## 6. Commit with Co-Authorship

1. Stage only the upstream sync changes (`git add api site`), keeping unrelated
   changes separate.
2. Verify `git diff --cached --stat` matches the reviewed upstream changes (and
   does not include `node_modules/`, `dist/`, or local database files).
3. Commit with:
   - A summary of the API and site changes plus preserved local customizations.
   - The exact synced upstream SHAs (`Jcalder13/zan-artcc-api@<sha>` and
     `Jcalder13/ZAN-ARTCC-SITE@<sha>`) so future syncs have a clear baseline.
   - The trailer:
     `Co-Authored-By: Jason Calder <155545745+Jcalder13@users.noreply.github.com>`
4. Never rewrite or squash previously imported history.
