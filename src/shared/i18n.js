// v2.6 — English / தமிழ். Menu labels, sections and common words are translated;
// add more lines to TA to translate more of the app.
import { useTheme } from "./context/ThemeContext";

const TA = {
  // sections
  Overview: "மேலோட்டம்", "My Work": "என் பணி", "My Team": "என் குழு", Sales: "விற்பனை", Operations: "செயல்பாடுகள்", Software: "மென்பொருள்",
  HR: "மனிதவளம்", People: "பணியாளர்கள்", Company: "நிறுவனம்", "Master Control": "முதன்மை கட்டுப்பாடு",
  // menu
  Dashboard: "டாஷ்போர்டு", Messages: "செய்திகள்", Calendar: "நாட்காட்டி", "Knowledge Base": "அறிவுத் தளம்", "My Tasks": "என் பணிகள்",
  Timesheet: "நேரத்தாள்", "My Attendance": "என் வருகை", Leave: "விடுப்பு", "My Payslips": "என் சம்பளச் சீட்டு", "Goals & Reviews": "இலக்குகள் & மதிப்பீடு",
  Documents: "ஆவணங்கள்", "Onboarding / Exit": "சேர்க்கை / விலகல்", "My Portfolio": "என் போர்ட்ஃபோலியோ", "Team Attendance": "குழு வருகை",
  "Field Tracking": "கள கண்காணிப்பு", "Sales Dashboard": "விற்பனை டாஷ்போர்டு", Leads: "வாய்ப்புகள்", Collections: "வசூல்", Incentives: "ஊக்கத்தொகை",
  Borrowers: "கடன்தாரர்கள்", "DPD Collection": "DPD வசூல்", "Field Updates": "கள புதுப்பிப்புகள்", Dealers: "டீலர்கள்",
  "Software Dashboard": "மென்பொருள் டாஷ்போர்டு", Projects: "திட்டங்கள்", Clients: "வாடிக்கையாளர்கள்", "HR Dashboard": "மனிதவள டாஷ்போர்டு", "Operations Dashboard": "செயல்பாட்டு டாஷ்போர்டு", "Bug Tracker": "பிழை கண்காணிப்பு", Recruitment: "ஆட்சேர்ப்பு", Assets: "நிறுவன சொத்துகள்", "Promise to Pay": "செலுத்தும் வாக்குறுதி", "Team Workload": "குழு பணிச்சுமை", "Expense Claims": "செலவு கோரிக்கைகள்", Directory: "ஊழியர் பட்டியல்", Recognition: "பாராட்டுகள்", "Audit Dashboard": "தணிக்கை டாஷ்போர்டு", Findings: "தணிக்கை கண்டுபிடிப்புகள்", "Audit Plan": "தணிக்கை திட்டம்", "Payroll Audit": "சம்பள தணிக்கை", "Expense Audit": "செலவு தணிக்கை", "Attendance Audit": "வருகை தணிக்கை", "Collections Audit": "வசூல் தணிக்கை", "Access Review": "அணுகல் மதிப்பாய்வு", "Audit Actions": "தணிக்கை பணிகள்",
  "Attendance Register": "வருகைப் பதிவேடு", Payroll: "சம்பளப் பட்டியல்", Holidays: "விடுமுறைகள்", Announcements: "அறிவிப்புகள்",
  Employees: "பணியாளர்கள்", "Departments & Teams": "துறைகள் & குழுக்கள்", "Roles & Permissions": "பங்குகள் & அனுமதிகள்", "Menu Manager": "மெனு மேலாளர்",
  "Dropdown Masters": "தேர்வுப் பட்டியல்கள்", "Attendance Settings": "வருகை அமைப்புகள்", "Reports & Exports": "அறிக்கைகள்", Automation: "தானியக்கம்",
  Integrations: "இணைப்புகள்", "Activity Log": "செயல்பாட்டுப் பதிவு",
  // common
  "Search menu": "மெனுவில் தேடு", "Check in": "வருகை பதிவு", "Check out": "வெளியேறு", "My profile": "என் சுயவிவரம்", Appearance: "தோற்றம்",
  "Security & password": "பாதுகாப்பு & கடவுச்சொல்", "Log out": "வெளியேறு", Notifications: "அறிவிப்புகள்", Save: "சேமி", Cancel: "ரத்து", Search: "தேடு",
  "Version Control": "பதிப்பு கட்டுப்பாடு", "App Update": "செயலி புதுப்பிப்பு",
};

export const translate = (lang, s) => (lang === "ta" ? TA[s] || s : s);
export const useT = () => {
  const { prefs } = useTheme();
  return (s) => translate(prefs.lang || "en", s);
};
