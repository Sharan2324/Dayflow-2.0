# DayFlow 2.0 — Next.js foundation

DayFlow is a personal scheduling application designed around your weekday routine, Saturday classes, third-Saturday college holiday, relaxed weekends, task planning, and an approval-first AI recommendation workflow.

## Technology stack

- Next.js 16.4.5 App Router
- React 19 + JavaScript client dashboard (ready for incremental TypeScript migration)
- Tailwind CSS 4 foundation + the existing responsive DayFlow dashboard styles
- MySQL + Prisma ORM 7 using the MariaDB driver adapter
- OpenAI SDK dependency reserved for the AI service milestone
- Zod for request validation

Next.js 16.4.5 is the stable version pinned in this starter. Next.js currently documents Node.js 20.9 as the minimum; use an active LTS Node.js release (Node 24 LTS is a good choice).

## 1. Requirements

- Node.js 20.9+ (recommended: Node.js 24 LTS)
- npm
- MySQL 8+ running locally or remotely

## 2. Install

```bash
npm install
```

## 3. Configure MySQL

Create a database and user in MySQL, then copy the environment template:

```bash
cp .env.example .env
```

Edit `DATABASE_URL` in `.env`:

```env
DATABASE_URL="mysql://dayflow_user:your_password@localhost:3306/dayflow"
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

## 4. Generate Prisma Client and apply migrations

```bash
npm run db:generate
npx prisma migrate deploy
```

Prisma Client is configured to generate into `src/generated/prisma`. The generated client is intentionally excluded from version control; regenerate it after cloning or changing the schema. This project uses Prisma 7's MariaDB adapter for MySQL connections.

Apply the checked-in migrations, then seed the local personal account and editable recurring routines:

```bash
npx prisma migrate deploy
npm run db:seed
```

For a fresh database, Prisma creates tables without dropping existing data. The seed is idempotent and uses `DAYFLOW_USER_EMAIL` (default `local@dayflow.invalid`) to resolve the local development user. Do not expose this app publicly until authentication is implemented.

Recurring activities live in `RecurringEvent` and can be edited as data. The default seed includes weekday and Saturday activities; Sunday intentionally has no mandatory college or gym block. The third-Saturday holiday rule is stored in `HolidayRule` and resolved in the `Asia/Kolkata` timezone by `src/domain/schedule.ts`.

### Data ownership and history

- `RecurringEvent` is the source of truth for editable recurring activities. `RoutineTemplate` and its blocks are reusable day layouts; `UserPreference` stores preference values and does not duplicate routine activity JSON.
- `ScheduleItem` rows are the structured schedule proposal contents. `ScheduleProposal.proposal` is retained only as the original immutable proposal snapshot for review/audit; the normalized items are authoritative for current item fields.
- `TaskCompletion` is the source of completion and reopening events. `TaskActivity` records general task lifecycle actions such as creation, edits, moves and deletion. Schedule decisions and manual schedule edits belong in `ScheduleModification`.
- Removing a task from the active list must set `Task.deletedAt` and record `TASK_DELETED`; application code must not hard-delete tasks. This keeps task completion and activity history linked to the task. Task foreign keys use restrictive deletion, so a hard delete is rejected while these records or schedule items reference it.
- Active task queries must filter with `deletedAt: null`. Task completion and activity history remain linked to soft-deleted tasks and must be retained.
- User deletion must not bypass historical foreign-key restrictions. Automatic account deletion is not implemented. Any future account deletion feature requires an explicit archival and historical-data purge policy.
- Composite foreign keys pair `userId` with task/proposal IDs. A schedule item, completion, task activity, or schedule modification therefore cannot point to a task or proposal owned by a different user.

All server-side database writes must use the appropriate Zod schemas, and validation must finish before any database write. Time bounds, positive task durations, weekday ranges, and behavior-pattern ranges are validated at the server boundary. Database constraints provide an additional integrity layer; MySQL does not receive equivalent Prisma schema `CHECK` constraints for these value ranges here.

Server-side database code should call `getCurrentUser()` from `src/lib/current-user.ts` and scope reads and writes to that user. Never import Prisma from client components.

## 5. Start DayFlow

```bash
npm run dev
```

Open http://localhost:3000.

Health endpoint: http://localhost:3000/api/health

The health endpoint checks that the configured database can answer a query. Task APIs require the local user to be seeded (`npm run db:seed`): `GET` and `POST /api/tasks` list and create tasks; `PATCH /api/tasks/:taskId` updates a task or records completion/reopening; `DELETE /api/tasks/:taskId` soft-deletes it and preserves its history. All task routes are scoped to `DAYFLOW_USER_EMAIL` and validate writes before touching the database.

## Current implementation status

### Working in the starter
- Migrated the existing DayFlow dashboard from Vite to the Next.js App Router.
- Preserved the existing responsive dashboard, tasks, schedule view, settings, task completion, and suggestion-review UI.
- Preserved the user's weekday, Saturday, Sunday, and holiday routine templates.
- Preserved the rule that every third Saturday is a college holiday; the Saturday class is removed on that date, while Saturday gym remains.
- Connected task loading, creation, completion, reopening, and soft deletion to user-scoped MySQL APIs with Zod validation and task history records.
- Imported previously saved browser tasks into MySQL once when the database has no tasks for the local user.
- Added a health route that reports whether the database and AI environment variables are configured.
- Added an initial Prisma schema for users, preferences, recurring events, routine templates, tasks, calendar events, schedule proposals, schedule items, task activity, behaviour patterns, and AI conversations.

### Not connected yet
- Calendar events, recurring routines, preferences, and schedule proposals do not yet have dashboard APIs; their database tables are schema foundations.
- The existing schedule suggestion modal is still a prototype preview; the conflict-aware scheduling engine has not been implemented yet.
- Prisma schema is prepared, but migrations must be run against your own MySQL database.
- The OpenAI SDK is included, but no AI request is sent yet. Add your API key only to the server-side `.env` when we implement the AI service.
- Behaviour learning and schedule proposal persistence are schema foundations, not active features yet.

## Recommended next milestones

1. Seed your fixed routines and user preferences in MySQL.
2. Implement APIs for calendar events, recurring routines, and preferences.
3. Build the deterministic scheduling engine and proposal/approval workflow.
4. Add the OpenAI service with structured task extraction and controlled tools.
5. Add behaviour feedback recording and preference scoring.
6. Connect the AI chat and schedule comparison UI.

## Security notes

- Never place `OPENAI_API_KEY` in a `NEXT_PUBLIC_` variable or client component.
- Do not let the model execute SQL or mutate the database directly. Expose narrow server-side functions, validate their input, and require approval before applying schedule changes.
- Keep fixed commitments as hard scheduling constraints.
