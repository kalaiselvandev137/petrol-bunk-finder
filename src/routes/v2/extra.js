// v2.6 routes — HR+, software team+, sales+, collaboration, platform
import express from 'express';
import multer from 'multer';
import permit from '../../middleware/permit.js';
import requireCheckIn from '../../middleware/requireCheckIn.js';
import * as hr from '../../controllers/v2/HrPlusController.js';
import * as work from '../../controllers/v2/WorkController.js';
import * as sales from '../../controllers/v2/SalesPlusController.js';
import * as pf from '../../controllers/v2/PlatformController.js';
import * as po from '../../controllers/v2/PeopleOpsController.js';
import * as wl from '../../controllers/v2/WorkLifeController.js';
import * as st from '../../controllers/v2/SettingsController.js';
import * as au from '../../controllers/v2/AuditController.js';
import { payrollAudit } from '../../controllers/v2/PayrollAuditController.js';
import * as ar from '../../controllers/v2/AuditReviewsController.js';
import * as ff from '../../controllers/FuelFinderController.js';
import * as site from '../../controllers/SiteProspectController.js';
import * as ac from '../../controllers/v2/AttendanceControlController.js';

const up = multer({ storage: multer.memoryStorage(), limits: { fileSize: 20 * 1024 * 1024 } });
const r = express.Router();

// ── Attendance control (v2.15) ──
r.get('/attendance-control/rules', permit('attendance_control', 'view'), ac.rules);
r.put('/attendance-control/rules', permit('attendance_control', 'approve'), ac.saveRules);
r.get('/attendance-control/month', permit('attendance_control', 'view'), ac.month);
r.get('/attendance-control/month/export', permit('attendance_control', 'export'), ac.exportMonth);
r.get('/attendance-control/day', permit('attendance_control', 'view'), ac.dayHistory);
r.put('/attendance-control/day', permit('attendance_control', 'edit'), ac.updateDay);
r.post('/attendance-control/bulk', permit('attendance_control', 'edit'), ac.bulkDays);
r.post('/attendance-control/fill', permit('attendance_control', 'edit'), ac.fillMissing);
r.get('/attendance-control/mine', permit('my_attendance', 'view'), ac.mine);
r.post('/attendance-control/lock', permit('attendance_control', 'approve'), ac.lockMonth);
r.post('/attendance-control/absences', permit('attendance_control', 'approve'), ac.runAbsences);
r.get('/attendance-control/balances', permit('attendance_control', 'view'), ac.balances);
r.post('/attendance-control/opening', permit('attendance_control', 'approve'), ac.importOpening);
r.put('/attendance-control/leave-types', permit('attendance_control', 'approve'), ac.saveLeaveTypes);
r.get('/attendance-control/today', permit('attendance_control', 'view'), ac.today);
r.get('/attendance-control/ledger', permit('attendance_control', 'view'), ac.ledger);
r.post('/attendance-control/adjust', permit('attendance_control', 'approve'), ac.adjust);
r.post('/attendance-control/accrual', permit('attendance_control', 'approve'), ac.accrualRun);
r.post('/attendance-control/year-end', permit('attendance_control', 'approve'), ac.yearEndRun);

// ── Payroll ──
r.get('/payroll/settings', permit('payroll', 'view'), hr.getPayrollSettings);
r.put('/payroll/settings', permit('payroll', 'edit'), hr.savePayrollSettings);
r.get('/payroll/structures', permit('payroll', 'view'), hr.listStructures);
r.post('/payroll/structures', permit('payroll', 'edit'), hr.saveStructure);
r.get('/payroll/runs', permit('payroll', 'view'), hr.listRuns);
r.post('/payroll/runs', permit('payroll', 'create'), hr.computePayroll);
r.get('/payroll/runs/:month', permit('payroll', 'view'), hr.getRun);
r.post('/payroll/runs/:month/finalize', permit('payroll', 'approve'), hr.finalizeRun);
r.post('/payroll/runs/:month/reopen', permit('payroll', 'approve'), hr.reopenRun);
r.get('/payroll/my', permit(), hr.myPayslips);

// ── Attendance corrections & shifts ──
r.post('/attendance/corrections', permit('my_attendance', 'create'), hr.requestCorrection);
r.get('/attendance/corrections', permit('my_attendance', 'view'), hr.listCorrections);
r.put('/attendance/corrections/:id', permit('my_attendance', 'view'), hr.decideCorrection);
r.get('/shifts', permit(), hr.listShifts);
r.get('/shifts/people', permit('attendance_settings', 'view'), hr.shiftMembers);
r.post('/shifts', permit('attendance_settings', 'edit'), hr.saveShift);
r.put('/shifts/assign', permit('attendance_settings', 'edit'), hr.assignShift);
r.put('/shifts/:id', permit('attendance_settings', 'edit'), hr.saveShift);
r.delete('/shifts/:id', permit('attendance_settings', 'edit'), hr.deleteShift);

// ── Employee documents ──
r.get('/employee-docs', permit('employee_docs', 'view'), hr.listEmpDocs);
r.post('/employee-docs', permit('employee_docs', 'view'), up.single('file'), hr.uploadEmpDoc);
r.get('/employee-docs/:id/download', permit('employee_docs', 'view'), hr.downloadEmpDoc);
r.put('/employee-docs/:id', permit('employee_docs', 'view'), hr.updateEmpDoc);
r.delete('/employee-docs/:id', permit('employee_docs', 'view'), hr.deleteEmpDoc);

// ── Onboarding / exit ──
r.get('/checklists/templates', permit('checklists', 'view'), hr.listTemplates);
r.post('/checklists/templates', permit('checklists', 'edit'), hr.saveTemplate);
r.put('/checklists/templates/:id', permit('checklists', 'edit'), hr.saveTemplate);
r.delete('/checklists/templates/:id', permit('checklists', 'edit'), hr.deleteTemplate);
r.get('/checklists', permit('checklists', 'view'), hr.listChecklists);
r.post('/checklists', permit('checklists', 'edit'), hr.startChecklist);
r.put('/checklists/:id/items/:itemId', permit('checklists', 'view'), hr.toggleChecklistItem);
r.delete('/checklists/:id', permit('checklists', 'edit'), hr.deleteChecklist);

// ── Performance ──
r.get('/performance/goals', permit('performance', 'view'), hr.listGoals);
r.post('/performance/goals', permit('performance', 'view'), hr.saveGoal);
r.put('/performance/goals/:id', permit('performance', 'view'), hr.saveGoal);
r.delete('/performance/goals/:id', permit('performance', 'view'), hr.deleteGoal);
r.get('/performance/reviews', permit('performance', 'view'), hr.listReviews);
r.post('/performance/reviews/cycle', permit('performance', 'edit'), hr.startReviewCycle);
r.put('/performance/reviews/:id', permit('performance', 'view'), hr.updateReview);

// ── Field tracking ──
r.post('/field/ping', permit('my_attendance', 'create'), hr.ping);
r.get('/field/live', permit('field_tracking', 'view'), hr.live);
r.get('/field/route', permit('field_tracking', 'view'), hr.route);
r.post('/field/visits', permit('my_attendance', 'create'), requireCheckIn, up.single('photo'), hr.logVisit);
r.get('/field/visits', permit('field_tracking', 'view'), hr.listVisits);

// ── Fuel Station Finder (active dealers + SSR pumps API) ──
r.get('/fuel-finder/status', permit('fuel_finder', 'view'), ff.status);
r.get('/fuel-finder/dealers', permit('fuel_finder', 'view'), ff.activeDealers);
r.get('/fuel-finder/nearby', permit('fuel_finder', 'view'), ff.nearby);
r.get('/fuel-finder/search', permit('fuel_finder', 'view'), ff.search);
// Food court site planner
r.get('/fuel-finder/sites', permit('fuel_finder', 'view'), site.listSites);
r.put('/fuel-finder/sites/:key', permit('fuel_finder', 'edit'), site.saveSite);
r.delete('/fuel-finder/sites/:key', permit('fuel_finder', 'edit'), site.deleteSite);

// ── Sprints, time, releases, git ──
r.get('/projects/:id/sprints', permit('projects', 'view'), work.listSprints);
r.post('/projects/:id/sprints', permit('projects', 'edit'), work.saveSprint);
r.post('/sprints/:sprintId/complete', permit('projects', 'edit'), work.completeSprint);
r.delete('/sprints/:sprintId', permit('projects', 'edit'), work.deleteSprint);
r.get('/sprints/:sprintId/burndown', permit('projects', 'view'), work.burndown);
r.put('/tasks-sprint', permit('tasks', 'edit'), work.setTaskSprint);
r.get('/time/running', permit(), work.runningTimer);
r.post('/time/start/:taskId', permit('tasks', 'view'), work.startTimer);
r.post('/time/stop', permit(), work.stopTimer);
r.post('/time/manual/:taskId', permit('tasks', 'view'), work.addManualTime);
r.get('/time/task/:taskId', permit('tasks', 'view'), work.taskLogs);
r.delete('/time/:logId', permit(), work.deleteLog);
r.get('/time/sheet', permit('timesheets', 'view'), work.timesheet);
r.get('/projects/:id/releases', permit('projects', 'view'), work.listReleases);
r.get('/projects/:id/releases/draft', permit('projects', 'view'), work.draftRelease);
r.post('/projects/:id/releases', permit('projects', 'edit'), work.saveRelease);
r.delete('/releases/:relId', permit('projects', 'edit'), work.deleteRelease);
r.post('/projects/:id/git', permit('projects', 'edit'), work.gitSecret);
r.post('/integrations/git/:projectId', work.gitWebhook); // public, token-protected

// ── Client portal ──
r.get('/clients', permit('clients', 'view'), work.listClients);
r.post('/clients', permit('clients', 'edit'), work.saveClient);
r.delete('/clients/:id', permit('clients', 'edit'), work.deleteClient);
r.put('/projects/:id/docs/:docId/share', permit('projects', 'edit'), work.shareDoc);
r.post('/client/login', work.clientLogin);
r.get('/client/portal', work.clientAuth, work.clientPortal);
r.get('/client/docs/:docId', work.clientAuth, work.clientDownload);

// ── Leads, collections, incentives, messaging ──
r.get('/leads', permit('leads', 'view'), sales.listLeads);
r.get('/leads/stats', permit('leads', 'view'), sales.leadStats);
r.post('/leads', permit('leads', 'create'), sales.saveLead);
r.put('/leads/:id', permit('leads', 'edit'), (req, res) => { req.body._id = req.params.id; sales.saveLead(req, res); });
r.post('/leads/:id/notes', permit('leads', 'view'), sales.addLeadNote);
r.post('/leads/:id/convert', permit('leads', 'edit'), sales.convertLead);
r.delete('/leads/:id', permit('leads', 'delete'), sales.deleteLead);
r.get('/collections', permit('collections', 'view'), sales.collectionList);
r.get('/collections/:borrowerId', permit('collections', 'view'), sales.borrowerHistory);
r.post('/collections/:borrowerId', permit('collections', 'create'), requireCheckIn, sales.logCollection);
r.post('/collections/:borrowerId/remind', permit('collections', 'create'), sales.sendReminder);
r.put('/collections/actions/:actionId', permit('collections', 'create'), requireCheckIn, sales.markPromise);
r.get('/incentives/rules', permit('incentives', 'view'), sales.listRules);
r.post('/incentives/rules', permit('incentives', 'edit'), sales.saveRule);
r.delete('/incentives/rules/:id', permit('incentives', 'edit'), sales.deleteRule);
r.get('/incentives/payouts', permit('incentives', 'view'), sales.payouts);
r.get('/integrations/messaging', permit('integrations', 'view'), sales.getMessagingSettings);
r.put('/integrations/messaging', permit('integrations', 'edit'), sales.saveMessagingSettings);
r.post('/integrations/messaging/test', permit('integrations', 'edit'), sales.testMessage);

// ── Calendar, meetings, calls, knowledge base ──
r.get('/calendar', permit('meetings', 'view'), pf.calendar);
r.post('/meetings', permit('meetings', 'create'), pf.saveMeeting);
r.put('/meetings/:id', permit('meetings', 'create'), (req, res) => { req.body._id = req.params.id; pf.saveMeeting(req, res); });
r.delete('/meetings/:id', permit('meetings', 'create'), pf.deleteMeeting);
r.post('/calls', permit('team_chat', 'create'), pf.startCall);
r.get('/kb', permit('knowledge_base', 'view'), pf.listArticles);
r.get('/kb/:id', permit('knowledge_base', 'view'), pf.getArticle);
r.post('/kb', permit('knowledge_base', 'create'), pf.saveArticle);
r.put('/kb/:id', permit('knowledge_base', 'edit'), (req, res) => { req.body._id = req.params.id; pf.saveArticle(req, res); });
r.delete('/kb/:id', permit('knowledge_base', 'delete'), pf.deleteArticle);

// ── Search, exports, reports, automation ──
r.get('/search', permit(), pf.search);
r.get('/exports', permit(), pf.exportList);
r.get('/exports/:entity', permit(), pf.exportData);
r.get('/reports/schedules', permit('reports', 'view'), pf.listSchedules);
r.post('/reports/schedules', permit('reports', 'create'), pf.saveSchedule);
r.delete('/reports/schedules/:id', permit('reports', 'create'), pf.deleteSchedule);
r.post('/reports/schedules/:id/run', permit('reports', 'create'), pf.runScheduleNow);
r.get('/automation', permit('automation', 'view'), pf.listRules);
r.post('/automation', permit('automation', 'edit'), pf.saveRule);
r.delete('/automation/:id', permit('automation', 'edit'), pf.deleteRule);
r.post('/automation/run', permit('automation', 'edit'), pf.runRulesNow);

// ── v2.7: Operations dashboard, recruitment, asset register ──
r.get('/operations/dashboard', permit('operations_dashboard', 'view'), po.operationsDashboard);
r.get('/recruitment/jobs', permit('recruitment', 'view'), po.listJobs);
r.post('/recruitment/jobs', permit('recruitment', 'create'), po.saveJob);
r.put('/recruitment/jobs/:id', permit('recruitment', 'edit'), (req, res) => { req.body._id = req.params.id; po.saveJob(req, res); });
r.delete('/recruitment/jobs/:id', permit('recruitment', 'delete'), po.deleteJob);
r.get('/recruitment/candidates', permit('recruitment', 'view'), po.listCandidates);
r.post('/recruitment/candidates', permit('recruitment', 'create'), po.saveCandidate);
r.put('/recruitment/candidates/:id', permit('recruitment', 'edit'), (req, res) => { req.body._id = req.params.id; po.saveCandidate(req, res); });
r.put('/recruitment/candidates/:id/move', permit('recruitment', 'edit'), po.moveCandidate);
r.delete('/recruitment/candidates/:id', permit('recruitment', 'delete'), po.deleteCandidate);
r.get('/assets', permit('assets', 'view'), po.listAssets);
r.get('/assets/mine', permit('assets', 'view'), po.myAssets);
r.post('/assets', permit('assets', 'create'), po.saveAsset);
r.put('/assets/:id', permit('assets', 'edit'), (req, res) => { req.body._id = req.params.id; po.saveAsset(req, res); });
r.put('/assets/:id/assign', permit('assets', 'edit'), po.assignAsset);
r.put('/assets/:id/return', permit('assets', 'edit'), po.returnAsset);
r.delete('/assets/:id', permit('assets', 'delete'), po.deleteAsset);

// ── v2.8: promise to pay, expense claims, recognition ──
r.get('/ptp/borrowers', permit('ptp_tracker', 'view'), wl.searchBorrowers);
r.get('/ptp', permit('ptp_tracker', 'view'), wl.listPtp);
r.post('/ptp', permit('ptp_tracker', 'create'), wl.savePtp);
r.put('/ptp/:id', permit('ptp_tracker', 'edit'), (req, res) => { req.body._id = req.params.id; wl.savePtp(req, res); });
r.put('/ptp/:id/close', permit('ptp_tracker', 'edit'), wl.closePtp);
r.post('/ptp/:id/notes', permit('ptp_tracker', 'edit'), wl.addPtpNote);
r.delete('/ptp/:id', permit('ptp_tracker', 'delete'), wl.deletePtp);
r.get('/expenses', permit('expenses', 'view'), wl.listExpenses);
r.post('/expenses', permit('expenses', 'create'), wl.saveExpense);
r.put('/expenses/:id', permit('expenses', 'create'), (req, res) => { req.body._id = req.params.id; wl.saveExpense(req, res); });
r.put('/expenses/:id/decide', permit('expenses', 'approve'), wl.decideExpense);
r.put('/expenses/:id/cancel', permit('expenses', 'create'), wl.cancelExpense);
r.get('/kudos', permit('kudos', 'view'), wl.listKudos);
r.post('/kudos', permit('kudos', 'create'), wl.giveKudo);
r.put('/kudos/:id/like', permit('kudos', 'view'), wl.likeKudo);
r.delete('/kudos/:id', permit('kudos', 'view'), wl.deleteKudo);

// ── v2.9: settings — company branding and my profile ──
const imgUp = multer({ storage: multer.memoryStorage(), limits: { fileSize: 3 * 1024 * 1024 } });
const oneImage = (field) => (req, res, next) => imgUp.single(field)(req, res, (err) => (err
  ? res.status(400).send({ message: err.code === 'LIMIT_FILE_SIZE' ? 'Image is too large (max 3 MB)' : 'Upload failed' })
  : next()));
r.get('/settings/brand', permit(), st.getBrand);
r.put('/settings/brand', permit('settings', 'edit'), oneImage('Logo'), st.saveBrand);
r.delete('/settings/brand', permit('settings', 'edit'), st.resetBrand);
r.put('/settings/profile', permit(), oneImage('Image'), st.saveProfile);

// ── v2.10: audit — dashboard, findings, plan ──
r.get('/audit/dashboard', permit('audit_dashboard', 'view'), au.auditDashboard);
r.get('/audit/findings', permit('audit_findings', 'view'), au.listFindings);
r.get('/audit/my-actions', permit('audit_actions', 'view'), au.myAuditActions);
r.post('/audit/findings', permit('audit_findings', 'create'), au.saveFinding);
r.put('/audit/findings/:id', permit('audit_findings', 'edit'), (req, res) => { req.body._id = req.params.id; au.saveFinding(req, res); });
r.put('/audit/findings/:id/respond', permit('audit_actions', 'view'), au.respondFinding);
r.put('/audit/findings/:id/verify', permit('audit_findings', 'close'), au.verifyFinding);
r.delete('/audit/findings/:id', permit('audit_findings', 'delete'), au.deleteFinding);
r.get('/audit/payroll', permit('payroll_audit', 'view'), payrollAudit);
r.get('/audit/expenses', permit('expense_audit', 'view'), ar.expenseAudit);
r.get('/audit/attendance', permit('attendance_audit', 'view'), ar.attendanceAudit);
r.get('/audit/collections', permit('collections_audit', 'view'), ar.collectionsAudit);
r.get('/audit/access', permit('access_review', 'view'), ar.accessReview);
r.get('/audit/plan', permit('audit_plan', 'view'), au.listEngagements);
r.post('/audit/plan', permit('audit_plan', 'create'), au.saveEngagement);
r.put('/audit/plan/:id', permit('audit_plan', 'edit'), (req, res) => { req.body._id = req.params.id; au.saveEngagement(req, res); });
r.delete('/audit/plan/:id', permit('audit_plan', 'delete'), au.deleteEngagement);

export default r;
