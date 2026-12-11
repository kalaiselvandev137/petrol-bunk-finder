# Demo data & test logins

Add demo data (run in the **backend** folder, MongoDB must be running):

```
npm run seed:demo
```

Remove it again (only demo records are deleted, your real data is untouched):

```
npm run seed:demo -- --reset
```

**Password for every demo account: `Demo@123`**

| Role | Login email | What to check |
|---|---|---|
| Super Admin | superadmin@demo.petromoney.in | Everything; Roles & Permissions, Menu Manager, Dropdown Masters, Activity Log |
| Admin | admin@demo.petromoney.in | Everything except role / menu control |
| HR Manager | lakshmi@demo.petromoney.in | HR dashboard, approve leave, holidays, announcements, employees |
| HR Executive | divya@demo.petromoney.in | HR dashboard, attendance, leave list |
| Operation Head | senthil@demo.petromoney.in | Borrowers, DPD, field updates, sales dashboard + targets; approves field team's leave |
| Operation Executive | karthik@demo.petromoney.in | Borrowers / DPD / field updates (no delete) |
| Sales Man | ravi@demo.petromoney.in (also suresh@, meena@) | Own portfolio and own sales dashboard only |
| Software Manager | arun@demo.petromoney.in | All projects, software dashboard |
| Software Team Lead | kavi@demo.petromoney.in | Web Team lead: team workload, reviews waiting, My team tasks |
| Senior Software Engineer | vignesh@demo.petromoney.in | Tasks + can review; has a pending leave |
| Software Engineer | nithya@demo.petromoney.in | Own tasks, task waiting for review |
| QA Engineer | gokul@demo.petromoney.in | Testing tasks, bug reports, pending leave |
| Audit Head | audithead@demo.petromoney.in | Audit dashboard with automated risk checks, findings register, audit plan; read-only view of operations, HR and people data |
| Manager | ramesh@demo.petromoney.in | Basic access; approves the heads' leave |

## What the demo contains

- 14 employees across Management, HR, Operations, Sales and Software, with reporting lines, birthdays and work anniversaries coming up, and two people who joined this month
- Teams: Web Team (lead Kavi + 3), Operations Team, Field Sales, HR Team
- 5 projects across the pipeline (Planning → Deployed) with 20 tasks: overdue, due this week, in review, blocked and done (completed over the last 2 weeks for the trend chart)
- Review comments, activity history, chat in General / Web Team / project channels and one direct message
- Leave: 2 people on leave today, 3 pending requests, approved / rejected history
- Holidays for this year and January next year, 3 announcements (one pinned, one only for Operations)
- Attendance for the last 7 days (present / half-day / absent, some not marked today)
- 18 borrowers spread over 12 months for the 3 salesmen, with DPD buckets, plus targets for this and last month

Good test: open two browsers (or one normal + one private window), log in as **kavi** and **vignesh**, and chat in the direct message — messages, typing and online dots update live. Assign a task from one to the other to see the live notification.


## Already have demo data?

Run this in the **backend** folder to add only the Audit login and sample audit findings (safe to repeat):

```
npm run seed:audit
```

Remove them again with `npm run seed:audit -- --reset`.
