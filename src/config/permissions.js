// ─────────────────────────────────────────────────────────────
// v2.0 — Permission catalogue
// Every screen / API area is a "module". Roles get a list of
// actions per module. Add a new module here and it immediately
// shows up in the Roles & Permissions matrix.
// ─────────────────────────────────────────────────────────────

export const ACTION_LABELS = {
  view: 'View',
  view_all: 'View all (not only own / team)',
  create: 'Create',
  edit: 'Edit',
  delete: 'Delete',
  approve: 'Approve',
  review: 'Review',
  export: 'Export',
};

export const MODULES = [
  // General
  { key: 'home_dashboard', label: 'Home Dashboard', group: 'General', actions: ['view'] },
  { key: 'my_profile', label: 'My Profile', group: 'General', actions: ['view', 'edit'] },

  // People
  { key: 'employees', label: 'Employees', group: 'People', actions: ['view', 'create', 'edit', 'delete', 'export'] },
  { key: 'org_structure', label: 'Departments & Teams', group: 'People', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'attendance', label: 'Attendance Register', group: 'People', actions: ['view', 'create', 'edit', 'delete', 'export'] },
  { key: 'my_attendance', label: 'My Attendance (check-in / out)', group: 'People', actions: ['view', 'create'] },
  { key: 'team_attendance', label: 'Team Attendance', group: 'People', actions: ['view', 'view_all'] },
  { key: 'attendance_settings', label: 'Attendance Settings (offices, face, geo-fence)', group: 'Master Control', actions: ['view', 'edit'] },
  { key: 'emp_tracking', label: 'Employee Tracking', group: 'People', actions: ['view'] },
  { key: 'fuel_finder', label: 'Fuel Station Finder', group: 'Operations', actions: ['view', 'edit'] },

  // HR
  { key: 'hr_dashboard', label: 'HR Dashboard', group: 'HR', actions: ['view'] },
  { key: 'leaves', label: 'Leave Management', group: 'HR', actions: ['view', 'view_all', 'create', 'approve', 'delete'] },
  { key: 'holidays', label: 'Holidays', group: 'HR', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'announcements', label: 'Announcements', group: 'HR', actions: ['view', 'create', 'edit', 'delete'] },

  { key: 'payroll', label: 'Payroll', group: 'HR', actions: ['view', 'create', 'edit', 'approve'] },
  { key: 'employee_docs', label: 'Employee Documents', group: 'HR', actions: ['view', 'view_all', 'create', 'delete'] },
  { key: 'checklists', label: 'Onboarding / Exit Checklists', group: 'HR', actions: ['view', 'edit'] },
  { key: 'performance', label: 'Performance (goals & reviews)', group: 'HR', actions: ['view', 'view_all', 'edit'] },
  { key: 'field_tracking', label: 'Field Tracking', group: 'HR', actions: ['view', 'view_all'] },
  { key: 'directory', label: 'People Directory', group: 'People', actions: ['view'] },
  { key: 'kudos', label: 'Recognition', group: 'People', actions: ['view', 'create', 'delete'] },
  { key: 'recruitment', label: 'Recruitment (openings & candidates)', group: 'HR', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'expenses', label: 'Expense Claims', group: 'HR', actions: ['view', 'view_all', 'create', 'approve', 'delete'] },
  { key: 'assets', label: 'Company Assets (laptops, phones, SIMs)', group: 'People', actions: ['view', 'view_all', 'create', 'edit', 'delete'] },

  // Sales
  { key: 'leads', label: 'Leads', group: 'Sales', actions: ['view', 'view_all', 'create', 'edit', 'delete'] },
  { key: 'collections', label: 'Collections Follow-up', group: 'Sales', actions: ['view', 'view_all', 'create'] },
  { key: 'incentives', label: 'Incentives', group: 'Sales', actions: ['view', 'view_all', 'edit'] },
  { key: 'sales_dashboard', label: 'Sales Dashboard', group: 'Sales', actions: ['view', 'view_all', 'export'] },
  { key: 'sales_targets', label: 'Sales Targets', group: 'Sales', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'salesman_portfolio', label: 'Salesman Portfolio', group: 'Sales', actions: ['view'] },

  // Operations
  { key: 'borrowers', label: 'Borrowers', group: 'Operations', actions: ['view', 'create', 'edit', 'delete', 'export'] },
  { key: 'dpd_collection', label: 'DPD Collection', group: 'Operations', actions: ['view', 'create', 'edit', 'delete', 'approve', 'export'] },
  { key: 'field_updates', label: 'Field Updates', group: 'Operations', actions: ['view', 'create', 'edit', 'delete', 'export'] },
  { key: 'dealers', label: 'Dealers', group: 'Operations', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'route_map', label: 'Route Map', group: 'Operations', actions: ['view'] },
  { key: 'ptp_tracker', label: 'Promise to Pay', group: 'Operations', actions: ['view', 'view_all', 'create', 'edit', 'delete'] },
  { key: 'operations_dashboard', label: 'Operations Dashboard', group: 'Operations', actions: ['view'] },
  { key: 'daily_updates', label: 'Daily Updates', group: 'Operations', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'bookings', label: 'Bookings', group: 'Operations', actions: ['view', 'edit'] },

  // Software team
  { key: 'software_dashboard', label: 'Software Dashboard', group: 'Software', actions: ['view'] },
  { key: 'team_workload', label: 'Team Workload', group: 'Software', actions: ['view'] },
  { key: 'bug_tracker', label: 'Bug Tracker', group: 'Software', actions: ['view'] },
  { key: 'projects', label: 'Projects', group: 'Software', actions: ['view', 'view_all', 'create', 'edit', 'delete'] },
  { key: 'tasks', label: 'Tasks', group: 'Software', actions: ['view', 'view_all', 'create', 'edit', 'delete', 'review'] },

  { key: 'timesheets', label: 'Timesheets', group: 'Software', actions: ['view', 'view_all'] },
  { key: 'clients', label: 'Client Portal Users', group: 'Software', actions: ['view', 'edit'] },

  // Collaboration
  { key: 'team_chat', label: 'Team Chat', group: 'Collaboration', actions: ['view', 'create'] },
  { key: 'meetings', label: 'Calendar & Meetings', group: 'Collaboration', actions: ['view', 'view_all', 'create'] },
  { key: 'knowledge_base', label: 'Knowledge Base', group: 'Collaboration', actions: ['view', 'create', 'edit', 'delete'] },

  // Master control (Super Admin)
  { key: 'roles', label: 'Roles & Permissions', group: 'Master Control', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'menus', label: 'Menu Manager', group: 'Master Control', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'lookups', label: 'Dropdown Masters', group: 'Master Control', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'audit_dashboard', label: 'Audit Dashboard', group: 'Audit', actions: ['view'] },
  { key: 'expense_audit', label: 'Expense Audit', group: 'Audit', actions: ['view'] },
  { key: 'attendance_audit', label: 'Attendance Audit', group: 'Audit', actions: ['view'] },
  { key: 'collections_audit', label: 'Collections Audit', group: 'Audit', actions: ['view'] },
  { key: 'access_review', label: 'Access Review', group: 'Audit', actions: ['view'] },
  { key: 'payroll_audit', label: 'Payroll Audit', group: 'Audit', actions: ['view'] },
  { key: 'audit_findings', label: 'Audit Findings', group: 'Audit', actions: ['view', 'create', 'edit', 'close', 'delete'] },
  { key: 'audit_plan', label: 'Audit Plan', group: 'Audit', actions: ['view', 'create', 'edit', 'delete'] },
  { key: 'audit_actions', label: 'My Audit Actions', group: 'Audit', actions: ['view'] },
  { key: 'activity_logs', label: 'Activity Log', group: 'Master Control', actions: ['view'] },
  { key: 'reports', label: 'Reports & Exports', group: 'Master Control', actions: ['view', 'create'] },
  { key: 'automation', label: 'Automation Rules', group: 'Master Control', actions: ['view', 'edit'] },
  { key: 'integrations', label: 'Integrations (WhatsApp / SMS, Git)', group: 'Master Control', actions: ['view', 'edit'] },
  { key: 'settings', label: 'Settings', group: 'Master Control', actions: ['view', 'edit'] },
];

export const MODULE_KEYS = MODULES.map((m) => m.key);

// Full permission list for a module key (used for SuperAdmin / seeding)
export const allActions = (key) => MODULES.find((m) => m.key === key)?.actions || [];

// Build [{Module, Actions}] from a compact spec: { borrowers: '*', tasks: ['view','edit'] }
export const buildPermissions = (spec = {}) =>
  Object.entries(spec).map(([Module, acts]) => ({
    Module,
    Actions: acts === '*' ? allActions(Module) : acts.filter((a) => allActions(Module).includes(a)),
  }));

// Legacy access levels (bridge for the v1 routes that still use authMiddleware(['Admin','Sales_Man']))
export const LEGACY_ACCESS = ['Admin', 'Sales_Man', 'None'];
export const SUPER_ADMIN = 'SuperAdmin';
