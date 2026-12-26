// v2.15 — attendance control: leave accrual / carry-forward rules, leave ledger, auto-absence log
import mongoose from 'mongoose';
import db from '../../config/db.js';

const { ObjectId } = mongoose.Schema.Types;
const ActorSchema = new mongoose.Schema({ id: String, Name: String, Role: String }, { _id: false });

// How each leave type is earned (e.g. Casual Leave: 1 per month, carried forward)
const TypeRuleSchema = new mongoose.Schema(
  {
    Type: { type: String, required: true }, // leave_type value: casual, sick, earned…
    Accrual: { type: String, enum: ['monthly', 'quarterly', 'yearly', 'none', 'disabled'], default: 'none' }, // disabled = this leave is not given at all
    PerMonth: { type: Number, default: 1 }, // monthly accrual amount
    PerQuarter: { type: Number, default: 3 }, // quarterly accrual amount
    PerYear: { type: Number, default: 12 }, // yearly grant (Accrual = yearly)
    CarryForward: { type: Boolean, default: true },
    MaxCarry: { type: Number, default: 0 }, // 0 = no limit
    JoinCutoffDay: { type: Number, default: 15 }, // joined after this day of the month → no credit that month
    BlockOverBalance: { type: Boolean, default: false }, // refuse leave requests above the balance
    MaxBalance: { type: Number, default: 0 }, // 0 = no cap; credits stop while the balance is at the cap
    ProbationMonths: { type: Number, default: 0 }, // no credit until this many months after joining
    AllowHalfDay: { type: Boolean, default: true },
    Departments: { type: [ObjectId], default: [] }, // empty = everyone; else only these departments get this leave
  },
  { _id: false }
);

const LeaveRulesSchema = new mongoose.Schema(
  {
    Key: { type: String, default: 'default', unique: true },
    // Every company sets its own policy (Attendance Control → Settings). Until then leave types use the
    // fixed yearly days from Dropdown Masters.
    Configured: { type: Boolean, default: false },
    YearStartMonth: { type: Number, default: 1, min: 1, max: 12 }, // leave year: 1 = Jan–Dec, 4 = Apr–Mar …
    Types: { type: [TypeRuleSchema], default: [] },
    // short codes shown in the register (P, WFH, OD, HD, A, WO, H, LOP, ·) — every company can rename them
    Codes: { type: mongoose.Schema.Types.Mixed, default: {} },
    YearEndAuto: { type: Boolean, default: true }, // on 1 January carry the balances forward automatically
    AutoAbsence: {
      Enabled: { type: Boolean, default: false },
      RunAt: { type: String, default: '23:30' }, // India time; that day's absences are processed after this
      UseType: { type: String, default: 'casual' }, // (old) single leave used for a day without check-in
      UseOrder: { type: [String], default: [] }, // leave types tried in this order, then LOP
      HalfDayUsesLeave: { type: Boolean, default: false }, // half-day → 0.5 of the leave instead of 0.5 LOP
      SkipIfRequestPending: { type: Boolean, default: true }, // leave / correction request waiting → leave it for HR
      Notify: { type: Boolean, default: true },
      StartFrom: String, // YYYY-MM-DD — never touch days before this
      LastProcessed: String, // YYYY-MM-DD
    },
    LockedMonths: { type: [String], default: [] }, // YYYY-MM — no changes once payroll is done
    LastAccrual: String, // YYYY-MM
    LastYearEnd: Number,
    UpdatedBy: ActorSchema,
  },
  { timestamps: true }
);
export const LeaveRules = db.model('leave_rules', LeaveRulesSchema);

// Every credit / debit of a leave balance except normal approved leaves (those are counted from the leaves collection)
const LedgerSchema = new mongoose.Schema(
  {
    Employee: { type: ObjectId, ref: 'employees', required: true, index: true },
    Type: { type: String, required: true },
    Year: { type: Number, required: true, index: true },
    Kind: { type: String, enum: ['accrual', 'carry_forward', 'adjust', 'lapse', 'opening'], required: true },
    Period: { type: String, required: true }, // accrual: YYYY-MM, carry: YYYY, adjust: unique id
    Days: { type: Number, required: true }, // + credit, − debit
    Note: String,
    By: ActorSchema,
  },
  { timestamps: true }
);
LedgerSchema.index({ Employee: 1, Type: 1, Kind: 1, Period: 1 }, { unique: true });
export const LeaveLedger = db.model('leave_ledger', LedgerSchema);
