import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Menu, Bell, ChevronDown, User, LogOut, Fingerprint, CheckCheck, Trash2, Clock, Sun, Moon, Palette, ShieldCheck, Settings } from 'lucide-react';
import { useTheme } from '../../shared/context/ThemeContext';
import SearchPalette from '../v2/platform/SearchPalette';
import { useT } from '../../shared/i18n';
import { Link, useNavigate } from 'react-router-dom';
import { getuserdetails, removetoken } from '../../shared/services/Token/token';
import { notificationApi, attendanceApi } from '../../shared/services/apiv2/api';
import { useSocket } from '../../shared/context/SocketContext';
import { useAccess } from '../../shared/context/AccessContext';
import apiendpoint from '../../shared/services/apiendpoint/apiendpoint';

const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
};
const hhmm = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

function useClickOutside(ref, onOut) {
  useEffect(() => {
    const fn = (e) => ref.current && !ref.current.contains(e.target) && onOut();
    document.addEventListener('mousedown', fn);
    return () => document.removeEventListener('mousedown', fn);
  }, [ref, onOut]);
}

// ── Notification bell (saved notifications + live push) ──
function NotificationBell() {
  const navigate = useNavigate();
  const { socket } = useSocket();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const ref = useRef(null);
  useClickOutside(ref, useCallback(() => setOpen(false), []));

  const load = useCallback(() => notificationApi.list().then((r) => { setItems(r.items || []); setUnread(r.unread || 0); }).catch(() => {}), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (!socket) return;
    const onNew = (n) => {
      if (!n._id) return; // broadcasts (announcements) are not stored per user
      setItems((list) => [{ ...n, Title: n.title, Body: n.body, Link: n.link, Type: n.type, createdAt: n.at, Read: false }, ...list].slice(0, 30));
      setUnread((u) => u + 1);
    };
    socket.on('notify', onNew);
    return () => socket.off('notify', onNew);
  }, [socket]);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.Read && n._id) {
      notificationApi.read(n._id).catch(() => {});
      setItems((l) => l.map((x) => (x._id === n._id ? { ...x, Read: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
    }
    if (n.Link) navigate(n.Link);
  };
  const readAll = async () => { await notificationApi.read('all').catch(() => {}); setItems((l) => l.map((x) => ({ ...x, Read: true }))); setUnread(0); };
  const clearRead = async () => { await notificationApi.clearRead().catch(() => {}); setItems((l) => l.filter((x) => !x.Read)); };

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="relative p-2.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors" aria-label="Notifications">
        <Bell className="w-5 h-5" />
        {unread > 0 && <span className="absolute top-1.5 right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[22rem] max-w-[calc(100vw-1.5rem)] bg-white rounded-xl shadow-xl ring-1 ring-slate-900/10 overflow-hidden z-50">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
            <p className="font-semibold text-slate-900">Notifications</p>
            <div className="flex gap-1">
              <button onClick={readAll} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" title="Mark all read"><CheckCheck className="w-4 h-4" /></button>
              <button onClick={clearRead} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" title="Clear read"><Trash2 className="w-4 h-4" /></button>
            </div>
          </div>
          <div className="max-h-[26rem] overflow-y-auto">
            {!items.length ? (
              <div className="py-12 text-center">
                <Bell className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                <p className="text-sm text-slate-500">You're all caught up</p>
              </div>
            ) : items.map((n) => (
              <button key={n._id || n.createdAt} onClick={() => openItem(n)} className={`w-full text-left flex gap-3 px-4 py-3 border-b border-slate-50 hover:bg-slate-50 ${!n.Read ? 'bg-indigo-50/60' : ''}`}>
                <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${!n.Read ? 'bg-indigo-500' : 'bg-transparent'}`} />
                <span className="flex-1 min-w-0">
                  <span className="block text-sm font-medium text-slate-900">{n.Title}</span>
                  {n.Body && <span className="block text-sm text-slate-500 line-clamp-2">{n.Body}</span>}
                  <span className="block text-xs text-slate-400 mt-0.5">{timeAgo(n.createdAt)}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Check-in status chip ──
function AttendanceChip() {
  const { can } = useAccess();
  const { socket } = useSocket();
  const [today, setToday] = useState(undefined);
  const load = useCallback(() => attendanceApi.me().then((r) => setToday(r.notEmployee ? null : r.today || false)).catch(() => setToday(null)), []);
  useEffect(() => { if (can('my_attendance', 'view')) load(); }, [can, load]);
  useEffect(() => {
    if (!socket) return;
    socket.on('hr:attendance', load);
    return () => socket.off('hr:attendance', load);
  }, [socket, load]);
  if (!can('my_attendance', 'view') || today === undefined || today === null) return null;

  const onLeave = /^leave/i.test(today?.status || '');
  const state = onLeave ? 'leave' : !today?.checkInAt ? 'out' : today.checkOutAt ? 'done' : 'in';
  const styles = {
    leave: 'bg-sky-50 text-sky-700 ring-sky-200 hover:bg-sky-100',
    out: 'bg-amber-50 text-amber-700 ring-amber-200 hover:bg-amber-100',
    in: 'bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100',
    done: 'bg-slate-50 text-slate-600 ring-slate-200 hover:bg-slate-100',
  };
  const label = state === 'leave' ? 'On leave' : state === 'out' ? 'Check in' : state === 'in' ? `In since ${hhmm(today.checkInAt)}` : `Done · ${Math.floor((today.workMinutes || 0) / 60)}h ${(today.workMinutes || 0) % 60}m`;
  return (
    <Link to="/dashboard/my-attendance" className={`hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium ring-1 transition-colors ${styles[state]}`}>
      {state === 'in' ? <span className="relative flex w-2 h-2"><span className="absolute inline-flex w-full h-full rounded-full bg-emerald-400 opacity-75 animate-ping" /><span className="relative inline-flex w-2 h-2 rounded-full bg-emerald-500" /></span> : state === 'out' ? <Fingerprint className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
      {label}
    </Link>
  );
}

export default function Topbar({ toggleSidebar, isSidebarOpen }) {
  const navigate = useNavigate();
  const { role, user } = useAccess();
  const { isDark, toggleMode } = useTheme();
  const t = useT();
  const [showProfile, setShowProfile] = useState(false);
  const profileRef = useRef(null);
  useClickOutside(profileRef, useCallback(() => setShowProfile(false), []));

  const details = getuserdetails();
  const userName = [user?.First_Name, user?.Last_Name].filter(Boolean).join(' ') || user?.User_Name || details?.Name || 'User';
  const roleName = role?.Name || details?.RoleName || details?.Role || '';
  const photo = Array.isArray(user?.Image) && user.Image[0];
  const logout = () => { removetoken(); navigate('/'); };
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <header className={`fixed top-0 right-0 left-0 z-30 h-16 bg-white/95 border-b border-slate-200/80 transition-all duration-300 ${isSidebarOpen ? 'lg:left-72' : 'lg:left-20'}`}>
      <div className="flex items-center justify-between h-full px-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          <button onClick={toggleSidebar} className="p-2.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors" aria-label="Toggle menu">
            <Menu className="w-5 h-5" />
          </button>
          <SearchPalette />
          <p className="hidden xl:block text-sm text-slate-500 truncate">{today}</p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <AttendanceChip />
          <button onClick={toggleMode} className="p-2.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors" title={isDark ? 'Light mode' : 'Dark mode'} aria-label="Toggle dark mode">
            {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          <Link to="/dashboard/account-settings" className="p-2.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition-colors" title="Settings" aria-label="Settings"><Settings className="w-5 h-5" /></Link>
          <NotificationBell />
          <div className="w-px h-8 bg-slate-200 hidden sm:block" />
          <div className="relative" ref={profileRef}>
            <button onClick={() => setShowProfile((s) => !s)} className="flex items-center gap-2.5 pl-1 pr-2 py-1 rounded-xl hover:bg-slate-100 transition-colors">
              {photo ? (
                <img src={`${apiendpoint()}/${photo}`} alt="" className="w-9 h-9 rounded-full object-cover" />
              ) : (
                <span className="w-9 h-9 rounded-full brand-gradient text-white flex items-center justify-center text-sm font-semibold">{userName.charAt(0).toUpperCase()}</span>
              )}
              <span className="hidden sm:block text-left">
                <span className="block text-sm font-semibold text-slate-900 leading-tight">{userName}</span>
                <span className="block text-xs text-slate-500 leading-tight">{roleName}</span>
              </span>
              <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${showProfile ? 'rotate-180' : ''}`} />
            </button>
            {showProfile && (
              <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl shadow-xl ring-1 ring-slate-900/10 overflow-hidden z-50 py-1.5">
                <div className="px-4 py-2.5 border-b border-slate-100 mb-1">
                  <p className="text-sm font-semibold text-slate-900 truncate">{userName}</p>
                  <p className="text-xs text-slate-500 truncate">{details?.Email}</p>
                </div>
                <Link to="/dashboard/my-profile" onClick={() => setShowProfile(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"><User className="w-4 h-4 text-slate-400" /> {t('My profile')}</Link>
                <Link to="/dashboard/my-attendance" onClick={() => setShowProfile(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"><Fingerprint className="w-4 h-4 text-slate-400" /> My attendance</Link>
                <Link to="/dashboard/account-settings" onClick={() => setShowProfile(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"><Settings className="w-4 h-4 text-slate-400" /> Settings</Link>
                <Link to="/dashboard/appearance" onClick={() => setShowProfile(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"><Palette className="w-4 h-4 text-slate-400" /> {t('Appearance')}</Link>
                <Link to="/dashboard/security" onClick={() => setShowProfile(false)} className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"><ShieldCheck className="w-4 h-4 text-slate-400" /> {t('Security & password')}</Link>
                <button onClick={logout} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50"><LogOut className="w-4 h-4" /> {t('Log out')}</button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
