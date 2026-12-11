import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, X, LogOut, Search } from 'lucide-react';
import { getuserdetails, removetoken } from '../../shared/services/Token/token';
import { useNavigate, Link, useLocation } from 'react-router-dom';
import { useAccess } from '../../shared/context/AccessContext';
import { useSocket } from '../../shared/context/SocketContext';
import { chatApi } from '../../shared/services/apiv2/api';
import { getIcon } from './iconMap';
import { useTheme } from '../../shared/context/ThemeContext';
import { translate } from '../../shared/i18n';
import { fileUrl } from '../../shared/services/apiv2/http';

// ─────────────────────────────────────────────────────────────
// v2.2 sidebar
// • items come from Menu Manager, filtered by the role's permissions
// • grouped into collapsible sections (open/closed state remembered)
// • the section containing the current page always opens
// • quick search when the menu is long
// ─────────────────────────────────────────────────────────────
const STORE_KEY = 'pm.sidebar.closedSections';
const readClosed = () => {
  try { return new Set(JSON.parse(localStorage.getItem(STORE_KEY) || '[]')); } catch { return new Set(); }
};

export default function Sidebar({ isOpen, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { menus, role, loading, user } = useAccess();
  const { socket, connected } = useSocket();
  const userDetails = getuserdetails();
  const userName = [user?.First_Name, user?.Last_Name].filter(Boolean).join(' ') || user?.User_Name || userDetails?.Name || 'User';
  const userPhoto = Array.isArray(user?.Image) ? user.Image[0] : null;
  const roleName = role?.Name || userDetails?.RoleName || userDetails?.Role || '';

  const [closed, setClosed] = useState(readClosed);
  const { prefs, resolved, brand } = useTheme();
  const brandName = brand?.Name || 'Petromoney';
  const brandTagline = brand?.Name ? brand.Tagline : 'Innovation workspace';
  const brandLogo = brand?.Logo ? `${fileUrl(brand.Logo)}?v=${encodeURIComponent(brand.updatedAt || '')}` : '/logo.png';
  const darkSide = prefs.sidebar === 'dark' && resolved === 'light';
  const [q, setQ] = useState('');
  const [chatUnread, setChatUnread] = useState(0);

  // drag-to-close for the mobile sheet
  const [dragOffset, setDragOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startY = useRef(0);

  const logout = () => { removetoken(); navigate('/'); };

  // live unread badge for Team Chat
  const canChat = (menus || []).some((m) => m.Path === '/dashboard/team-chat');
  useEffect(() => {
    if (!canChat) return;
    const refresh = () => chatApi.unread().then((r) => setChatUnread(r.unread || 0)).catch(() => {});
    refresh();
    if (!socket) return;
    const t = setTimeout(refresh, 1500);
    socket.on('chat:new', refresh);
    return () => { clearTimeout(t); socket.off('chat:new', refresh); };
  }, [socket, canChat, location.pathname]);

  const items = useMemo(() => (menus || []).map((m) => ({
    icon: getIcon(m.Icon),
    label: translate(prefs.lang, m.Label),
    path: m.Path,
    section: translate(prefs.lang, m.Section || 'General'),
    badge: m.Path === '/dashboard/team-chat' ? chatUnread || null : m.Badge,
  })), [menus, chatUnread, prefs.lang]);

  // longest matching path wins (so /hr/leaves doesn't also light up /hr)
  const activePath = useMemo(() => items
    .map((m) => m.path)
    .filter((p) => location.pathname === p || location.pathname.startsWith(p + '/'))
    .sort((a, b) => b.length - a.length)[0], [items, location.pathname]);

  // group consecutive items by section (order comes from Menu Manager)
  const sections = useMemo(() => {
    const out = [];
    const filtered = q ? items.filter((i) => `${i.label} ${i.section}`.toLowerCase().includes(q.toLowerCase())) : items;
    filtered.forEach((i) => {
      const last = out[out.length - 1];
      if (last && last.name === i.section) last.items.push(i);
      else out.push({ name: i.section, items: [i] });
    });
    return out;
  }, [items, q]);

  const toggle = (name) => {
    setClosed((prev) => {
      const next = new Set(prev);
      next.has(name) ? next.delete(name) : next.add(name);
      localStorage.setItem(STORE_KEY, JSON.stringify([...next]));
      return next;
    });
  };
  const isSectionOpen = (s) => !!q || !closed.has(s.name) || s.items.some((i) => i.path === activePath);
  const sectionBadge = (s) => s.items.reduce((n, i) => n + (typeof i.badge === 'number' ? i.badge : 0), 0);

  const closeOnMobile = () => { if (window.innerWidth < 1024) onClose(); };

  // ── shared item renderer ──
  const NavItem = ({ item, dark, compact }) => {
    const active = item.path === activePath;
    const base = dark
      ? `${active ? 'bg-slate-800 text-white' : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'}`
      : `${active ? 'bg-indigo-50 text-indigo-800 font-semibold' : 'text-slate-600 hover:bg-slate-100/70 hover:text-slate-900'}`;
    return (
      <Link
        to={item.path}
        onClick={closeOnMobile}
        title={compact ? item.label : undefined}
        className={`group relative flex items-center gap-3 rounded-lg transition-colors ${compact ? 'justify-center px-0 py-2.5' : 'px-3 py-[7px]'} ${base}`}
      >
        {active && !compact && <span className={`absolute -left-3 top-2 bottom-2 w-1 rounded-r-full ${dark ? 'bg-blue-400' : 'bg-indigo-600'}`} />}
        <item.icon className={`w-[18px] h-[18px] shrink-0 ${active ? (dark ? 'text-blue-400' : 'text-indigo-600') : dark ? 'text-slate-400' : 'text-slate-400 group-hover:text-slate-600'}`} />
        {!compact && <span className="text-[13.5px] truncate flex-1">{item.label}</span>}
        {item.badge ? (
          compact
            ? <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-red-500" />
            : <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-semibold flex items-center justify-center">{item.badge}</span>
        ) : null}
      </Link>
    );
  };

  const SectionList = ({ dark, compact }) => (
    <>
      {loading && <p className={`px-3 py-2 text-xs ${dark ? 'text-slate-500' : 'text-slate-400'}`}>Loading menu…</p>}
      {sections.map((s, idx) => {
        const open = isSectionOpen(s);
        const badge = sectionBadge(s);
        if (compact) {
          return (
            <div key={s.name} className="space-y-1">
              {idx > 0 && <div className={`mx-3 my-2 border-t ${dark ? 'border-slate-800' : 'border-slate-100'}`} />}
              {s.items.map((i) => <NavItem key={i.path} item={i} dark={dark} compact />)}
            </div>
          );
        }
        return (
          <div key={s.name} className="mb-1">
            <button
              type="button"
              onClick={() => toggle(s.name)}
              className={`w-full flex items-center gap-2 px-3 pt-4 pb-1 text-xs font-semibold ${dark ? 'text-slate-500 hover:text-slate-300' : 'text-slate-500 hover:text-slate-800'}`}
            >
              <span className="flex-1 text-left">{s.name}</span>
              {!open && badge > 0 && <span className="w-1.5 h-1.5 rounded-full bg-red-500" />}
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${open ? '' : '-rotate-90'}`} />
            </button>
            {open && <div className="space-y-0.5">{s.items.map((i) => <NavItem key={i.path} item={i} dark={dark} />)}</div>}
          </div>
        );
      })}
      {!loading && !sections.length && (
        <p className={`px-3 py-4 text-xs ${dark ? 'text-slate-500' : 'text-slate-400'}`}>{q ? 'No menu matches.' : 'No menu items for your role.'}</p>
      )}
    </>
  );

  // plain function (not a component) so the input keeps focus while typing
  const renderSearch = (dark) => items.length > 8 ? (
    <div className="relative mb-2">
      <Search className={`w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 ${dark ? 'text-slate-500' : 'text-slate-400'}`} />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={translate(prefs.lang, 'Search menu')}
        className={`w-full pl-9 pr-3 py-2 rounded-xl text-sm outline-none ${dark ? 'bg-slate-800 text-slate-200 placeholder:text-slate-500' : 'bg-slate-50 border border-slate-200 text-slate-800 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20'}`}
      />
    </div>
  ) : null;

  // mobile drag handlers
  const onTouchStart = (e) => { setDragging(true); startY.current = e.touches[0].clientY - dragOffset; };
  const onTouchMove = (e) => { if (!dragging) return; const y = e.touches[0].clientY - startY.current; if (y > 0) setDragOffset(y); };
  const onTouchEnd = () => { setDragging(false); if (dragOffset > 150) onClose(); setDragOffset(0); };

  return (
    <>
      {/* Desktop */}
      <aside className={`hidden lg:flex flex-col fixed top-0 left-0 z-50 h-screen transition-all duration-300 ${isOpen ? 'w-72' : 'w-20'} border-r ${darkSide ? 'bg-slate-900 border-slate-800 text-white' : 'bg-white border-slate-200/80'}`}>
        <div className={`flex items-center h-16 px-4 border-b shrink-0 ${darkSide ? 'border-slate-800' : 'border-slate-100'}`}>
          <div className={`flex items-center gap-3 ${!isOpen && 'justify-center w-full'}`}>
            <div className="w-9 h-9 bg-white rounded-lg ring-1 ring-slate-200 flex items-center justify-center shrink-0 p-1">
              <img src={brandLogo} alt="" className="max-w-full max-h-full object-contain" />
            </div>
            {isOpen && (
              <div>
                <span className={`block text-sm font-semibold leading-tight ${darkSide ? 'text-white' : 'text-slate-900'}`}>{brandName}</span>
                {brandTagline && <p className="text-xs text-slate-500 leading-tight">{brandTagline}</p>}
              </div>
            )}
          </div>
        </div>

        {isOpen && (
          <div className={`px-3 pt-3 pb-1 shrink-0 ${
            darkSide ? 'bg-slate-900' : 'bg-white'
          }`}>
            {renderSearch(darkSide)}
          </div>
        )}

        <nav className="flex-1 min-h-0 overflow-y-auto px-3 pb-3">
          <SectionList dark={darkSide} compact={!isOpen} />
        </nav>

        <div className={`border-t p-3 shrink-0 ${darkSide ? 'border-slate-800' : 'border-slate-100'}`}>
          <div className={`flex items-center gap-3 ${!isOpen && 'justify-center'}`}>
            <div className="relative shrink-0">
              {userPhoto
                ? <img src={fileUrl(userPhoto)} alt="" className="w-9 h-9 rounded-full object-cover" />
                : <div className="w-9 h-9 brand-gradient text-white rounded-full flex items-center justify-center text-sm font-semibold">{userName.charAt(0).toUpperCase()}</div>}
              <span className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 ${darkSide ? 'border-slate-900' : 'border-white'} ${connected ? 'bg-emerald-500' : 'bg-slate-300'}`} title={connected ? 'Online' : 'Offline'} />
            </div>
            {isOpen && (
              <>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-semibold truncate ${darkSide ? 'text-white' : 'text-slate-900'}`}>{userName}</p>
                  <p className={`text-xs truncate ${darkSide ? 'text-slate-400' : 'text-slate-500'}`}>{roleName}</p>
                </div>
                <button onClick={logout} className="p-2 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600" title="Log out"><LogOut className="w-4 h-4" /></button>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile bottom sheet */}
      {isOpen && (
        <>
          <div className="lg:hidden fixed inset-0 bg-black/60 z-40" onClick={onClose} />
          <div
            className="lg:hidden fixed inset-x-0 bottom-0 z-50 bg-white rounded-t-2xl shadow-2xl max-h-[85vh] flex flex-col"
            style={{ transform: `translateY(${dragOffset}px)`, transition: dragging ? 'none' : 'transform 0.3s ease-out' }}
            onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}
          >
            <div className="flex justify-center pt-3 pb-2"><div className="w-12 h-1.5 bg-slate-300 rounded-full" /></div>
            <div className="flex items-center justify-between px-5 pb-3 border-b border-slate-200">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-white border border-slate-200 rounded-lg flex items-center justify-center"><img src={brandLogo} alt="" className="max-h-8 object-contain" /></div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">Menu</h2>
                  <p className="text-xs text-slate-500">{brandName}</p>
                </div>
              </div>
              <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full"><X className="w-5 h-5 text-slate-600" /></button>
            </div>
            <nav className="flex-1 overflow-y-auto px-4 py-3">
              {renderSearch(false)}
              <SectionList />
            </nav>
            <div className="border-t border-slate-200 p-4 bg-slate-50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 brand-gradient rounded-full flex items-center justify-center text-sm font-bold text-white">{userName.charAt(0).toUpperCase()}</div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{userName}</p>
                  <p className="text-xs text-slate-500">{roleName}</p>
                </div>
              </div>
              <button onClick={logout} className="p-2 hover:bg-slate-200 rounded-lg"><LogOut className="w-5 h-5 text-slate-600" /></button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
