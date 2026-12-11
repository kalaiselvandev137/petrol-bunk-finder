# Employee Dashboard 2.6 — setup & what's new

## New in 2.6 (all remaining phases)
**HR** — Payroll (salary per employee, PF / ESI / Professional tax / LOP / late marks / overtime rules, monthly run, finalize & publish, Excel), My Payslips (print / PDF), attendance correction requests with manager approval, shifts & week-offs with overtime, employee documents (private, expiry reminders 30/7/1 days, HR verification), onboarding / exit checklists with templates, goals & quarterly reviews (self → manager), field tracking (live map, daily route & km, visit logging with photo + GPS).
**Software** — Sprints with backlog and burndown, task timer + manual time + weekly timesheet, bug reports (severity, steps, expected/actual, environment), auto-written release notes, GitHub / GitLab webhook (task keys in commits & PRs), client portal at `/client` with shared files.
**Sales** — Lead pipeline (drag between stages, notes, follow-up reminders, convert to borrower), collections follow-up (daily list, call outcomes, promise-to-pay, reminders), incentives (slabs on target achievement), WhatsApp / SMS via Twilio, MSG91, Interakt or any webhook.
**Collaboration** — @mentions in chat and task comments, calendar with meetings (Jitsi links, reminders 15 min before), voice / video call buttons in chat with incoming-call pop-up, knowledge base.
**Platform** — Ctrl+K global search, Excel / CSV exports and scheduled report emails, automation rules (overdue tasks, pending reviews / leave, expiring documents, follow-ups, not checked in, promises due), English / தமிழ் (menus and main labels).

A background scheduler runs inside the API every 10 minutes (reminders, rules, scheduled reports) — keep a single pm2 instance.
Payroll defaults (PF 12% capped at ₹15,000, ESI 0.75% up to ₹21,000, approximate Tamil Nadu PT slabs) must be confirmed with your auditor in Payroll → Rules.


## New in 2.5 (Phase 1 — go-live safety)
- **Passwords hashed with bcrypt**. Existing plain-text passwords keep working and are converted on each person's next login. Passwords are never sent to the browser any more.
- **Forgot password** on the login page (6-digit code by email, 10 min, 5 tries).
- **Security page** (profile menu): change password (strength meter), log out from all devices, last login. Changing the password signs out other devices.
- **Login lockout** after 5 wrong passwords for 15 minutes (`LOGIN_MAX_FAILS`, `LOGIN_LOCK_MINUTES`), tokens expire (`TOKEN_EXPIRES`, default 7d), deactivated users are signed out within 30 s.
- **Older screens follow the permission matrix** for new roles: create / edit / delete on Borrowers, DPD, Field updates, Dealers, Attendance, Daily updates are blocked when the role doesn't have that tick (original Admin / Sales Man / Super Admin keep v1 behaviour).
- **Deployment kit**: `DEPLOYMENT.md`, `deploy/nginx.conf` (HTTPS + websockets), `ecosystem.config.cjs` (pm2), `deploy/backup.sh` (daily MongoDB + files, 14 days), `.env.example`, `MONGO_URI` support.


## New in 2.4
- **Strict face verification**: check-in needs an enrolled face (first check-in walks you through enrolment), every check-in / check-out selfie must match it (default strictness 0.45), check-out is also matched to the morning's check-in face, employees can't re-enrol themselves (HR resets it from Team Attendance), and the same face can't be enrolled for two people.
- **Project files**: new Files tab on every project — drag & drop upload (50 MB/file, versions for same name), types (requirement, design, spec, key/credential, contract, report, build…), confidential files only for manager / team lead / admins, preview images & PDFs, every confidential download logged. Files are stored in `private_uploads/` (not public) and served only through the logged-in API.
- **Appearance** (profile menu → Appearance, or the sun/moon button): light / dark / system mode, 10 brand colours + custom, 8 fonts, text size, corner style, light or dark sidebar. Saved per user; Super Admin can set the company default. Dark mode and the brand colour also apply to the older screens.
- **Redesigned project page** and the same page header style on every workspace screen.

Backup note: add `private_uploads/` to your server backups (it holds project files).


## New in 2.3
- **New look**: light sidebar, glass top bar, rounded cards, indigo accent across every v2 screen.
- **Person-wise data**: one "Dashboard" item per role (Team Lead → Software Dashboard, HR → HR Dashboard, Sales → Sales Dashboard). The software dashboard has a Me / My team / Everyone switch; engineers see only their own work by default. Company headcount charts are shown only to HR and admins. Holidays and Announcements sit in a small "Company" section for non-HR staff.
- **Attendance**: My Attendance (check in / out with selfie, GPS geo-fence and face recognition, monthly calendar, history), Team Attendance for leads and HR (live status, late, outside-office, selfies, map links), Attendance Settings (shift, grace, half-day rule, selfie / face rules, offices with radius, field roles allowed anywhere). A check-in chip sits in the top bar and a check-in card on every dashboard.
- **Messages**: WhatsApp-style chat — one-to-one chats with online / last seen, read ticks (✓✓), typing dots, replies, emoji reactions, files; plus company, team and project groups.
- **Notification bell**: every task / review / leave notification is saved, with unread count, mark all read and clear.

### Needs for camera & location
Browsers only allow camera and GPS on **https://** or **http://localhost**. On the live server put the frontend behind HTTPS (e.g. Nginx + Let's Encrypt), otherwise check-in will say permission denied.

Face recognition runs in the browser (`@vladmandic/face-api`, models load from jsDelivr the first time). Each person enrols once from My Attendance. It is a good deterrent but not bank-grade anti-spoofing — a printed photo could still pass, so keep "Require selfie" on so HR can review pictures.


## New in 2.2
- **Organised sidebar**: sections Overview → My Work → Sales → Operations → Software → HR → People → Master Control; each section collapses (remembered per browser), the current page's section always opens, search box for long menus, unread badge on Team Chat, online dot and log-out in the footer. Existing databases are re-ordered automatically once on server start (later Menu Manager changes are kept).
- **Demo data** for testing every role: `npm run seed:demo` (remove with `npm run seed:demo -- --reset`). Logins in `DEMO_LOGINS.md`.


## Install / run

**Backend**
```
npm install          # installs socket.io (new)
npm start
npm run make-superadmin -- you@company.com   # once, if you don't have a Super Admin yet
```
Optional `.env` lines:
```
SUPERADMIN_EMAIL=you@company.com
SUPERADMIN_PASSWORD=choose-a-strong-one
CORS_ORIGINS=http://your-frontend-host      # also used by socket.io
```

**Frontend**
```
npm install          # installs socket.io-client (new)
npm run dev
```

Everyone logs out and in once after upgrading.

> If you deploy behind Nginx, allow WebSocket upgrade for the API host:
> `proxy_set_header Upgrade $http_upgrade; proxy_set_header Connection "upgrade";`

## New in 2.1

- **One design everywhere** — the software workspace and chat now use the same white-card / slate look as the rest of the dashboard.
- **New employee form** — 4 short steps (Personal → Job details → Role & login → Review) with validation, photo upload, role cards, password generator. New fields: date of birth, gender, employment type, work location, emergency contact.
- **HR module**
  - HR Dashboard: headcount, present / on leave / not marked today (updates live), pending leave with one-click approve, department chart, birthdays, work anniversaries, new joiners, upcoming holidays, leave trend, announcements.
  - Leave: apply (full / half day, Sundays & holidays not counted), balances per type, approvals by HR or the reporting manager, all-leave view, month calendar.
  - Holidays and Announcements (announcements pop up live for everyone).
  - New roles: HR Manager, HR Executive. Leave allowance per type is set in Dropdown Masters → Leave Type → "Days / year".
- **Real-time with socket.io**
  - Chat: instant messages, edits and deletes, typing indicator, online dots, live unread badge on the sidebar.
  - Live notifications: task assigned, review requested / approved / changes, new comment, leave requested / approved / rejected, new announcement.
- Fixed the `DealerVisitModel.js` import case bug (crashed on Linux).

## Earlier in 2.0

Dynamic roles & permissions, Menu Manager, Dropdown Masters (with "+" quick-add beside dropdowns), Departments & Teams, Sales dashboard with targets, Software dashboard / projects / kanban / tasks / reviews, Activity log.

## Known limits

- Older screens (Borrowers, DPD, Field Updates…) still show all their buttons; their API access follows the role's "Legacy screen access".
- Passwords are still stored as plain text (as in v1). bcrypt hashing is the recommended next fix.
