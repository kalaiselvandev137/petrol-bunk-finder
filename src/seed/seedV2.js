// ─────────────────────────────────────────────────────────────
// v2.0 seed — runs automatically on server start (index.js).
// It ONLY inserts what is missing, so anything you edit from the
// Master Control screens is never overwritten.
// ─────────────────────────────────────────────────────────────
import mongoose from 'mongoose';
import Role from '../models/v2/RoleModel.js';
import Menu from '../models/v2/MenuModel.js';
import Department from '../models/v2/DepartmentModel.js';
import { Lookup, LookupCategory } from '../models/v2/LookupModel.js';
import Admin from '../models/AdminModel.js';
import { MODULES, buildPermissions, SUPER_ADMIN } from '../config/permissions.js';
import { clearRoleCache } from '../services/v2/rbacService.js';
import { createAuditHead } from './createAuditHead.js';

const ALL = Object.fromEntries(MODULES.map((m) => [m.key, '*']));
const except = (obj, keys) => Object.fromEntries(Object.entries(obj).filter(([k]) => !keys.includes(k)));

const BASIC = { home_dashboard: '*', my_profile: '*', team_chat: '*', leaves: ['view', 'create'], holidays: ['view'], announcements: ['view'], my_attendance: '*',
  meetings: ['view', 'create'], knowledge_base: ['view'], performance: ['view'], employee_docs: ['view'], checklists: ['view'], timesheets: ['view'], assets: ['view'], expenses: ['view', 'create'], directory: ['view'], kudos: ['view', 'create'], audit_actions: ['view'] };

const ROLES = [
  { Key: SUPER_ADMIN, Name: 'Super Admin', Level: 1, BaseAccess: 'Admin', Color: '#111827', IsSystem: true,
    Description: 'Master controller — full access to everything', perms: ALL, HomePath: '/dashboard/adminhome', dept: 'Management' },
  { Key: 'Admin', Name: 'Admin', Level: 2, BaseAccess: 'Admin', Color: '#1d4ed8', IsSystem: true,
    Description: 'Company admin (everything except roles & menu control)',
    perms: { ...except(ALL, ['roles', 'menus']), roles: ['view'] }, HomePath: '/dashboard/adminhome', dept: 'Management' },

  // Operations
  { Key: 'Operation_Head', Name: 'Operation Head', Level: 2, BaseAccess: 'Admin', Color: '#0f766e', dept: 'Operations',
    Description: 'Heads the operations team',
    perms: { ...BASIC, team_attendance: ['view'], employees: ['view'], org_structure: ['view'], attendance: '*', emp_tracking: '*', borrowers: '*',
      dpd_collection: '*', field_updates: '*', dealers: '*', fuel_finder: ['view'], route_map: '*', daily_updates: '*', operations_dashboard: '*', ptp_tracker: '*',
      sales_dashboard: '*', sales_targets: '*', lookups: ['view', 'create'] },
    HomePath: '/dashboard/adminhome' },
  { Key: 'Operation_Executive', Name: 'Operation Executive', Level: 4, BaseAccess: 'Admin', Color: '#14b8a6', dept: 'Operations',
    Description: 'Operations team member',
    perms: { ...BASIC, borrowers: ['view', 'create', 'edit'], dpd_collection: ['view', 'create', 'edit'],
      field_updates: ['view', 'create', 'edit'], dealers: ['view'], daily_updates: ['view', 'create', 'edit'], operations_dashboard: ['view'], ptp_tracker: ['view', 'create', 'edit'] },
    HomePath: '/dashboard/adminhome' },

  // HR
  { Key: 'HR_Manager', Name: 'HR Manager', Level: 2, BaseAccess: 'Admin', Color: '#0284c7', dept: 'HR & Admin',
    Description: 'People, attendance, leave & policies',
    perms: { ...BASIC, hr_dashboard: '*', leaves: '*', holidays: '*', announcements: '*', employees: '*', org_structure: '*',
      attendance: '*', emp_tracking: '*', lookups: ['view', 'create', 'edit'], activity_logs: ['view'], team_attendance: '*', attendance_settings: '*', payroll: '*', employee_docs: '*', checklists: '*', performance: '*', field_tracking: '*', recruitment: '*', assets: '*', expenses: '*', kudos: '*', knowledge_base: '*', reports: '*', automation: '*' },
    HomePath: '/dashboard/hr' },
  { Key: 'HR_Executive', Name: 'HR Executive', Level: 4, BaseAccess: 'Admin', Color: '#38bdf8', dept: 'HR & Admin',
    Description: 'Day-to-day HR operations',
    perms: { ...BASIC, hr_dashboard: '*', leaves: ['view', 'view_all', 'create'], holidays: '*', announcements: ['view', 'create', 'edit'],
      employees: ['view', 'create', 'edit'], attendance: ['view', 'create', 'edit', 'export'], team_attendance: '*',
      recruitment: ['view', 'create', 'edit'], assets: ['view', 'create', 'edit'], expenses: ['view', 'view_all', 'create', 'approve'] },
    HomePath: '/dashboard/hr' },

  // Sales
  { Key: 'Sales_Man', Name: 'Sales Man', Level: 5, BaseAccess: 'Sales_Man', Color: '#ea580c', IsSystem: true, dept: 'Sales',
    Description: 'Field salesman',
    perms: { ...BASIC, salesman_portfolio: '*', sales_dashboard: ['view'], sales_targets: ['view'], borrowers: ['view'],
      dpd_collection: ['view', 'create', 'edit'], field_updates: ['view', 'create', 'edit'], ptp_tracker: ['view', 'create', 'edit'] },
    HomePath: '/dashboard/sales-dashboard' },

  // Software
  { Key: 'Software_Manager', Name: 'Software Manager', Level: 2, BaseAccess: 'None', Color: '#7c3aed', dept: 'Software',
    Description: 'Owns all software projects',
    perms: { ...BASIC, team_attendance: ['view'], software_dashboard: '*', bug_tracker: '*', team_workload: '*', projects: '*', tasks: '*', org_structure: ['view', 'create', 'edit'],
      employees: ['view'], lookups: ['view', 'create', 'edit'] },
    HomePath: '/dashboard/software' },
  { Key: 'Software_Team_Lead', Name: 'Software Team Lead', Level: 3, BaseAccess: 'None', Color: '#9333ea', dept: 'Software',
    Description: 'Leads a software team — allocates & reviews tasks',
    perms: { ...BASIC, team_attendance: ['view'], software_dashboard: '*', bug_tracker: '*', team_workload: '*', projects: ['view', 'create', 'edit'], tasks: ['view', 'create', 'edit', 'delete', 'review'],
      org_structure: ['view'], employees: ['view'], lookups: ['view', 'create'] },
    HomePath: '/dashboard/software' },
  { Key: 'Senior_Software_Engineer', Name: 'Senior Software Engineer', Level: 4, BaseAccess: 'None', Color: '#a855f7', dept: 'Software',
    Description: 'Senior developer — can review tasks',
    perms: { ...BASIC, software_dashboard: '*', bug_tracker: '*', projects: ['view'], tasks: ['view', 'create', 'edit', 'review'] },
    HomePath: '/dashboard/software' },
  { Key: 'Software_Engineer', Name: 'Software Engineer', Level: 5, BaseAccess: 'None', Color: '#c084fc', dept: 'Software',
    Description: 'Developer',
    perms: { ...BASIC, software_dashboard: '*', bug_tracker: '*', projects: ['view'], tasks: ['view', 'create', 'edit'] },
    HomePath: '/dashboard/software' },
  { Key: 'QA_Engineer', Name: 'QA Engineer', Level: 5, BaseAccess: 'None', Color: '#db2777', dept: 'Software',
    Description: 'Testing & quality',
    perms: { ...BASIC, software_dashboard: '*', bug_tracker: '*', projects: ['view'], tasks: ['view', 'create', 'edit', 'review'] },
    HomePath: '/dashboard/software' },

  // v1 roles that already exist on employee records
  // Audit
  { Key: 'Audit_Head', Name: 'Audit Head', Level: 3, BaseAccess: 'Admin', Color: '#7c3aed', dept: 'Audit & Compliance',
    Description: 'Plans audits, raises and closes findings; read-only view of operations, HR and people data',
    perms: { ...BASIC, audit_dashboard: '*', payroll_audit: '*', expense_audit: '*', attendance_audit: '*', collections_audit: '*', access_review: '*', audit_findings: '*', audit_plan: '*', activity_logs: ['view'], operations_dashboard: ['view'],
      borrowers: ['view', 'export'], dpd_collection: ['view', 'export'], field_updates: ['view', 'export'], dealers: ['view'], ptp_tracker: ['view', 'view_all'],
      employees: ['view', 'export'], org_structure: ['view'], attendance: ['view', 'export'], team_attendance: ['view', 'view_all'], leaves: ['view', 'view_all'],
      payroll: ['view'], expenses: ['view', 'view_all'], assets: ['view', 'view_all'], employee_docs: ['view', 'view_all'], performance: ['view', 'view_all'],
      field_tracking: ['view', 'view_all'], recruitment: ['view'] },
    HomePath: '/dashboard/audit' },
  { Key: 'Auditor', Name: 'Auditor', Level: 4, BaseAccess: 'Admin', Color: '#a78bfa', dept: 'Audit & Compliance',
    Description: 'Carries out audit checks and raises findings; cannot close them',
    perms: { ...BASIC, audit_dashboard: '*', payroll_audit: '*', expense_audit: '*', attendance_audit: '*', collections_audit: '*', audit_findings: ['view', 'create', 'edit'], audit_plan: ['view'], activity_logs: ['view'], operations_dashboard: ['view'],
      borrowers: ['view'], dpd_collection: ['view'], field_updates: ['view'], dealers: ['view'], ptp_tracker: ['view', 'view_all'],
      employees: ['view'], attendance: ['view'], leaves: ['view', 'view_all'], payroll: ['view'], expenses: ['view', 'view_all'], assets: ['view', 'view_all'] },
    HomePath: '/dashboard/audit' },

  { Key: 'Manager', Name: 'Manager', Level: 3, BaseAccess: 'None', Color: '#475569', perms: { ...BASIC, team_attendance: ['view'] }, HomePath: '/dashboard/adminhome' },
  { Key: 'Admin Assistant', Name: 'Admin Assistant', Level: 5, BaseAccess: 'None', Color: '#64748b', perms: { ...BASIC }, HomePath: '/dashboard/adminhome' },
  { Key: 'Delivery Agent', Name: 'Delivery Agent', Level: 6, BaseAccess: 'None', Color: '#94a3b8', perms: { ...BASIC }, HomePath: '/dashboard/adminhome' },
];

const DEPARTMENTS = [
  { Name: 'Management', Code: 'MGT', Color: '#111827' },
  { Name: 'Operations', Code: 'OPS', Color: '#0f766e' },
  { Name: 'Sales', Code: 'SLS', Color: '#ea580c' },
  { Name: 'Software', Code: 'SWE', Color: '#7c3aed' },
  { Name: 'HR & Admin', Code: 'HRA', Color: '#0284c7' },
  { Name: 'Audit & Compliance', Code: 'AUD', Color: '#7c3aed' },
];

// Sidebar layout — sections appear in this order
const MENUS = [
  { Section: 'Overview', Label: 'Dashboard', Path: '/dashboard/adminhome', Icon: 'LayoutDashboard', Module: 'home_dashboard' },
  { Section: 'Overview', Label: 'Messages', Path: '/dashboard/team-chat', Icon: 'MessagesSquare', Module: 'team_chat' },
  { Section: 'Overview', Label: 'Calendar', Path: '/dashboard/calendar', Icon: 'Calendar', Module: 'meetings' },
  { Section: 'Overview', Label: 'Knowledge Base', Path: '/dashboard/knowledge', Icon: 'BookOpen', Module: 'knowledge_base' },

  { Section: 'My Work', Label: 'My Tasks', Path: '/dashboard/my-tasks', Icon: 'ListChecks', Module: 'tasks' },
  { Section: 'My Work', Label: 'Timesheet', Path: '/dashboard/timesheet', Icon: 'Timer', Module: 'timesheets' },
  { Section: 'My Work', Label: 'My Attendance', Path: '/dashboard/my-attendance', Icon: 'Fingerprint', Module: 'my_attendance' },
  { Section: 'My Work', Label: 'Leave', Path: '/dashboard/hr/leaves', Icon: 'CalendarCheck', Module: 'leaves' },
  { Section: 'My Work', Label: 'Expense Claims', Path: '/dashboard/hr/expenses', Icon: 'Wallet', Module: 'expenses' },
  { Section: 'My Work', Label: 'Audit Actions', Path: '/dashboard/audit/my-actions', Icon: 'ClipboardCheck', Module: 'audit_actions' },
  { Section: 'My Work', Label: 'My Payslips', Path: '/dashboard/my-payslips', Icon: 'Receipt', Module: 'my_profile' },
  { Section: 'My Work', Label: 'Goals & Reviews', Path: '/dashboard/performance', Icon: 'Target', Module: 'performance' },
  { Section: 'My Work', Label: 'Documents', Path: '/dashboard/hr/documents', Icon: 'FileText', Module: 'employee_docs' },
  { Section: 'My Work', Label: 'Onboarding / Exit', Path: '/dashboard/hr/checklists', Icon: 'ClipboardList', Module: 'checklists' },
  { Section: 'My Work', Label: 'My Portfolio', Path: '/dashboard/sales-man-dashboard', Icon: 'Wallet', Module: 'salesman_portfolio' },

  { Section: 'My Team', Label: 'Team Attendance', Path: '/dashboard/team-attendance', Icon: 'UsersRound', Module: 'team_attendance' },
  { Section: 'My Team', Label: 'Field Tracking', Path: '/dashboard/field-tracking', Icon: 'MapPinned', Module: 'field_tracking' },

  { Section: 'Sales', Label: 'Sales Dashboard', Path: '/dashboard/sales-dashboard', Icon: 'BarChart3', Module: 'sales_dashboard' },
  { Section: 'Sales', Label: 'Leads', Path: '/dashboard/leads', Icon: 'Target', Module: 'leads' },
  { Section: 'Sales', Label: 'Collections', Path: '/dashboard/collections', Icon: 'PhoneCall', Module: 'collections' },
  { Section: 'Sales', Label: 'Incentives', Path: '/dashboard/incentives', Icon: 'Award', Module: 'incentives' },

  { Section: 'Operations', Label: 'Operations Dashboard', Path: '/dashboard/operations', Icon: 'Gauge', Module: 'operations_dashboard' },
  { Section: 'Operations', Label: 'Borrowers', Path: '/dashboard/borrowers', Icon: 'ChartLine', Module: 'borrowers' },
  { Section: 'Operations', Label: 'Promise to Pay', Path: '/dashboard/ptp', Icon: 'HandCoins', Module: 'ptp_tracker' },
  { Section: 'Operations', Label: 'DPD Collection', Path: '/dashboard/dpd-collection', Icon: 'Group', Module: 'dpd_collection' },
  { Section: 'Operations', Label: 'Field Updates', Path: '/dashboard/field-updates', Icon: 'SquareChartGantt', Module: 'field_updates' },
  { Section: 'Operations', Label: 'Dealers', Path: '/dashboard/dealers', Icon: 'SquareUserRound', Module: 'dealers' },
  { Section: 'Operations', Label: 'Fuel Station Finder', Path: '/dashboard/fuel-finder', Icon: 'Fuel', Module: 'fuel_finder' },
  { Section: 'Operations', Label: 'Daily Updates', Path: '/dashboard/daily-updates', Icon: 'CalendarFold', Module: 'daily_updates', Status: 'Inactive' },
  { Section: 'Operations', Label: 'Route Map', Path: '/dashboard/route-map', Icon: 'Map', Module: 'route_map', Status: 'Inactive' },

  { Section: 'Software', Label: 'Software Dashboard', Path: '/dashboard/software', Icon: 'Code', Module: 'software_dashboard' },
  { Section: 'Software', Label: 'Bug Tracker', Path: '/dashboard/bugs', Icon: 'Bug', Module: 'bug_tracker' },
  { Section: 'Software', Label: 'Team Workload', Path: '/dashboard/workload', Icon: 'Gauge', Module: 'team_workload' },
  { Section: 'Software', Label: 'Projects', Path: '/dashboard/projects', Icon: 'FolderKanban', Module: 'projects' },
  { Section: 'Software', Label: 'Clients', Path: '/dashboard/clients', Icon: 'Briefcase', Module: 'clients' },
  { Section: 'Software', Label: 'Code Backups', Path: '/dashboard/code-backups', Icon: 'HardDrive', Module: 'code_backups' },
  { Section: 'Vault', Label: 'Credentials', Path: '/dashboard/vault', Icon: 'KeyRound', Module: 'vault' },
  { Section: 'Vault', Label: 'Project Access Keys', Path: '/dashboard/vault/projects', Icon: 'FileKey', Module: 'project_secrets' },
  { Section: 'Vault', Label: 'Purchases', Path: '/dashboard/purchases', Icon: 'ShoppingCart', Module: 'purchases' },
  { Section: 'Vault', Label: 'Access Log', Path: '/dashboard/vault/logs', Icon: 'ScrollText', Module: 'vault_logs' },

  { Section: 'HR', Label: 'HR Dashboard', Path: '/dashboard/hr', Icon: 'HeartHandshake', Module: 'hr_dashboard' },
  { Section: 'HR', Label: 'Attendance Register', Path: '/dashboard/attendance', Icon: 'UserCheck', Module: 'attendance' },
  { Section: 'HR', Label: 'Attendance Control', Path: '/dashboard/hr/attendance-control', Icon: 'CalendarClock', Module: 'attendance_control' },
  { Section: 'HR', Label: 'Recruitment', Path: '/dashboard/hr/recruitment', Icon: 'UserPlus', Module: 'recruitment' },
  { Section: 'HR', Label: 'Payroll', Path: '/dashboard/hr/payroll', Icon: 'IndianRupee', Module: 'payroll' },
  { Section: 'HR', Label: 'Holidays', Path: '/dashboard/hr/holidays', Icon: 'CalendarHeart', Module: 'holidays' },
  { Section: 'HR', Label: 'Announcements', Path: '/dashboard/hr/announcements', Icon: 'Megaphone', Module: 'announcements' },
  { Section: 'HR', Label: 'Employee Tracking', Path: '/dashboard/emp-tracking', Icon: 'MapPinned', Module: 'emp_tracking', Status: 'Inactive' },

  { Section: 'People', Label: 'Employees', Path: '/dashboard/employee', Icon: 'Users', Module: 'employees' },
  { Section: 'Audit', Label: 'Audit Dashboard', Path: '/dashboard/audit', Icon: 'ShieldCheck', Module: 'audit_dashboard' },
  { Section: 'Audit', Label: 'Payroll Audit', Path: '/dashboard/audit/payroll', Icon: 'IndianRupee', Module: 'payroll_audit' },
  { Section: 'Audit', Label: 'Expense Audit', Path: '/dashboard/audit/expenses', Icon: 'Wallet', Module: 'expense_audit' },
  { Section: 'Audit', Label: 'Attendance Audit', Path: '/dashboard/audit/attendance', Icon: 'Fingerprint', Module: 'attendance_audit' },
  { Section: 'Audit', Label: 'Collections Audit', Path: '/dashboard/audit/collections', Icon: 'HandCoins', Module: 'collections_audit' },
  { Section: 'Audit', Label: 'Access Review', Path: '/dashboard/audit/access', Icon: 'Users', Module: 'access_review' },
  { Section: 'Audit', Label: 'Findings', Path: '/dashboard/audit/findings', Icon: 'ClipboardList', Module: 'audit_findings' },
  { Section: 'Audit', Label: 'Audit Plan', Path: '/dashboard/audit/plan', Icon: 'CalendarRange', Module: 'audit_plan' },
  { Section: 'People', Label: 'Directory', Path: '/dashboard/directory', Icon: 'Contact', Module: 'directory' },
  { Section: 'People', Label: 'Departments & Teams', Path: '/dashboard/org', Icon: 'Network', Module: 'org_structure' },
  { Section: 'People', Label: 'Recognition', Path: '/dashboard/recognition', Icon: 'Award', Module: 'kudos' },
  { Section: 'People', Label: 'Assets', Path: '/dashboard/people/assets', Icon: 'Laptop', Module: 'assets' },

  { Section: 'Master Control', Label: 'Roles & Permissions', Path: '/dashboard/master/roles', Icon: 'ShieldCheck', Module: 'roles' },
  { Section: 'Master Control', Label: 'Menu Manager', Path: '/dashboard/master/menus', Icon: 'LayoutGrid', Module: 'menus' },
  { Section: 'Master Control', Label: 'Dropdown Masters', Path: '/dashboard/master/lookups', Icon: 'ListTree', Module: 'lookups' },
  { Section: 'Master Control', Label: 'Attendance Settings', Path: '/dashboard/master/attendance-settings', Icon: 'MapPinned', Module: 'attendance_settings' },
  { Section: 'Master Control', Label: 'Reports & Exports', Path: '/dashboard/master/reports', Icon: 'FileSpreadsheet', Module: 'reports' },
  { Section: 'Master Control', Label: 'Automation', Path: '/dashboard/master/automation', Icon: 'Zap', Module: 'automation' },
  { Section: 'Master Control', Label: 'Integrations', Path: '/dashboard/master/integrations', Icon: 'Plug', Module: 'integrations' },
  { Section: 'Master Control', Label: 'Activity Log', Path: '/dashboard/master/activity', Icon: 'History', Module: 'activity_logs' },
  { Section: 'Master Control', Label: 'App Updates', Path: '/dashboard/master/app-update', Icon: 'Smartphone', Module: 'app_update' },
];

const opt = (Label, Value, Color, extra = {}) => ({ Label, Value, Color, ...extra });
const LOOKUPS = [
  { Key: 'project_stage', Name: 'Project Pipeline Stage', Module: 'projects', IsSystem: true, options: [
    opt('Requirement', 'requirement', '#94a3b8'), opt('Planning', 'planning', '#0ea5e9'), opt('Design', 'design', '#8b5cf6'),
    opt('Development', 'development', '#6366f1'), opt('Testing', 'testing', '#f59e0b'), opt('UAT', 'uat', '#f97316'),
    opt('Deployed', 'deployed', '#16a34a', { Meta: { isDone: true } }), opt('Maintenance', 'maintenance', '#14b8a6') ] },
  { Key: 'task_status', Name: 'Task Status', Module: 'tasks', IsSystem: true, options: [
    opt('Backlog', 'backlog', '#94a3b8'), opt('To Do', 'todo', '#0ea5e9'), opt('In Progress', 'in_progress', '#6366f1'),
    opt('In Review', 'in_review', '#f59e0b'), opt('Done', 'done', '#16a34a', { Meta: { isDone: true } }), opt('Blocked', 'blocked', '#dc2626') ] },
  { Key: 'priority', Name: 'Priority', Module: 'projects', IsSystem: true, options: [
    opt('Low', 'low', '#16a34a'), opt('Medium', 'medium', '#0ea5e9'), opt('High', 'high', '#f59e0b'), opt('Critical', 'critical', '#dc2626') ] },
  { Key: 'task_type', Name: 'Task Type', Module: 'tasks', IsSystem: true, options: [
    opt('Feature', 'feature', '#6366f1'), opt('Bug', 'bug', '#dc2626'), opt('Improvement', 'improvement', '#0ea5e9'),
    opt('Research', 'research', '#f59e0b'), opt('Chore', 'chore', '#94a3b8') ] },
  { Key: 'designation', Name: 'Designation', Module: 'employees', options: [
    opt('Software Engineer', 'Software Engineer'), opt('Senior Software Engineer', 'Senior Software Engineer'),
    opt('Team Lead', 'Team Lead'), opt('QA Engineer', 'QA Engineer'), opt('Operation Executive', 'Operation Executive'),
    opt('Operation Head', 'Operation Head'), opt('Sales Executive', 'Sales Executive'), opt('Manager', 'Manager') ] },
  { Key: 'business_type', Name: 'Business Type', Module: 'borrowers', options: [
    opt('Proprietorship', 'Proprietorship'), opt('Partnership', 'Partnership'), opt('Private Limited', 'Private Limited'),
    opt('LLP', 'LLP'), opt('Public Limited', 'Public Limited') ] },
  { Key: 'leave_type', Name: 'Leave Type', Module: 'leaves', IsSystem: true, options: [
    opt('Casual Leave', 'casual', '#0ea5e9', { Meta: { daysPerYear: 12 } }), opt('Sick Leave', 'sick', '#dc2626', { Meta: { daysPerYear: 12 } }),
    opt('Earned Leave', 'earned', '#16a34a', { Meta: { daysPerYear: 15 } }), opt('Comp Off', 'comp_off', '#8b5cf6'),
    opt('Loss of Pay', 'lop', '#64748b') ] },
  { Key: 'holiday_type', Name: 'Holiday Type', Module: 'holidays', options: [
    opt('Public Holiday', 'public', '#dc2626'), opt('Festival', 'festival', '#f59e0b'), opt('Optional', 'optional', '#0ea5e9'), opt('Company Event', 'company', '#8b5cf6') ] },
  { Key: 'gender', Name: 'Gender', Module: 'employees', options: [opt('Male', 'Male'), opt('Female', 'Female'), opt('Other', 'Other')] },
  { Key: 'employment_type', Name: 'Employment Type', Module: 'employees', options: [
    opt('Full-time', 'Full-time', '#16a34a'), opt('Part-time', 'Part-time', '#0ea5e9'), opt('Contract', 'Contract', '#f59e0b'), opt('Intern', 'Intern', '#8b5cf6') ] },
  { Key: 'project_doc_type', Name: 'Project Document Type', Module: 'projects', IsSystem: true, options: [
    opt('Requirement', 'requirement', '#0ea5e9'), opt('Design / UI', 'design', '#8b5cf6'), opt('Technical spec', 'spec', '#6366f1'),
    opt('Key / Credential', 'key', '#dc2626'), opt('Contract / Agreement', 'contract', '#f59e0b'), opt('Report', 'report', '#16a34a'),
    opt('Build / Release', 'build', '#14b8a6'), opt('Other', 'other', '#94a3b8') ] },
  { Key: 'lead_stage', Name: 'Lead Stage', Module: 'leads', IsSystem: true, options: [
    opt('New', 'new', '#0ea5e9'), opt('Contacted', 'contacted', '#6366f1'), opt('Documents', 'documents', '#8b5cf6'),
    opt('Approved', 'approved', '#f59e0b'), opt('Won', 'won', '#16a34a', { Meta: { isDone: true } }), opt('Lost', 'lost', '#94a3b8') ] },
  { Key: 'lead_source', Name: 'Lead Source', Module: 'leads', options: [
    opt('Field visit', 'field'), opt('Referral', 'referral'), opt('Dealer', 'dealer'), opt('Website', 'website'), opt('Walk-in', 'walkin'), opt('Campaign', 'campaign') ] },
  { Key: 'collection_outcome', Name: 'Collection Outcome', Module: 'collections', options: [
    opt('Paid', 'paid', '#16a34a'), opt('Promised to pay', 'promised', '#0ea5e9'), opt('Partial payment', 'partial', '#6366f1'),
    opt('Not reachable', 'not_reachable', '#f59e0b'), opt('Refused', 'refused', '#dc2626'), opt('Visit needed', 'visit', '#8b5cf6') ] },
  { Key: 'emp_doc_type', Name: 'Employee Document Type', Module: 'employee_docs', options: [
    opt('Aadhaar', 'Aadhaar', '#0ea5e9'), opt('PAN', 'PAN', '#6366f1'), opt('Passport', 'Passport', '#8b5cf6'), opt('Driving licence', 'Driving licence', '#f59e0b'),
    opt('Offer letter', 'Offer letter', '#16a34a'), opt('Certificate', 'Certificate', '#14b8a6'), opt('Bank proof', 'Bank proof', '#64748b'), opt('Other', 'other', '#94a3b8') ] },
  { Key: 'kb_category', Name: 'Knowledge Base Category', Module: 'knowledge_base', options: [
    opt('Policies', 'Policies'), opt('How-to', 'How-to'), opt('Onboarding', 'Onboarding'), opt('Sales', 'Sales'), opt('Technical', 'Technical') ] },
  { Key: 'skill', Name: 'Skills', Module: 'employees', options: [
    opt('React', 'React'), opt('Node.js', 'Node.js'), opt('MongoDB', 'MongoDB'), opt('Flutter', 'Flutter'), opt('UI/UX', 'UI/UX'), opt('Testing', 'Testing') ] },
];

export const ensureSeedV2 = async () => {
  try {
    // Departments
    for (const d of DEPARTMENTS) {
      await Department.updateOne({ Name: d.Name }, { $setOnInsert: d }, { upsert: true });
    }
    const depts = Object.fromEntries((await Department.find().lean()).map((d) => [d.Name, d._id]));

    // Roles
    for (const r of ROLES) {
      const { perms, dept, ...rest } = r;
      await Role.updateOne(
        { Key: r.Key },
        { $setOnInsert: { ...rest, Department: dept ? depts[dept] : undefined, Permissions: buildPermissions(perms) } },
        { upsert: true }
      );
    }
    // v2.1 one-time upgrade: give every existing role basic leave / holiday / announcement access
    const SeedMeta = Role.db.models.seed_meta || Role.db.model('seed_meta', new mongoose.Schema({ Key: String, Ids: mongoose.Schema.Types.Mixed }, { timestamps: true }));
    if (!(await SeedMeta.exists({ Key: 'v2.1-hr' }))) {
      const roles = await Role.find();
      for (const role of roles) {
        const have = new Set(role.Permissions.map((p) => p.Module));
        [['leaves', ['view', 'create']], ['holidays', ['view']], ['announcements', ['view']]].forEach(([Module, Actions]) => {
          if (!have.has(Module)) role.Permissions.push({ Module, Actions });
        });
        await role.save();
      }
      // calmer colours for the v2.0 neon defaults (only if still unchanged)
      const NEON = ['#00bbf9', '#9b5de5', '#f15bb5', '#fee440', '#ff9f1c', '#00f5d4', '#3bceac', '#ee4266'];
      for (const c of LOOKUPS.filter((x) => x.IsSystem)) {
        for (const o of c.options) {
          await Lookup.updateOne({ Category: c.Key, Value: o.Value, Color: { $in: NEON } }, { $set: { Color: o.Color } });
        }
      }
      await SeedMeta.create({ Key: 'v2.1-hr' });
    }

    // v2.2 one-time: re-organise the sidebar into the new sections / order
    if (!(await SeedMeta.exists({ Key: 'v2.2-menus' }))) {
      for (let i = 0; i < MENUS.length; i++) {
        const { Status, ...m } = MENUS[i];
        await Menu.updateOne({ Path: m.Path }, { $set: { Section: m.Section, Order: (i + 1) * 10, Label: m.Label, Icon: m.Icon } });
      }
      await SeedMeta.create({ Key: 'v2.2-menus' });
    }

    // v2.3 one-time: attendance permissions for existing roles + new sidebar layout
    if (!(await SeedMeta.exists({ Key: 'v2.3-attendance' }))) {
      const TEAM = { Software_Team_Lead: ['view'], Software_Manager: ['view'], Operation_Head: ['view'], Manager: ['view'], HR_Executive: ['view', 'view_all'], HR_Manager: ['view', 'view_all'] };
      for (const role of await Role.find()) {
        const has = new Set(role.Permissions.map((p) => p.Module));
        if (!has.has('my_attendance')) role.Permissions.push({ Module: 'my_attendance', Actions: ['view', 'create'] });
        if (TEAM[role.Key] && !has.has('team_attendance')) role.Permissions.push({ Module: 'team_attendance', Actions: TEAM[role.Key] });
        if (role.Key === 'HR_Manager' && !has.has('attendance_settings')) role.Permissions.push({ Module: 'attendance_settings', Actions: ['view', 'edit'] });
        await role.save();
      }
      for (let i = 0; i < MENUS.length; i++) {
        const m = MENUS[i];
        await Menu.updateOne({ Path: m.Path }, { $set: { Section: m.Section, Order: (i + 1) * 10, Label: m.Label, Icon: m.Icon } });
      }
      await SeedMeta.create({ Key: 'v2.3-attendance' });
    }

    // v2.6 one-time: new modules for existing roles + new sidebar + default checklists
    if (!(await SeedMeta.exists({ Key: 'v2.6-modules' }))) {
      const ADD = {
        _all: { meetings: ['view', 'create'], knowledge_base: ['view'], performance: ['view'], employee_docs: ['view'], checklists: ['view'], timesheets: ['view'] },
        Admin: Object.fromEntries(MODULES.filter((m) => !['roles', 'menus'].includes(m.key)).map((m) => [m.key, m.actions])),
        HR_Manager: { payroll: ['view', 'create', 'edit', 'approve'], employee_docs: ['view', 'view_all', 'create', 'delete'], checklists: ['view', 'edit'], performance: ['view', 'view_all', 'edit'], knowledge_base: ['view', 'create', 'edit', 'delete'], meetings: ['view', 'view_all', 'create'], reports: ['view', 'create'], automation: ['view', 'edit'], field_tracking: ['view', 'view_all'] },
        HR_Executive: { payroll: ['view'], employee_docs: ['view', 'view_all', 'create'], checklists: ['view', 'edit'], performance: ['view', 'view_all'], knowledge_base: ['view', 'create', 'edit'] },
        Operation_Head: { leads: ['view', 'view_all', 'create', 'edit', 'delete'], collections: ['view', 'view_all', 'create'], incentives: ['view', 'view_all', 'edit'], field_tracking: ['view', 'view_all'], reports: ['view'] },
        Operation_Executive: { leads: ['view', 'create', 'edit'], collections: ['view', 'create'] },
        Sales_Man: { leads: ['view', 'create', 'edit'], collections: ['view', 'create'], incentives: ['view'] },
        Software_Manager: { timesheets: ['view', 'view_all'], clients: ['view', 'edit'], performance: ['view', 'view_all'], knowledge_base: ['view', 'create', 'edit'] },
        Software_Team_Lead: { performance: ['view'], clients: ['view'], knowledge_base: ['view', 'create', 'edit'] },
        Manager: { performance: ['view'], field_tracking: ['view'] },
      };
      for (const role of await Role.find({ Key: { $ne: SUPER_ADMIN } })) {
        const merge = { ...ADD._all, ...(ADD[role.Key] || {}) };
        for (const [Module, Actions] of Object.entries(merge)) {
          const p = role.Permissions.find((x) => x.Module === Module);
          if (p) p.Actions = [...new Set([...p.Actions, ...Actions])];
          else role.Permissions.push({ Module, Actions });
        }
        await role.save();
      }
      for (let i = 0; i < MENUS.length; i++) {
        const m = MENUS[i];
        await Menu.updateOne({ Path: m.Path }, { $set: { Section: m.Section, Order: (i + 1) * 10, Label: m.Label, Icon: m.Icon } });
      }
      const { ChecklistTemplate } = await import('../models/v2/HrPlusModels.js');
      if (!(await ChecklistTemplate.exists({}))) {
        await ChecklistTemplate.insertMany([
          { Name: 'New joiner', Kind: 'onboarding', Items: [['Offer letter signed', 'HR'], ['ID & address proof uploaded', 'Employee'], ['Bank details & PAN shared', 'Employee'], ['Laptop / phone issued', 'IT'], ['Email & dashboard login created', 'IT'], ['Face enrolled for attendance', 'Employee'], ['Team introduction', 'Manager'], ['First-week plan agreed', 'Manager']].map(([Title, Owner]) => ({ Title, Owner })) },
          { Name: 'Exit', Kind: 'exit', Items: [['Resignation accepted', 'HR'], ['Knowledge handover done', 'Manager'], ['Laptop / phone / ID card returned', 'IT'], ['Logins disabled', 'IT'], ['Final settlement calculated', 'Accounts'], ['Experience letter issued', 'HR']].map(([Title, Owner]) => ({ Title, Owner })) },
        ]);
      }
      clearRoleCache();
      await SeedMeta.create({ Key: 'v2.6-modules' });
    }

    // v2.7 one-time: Operations dashboard, Bug tracker, Recruitment, Assets for existing roles + re-ordered sidebar
    if (!(await SeedMeta.exists({ Key: 'v2.7-modules' }))) {
      const ADD = {
        _all: { assets: ['view'] },
        Admin: { operations_dashboard: ['view'], bug_tracker: ['view'], recruitment: ['view', 'create', 'edit', 'delete'], assets: ['view', 'create', 'edit', 'delete'] },
        Operation_Head: { operations_dashboard: ['view'] },
        Operation_Executive: { operations_dashboard: ['view'] },
        HR_Manager: { recruitment: ['view', 'create', 'edit', 'delete'], assets: ['view', 'create', 'edit', 'delete'] },
        HR_Executive: { recruitment: ['view', 'create', 'edit'], assets: ['view', 'create', 'edit'] },
        Software_Manager: { bug_tracker: ['view'] },
        Software_Team_Lead: { bug_tracker: ['view'] },
        Senior_Software_Engineer: { bug_tracker: ['view'] },
        Software_Engineer: { bug_tracker: ['view'] },
        QA_Engineer: { bug_tracker: ['view'] },
      };
      for (const role of await Role.find({ Key: { $ne: SUPER_ADMIN } })) {
        const merge = { ...ADD._all, ...(ADD[role.Key] || {}) };
        for (const [Module, Actions] of Object.entries(merge)) {
          const p = role.Permissions.find((x) => x.Module === Module);
          if (p) p.Actions = [...new Set([...p.Actions, ...Actions])];
          else role.Permissions.push({ Module, Actions });
        }
        await role.save();
      }
      for (let i = 0; i < MENUS.length; i++) {
        const m = MENUS[i];
        await Menu.updateOne({ Path: m.Path }, { $set: { Section: m.Section, Order: (i + 1) * 10, Label: m.Label, Icon: m.Icon } });
      }
      clearRoleCache();
      await SeedMeta.create({ Key: 'v2.7-modules' });
    }

    // v2.8 one-time: Promise to Pay, Team Workload, Expense Claims, Directory, Recognition for existing roles
    if (!(await SeedMeta.exists({ Key: 'v2.8-modules' }))) {
      const ADD = {
        _all: { expenses: ['view', 'create'], directory: ['view'], kudos: ['view', 'create'] },
        Admin: { ptp_tracker: ['view', 'view_all', 'create', 'edit', 'delete'], team_workload: ['view'], expenses: ['view', 'view_all', 'create', 'approve', 'delete'], kudos: ['view', 'create', 'delete'] },
        Operation_Head: { ptp_tracker: ['view', 'view_all', 'create', 'edit', 'delete'] },
        Operation_Executive: { ptp_tracker: ['view', 'create', 'edit'] },
        Sales_Man: { ptp_tracker: ['view', 'create', 'edit'] },
        HR_Manager: { expenses: ['view', 'view_all', 'create', 'approve', 'delete'], kudos: ['view', 'create', 'delete'] },
        HR_Executive: { expenses: ['view', 'view_all', 'create', 'approve'] },
        Software_Manager: { team_workload: ['view'] },
        Software_Team_Lead: { team_workload: ['view'] },
      };
      for (const role of await Role.find({ Key: { $ne: SUPER_ADMIN } })) {
        const merge = { ...ADD._all, ...(ADD[role.Key] || {}) };
        for (const [Module, Actions] of Object.entries(merge)) {
          const p = role.Permissions.find((x) => x.Module === Module);
          if (p) p.Actions = [...new Set([...p.Actions, ...Actions])];
          else role.Permissions.push({ Module, Actions });
        }
        await role.save();
      }
      // keep the sidebar order sensible; labels and icons the admin renamed are left alone
      for (let i = 0; i < MENUS.length; i++) await Menu.updateOne({ Path: MENUS[i].Path }, { $set: { Section: MENUS[i].Section, Order: (i + 1) * 10 } });
      clearRoleCache();
      await SeedMeta.create({ Key: 'v2.8-modules' });
    }

    // v2.10 one-time: Auditor roles, audit modules, read-only asset register access
    if (!(await SeedMeta.exists({ Key: 'v2.10-audit' }))) {
      const ADD = {
        _all: { audit_actions: ['view'] },
        Admin: { audit_dashboard: ['view'], audit_findings: ['view', 'create', 'edit', 'close', 'delete'], audit_plan: ['view', 'create', 'edit', 'delete'], assets: ['view', 'view_all', 'create', 'edit', 'delete'] },
        HR_Manager: { assets: ['view', 'view_all', 'create', 'edit', 'delete'] },
        HR_Executive: { assets: ['view', 'view_all', 'create', 'edit'] },
      };
      for (const role of await Role.find({ Key: { $ne: SUPER_ADMIN } })) {
        const merge = { ...ADD._all, ...(ADD[role.Key] || {}) };
        for (const [Module, Actions] of Object.entries(merge)) {
          const p = role.Permissions.find((x) => x.Module === Module);
          if (p) p.Actions = [...new Set([...p.Actions, ...Actions])];
          else role.Permissions.push({ Module, Actions });
        }
        await role.save();
      }
      for (let i = 0; i < MENUS.length; i++) await Menu.updateOne({ Path: MENUS[i].Path }, { $set: { Section: MENUS[i].Section, Order: (i + 1) * 10 } });
      clearRoleCache();
      await SeedMeta.create({ Key: 'v2.10-audit' });
    }

    // v2.11 one-time: Payroll Audit for the audit roles and admins
    if (!(await SeedMeta.exists({ Key: 'v2.11-payroll-audit' }))) {
      const ADD = { Admin: { payroll_audit: ['view'] }, Audit_Head: { payroll_audit: ['view'] }, Auditor: { payroll_audit: ['view'] } };
      for (const role of await Role.find({ Key: { $in: Object.keys(ADD) } })) {
        for (const [Module, Actions] of Object.entries(ADD[role.Key])) {
          const p = role.Permissions.find((x) => x.Module === Module);
          if (p) p.Actions = [...new Set([...p.Actions, ...Actions])];
          else role.Permissions.push({ Module, Actions });
        }
        await role.save();
      }
      for (let i = 0; i < MENUS.length; i++) await Menu.updateOne({ Path: MENUS[i].Path }, { $set: { Section: MENUS[i].Section, Order: (i + 1) * 10 } });
      clearRoleCache();
      await SeedMeta.create({ Key: 'v2.11-payroll-audit' });
    }

    // v2.12 one-time: Expense, Attendance, Collections audits and Access Review for the audit roles and admins
    if (!(await SeedMeta.exists({ Key: 'v2.12-audit-reviews' }))) {
      const ALL = { expense_audit: ['view'], attendance_audit: ['view'], collections_audit: ['view'], access_review: ['view'] };
      const { access_review, ...NO_ACCESS } = ALL;
      const ADD = { Admin: ALL, Audit_Head: ALL, Auditor: NO_ACCESS };
      for (const role of await Role.find({ Key: { $in: Object.keys(ADD) } })) {
        for (const [Module, Actions] of Object.entries(ADD[role.Key])) {
          const p = role.Permissions.find((x) => x.Module === Module);
          if (p) p.Actions = [...new Set([...p.Actions, ...Actions])];
          else role.Permissions.push({ Module, Actions });
        }
        await role.save();
      }
      for (let i = 0; i < MENUS.length; i++) await Menu.updateOne({ Path: MENUS[i].Path }, { $set: { Section: MENUS[i].Section, Order: (i + 1) * 10 } });
      clearRoleCache();
      await SeedMeta.create({ Key: 'v2.12-audit-reviews' });
    }

    // v2.13 one-time: sidebar items saved by older versions may point at no module or at a
    // module that no longer exists. Those items can't be given to any role from
    // Roles & Permissions, so point them back at the right module.
    if (!(await SeedMeta.exists({ Key: 'v2.13-menu-modules' }))) {
      const KEYS = new Set(MODULES.map((m) => m.key));
      for (const m of MENUS) {
        const found = await Menu.findOne({ Path: m.Path }).lean();
        if (found && m.Module && (!found.Module || !KEYS.has(found.Module))) {
          await Menu.updateOne({ _id: found._id }, { $set: { Module: m.Module } });
        }
      }
      await SeedMeta.create({ Key: 'v2.13-menu-modules' });
    }

    // v2.4 one-time: strict face verification on by default
    if (!(await SeedMeta.exists({ Key: 'v2.4-face' }))) {
      const { AttendancePolicy } = await import('../models/v2/AttendanceConfigModel.js');
      await AttendancePolicy.updateOne({ Key: 'default' }, { $set: { RequireFace: true, FaceThreshold: 0.45 } }, { upsert: true });
      await SeedMeta.create({ Key: 'v2.4-face' });
    }

    // v2.3 one-time: "Team Chat" is now "Messages"
    if (!(await SeedMeta.exists({ Key: 'v2.3-messages' }))) {
      await Menu.updateOne({ Path: '/dashboard/team-chat', Label: 'Team Chat' }, { $set: { Label: 'Messages' } });
      await SeedMeta.create({ Key: 'v2.3-messages' });
    }

    // v2.14 one-time: App Updates used to be open to every role with "Admin" legacy access —
    // keep that, now as a normal permission that can be changed in Roles & Permissions.
    // (Vault, purchases, project keys and code backups are NOT given to anyone automatically.)
    if (!(await SeedMeta.exists({ Key: 'v2.14-app-update' }))) {
      const roles = await Role.find({ $or: [{ Key: 'Admin' }, { BaseAccess: 'Admin' }], Key: { $ne: SUPER_ADMIN } });
      for (const role of roles) {
        if (!role.Permissions.some((p) => p.Module === 'app_update')) role.Permissions.push({ Module: 'app_update', Actions: ['view', 'create', 'edit', 'delete'] });
        await role.save();
      }
      clearRoleCache();
      await SeedMeta.create({ Key: 'v2.14-app-update' });
    }

    // v2.15 one-time: Fuel Station Finder permission for existing roles that already see Dealers
    if (!(await SeedMeta.exists({ Key: 'v2.15-fuel-finder' }))) {
      for (const role of await Role.find()) {
        const dealers = role.Permissions.find((p) => p.Module === 'dealers');
        const has = role.Permissions.some((p) => p.Module === 'fuel_finder');
        if (dealers && dealers.Actions?.length && !has) role.Permissions.push({ Module: 'fuel_finder', Actions: ['view'] });
        await role.save();
      }
      clearRoleCache();
      await SeedMeta.create({ Key: 'v2.15-fuel-finder' });
    }

    // SuperAdmin always keeps every permission (new modules included)
    await Role.updateOne({ Key: SUPER_ADMIN }, { $set: { Permissions: buildPermissions(ALL), Status: 'Active' } });

    // Menus (keyed by Path)
    for (let i = 0; i < MENUS.length; i++) {
      await Menu.updateOne({ Path: MENUS[i].Path }, { $setOnInsert: { Order: (i + 1) * 10, ...MENUS[i] } }, { upsert: true });
    }

    // v2.14 one-time: place the new menu items next to their neighbours (keeps any manual order)
    if (!(await SeedMeta.exists({ Key: 'v2.14-menu-order' }))) {
      const NEW = ['/dashboard/code-backups', '/dashboard/vault', '/dashboard/vault/projects', '/dashboard/purchases', '/dashboard/vault/logs', '/dashboard/master/app-update', '/dashboard/hr/attendance-control'];
      for (const p of NEW) {
        const i = MENUS.findIndex((m) => m.Path === p);
        let j = i - 1;
        while (j >= 0 && NEW.includes(MENUS[j].Path)) j--;
        const prev = j >= 0 ? await Menu.findOne({ Path: MENUS[j].Path }).select('Order').lean() : null;
        if (prev) await Menu.updateOne({ Path: p }, { $set: { Order: (prev.Order || 0) + (i - j) } });
      }
      await SeedMeta.create({ Key: 'v2.14-menu-order' });
    }

    // Dropdown masters
    for (const c of LOOKUPS) {
      const { options, ...cat } = c;
      await LookupCategory.updateOne({ Key: c.Key }, { $setOnInsert: cat }, { upsert: true });
      const exists = await Lookup.countDocuments({ Category: c.Key });
      if (!exists) {
        await Lookup.insertMany(options.map((o, i) => ({ ...o, Category: c.Key, Order: (i + 1) * 10 })));
      }
    }

    // Super admin login (only when env vars are given and the account does not exist)
    const { SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD } = process.env;
    if (SUPERADMIN_EMAIL && SUPERADMIN_PASSWORD) {
      const found = await Admin.findOne({ Email: SUPERADMIN_EMAIL });
      if (!found) {
        await Admin.create({ User_Name: 'Super Admin', Email: SUPERADMIN_EMAIL, Password: SUPERADMIN_PASSWORD, Role: SUPER_ADMIN, Status: 'Active' });
        console.log(`✔ Super Admin created: ${SUPERADMIN_EMAIL}`);
      }
    } else if (!(await Admin.exists({ Role: SUPER_ADMIN }))) {
      console.log('ℹ No Super Admin yet. Run: npm run make-superadmin -- your@email.com');
    }

    // Create the Audit Head employee account if it does not exist.
    await createAuditHead();

    // Refresh cached role permissions after all seed operations.
    clearRoleCache();
    console.log('✔ v2 seed check complete');
  } catch (err) {
    console.error('v2 seed failed:', err);
  }
};