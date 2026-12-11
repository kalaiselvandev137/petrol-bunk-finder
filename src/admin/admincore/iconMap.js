// Icons available to the dynamic menu (Menu Manager shows this list).
import {
  LayoutDashboard, Users, ChartLine, Group, SquareChartGantt, SquareUserRound, SquareAsterisk, CalendarFold,
  Wallet, BarChart3, Map, MapPinned, Code, FolderKanban, ListChecks, MessagesSquare, Network, ShieldCheck,
  LayoutGrid, ListTree, History, Circle, Target, Briefcase, Building2, ClipboardList, FileText, Settings,
  Bell, Calendar, Truck, Fuel, Landmark, Headset, Rocket, Bug, GitBranch, Layers, Gauge, BookOpen, Star,
  UserCheck, PiggyBank, CreditCard, HeartHandshake, CalendarCheck, CalendarHeart, Megaphone, Fingerprint, UsersRound, ScanFace, Timer, Receipt, PhoneCall, Award, Zap, Plug, FileSpreadsheet, IndianRupee, Laptop, UserPlus, HandCoins, Contact, CalendarRange, ClipboardCheck,
  KeyRound, ShoppingCart, ScrollText, HardDrive, Smartphone, FileKey, CalendarClock,
} from "lucide-react";

export const ICONS = {
  LayoutDashboard, Users, ChartLine, Group, SquareChartGantt, SquareUserRound, SquareAsterisk, CalendarFold,
  Wallet, BarChart3, Map, MapPinned, Code, FolderKanban, ListChecks, MessagesSquare, Network, ShieldCheck,
  LayoutGrid, ListTree, History, Circle, Target, Briefcase, Building2, ClipboardList, FileText, Settings,
  Bell, Calendar, Truck, Fuel, Landmark, Headset, Rocket, Bug, GitBranch, Layers, Gauge, BookOpen, Star,
  UserCheck, PiggyBank, CreditCard, HeartHandshake, CalendarCheck, CalendarHeart, Megaphone, Fingerprint, UsersRound, ScanFace, Timer, Receipt, PhoneCall, Award, Zap, Plug, FileSpreadsheet, IndianRupee, Laptop, UserPlus, HandCoins, Contact, CalendarRange, ClipboardCheck,
  KeyRound, ShoppingCart, ScrollText, HardDrive, Smartphone, FileKey, CalendarClock,
};

export const ICON_NAMES = Object.keys(ICONS);
export const getIcon = (name) => ICONS[name] || Circle;
