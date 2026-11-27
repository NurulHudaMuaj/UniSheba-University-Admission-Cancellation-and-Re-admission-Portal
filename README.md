# UniSheba — Admission Cancellation & Re-admission System

Existing full-stack project: React + Vite, Express, and MySQL. The active database is selected by `DB_NAME` in `.env`; this workspace is configured for the new, empty `uniseba_db` on port `3307`. The existing `uniservice_db` is kept available and is never modified by startup.

## Workflow summary

- Students register with Student ID, profile photo, and account details, then sign in using Student ID; officer email sign-in remains supported.
- Readmission: verified bKash payment (BDT 3,000) → Dean review → completed or rejected. No Hall, Library, or camera stage.
- Admission cancellation: required details and documents plus three-angle live capture → Dean → verified bKash payment (BDT 3,000 + that student's saved Hall and Library dues) → Hall → Library → Registrar → Academy physical handover → IT Cell UUID/Student ID verification → completion.
- Per-student Hall and Library dues are editable in the Admin Accounts table and are snapshotted when an application is created. Existing global fee settings are not used as an individual student's dues.
- Payment stays pending until the backend verifies a bKash provider callback. No demo OTP/PIN payment is available.
- On final IT Cell completion, the account is disabled and uploaded personal files are purged; application, payment, and audit history remain for institutional retention.
## Manual setup (Windows)

### 1. Install prerequisites

Install Node.js 22.12 or newer and MySQL 8 (or a compatible MySQL server). MySQL Workbench is a convenient way to import the schema. If using XAMPP, start its MySQL service and use the credentials configured for that server. Do not assume the MySQL root password is blank.

### 2. Create the new empty database

The `db:create-uniseba` command creates `uniseba_db` and its schema only. It copies no rows from `uniservice_db`; the old database is left untouched. Run this once if `uniseba_db` does not already exist:

```powershell
npm run db:create-uniseba
```

The schema includes `student_details`, `administration_details`, a global account ID/email registry, the existing application/workflow tables, and a read-only `account_profiles` view. The view lets existing read paths share a safe account projection; authentication and account writes go to the matching student or administration table. Do not import the older `server/sql/schema.sql`.
### 3. Configure environment values

From the project folder, copy `.env.example` to `.env`:

```powershell
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Edit `.env` and set `DB_HOST`, `DB_PORT`, `DB_USER`, and `DB_PASSWORD` for your MySQL instance. Keep `DB_NAME=uniseba_db` for the new database. Replace `JWT_SECRET` with a private random value; generate one in PowerShell with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Also change `SEED_ADMIN_PASSWORD` to a new password of at least 12 characters before creating the administrator. Never share or commit `.env`.

### 4. Install and create the first administrator

```powershell
npm install
npm run seed:admin
```

The command creates the Super Admin specified by `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, and `SEED_ADMIN_PASSWORD` in `.env`. It will not overwrite an existing account. Sign in using those values, then create the university officers from **Administration → Create officer account**.

### Roll back to `uniservice_db`

To point the API back to the preserved old database, change only this `.env` line to `DB_NAME=uniservice_db`, then restart the API. Startup performs connection/schema checks only and does not run schema migrations. The original local `.env` was also saved in the ignored `.env.rollback-uniservice` file; it contains credentials and must not be shared or committed.

### 5. Start UniClear

Open two VS Code terminals in the project folder.

Terminal 1 — API:

```powershell
npm run dev:server
```

Terminal 2 — React site:

```powershell
npm run dev
```

Open the URL printed by Vite, usually `http://localhost:5173`. Vite forwards `/api` requests to `http://localhost:4000`. Confirm the database is connected at `http://localhost:4000/api/health` (or through the Vite URL at `/api/health`).

### 6. Try the workflows

1. Sign in as the seeded Super Admin and add at least one account for each office you want to demonstrate: `DEAN`, `ACCOUNTS`, `HALL`, `LIBRARY`, `IT_CELL`, `REGISTRAR`, `DEPUTY_REGISTRAR`, and `ACADEMY`.
2. Sign out and create a student account.
3. Submit a cancellation or re-admission request. Upload the supporting documents at submission.
4. Sign in as the relevant officer account to approve/reject each step. For cancellation, both Hall and Library must approve before IT becomes active.
5. To test email, set the optional `SMTP_*` and `MAIL_FROM` values in `.env`. Without them, in-app notifications still work.

## Commands

- `npm run dev` — Vite frontend.
- `npm run dev:server` — API with Node watch mode.
- `npm run start:server` — API without watch mode.
- `npm run build` — production frontend build.
- `npm audit` — dependency security report.

## Main API groups

- `/api/auth` — register, login, logout, current session.
- `/api/applications` — create, list, view, edit drafts, upload documents, submit receipt, download PDF.
- `/api/officer` — assigned queue, approve/reject workflow steps, verify payment/receipt.
- `/api/academy` — full slip verification and one-time document-return completion.
- `/api/verify/:token` — privacy-limited public QR check.
- `/api/admin` — user management, fees, admission window, workflow settings, reports.
- `/api/notifications` and `/api/audit` — user notifications and per-application audit history.

## Project layout

- `src/` — React application, auth screens, workflow screens, styles, and API client.
- `server/src/` — Express API, authentication middleware, workflow actions, PDF/email services.
- `server/sql/schema.sql` — MySQL schema.
- `server/uploads/` — private uploaded files; ignored by Git.
- `.env.example` — configuration template; copy it to `.env` for local setup.

## Demo bKash payment

Local development uses the simulated bKash popup; no merchant credentials or callback URL are needed. Use any valid 11-digit Bangladesh mobile number, demo OTP `123456`, and demo PIN `12345`. The backend records a clearly marked demo transaction and advances the workflow. Demo payments are blocked when `NODE_ENV=production`. Real money is not transferred.

## Password reset from the terminal

Reset a student password (minimum 8 characters):
npm run reset:password -- student@example.edu "StudentPass123"

Officer and administrator passwords need at least 12 characters. The script writes a bcrypt hash and never prints the password. Run it from the project folder after .env is configured and MySQL is available.

## Cancellation processing

Cancellation runs Dean → verified bKash payment → Hall → Library → Registrar → Academy handover → IT Cell. Hall and Library dues are snapshotted when an application is created. Academy confirms physical document handover before creating the UUID task. IT Cell must match both UUID and Student ID; completion disables the account and purges active uploaded personal files while retaining application, fee, and audit records. Readmission uses its separate payment → Dean workflow and does not enter cancellation clearance.
