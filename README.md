# PrepTrack

**PrepTrack is a free, offline desktop app that helps engineering students prepare for campus placements.**
It runs on your own computer, stores everything in a local database, needs no account and no internet,
and comes with a ready-made day-by-day study plan so you always know what to do today.

It is built for CSE students preparing for campus placements, and is shared so classmates can follow the same plan and study alongside each other.

---

## What you get

| Module | What it does |
| --- | --- |
| **Dashboard** | Today's check-in, database health and a summary of every module. |
| **Daily Tracker** | Today's tasks and study sessions, a study-time goal bar, streak, and one-click **Load starter plan**. |
| **DSA Practice** | A problem bank (about 135 problems) with topic, difficulty and status filters, notes and links. |
| **Subject Tracker** | Subjects and topics (OOP, DBMS, OS, Networks, SQL, Aptitude, Projects, HR) with progress and confidence. |
| **Revision Tracker** | Spaced revision at **Day 2, 7, 15 and 30** for every DSA problem and core topic you complete. |
| **Study Calendar** | Month and week views of study time, tasks, DSA, revisions and college deadlines, with monthly goal progress. |
| **College Work** | Assignments, lab records, exams and class study for your semester, with due and overdue tracking. |
| **Analytics** | 30-day and weekly study time, time by subject, subject progress, DSA by difficulty and topic. |
| **Settings** | Daily goals, automatic and manual backups, export and import of your data. |

### The starter plan (the shared "dataset")

Click **Daily Tracker → Load starter plan** and pick a length (7 to 90 days). From today it plans, for every day:

- **1 DSA problem**, ordered basics, then Easy, then Medium, then Hard
- **1 core concept**, rotating through OOP, DBMS, Operating Systems and Computer Networks
- **1 aptitude topic** (Quant, Logical and Verbal in turn)
- **30 minutes of revision** from the Revision Tracker

plus **SQL practice** on Tuesday and Thursday, a **catch-up / mock test** on Saturday, and on Sunday a **project or resume task**, a **communication / HR topic** and a **weekly review**.

Ticking a DSA or core-concept task marks it solved or completed and automatically schedules its Day 2, 7, 15 and 30 revisions. Loading the plan again only rebuilds your *unfinished* future tasks and keeps everything you have already completed.

The plan content (problems, subjects, topics, schedule rules) lives in [`electron/data/starterPlan.ts`](electron/data/starterPlan.ts). Edit that one file to change what everyone gets.

---

## Quick start

You need [Node.js](https://nodejs.org) 20 or newer and Git. Windows is the tested platform.

```bash
git clone https://github.com/B-Praveen18/PrepTracker.git
cd PrepTracker
npm install
npm run dev
```

Then, in the app:

1. Open **Daily Tracker** and click **Load starter plan** (click it twice to confirm).
2. Open **College Work** and add your own assignments and exam dates.
3. Each day: open Daily Tracker, finish the day's tasks and tick them off, then clear the revisions that are due.

### Other commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app in development mode |
| `npm test` | Run the automated tests |
| `npm run typecheck` | Type-check the renderer and the Electron code |
| `npm run build` | Production build |
| `npm run preview:electron` | Build and run the production bundle |
| `npm run dist:win` | Build the Windows installer into `release/` |

> If `npm run dev` complains that the Electron binary is missing, run `node node_modules/electron/install.js`.

---

## Your data and privacy

- Everything is stored **locally** in a SQLite file at `%APPDATA%\preptrack\data\preptrack.db` (Windows). Nothing is sent anywhere.
- **Your progress is never uploaded to this repository.** Each person starts clean and gets the shared starter plan; their own ticks, notes and college work stay on their computer.
- Settings has **automatic daily backups**, manual backups, and export / import of the database file.

---

## How it works

- **Revisions are stored, not just displayed.** When you solve a problem or complete a topic, four revision rows (Day 2, 7, 15, 30) are written to SQLite with their due dates. Each revision has its own status, so completing the original never completes the future revisions.
- **One source of truth.** The Study Calendar and Analytics read the same tables as the trackers and keep no records of their own.
- **Practice subjects are not revised.** Aptitude, SQL drills, projects and HR are improved by doing, so only DSA and core CS topics get spaced revisions.
- **Safe database upgrades.** Schema changes are numbered migrations; a backup is taken automatically before any migration runs.

---

## Tech stack

- **Electron** desktop shell (context isolation on, Node integration off, sandboxed, strict offline CSP)
- **React 19** + **TypeScript** + **Vite** for the interface
- **Tailwind CSS 4** with the design tokens from the project's Stitch design system (fonts are bundled, so it works offline)
- **SQLite** through `better-sqlite3`, running only in the main process
- **Vitest** for tests, **electron-builder** for the Windows installer

---

## Project structure

```
PrepTracker/
├── electron/                     # Main process (Node + SQLite). No UI code here.
│   ├── main.ts                   # App window, security settings, startup
│   ├── preload.ts                # The only bridge exposed to the UI (window.preptrack)
│   ├── logger.ts
│   ├── data/
│   │   └── starterPlan.ts        # The shared dataset: DSA problems, subjects, topics, weekly habits
│   ├── database/
│   │   ├── connection.ts         # Opens the database (WAL mode, foreign keys)
│   │   ├── migrator.ts           # Runs migrations, backs up first
│   │   └── migrations/           # 001 base schema, 002 revisions, 003 task links, 004 college work
│   ├── services/                 # Business logic, one file per area
│   │   ├── subjectService.ts     # Subjects and topics
│   │   ├── dsaService.ts         # DSA problems
│   │   ├── revisionService.ts    # Day 2/7/15/30 scheduling and status
│   │   ├── dailyService.ts       # Tasks and study sessions
│   │   ├── collegeService.ts     # College work
│   │   ├── statsService.ts       # Calendar and analytics aggregates
│   │   ├── planService.ts        # Builds the starter plan from the dataset
│   │   ├── dashboardService.ts, settingsService.ts, backupService.ts, dates.ts
│   └── ipc/                      # Validated IPC handlers (every input is checked)
│       ├── index.ts, schema.ts, validators.ts
│       └── subjectHandlers.ts, moduleHandlers.ts, dashboardHandlers.ts,
│           settingsHandlers.ts, backupHandlers.ts, appHandlers.ts
├── src/                          # Renderer (React UI)
│   ├── App.tsx, main.tsx, index.css   # Shell and the design-system theme
│   ├── components/               # Sidebar, TopBar, shared UI pieces
│   ├── lib/format.ts             # Date and duration formatting
│   ├── shared/                   # Types shared by UI and main process
│   │   ├── ipc.ts                # IPC channel names and data types
│   │   └── modules.ts            # Module list
│   └── modules/                  # One folder per screen
│       ├── dashboard/  daily/  dsa/  subjects/  revisions/
│       └── calendar/  college/  analytics/  settings/
├── tests/                        # Vitest: database, validators, all module services
├── scripts/                      # dev server, Electron build, native-module and icon helpers
├── build/                        # App icons
├── stitch_preptrack_placement_workspace/   # Design reference exported from Stitch
├── electron-builder.yml          # Windows installer settings
└── package.json
```

### How a click travels through the app

```
React screen  →  window.preptrack.<module>.<action>()      (preload bridge)
              →  IPC handler: validates the input           (electron/ipc)
              →  service: runs the logic and SQL             (electron/services)
              →  SQLite file on your computer
```

The UI never touches the database or Node directly; it can only call the validated actions listed in `src/shared/ipc.ts`.

---

## Contributing and customising

- To change the study plan, edit `electron/data/starterPlan.ts`, run `npm test`, and reload the plan in the app.
- To add a database table, add a new numbered file in `electron/database/migrations/` and register it in `index.ts`.
- Please keep the app fully offline: no analytics, no external network calls.

---

## Disclaimer

PrepTrack is a personal study organiser, not an official placement guide. The starter plan is a reasonable default; adjust it to your college, your target companies and the time you have.
