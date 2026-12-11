// ─────────────────────────────────────────────────────────────
// v2.0 API — every route is guarded by a dynamic permission:
// permit('<module>', '<action>')  (see src/config/permissions.js)
// ─────────────────────────────────────────────────────────────
import express from 'express';
import multer from 'multer';
import permit from '../../middleware/permit.js';
import * as rbac from '../../controllers/v2/RbacController.js';
import * as menu from '../../controllers/v2/MenuController.js';
import * as lookup from '../../controllers/v2/LookupController.js';
import * as org from '../../controllers/v2/OrgController.js';
import * as project from '../../controllers/v2/ProjectController.js';
import * as task from '../../controllers/v2/TaskController.js';
import * as chat from '../../controllers/v2/ChatController.js';
import * as sales from '../../controllers/v2/SalesController.js';
import * as home from '../../controllers/v2/HomeController.js';
import * as hr from '../../controllers/v2/HrController.js';
import * as att from '../../controllers/v2/AttendanceV2Controller.js';
import * as notif from '../../controllers/v2/NotificationController.js';
import * as docs from '../../controllers/v2/ProjectDocController.js';
import * as prefs from '../../controllers/v2/PreferenceController.js';
import * as authv2 from '../../controllers/v2/AuthV2Controller.js';

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });
const r = express.Router();

// ── Password reset (public) & account security ──
r.post('/auth/forgot', authv2.forgot);
r.post('/auth/reset', authv2.reset);
r.post('/me/password', permit(), authv2.changePassword);
r.post('/me/logout-all', permit(), authv2.logoutAll);
r.get('/me/security', permit(), authv2.security);
r.post('/employees/:id/force-logout', permit('employees', 'edit'), authv2.forceLogout);

// ── Access (any logged-in user) ──
r.get('/rbac/me', permit(), rbac.me);
r.get('/rbac/modules', permit('roles', 'view'), rbac.modules);
r.get('/rbac/role-options', permit(), rbac.roleOptions);

// ── Roles & permissions ──
r.get('/roles', permit('roles', 'view'), rbac.listRoles);
r.post('/roles', permit('roles', 'create'), rbac.createRole);
r.put('/roles/:id', permit('roles', 'edit'), rbac.updateRole);
r.post('/roles/:id/clone', permit('roles', 'create'), rbac.cloneRole);
r.delete('/roles/:id', permit('roles', 'delete'), rbac.deleteRole);

// ── Menu manager ──
r.get('/menus', permit('menus', 'view'), menu.listMenus);
r.post('/menus', permit('menus', 'create'), menu.createMenu);
r.put('/menus/reorder', permit('menus', 'edit'), menu.reorderMenus);
r.put('/menus/:id', permit('menus', 'edit'), menu.updateMenu);
r.delete('/menus/:id', permit('menus', 'delete'), menu.deleteMenu);

// ── Dropdown masters (lookups) ──
r.get('/lookups/options', permit(), lookup.getOptions); // every form needs these
r.post('/lookups/options/quick', permit('lookups', 'create'), lookup.quickAddOption); // "+" beside a dropdown
r.get('/lookups/categories', permit('lookups', 'view'), lookup.listCategories);
r.post('/lookups/categories', permit('lookups', 'create'), lookup.createCategory);
r.put('/lookups/categories/:id', permit('lookups', 'edit'), lookup.updateCategory);
r.delete('/lookups/categories/:id', permit('lookups', 'delete'), lookup.deleteCategory);
r.post('/lookups/options', permit('lookups', 'create'), lookup.createOption);
r.put('/lookups/options/reorder', permit('lookups', 'edit'), lookup.reorderOptions);
r.put('/lookups/options/:id', permit('lookups', 'edit'), lookup.updateOption);
r.delete('/lookups/options/:id', permit('lookups', 'delete'), lookup.deleteOption);

// ── Org: departments, teams, people ──
r.get('/org/people', permit(), org.people);
r.get('/org/chart', permit('org_structure', 'view'), org.orgChart);
r.get('/org/departments', permit(), org.listDepartments);
r.post('/org/departments', permit('org_structure', 'create'), org.saveDepartment);
r.put('/org/departments/:id', permit('org_structure', 'edit'), org.saveDepartment);
r.delete('/org/departments/:id', permit('org_structure', 'delete'), org.deleteDepartment);
r.get('/org/teams', permit(), org.listTeams);
r.post('/org/teams', permit('org_structure', 'create'), org.saveTeam);
r.put('/org/teams/:id', permit('org_structure', 'edit'), org.saveTeam);
r.delete('/org/teams/:id', permit('org_structure', 'delete'), org.deleteTeam);

// ── Software: projects ──
r.get('/software/dashboard', permit('software_dashboard', 'view'), project.softwareDashboard);
r.get('/projects', permit('projects', 'view'), project.listProjects);
r.post('/projects', permit('projects', 'create'), project.createProject);
r.get('/projects/:id', permit('projects', 'view'), project.getProject);
r.put('/projects/:id', permit('projects', 'edit'), project.updateProject);
r.delete('/projects/:id', permit('projects', 'delete'), project.deleteProject);
r.get('/projects/:id/activity', permit('projects', 'view'), project.projectActivity);

// ── Project documents (stored privately, downloaded through the API) ──
const docUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024, files: 10 } });
r.get('/projects/:id/docs', permit('projects', 'view'), docs.listDocs);
r.post('/projects/:id/docs', permit('projects', 'view'), docUpload.array('files', 10), docs.uploadDocs);
r.get('/projects/:id/docs/:docId/download', permit('projects', 'view'), docs.downloadDoc);
r.put('/projects/:id/docs/:docId', permit('projects', 'view'), docs.updateDoc);
r.delete('/projects/:id/docs/:docId', permit('projects', 'view'), docs.deleteDoc);

// ── Software: tasks ──
r.get('/tasks', permit('tasks', 'view'), task.listTasks);
r.get('/tasks/mine', permit('tasks', 'view'), task.myTasks);
r.post('/tasks', permit('tasks', 'create'), task.createTask);
r.get('/tasks/:id', permit('tasks', 'view'), task.getTask);
r.put('/tasks/:id', permit('tasks', 'edit'), task.updateTask);
r.put('/tasks/:id/move', permit('tasks', 'edit'), task.moveTask);
r.delete('/tasks/:id', permit('tasks', 'delete'), task.deleteTask);
r.post('/tasks/:id/review', permit('tasks', ['edit', 'review']), task.reviewTask);
r.post('/tasks/:id/comments', permit('tasks', 'view'), task.addComment);
r.delete('/tasks/:id/comments/:commentId', permit('tasks', 'view'), task.deleteComment);
r.post('/tasks/:id/attachments', permit('tasks', 'edit'), upload.array('files', 10), task.uploadAttachments);
r.put('/tasks/:id/attachments/remove', permit('tasks', 'edit'), task.removeAttachment);

// ── Chat ──
r.get('/chat/channels', permit('team_chat', 'view'), chat.channels);
r.get('/chat/unread', permit(), chat.unreadTotal);
r.get('/chat/messages', permit('team_chat', 'view'), chat.messages);
r.post('/chat/messages', permit('team_chat', 'create'), upload.array('files', 5), chat.send);
r.post('/chat/dm', permit('team_chat', 'create'), chat.startDm);
r.put('/chat/messages/:id', permit('team_chat', 'create'), chat.editMessage);
r.delete('/chat/messages/:id', permit('team_chat', 'view'), chat.deleteMessage);
r.post('/chat/read', permit('team_chat', 'view'), chat.markRead);
r.post('/chat/messages/:id/react', permit('team_chat', 'view'), chat.react);
r.get('/chat/directory', permit('team_chat', 'view'), chat.directory);

// ── HR ──
r.get('/hr/dashboard', permit('hr_dashboard', 'view'), hr.hrDashboard);
r.get('/hr/leaves', permit('leaves', 'view'), hr.listLeaves);
r.get('/hr/leaves/balance', permit('leaves', 'view'), hr.leaveBalance);
r.get('/hr/leaves/calendar', permit('leaves', 'view'), hr.leaveCalendar);
r.post('/hr/leaves', permit('leaves', 'create'), hr.applyLeave);
r.put('/hr/leaves/:id/decide', permit('leaves', 'view'), hr.decideLeave); // HR or reporting manager (checked inside)
r.put('/hr/leaves/:id/cancel', permit('leaves', 'view'), hr.cancelLeave);
r.get('/hr/holidays', permit(), hr.listHolidays);
r.post('/hr/holidays', permit('holidays', 'create'), hr.saveHoliday);
r.put('/hr/holidays/:id', permit('holidays', 'edit'), hr.saveHoliday);
r.delete('/hr/holidays/:id', permit('holidays', 'delete'), hr.deleteHoliday);
r.get('/hr/announcements', permit(), hr.listAnnouncements);
r.post('/hr/announcements', permit('announcements', 'create'), hr.saveAnnouncement);
r.put('/hr/announcements/:id', permit('announcements', 'edit'), hr.saveAnnouncement);
r.delete('/hr/announcements/:id', permit('announcements', 'delete'), hr.deleteAnnouncement);

// ── Sales ──
r.get('/sales/overview', permit('sales_dashboard', 'view'), sales.overview);
r.get('/sales/salesmen', permit('sales_dashboard', 'view'), sales.salesmen);
r.get('/sales/targets', permit('sales_targets', 'view'), sales.listTargets);
r.post('/sales/targets', permit('sales_targets', ['create', 'edit']), sales.saveTarget);
r.post('/sales/targets/copy', permit('sales_targets', 'create'), sales.copyTargets);
r.delete('/sales/targets/:id', permit('sales_targets', 'delete'), sales.deleteTarget);

// ── Attendance: check-in / out with selfie, face match & geo-fence ──
const selfie = multer({ storage: multer.memoryStorage(), limits: { fileSize: 6 * 1024 * 1024 } }).single('selfie');
r.get('/attendance/me', permit('my_attendance', 'view'), att.myAttendance);
r.post('/attendance/check-in', permit('my_attendance', 'create'), selfie, att.checkIn);
r.post('/attendance/check-out', permit('my_attendance', 'create'), selfie, att.checkOut);
// forgot to check out → "Request check-in" → top role approves
r.post('/attendance/checkin-requests', permit('my_attendance', 'create'), att.requestCheckIn);
r.get('/attendance/checkin-requests', permit('my_attendance', 'view'), att.listCheckInRequests);
r.put('/attendance/checkin-requests/:id', permit('my_attendance', 'view'), att.decideCheckInRequest);
r.post('/attendance/face', permit('my_attendance', 'create'), selfie, att.enrollFace);
r.delete('/attendance/face/:employeeId', permit('attendance_settings', 'edit'), att.resetFace);
r.get('/attendance/team', permit('team_attendance', 'view'), att.teamAttendance);
r.get('/attendance/settings', permit('attendance_settings', 'view'), att.readSettings);
r.put('/attendance/settings/policy', permit('attendance_settings', 'edit'), att.savePolicy);
r.post('/attendance/settings/offices', permit('attendance_settings', 'edit'), att.saveOffice);
r.put('/attendance/settings/offices/:id', permit('attendance_settings', 'edit'), att.saveOffice);
r.delete('/attendance/settings/offices/:id', permit('attendance_settings', 'edit'), att.deleteOffice);

// ── Appearance preferences ──
r.get('/me/preferences', permit(), prefs.getPrefs);
r.put('/me/preferences', permit(), prefs.savePrefs);
r.put('/company/theme', permit('settings', 'edit'), prefs.saveCompanyTheme);

// ── Notification bell ──
r.get('/notifications', permit(), notif.list);
r.put('/notifications/:id/read', permit(), notif.markRead);
r.delete('/notifications/read', permit(), notif.clearAll);

// ── Home & audit ──
r.get('/home', permit('home_dashboard', 'view'), home.home);
r.get('/activity', permit('activity_logs', 'view'), home.activityLog);

export default r;
