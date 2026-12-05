# PrepTrack

**PrepTrack is a free app that helps engineering students prepare for campus placements.**
Use it as a **website** (nothing to install, no login) or as an **offline desktop app**. Everything is stored
on your own device, and it comes with a ready-made day-by-day study plan so you always know what to do today.

It is built for CSE students preparing for campus placements, and is shared so classmates can follow the same plan and study alongside each other.

---

## What you get

| Module | What it does |
| --- | --- |
| **Dashboard** | Your plan (start date, length, Day N of M), today's tasks, progress in every subject, a data/backup notice, and a row of links to free placement resources (LeetCode, Striver's A2Z sheet, IndiaBix, PrepInsta, interview experiences, SQL practice, System Design Primer, contests). |
| **Daily Tracker** | Today's tasks and study sessions, a study-time goal bar, streak, and one-click **Load starter plan**. |
| **DSA Practice** | A LeetCode-style problem bank (about 300 problems across 20 topics, including graph algorithms, DP patterns and string matching) with a solved ring, topic filters, sorting, notes and links. |
| **Subject Tracker** | Subjects and topics (OOP, DBMS, OS, Networks, System Design, Java, C++, SQL, Tools & SE, Aptitude, Projects, HR) with progress and confidence. |
| **Revision Tracker** | Spaced revision at **Day 2, 7, 15 and 30** for every DSA problem and core topic you complete. |
| **Study Calendar** | Month and week views of study time, tasks, DSA, revisions and college deadlines, with monthly goal progress. |
| **College Work** | Assignments, lab records, exams and class study for your semester, with due and overdue tracking. |
| **Companies** | Every placement drive: package, deadline, next round date and stage (applied → online test → interview → HR → offer), plus a bank of interview questions per company and round. Deadlines and rounds show on the calendar. Built-in **company guides** (TCS, Infosys, Wipro, HCLTech, Accenture, Cognizant, Capgemini, Tech Mahindra, LTIMindtree, Zoho, Freshworks, Amazon, Microsoft) describe the usual roles, rounds, focus areas and how to prepare, and can be tracked in one click. |
| **Analytics** | 30-day and weekly study time, time by subject, subject progress, DSA by difficulty and topic. |
| **Settings** | Daily goals, automatic and manual backups, export and import of your data. |

### The starter plan (the shared "dataset")

Click **Daily Tracker → Load starter plan** and pick a length (7 to 90 days). From today it plans, for every day:

- **DSA**: two quick problems a day while you are on fundamentals and Easy problems, then one Medium or Hard problem a day
- **1 core concept**, rotating through OOP, DBMS, Operating Systems and Computer Networks
- **1 aptitude topic** (Quant, Logical and Verbal in turn)
- **30 minutes of revision** from the Revision Tracker

plus one **weekday extra slot** (Mon–Fri) that rotates through your interview language (Java or C++, set in Settings), **SQL**, **System Design** and **Tools & SE basics**; a **catch-up** on Saturday until you have done about 25 problems, then a **mock test** that rotates between a coding contest and company-pattern tests (mass-recruiter and product-company styles); and on Sunday a **project or resume task**, a **communication / HR topic** and a **weekly review**.

**What a plan covers.** A plan can't always hold everything, so it takes the most important items first and spreads them across topics:

| Plan length | DSA (about 300 problems) | Core CS (115 topics) | Java/C++, System Design, SQL, Tools | Aptitude, Projects, HR |
| --- | --- | --- | --- | --- |
| 90 days | about 135: all fundamentals and Easy problems (two a day), then one Medium problem a day from every topic | 103: every high- and medium-priority topic | every high-priority topic, most of the rest | all of them |
| 180 days | about 225: all fundamentals and Easy problems and most Medium ones (Hard problems stay in the bank for extra practice) | all of them | all of them | all of them |
| 30 days | about 60: fundamentals and Easy problems | about 35 high-priority topics, shared across subjects | about 5 of each | the first ones of each |

After loading, the app shows exactly what your plan covers. Set the start date and length from the **Dashboard** (Your study plan) or the **Daily Tracker**.

Ticking a DSA or core-concept task marks it solved or completed and automatically schedules its Day 2, 7, 15 and 30 revisions. Loading the plan again only rebuilds your *unfinished* future tasks and keeps everything you have already completed.

The plan content (problems, subjects, topics, schedule rules) lives in [`electron/data/starterPlan.ts`](electron/data/starterPlan.ts). Edit that one file to change what everyone gets.

---

## Use it online (no install, no login)

Open the website, and the built-in subjects, topics and about 135 DSA problems are already there.
Go to **Daily Tracker**, choose a **start date** and length, and click **Load starter plan** (twice, to confirm).

- Your progress is saved **in your own browser**. Nobody else can see it, and you can add, edit or delete anything.
- It does not sync between devices. Use **Settings → Export** to download a backup file, and **Import** to restore it elsewhere.
- Clearing **cookies and site data** for the site erases your progress (clearing only cached images and files does not), so download a backup now and then.
- The Dashboard shows this notice, when you last downloaded a backup, and a one-click **Download backup** button. It turns amber if you have never backed up or it has been more than a week.
- The site asks the browser for persistent storage, so the browser does not quietly delete your data when the disk is nearly full.
- The plan starts on the date *you* pick, so you can begin whenever you like. Reloading the plan later rebuilds only your unfinished tasks.

## Quick start (desktop app / developers)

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
| `npm run dev` | Start the desktop app in development mode |
| `npm run dev:web` | Start the website version locally (http://localhost:5174) |
| `npm run build:web` | Build the website into `dist-web/` |
| `npm run preview:web` | Preview the built website locally |
| `npm test` | Run the automated tests |
| `npm run typecheck` | Type-check the renderer and the Electron code |
| `npm run build` | Production build |
| `npm run preview:electron` | Build and run the production bundle |
| `npm run dist:win` | Build the Windows installer into `release/` |

> If `npm run dev` complains that the Electron binary is missing, run `node node_modules/electron/install.js`.

---

## Your data and privacy

- **Desktop app:** everything is stored **locally** in a SQLite file at `%APPDATA%\preptrack\data\preptrack.db` (Windows). Nothing is sent anywhere.
- **Website:** the same SQLite runs inside your browser (WebAssembly) and is saved in that browser's storage. There is no server and no database in the cloud, so nothing about you is collected.
- **Your progress is never uploaded to this repository.** Each person starts clean and gets the shared starter plan; their own ticks, notes and college work stay on their computer.
- Settings has **automatic daily backups**, manual backups, and export / import of the database file.

---

## Deploying the website (free)

The website is a static site (`dist-web/`), so any static host works. There is no backend, database or secret key to set up.

**Vercel** (recommended): sign in at vercel.com with GitHub, click **Add New → Project**, import this repository and click **Deploy**.
[`vercel.json`](vercel.json) already holds the install and build settings and the security headers.

**GitHub Pages:** in the repository go to **Settings → Pages → Build and deployment → Source: GitHub Actions**.
The workflow in [`.github/workflows/pages.yml`](.github/workflows/pages.yml) then builds and publishes the site on every push to `main`
(at `https://<your-username>.github.io/PrepTracker/`).

## How it works

- **Revisions are stored, not just displayed.** When you solve a problem or complete a topic, four revision rows (Day 2, 7, 15, 30) are written to SQLite with their due dates. Each revision has its own status, so completing the original never completes the future revisions.
- **One source of truth.** The Study Calendar and Analytics read the same tables as the trackers and keep no records of their own.
- **Practice subjects are not revised.** Aptitude, SQL drills, projects and HR are improved by doing, so only DSA and core CS topics get spaced revisions.
- **Safe database upgrades.** Schema changes are numbered migrations; the desktop app takes a backup automatically before any migration runs.
- **One codebase, two targets.** The services, SQL and request handlers in `electron/` are shared. The desktop app runs them on `better-sqlite3`; the website swaps in `sql.js` (SQLite compiled to WebAssembly) through a small adapter in `web/`.

---

## Tech stack

- **Electron** desktop shell (context isolation on, Node integration off, sandboxed, strict offline CSP)
- **React 19** + **TypeScript** + **Vite** for the interface (one UI for both desktop and web)
- **Tailwind CSS 4** with the design tokens from the project's Stitch design system (fonts are bundled, so it works offline)
- **SQLite**: `better-sqlite3` in the desktop main process, `sql.js` (WebAssembly) in the browser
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
│   │   └── migrations/           # 001 base schema, 002 revisions, 003 task links, 004 college work, 005 companies
│   ├── services/                 # Business logic, one file per area
│   │   ├── subjectService.ts     # Subjects and topics
│   │   ├── dsaService.ts         # DSA problems
│   │   ├── revisionService.ts    # Day 2/7/15/30 scheduling and status
│   │   ├── dailyService.ts       # Tasks and study sessions
│   │   ├── collegeService.ts     # College work
│   │   ├── statsService.ts       # Calendar and analytics aggregates
│   │   ├── planService.ts        # Builds the starter plan from the dataset
│   │   ├── dashboardService.ts, settingsService.ts, backupService.ts, dates.ts
│   └── ipc/                      # Validated request handlers (every input is checked)
│       ├── routes.ts             # All data channels as plain functions, shared by desktop and web
│       ├── index.ts              # Mounts the routes on Electron IPC
│       └── schema.ts, validators.ts, backupHandlers.ts, appHandlers.ts
├── web/                          # Website build (browser)
│   ├── bridge.ts                 # Replaces the Electron preload: starts the in-browser database, exposes window.preptrack
│   ├── sqljsDb.ts                # Makes sql.js look like better-sqlite3 so the shared services run unchanged
│   ├── connection.ts, logger.ts  # Browser versions of electron/database/connection.ts and electron/logger.ts
│   ├── storage.ts                # Saves the database in the browser (IndexedDB)
│   └── index.html, main.tsx, web.css
├── src/                          # Renderer (React UI), shared by desktop and web
│   ├── App.tsx, main.tsx, index.css   # Shell and the design-system theme
│   ├── components/               # Sidebar, TopBar, shared UI pieces
│   ├── lib/format.ts             # Date and duration formatting
│   ├── shared/                   # Types shared by UI and main process
│   │   ├── ipc.ts                # IPC channel names and data types
│   │   └── modules.ts            # Module list
│   └── modules/                  # One folder per screen
│       ├── dashboard/  daily/  dsa/  subjects/  revisions/
│       └── calendar/  college/  companies/  analytics/  settings/
├── tests/                        # Vitest: database, validators, all module services
├── scripts/                      # dev server, Electron build, native-module and icon helpers
├── build/                        # App icons
├── stitch_preptrack_placement_workspace/   # Design reference exported from Stitch
├── electron-builder.yml          # Windows installer settings
├── vite.config.mts, vite.web.config.mts   # Desktop and website builds
├── vercel.json                   # Vercel settings and security headers
├── .github/workflows/pages.yml   # Optional GitHub Pages deployment
└── package.json
```

### How a click travels through the app

```
React screen  →  window.preptrack.<module>.<action>()      (desktop: preload bridge, web: web/bridge.ts)
              →  route: validates the input                  (electron/ipc/routes.ts)
              →  service: runs the logic and SQL             (electron/services)
              →  SQLite (a file on your computer, or inside your browser)
```

The UI never touches the database directly; it can only call the validated actions listed in `src/shared/ipc.ts`.

---

## Contributing and customising

- To change the study plan, edit `electron/data/starterPlan.ts`, run `npm test`, and reload the plan in the app.
- To add a database table, add a new numbered file in `electron/database/migrations/` and register it in `index.ts`.
- Please keep the app private: no analytics and no external network calls.

---

## Disclaimer

PrepTrack is a personal study organiser, not an official placement guide. The starter plan is a reasonable default; adjust it to your college, your target companies and the time you have.
