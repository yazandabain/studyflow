# StudyFlow

**A study planner that connects assignments, calendar blocks, and focused work.**

Capture a task in the inbox, organize it by subject, then drag it onto the weekly calendar to make time for it. Log focused work with the built-in timer and see how it adds up against your daily goal.

[Features](#features) · [Architecture](#architecture) · [Run locally](#run-locally) · [Verification](#verification)

![StudyFlow dashboard with due tasks, today's focus goal, upcoming sessions, and weekly study time](docs/screenshots/dashboard.png)

## Features

| Area | What you can do |
| --- | --- |
| **Inbox and tasks** | Capture tasks quickly, break work into subtasks, and filter by subject, tag, priority, or completion. |
| **Subjects and tags** | Group work by color-coded subject and use tags across subjects. |
| **Study calendar** | Drag tasks onto the weekly calendar, move or resize study blocks, and switch to a monthly overview. |
| **Focus timer** | Run a configurable Pomodoro timer, link focus sessions to tasks, and track daily minutes and study streaks. |
| **Dashboard** | Review due tasks, upcoming study blocks, daily goal progress, and the current week's scheduled study time. |
| **Administration** | View account and activity statistics through a role-gated admin area. |

| Weekly calendar | Pomodoro timer |
| --- | --- |
| ![Color-coded study blocks in the weekly calendar](docs/screenshots/calendar.png) | ![Focus timer with daily progress and recent sessions](docs/screenshots/pomodoro.png) |

Screenshots use the app’s fictional demo workspace.

## Architecture

| Directory | Stack | Responsibility |
| --- | --- | --- |
| [`studyflow-web/`](studyflow-web/) | React, TypeScript, Vite, Tailwind CSS, Radix UI | Client-side routing, calendar interactions with dnd-kit, and server-state caching with TanStack Query. |
| [`studyflow-api/`](studyflow-api/) | Laravel, Sanctum, Eloquent, SQLite | JSON REST API, input validation, token authentication, authorization policies, and persistence. |

A task can belong to a subject, have multiple tags and subtasks, and appear in both scheduled and logged sessions. Study sessions represent calendar blocks. Pomodoro sessions record focused time and feed daily goals and streaks using the account’s time zone.

The API scopes lists to the signed-in user and checks record ownership on individual requests. Administrators have separate access to account management and aggregate activity. See the [API routes](studyflow-api/routes/api.php) and [authorization policies](studyflow-api/app/Policies/).

## Run locally

Use PHP 8.4 with PDO SQLite and the usual Laravel extensions, Composer 2, and Node.js 22.13+ or 24 LTS. Both package lockfiles are included.

**1. Start the API**

From the repository root:

```sh
cd studyflow-api
composer install
cp .env.example .env
php artisan key:generate
php -r "file_exists('database/database.sqlite') || touch('database/database.sqlite');"
php artisan migrate
php artisan serve
```

**2. Start the web app**

In a second terminal at the repository root:

```sh
cd studyflow-web
npm ci
cp .env.example .env
npm run dev
```

In PowerShell, use `Copy-Item .env.example .env` and `npm.cmd` if script execution is restricted.

Open [http://localhost:5173](http://localhost:5173) and create an account. The API runs at `http://localhost:8000`. If you change the local origins, update `FRONTEND_URL` in the API configuration and `VITE_API_URL` in the web configuration.

**Optional demo workspace**

Run `php artisan db:seed` in `studyflow-api` to load fictional subjects, tasks, study blocks, and focus history. The local seeder prints the demo email and a freshly generated password on the first run. Use those credentials on the sign-in screen.

## Verification

| Check | Command | Directory |
| --- | --- | --- |
| API tests | `php artisan test` | `studyflow-api/` |
| Frontend type check and production build | `npm run build` | `studyflow-web/` |

The API tests use an in-memory SQLite database and cover token issuance and revocation, regular-user registration, task ownership, and admin access.
