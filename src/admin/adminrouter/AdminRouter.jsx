import React from 'react'
import { Route, Routes } from 'react-router-dom'
import Adminmain from '../admincore/Main'
import AdminBookingPage from '../components/Bookings/AdminBookingPage'
import SettingsPage from '../components/SettingsPage'
import EmployeePage from '../components/EmployeePage'
import BorrowersPage from '../components/BorrowersPage'
import SalesmanDashboardPage from '../components/Salesman/SalesmanDashboardPage'
import DailyupdatesPage from '../components/DailyupdatesPage'
import Fieldupdates from '../components/Fieldupdates'
import DealerPage from '../components/DealerPage'
import AttendancePage from '../components/AttendancePage'
import DPDCollectionPage from '../components/DPDCollectionPage'
import EmployeeDetailPage from '../components/EmployeeDetailPage'
import MyprofilePage from '../components/MyprofilePage'
import RouteMapPage from '../components/RouteMapPage'
import TrackingAdmin from '../shared/components/Emptracking/TrackingAdmin'
import RequirePermission, { HomeRedirect } from '../../shared/components/AuthGuard/RequirePermission'

// ── v2.0 screens ──
import HomeDashboardPage from '../v2/home/HomeDashboardPage'
import RolesPage from '../v2/master/RolesPage'
import MenuManagerPage from '../v2/master/MenuManagerPage'
import LookupsPage from '../v2/master/LookupsPage'
import ActivityLogPage from '../v2/master/ActivityLogPage'
import OrgPage from '../v2/org/OrgPage'
import SalesDashboardPage from '../v2/sales/SalesDashboardPage'
import SoftwareDashboardPage from '../v2/software/SoftwareDashboardPage'
import ProjectsPage from '../v2/software/ProjectsPage'
import ProjectDetailPage from '../v2/software/ProjectDetailPage'
import MyTasksPage from '../v2/software/MyTasksPage'
import TeamChatPage from '../v2/chat/TeamChatPage'
import HrDashboardPage from '../v2/hr/HrDashboardPage'
import LeavePage from '../v2/hr/LeavePage'
import HolidaysPage from '../v2/hr/HolidaysPage'
import AnnouncementsPage from '../v2/hr/AnnouncementsPage'
import MyAttendancePage from '../v2/attendance/MyAttendancePage'
import TeamAttendancePage from '../v2/attendance/TeamAttendancePage'
import AttendanceSettingsPage from '../v2/attendance/AttendanceSettingsPage'
import AppearancePage from '../v2/settings/AppearancePage'
import SecurityPage from '../v2/settings/SecurityPage'
import Editingpage from '../v2/settings/Editingpage'
import PayrollPage from '../v2/hrplus/PayrollPage'
import MyPayslipsPage from '../v2/hrplus/MyPayslipsPage'
import EmployeeDocsPage from '../v2/hrplus/EmployeeDocsPage'
import ChecklistsPage from '../v2/hrplus/ChecklistsPage'
import PerformancePage from '../v2/hrplus/PerformancePage'
import FieldTrackingPage from '../v2/hrplus/FieldTrackingPage'
import FuelStationFinderPage from '../v2/operations/FuelStationFinderPage'
import TimesheetPage from '../v2/work/TimesheetPage'
import ClientsPage from '../v2/work/ClientsPage'
import LeadsPage from '../v2/salesplus/LeadsPage'
import CollectionsPage from '../v2/salesplus/CollectionsPage'
import IncentivesPage from '../v2/salesplus/IncentivesPage'
import CalendarPage from '../v2/collab/CalendarPage'
import KnowledgePage from '../v2/collab/KnowledgePage'
import ReportsPage from '../v2/platform/ReportsPage'
import AutomationPage from '../v2/platform/AutomationPage'
import IntegrationsPage from '../v2/platform/IntegrationsPage'
import OperationsDashboardPage from '../v2/operations/OperationsDashboardPage'
import BugTrackerPage from '../v2/software/BugTrackerPage'
import RecruitmentPage from '../v2/hrplus/RecruitmentPage'
import AssetsPage from '../v2/hrplus/AssetsPage'
import PtpTrackerPage from '../v2/operations/PtpTrackerPage'
import TeamWorkloadPage from '../v2/software/TeamWorkloadPage'
import ExpensesPage from '../v2/hrplus/ExpensesPage'
import DirectoryPage from '../v2/org/DirectoryPage'
import RecognitionPage from '../v2/collab/RecognitionPage'
import AuditDashboardPage from '../v2/audit/AuditDashboardPage'
import FindingsPage from '../v2/audit/FindingsPage'
import AuditPlanPage from '../v2/audit/AuditPlanPage'
import PayrollAuditPage from '../v2/audit/PayrollAuditPage'
import AuditReviewPage from '../v2/audit/AuditReviewPage'
import AppUpdateManager from '../v2/master/AppUpdateManager'
import VaultPage from '../v2/vault/VaultPage'
import VaultLogPage from '../v2/vault/VaultLogPage'
import ProjectKeysPage from '../v2/vault/ProjectKeysPage'
import AttendanceControlPage from '../v2/hr/AttendanceControlPage'
import PurchasesPage from '../v2/vault/PurchasesPage'
import CodeBackupsPage from '../v2/code/CodeBackups'
import CodeRepoPage from '../v2/code/CodeRepoPage'

// path → [permission module, page]. Access is decided by the role's permissions,
// not by hardcoded role names any more.
const ROUTES = [
  ['adminhome', 'home_dashboard', <HomeDashboardPage />],
  ['bookings', 'bookings', <AdminBookingPage />],
  ['employee', 'employees', <EmployeePage />],
  ['borrowers', 'borrowers', <BorrowersPage />],
  ['settings', 'settings', <SettingsPage />],
  ['sales-man-dashboard', 'salesman_portfolio', <SalesmanDashboardPage />],
  ['daily-updates', 'daily_updates', <DailyupdatesPage />],
  ['field-updates', 'field_updates', <Fieldupdates />],
  ['dealers', 'dealers', <DealerPage />],
  ['attendance', 'attendance', <AttendancePage />],
  ['my-profile', null, <MyprofilePage />],
  ['route-map', 'route_map', <RouteMapPage />],
  ['emp-tracking', 'emp_tracking', <TrackingAdmin />],
  ['dpd-collection', 'dpd_collection', <DPDCollectionPage />],
  ['dpd-collection/employee/:employeeId', 'dpd_collection', <EmployeeDetailPage />],

  // v2
  ['sales-dashboard', 'sales_dashboard', <SalesDashboardPage />],
  ['operations', 'operations_dashboard', <OperationsDashboardPage />],
  ['ptp', 'ptp_tracker', <PtpTrackerPage />],
  ['workload', 'team_workload', <TeamWorkloadPage />],
  ['hr/expenses', 'expenses', <ExpensesPage />],
  ['directory', 'directory', <DirectoryPage />],
  ['recognition', 'kudos', <RecognitionPage />],
  ['bugs', 'bug_tracker', <BugTrackerPage />],
  ['hr/recruitment', 'recruitment', <RecruitmentPage />],
  ['people/assets', 'assets', <AssetsPage />],
  ['software', 'software_dashboard', <SoftwareDashboardPage />],
  ['projects', 'projects', <ProjectsPage />],
  ['projects/:id', 'projects', <ProjectDetailPage />],
  ['my-tasks', 'tasks', <MyTasksPage />],
  ['team-chat', 'team_chat', <TeamChatPage />],
  ['org', 'org_structure', <OrgPage />],
  ['hr', 'hr_dashboard', <HrDashboardPage />],
  ['hr/leaves', 'leaves', <LeavePage />],
  ['hr/holidays', 'holidays', <HolidaysPage />],
  ['hr/announcements', 'announcements', <AnnouncementsPage />],
  ['appearance', null, <AppearancePage />],
  ['account-settings', null, <Editingpage />],
  ['audit', 'audit_dashboard', <AuditDashboardPage />],
  ['audit/findings', 'audit_findings', <FindingsPage />],
  ['audit/my-actions', 'audit_actions', <FindingsPage mine />],
  ['audit/plan', 'audit_plan', <AuditPlanPage />],
  ['audit/payroll', 'payroll_audit', <PayrollAuditPage />],
  ['audit/expenses', 'expense_audit', <AuditReviewPage kind="expenses" />],
  ['audit/attendance', 'attendance_audit', <AuditReviewPage kind="attendance" />],
  ['audit/collections', 'collections_audit', <AuditReviewPage kind="collections" />],
  ['audit/access', 'access_review', <AuditReviewPage kind="access" />],
  ['security', null, <SecurityPage />],
  ['hr/payroll', 'payroll', <PayrollPage />],
  ['my-payslips', null, <MyPayslipsPage />],
  ['hr/documents', 'employee_docs', <EmployeeDocsPage />],
  ['hr/checklists', 'checklists', <ChecklistsPage />],
  ['performance', 'performance', <PerformancePage />],
  ['field-tracking', 'field_tracking', <FieldTrackingPage />],
  ['fuel-finder', 'fuel_finder', <FuelStationFinderPage />],
  ['timesheet', 'timesheets', <TimesheetPage />],
  ['clients', 'clients', <ClientsPage />],
  ['leads', 'leads', <LeadsPage />],
  ['collections', 'collections', <CollectionsPage />],
  ['incentives', 'incentives', <IncentivesPage />],
  ['calendar', 'meetings', <CalendarPage />],
  ['knowledge', 'knowledge_base', <KnowledgePage />],
  ['master/reports', 'reports', <ReportsPage />],
  ['master/automation', 'automation', <AutomationPage />],
  ['master/integrations', 'integrations', <IntegrationsPage />],
  ['my-attendance', 'my_attendance', <MyAttendancePage />],
  ['team-attendance', 'team_attendance', <TeamAttendancePage />],
  ['master/attendance-settings', 'attendance_settings', <AttendanceSettingsPage />],
  ['master/roles', 'roles', <RolesPage />],
  ['master/menus', 'menus', <MenuManagerPage />],
  ['master/lookups', 'lookups', <LookupsPage />],
  ['master/activity', 'activity_logs', <ActivityLogPage />],
  ['master/app-update', 'app_update', <AppUpdateManager />],
  // v2.14 — vault, purchases, code backups
  ['vault', 'vault', <VaultPage />],
  ['vault/logs', 'vault_logs', <VaultLogPage />],
  ['vault/projects', 'project_secrets', <ProjectKeysPage />],
  ['hr/attendance-control', 'attendance_control', <AttendanceControlPage />],
  ['purchases', 'purchases', <PurchasesPage />],
  ['code-backups', 'code_backups', <CodeBackupsPage />],
  ['code-backups/:id', 'code_backups', <CodeRepoPage />],
]

export default function AdminRouter() {
  return (
    <Routes>
      <Route element={<Adminmain />}>
        {ROUTES.map(([path, module, element]) => (
          <Route key={path} path={path} element={<RequirePermission module={module}>{element}</RequirePermission>} />
        ))}
        <Route index element={<HomeRedirect />} />
        <Route path="*" element={<HomeRedirect />} />
      </Route>
    </Routes>
  )
}
