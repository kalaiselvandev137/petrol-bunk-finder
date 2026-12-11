import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { io } from "socket.io-client";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Bell, CheckCircle, AlertTriangle, MessageSquare, Megaphone, CalendarCheck } from "lucide-react";
import apiendpoint from "../services/apiendpoint/apiendpoint";
import { gettoken, getuserdetails } from "../services/Token/token";

// v2.1 — one socket.io connection for the whole dashboard.
// Used by chat (live messages, typing, online status) and live notifications.

// socket.io treats a path in the URL ("https://host/v2") as a NAMESPACE, not a folder, so the
// connection fails with "Invalid namespace". Split the API base URL into origin + path instead:
//   https://api.fuelpay.in/v2  ->  url "https://api.fuelpay.in", path "/v2/socket.io"
function socketTarget(base) {
  try {
    const u = new URL(base);
    return { url: u.origin, path: `${u.pathname.replace(/\/+$/, '')}/socket.io` };
  } catch {
    return { url: base, path: '/socket.io' };
  }
}

const SocketContext = createContext({ socket: null, connected: false, online: new Set(), lastSeen: {} });

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [online, setOnline] = useState(new Set());
  const [lastSeen, setLastSeen] = useState({});

  useEffect(() => {
    const target = socketTarget(apiendpoint());
    const s = io(target.url, {
      path: target.path,
      auth: { token: gettoken() },
      transports: ["polling", "websocket"],
      reconnectionDelayMax: 10000,
    });
    s.on("connect", () => setConnected(true));
    s.on("disconnect", () => setConnected(false));
    s.on("connect_error", (e) => console.warn("socket:", e.message));
    s.on("presence", (p) => {
      // server sends { online: [...ids], lastSeen: { id: iso } }
      if (Array.isArray(p)) return setOnline(new Set(p));
      setOnline(new Set(p?.online || []));
      setLastSeen(p?.lastSeen || {});
    });
    setSocket(s);
    return () => { s.disconnect(); };
  }, []);

  const value = useMemo(() => ({ socket, connected, online, lastSeen }), [socket, connected, online, lastSeen]);
  return (
    <SocketContext.Provider value={value}>
      {children}
      <LiveNotifications socket={socket} />
    </SocketContext.Provider>
  );
}

export const useSocket = () => useContext(SocketContext);

// Subscribe to a socket event inside a component
export function useSocketEvent(event, handler) {
  const { socket } = useSocket();
  useEffect(() => {
    if (!socket) return;
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, [socket, event, handler]);
}

const ICONS = { success: CheckCircle, warning: AlertTriangle, comment: MessageSquare, announcement: Megaphone, leave: CalendarCheck };

function LiveNotifications({ socket }) {
  const navigate = useNavigate();
  useEffect(() => {
    if (!socket) return;
    const onNotify = (n) => {
      const Icon = ICONS[n.type] || Bell;
      toast.custom((t) => (
        <button
          onClick={() => { toast.dismiss(t.id); if (n.link) navigate(n.link); }}
          className={`${t.visible ? "opacity-100" : "opacity-0"} transition-opacity max-w-sm w-full bg-white border border-gray-200 shadow-lg rounded-xl p-3 flex gap-3 text-left`}
        >
          <span className="w-9 h-9 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-slate-900">{n.title}</span>
            {n.body && <span className="block text-sm text-slate-600 line-clamp-2">{n.body}</span>}
          </span>
        </button>
      ), { duration: 6000 });
    };
    // incoming voice / video call
    const onRing = (c) => {
      const me = String(getuserdetails()?.id || getuserdetails()?._id || "");
      if (c.from?.id === me) return;
      toast.custom((t) => (
        <div className="max-w-sm w-full bg-white border border-slate-200 shadow-2xl rounded-2xl p-4 flex items-center gap-3">
          <span className="w-11 h-11 rounded-full bg-emerald-500 text-white flex items-center justify-center animate-pulse">{c.video ? "🎥" : "📞"}</span>
          <span className="flex-1 min-w-0"><span className="block text-sm font-semibold text-slate-900">{c.from?.Name} is calling</span><span className="block text-xs text-slate-500">{c.video ? "Video" : "Voice"} call</span></span>
          <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1.5 rounded-lg text-sm text-slate-600 hover:bg-slate-100">Ignore</button>
          <button onClick={() => { toast.dismiss(t.id); window.open(c.link, "_blank"); }} className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-emerald-600 text-white">Join</button>
        </div>
      ), { duration: 30000 });
    };
    socket.on("notify", onNotify);
    socket.on("call:ring", onRing);
    return () => { socket.off("notify", onNotify); socket.off("call:ring", onRing); };
  }, [socket, navigate]);
  return null;
}
