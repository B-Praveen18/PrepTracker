# PrepTrack

Offline desktop app (Electron + React + SQLite) for placement preparation.
All data lives locally in `%APPDATA%\PrepTrack\data\preptrack.db` (backups in `%APPDATA%\PrepTrack\backups`).

## Run

```
npm install          # first time only
npm run dev          # start the app in development mode
```

## Other commands

| Command | What it does |
| --- | --- |
| `npm test` | Run unit/persistence tests |
| `npm run typecheck` | Type-check renderer and Electron code |
| `npm run build` | Production build |
| `npm run preview:electron` | Build and run the production bundle |
| `npm run dist:win` | Build the Windows installer into `release/` |

## Modules

Dashboard, Daily Tracker, DSA Practice, Subject Tracker, Revision Tracker, Study Calendar, College Work, Analytics, Settings.

- Solving a DSA problem or completing a subject topic creates Day 2 / 7 / 15 / 30 revisions, with due dates stored in SQLite. Each revision has an independent status.
- The Study Calendar and Analytics read from the same tables as the trackers; they store nothing of their own.

`stitch_preptrack_placement_workspace/` holds the Stitch design exports used as the UI reference.

## Starter plan

Daily Tracker → **Load starter plan** builds a day-by-day routine from today:

- every day: 1 DSA problem, 1 core concept (OOP / DBMS / OS / Networks, rotating), 30 min aptitude, clear due revisions
- Saturday: timed mock test or contest; Sunday: project/resume work, spoken mock interview, weekly review

Ticking a DSA or concept task marks the problem solved / topic completed, which schedules its Day 2/7/15/30 revisions.
Loading again rebuilds only unfinished future tasks and keeps everything you completed.
