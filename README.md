# Personal Notepad

A quiet, dark-and-gold workspace for daily notes, to-dos, journaling, goals, ideas, calendar events and an encrypted password vault.

**This build is single-user and local.** There is no registration, sign-in, session or cloud account. The app opens straight into your workspace, and all data lives in a SQLite database on your machine.

## What is inside

| Module | What you can do |
| --- | --- |
| Dashboard | A calm daily overview: recent notes, today's and overdue tasks, active goals, upcoming events and today's journal. |
| Quick Notes | Rich-text notes with categories, tags, pinning, favorites, archiving and image attachments. |
| To-Do List | Priorities, due dates, categories, completion tracking and goal-linked tasks. |
| Daily Journal | One entry per day with a mood and rich-text content, plus a streak counter. |
| Goals | Deadlines, milestones, progress tracking and linked tasks. |
| Ideas | Capture ideas, tag them and promote any idea into a note or task. |
| Calendar | Month, week and day views with events that can link to tasks and goals. |
| Password Vault | AES-256-GCM encrypted entries protected by a master password you choose. Secrets are never written to search, exports or logs. |
| Search | Ctrl/⌘+K searches across every module. |
| Settings | Display name, English/Arabic (with RTL), week start, notifications, export and optional starter content. |

There is no AI assistant, no network calls to a model provider and no account password.

## Requirements

- Node.js 22+ (the project is developed and tested on Node 26).
- npm (optional — the app can be launched directly with `node`).
- A writable folder for the database and uploaded images.

## Desktop application (Windows)

The app ships as an Electron desktop application. The Electron shell starts a private local copy of the app, opens it in its own window, and stores data in `%APPDATA%\Personal Notepad\data` by default. Nothing is exposed to your network.

### Use it in development

```bash
npm install
npm run dev:desktop
```

`dev:desktop` starts the Next.js development server inside Electron automatically. If you already have `npm run dev` running, you can point Electron at it instead:

```bash
PN_DESKTOP_DEV_URL=http://localhost:3000 npm run dev:desktop
```

### Build the Windows installer

```bash
npm run build
```

This runs the Next.js production build and then packages it with electron-builder. The installer is written to `dist/Personal-Notepad-Setup-<version>.exe`. It installs to `%LOCALAPPDATA%\Programs\Personal Notepad` and creates Desktop and Start Menu shortcuts using the gold “N” icon in `desktop/icon.ico`.

If you only want the web build:

```bash
npm run build:web
```

### Manual launch from source (no npm scripts)

```powershell
$env:PATH = "C:\Users\FSOS\AppData\Local\nodejs\node-v26.13.1-win-x64;$env:PATH"
node ".\node_modules\next\dist\bin\next" build
.\node_modules\electron\dist\electron.exe .
```

### Web server

The same codebase still runs as a normal web app if you prefer:

```bash
npm run dev     # http://localhost:3000
npm run build:web
npm start
```

For a hosted deployment, set `DATA_DIR` to an absolute path on a persistent volume and run behind your usual reverse proxy. Next.js security headers (CSP, HSTS, nosniff, frame restrictions) are configured in `next.config.ts`.

## Configuration

Copy `.env.example` to `.env.local` if you want to override defaults.

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATA_DIR` | `./data` for web, `%APPDATA%\Personal Notepad\data` for the desktop app | Folder for `notepad.db` and uploaded images. |

Optional demo setting:

| Variable | Purpose |
| --- | --- |
| `ALLOW_DEMO_DATA=true` | Keeps the **Load starter content** action available in production. Starter content is only added to an empty workspace. |

## Daily use

1. Open the app and write. Everything saves to the local database as you go.
2. Use **Ctrl/⌘+K** to find anything across notes, tasks, journal, goals, ideas, events and vault titles.
3. Mark favorites with the star action to surface important items.
4. Check the bell menu for overdue tasks, upcoming events and goal deadlines.
5. In Settings → **Data & backup**, download a JSON backup whenever you want one. Keep it somewhere safe; it contains your content in readable form. Vault secrets are deliberately excluded.
6. For the vault: open **Password Vault**, choose a master password of at least 10 characters, then add entries. The vault locks automatically after 15 minutes of inactivity. There is no account password and no recovery — store your master password separately. Resetting the vault permanently deletes its entries.

### First-run note

A fresh database starts empty with the display name **Friend**. Change it any time in Settings → Profile. If you want a few example notes and tasks to explore the UI, use **Settings → Data & backup → Load starter content**; it only works while the workspace is empty.

## Backup and restore

- Backups are JSON files produced by Settings → Export data.
- To move to another machine, copy the whole `DATA_DIR` folder (database **and** `uploads/` directory) while the app is stopped. That preserves images too.
- A JSON export does not restore images or vault secrets automatically; keep the `uploads` folder and your master password separately.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the web development server. |
| `npm run dev:desktop` | Start the Electron desktop app in development mode. |
| `npm run build:web` | Production Next.js build only. |
| `npm run build` / `npm run dist` | Production web build plus Windows installer in `dist/`. |
| `npm start` | Serve the production web build. |
| `npm run typecheck` | TypeScript check. |
| `npm run seed` | Add starter content to an empty local workspace. `SEED_FORCE=true` clears content first. |
| `npm run smoke` | Run API smoke checks against a running server (`BASE_URL=http://localhost:3000`). |

The smoke suite creates temporary content and removes it again. It never resets a vault that already exists.

## Project structure

```text
src/app/(app)/        Workspace pages: dashboard, notes, tasks, journal, goals, ideas, calendar, vault, settings
src/app/api/          REST APIs for every module
src/components/       Reusable UI, layout, modals, editor and providers
src/lib/data/         SQLite repositories (one file per module)
src/lib/              Database, schema, validation, i18n and shared utilities
desktop/main.cjs      Electron shell: starts the local server and opens the app window
scripts/seed.mjs      Optional starter-content generator
scripts/smoke.mjs     End-to-end API smoke suite
```

## Localisation

English and Arabic are both complete, including right-to-left layout. The interface language is remembered on this device in a cookie and local storage. The vault master password, encryption and all content are independent of the selected language.

## Security notes

- There is no authentication layer because the app is intended for one local user. Anyone with access to your machine or `DATA_DIR` can read the database.
- The desktop app binds its internal server to `127.0.0.1` on a random port; it is not reachable from other machines.
- Passwords in the vault are encrypted with AES-256-GCM using a key derived from your master password via scrypt. Only ciphertext is stored.
- The decrypted vault key is kept in server memory only and expires after 15 minutes.
- Vault secrets are excluded from global search, exports and application logs.
- The export file is readable JSON — store it with the same care as the database.
