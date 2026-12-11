import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Hash, Users, FolderKanban, Search, MessageSquarePlus, MessagesSquare } from "lucide-react";
import toast from "react-hot-toast";
import { chatApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { useSocket } from "../../../shared/context/SocketContext";
import { Avatar, fullName } from "../common/ui";
import ChatPanel, { lastSeenText } from "./ChatPanel";

// v2.3 Messages — one-to-one chats first, plus company / team / project groups
const TYPE_ICON = { general: Hash, team: Users, project: FolderKanban };
const when = (d) => {
  if (!d) return "";
  const x = new Date(d);
  return x.toDateString() === new Date().toDateString() ? x.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : x.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
};

export default function TeamChatPage() {
  const { user } = useAccess();
  const me = String(user?._id || user?.id);
  const { socket, online, lastSeen } = useSocket();
  const [channels, setChannels] = useState([]);
  const [people, setPeople] = useState([]);
  const [tab, setTab] = useState("chats");
  const [filter, setFilter] = useState("all"); // all | direct | groups | unread
  const [q, setQ] = useState("");
  const [active, setActive] = useState(null);
  const activeRef = useRef(null);
  useEffect(() => { activeRef.current = active?.key; }, [active?.key]);

  const load = useCallback(async () => {
    try {
      const [c, p] = await Promise.all([chatApi.channels(), chatApi.directory()]);
      setChannels(c.channels || []);
      setPeople(p.people || []);
    } catch (e) { toast.error(errMsg(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);

  // live unread / last message
  useEffect(() => {
    if (!socket) return;
    socket.emit("chat:sync");
    const onNew = (msg) => setChannels((list) => {
      if (!list.some((c) => c.key === msg.Channel)) { load(); return list; }
      return list.map((c) => (c.key !== msg.Channel ? c : {
        ...c,
        last: { Body: msg.Body || "📎 attachment", Sender: msg.Sender?.Name, at: msg.createdAt },
        unread: c.key === activeRef.current || msg.Sender?.id === me ? 0 : (c.unread || 0) + 1,
      }));
    });
    socket.on("chat:new", onNew);
    return () => socket.off("chat:new", onNew);
  }, [socket, load, me]);

  const peopleById = useMemo(() => Object.fromEntries(people.map((p) => [String(p._id), p])), [people]);

  const chats = useMemo(() => channels
    .filter((c) => filter === "all" || (filter === "direct" ? c.type === "dm" : filter === "groups" ? c.type !== "dm" : c.unread > 0))
    .filter((c) => c.name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => new Date(b.last?.at || 0) - new Date(a.last?.at || 0)), [channels, filter, q]);

  const directory = useMemo(() => people
    .filter((p) => `${fullName(p)} ${p.Designation || ""} ${p.Department?.Name || ""}`.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => Number(online.has(String(b._id))) - Number(online.has(String(a._id))) || fullName(a).localeCompare(fullName(b))), [people, q, online]);

  const openChannel = (c) => {
    const peer = c.type === "dm" ? peopleById[String(c.peerId)] : null;
    setActive({ ...c, peer });
    setChannels((list) => list.map((x) => (x.key === c.key ? { ...x, unread: 0 } : x)));
  };
  const openPerson = (p) => {
    const existing = channels.find((c) => c.key === p.channel);
    if (!existing) setChannels((list) => [{ key: p.channel, type: "dm", name: fullName(p), peerId: String(p._id), image: p.Image?.[0], unread: 0 }, ...list]);
    setActive({ key: p.channel, type: "dm", name: fullName(p), peerId: String(p._id), peer: p });
    setTab("chats");
  };

  const totalUnread = channels.reduce((s, c) => s + (c.unread || 0), 0);
  const onlineCount = people.filter((p) => online.has(String(p._id))).length;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 h-[calc(100vh-7.5rem)]">
      {/* list */}
      <div className={`bg-white border border-slate-200/80 rounded-2xl shadow-sm flex flex-col overflow-hidden ${active ? "hidden lg:flex" : "flex"}`}>
        <div className="px-4 pt-4 pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold tracking-tight text-slate-900">Messages</h1>
            <button onClick={() => setTab("people")} className="p-2 rounded-xl hover:bg-indigo-50 text-indigo-600" title="New chat"><MessageSquarePlus className="w-5 h-5" /></button>
          </div>
          <div className="relative mt-3">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === "chats" ? "Search chats" : "Search people"} className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm outline-none focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10" />
          </div>
          <div className="flex gap-1 mt-3 p-1 rounded-xl bg-slate-100">
            {[["chats", `Chats${totalUnread ? ` (${totalUnread})` : ""}`], ["people", `People · ${onlineCount} online`]].map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={`flex-1 py-1.5 rounded-lg text-sm font-medium ${tab === k ? "bg-white shadow-sm text-slate-900" : "text-slate-500"}`}>{l}</button>
            ))}
          </div>
          {tab === "chats" && (
            <div className="flex gap-1.5 mt-2.5">
              {[["all", "All"], ["unread", "Unread"], ["direct", "Direct"], ["groups", "Groups"]].map(([k, l]) => (
                <button key={k} onClick={() => setFilter(k)} className={`px-2.5 py-1 rounded-full text-xs font-medium ${filter === k ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{l}</button>
              ))}
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto">
          {tab === "chats" ? (
            chats.length ? chats.map((c) => {
              const I = TYPE_ICON[c.type];
              const on = active?.key === c.key;
              const p = c.type === "dm" ? peopleById[String(c.peerId)] : null;
              const isOnline = c.type === "dm" && online.has(String(c.peerId));
              return (
                <button key={c.key} onClick={() => openChannel(c)} className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors ${on ? "bg-indigo-50/70" : "hover:bg-slate-50"}`}>
                  {c.type === "dm" ? (
                    <span className="relative shrink-0">
                      <Avatar person={p || { First_Name: c.name, Image: c.image ? [c.image] : undefined }} size={44} />
                      {isOnline && <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />}
                    </span>
                  ) : (
                    <span className="w-11 h-11 rounded-xl flex items-center justify-center text-white shrink-0" style={{ background: c.color || "#4f46e5" }}><I className="w-5 h-5" /></span>
                  )}
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-2">
                      <span className={`flex-1 truncate text-sm ${c.unread ? "font-bold text-slate-900" : "font-semibold text-slate-800"}`}>{c.name}</span>
                      <span className={`text-[11px] shrink-0 ${c.unread ? "text-indigo-600 font-semibold" : "text-slate-400"}`}>{when(c.last?.at)}</span>
                    </span>
                    <span className="flex items-center gap-2 mt-0.5">
                      <span className={`flex-1 truncate text-xs ${c.unread ? "text-slate-700" : "text-slate-500"}`}>
                        {c.last ? `${c.type !== "dm" ? `${c.last.Sender}: ` : ""}${c.last.Body || "📎 attachment"}` : c.type === "dm" ? lastSeenText(isOnline, lastSeen?.[c.peerId]) : "No messages yet"}
                      </span>
                      {c.unread > 0 && <span className="min-w-5 h-5 px-1.5 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center">{c.unread}</span>}
                    </span>
                  </span>
                </button>
              );
            }) : <p className="px-4 py-10 text-center text-sm text-slate-400">No chats here. Start one from People.</p>
          ) : (
            directory.map((p) => {
              const isOnline = online.has(String(p._id));
              return (
                <button key={p._id} onClick={() => openPerson(p)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                  <span className="relative shrink-0">
                    <Avatar person={p} size={44} />
                    <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white ${isOnline ? "bg-emerald-500" : "bg-slate-300"}`} />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-slate-900 truncate">{fullName(p)}</span>
                    <span className="block text-xs text-slate-500 truncate">{p.Designation || p.Role}{p.Department?.Name ? ` · ${p.Department.Name}` : ""}</span>
                  </span>
                  <span className={`text-[11px] shrink-0 ${isOnline ? "text-emerald-600 font-medium" : "text-slate-400"}`}>{isOnline ? "Online" : lastSeenText(false, lastSeen?.[String(p._id)] || p.lastSeen).replace("Last seen ", "")}</span>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* conversation */}
      <div className={`${active ? "block" : "hidden lg:block"} min-h-0`}>
        {active ? (
          <ChatPanel
            key={active.key}
            channel={active.key}
            title={active.name}
            subtitle={active.type === "general" ? "Everyone in the company" : active.type === "team" ? "Team channel" : active.type === "project" ? "Project channel" : undefined}
            peer={active.peer}
            color={active.color}
            icon={active.type !== "dm" && TYPE_ICON[active.type] ? React.createElement(TYPE_ICON[active.type], { className: "w-5 h-5" }) : undefined}
            height="100%"
            onBack={() => setActive(null)}
            onActivity={() => setChannels((list) => list.map((x) => (x.key === active.key ? { ...x, unread: 0 } : x)))}
          />
        ) : (
          <div className="h-full bg-white border border-slate-200/80 rounded-2xl shadow-sm flex flex-col items-center justify-center text-center p-8">
            <div className="w-16 h-16 rounded-2xl brand-gradient text-white flex items-center justify-center shadow-lg shadow-indigo-500/30"><MessagesSquare className="w-8 h-8" /></div>
            <p className="mt-4 text-lg font-semibold text-slate-900">Your messages</p>
            <p className="text-sm text-slate-500 max-w-xs mt-1">Pick a chat, or open People to message anyone one-to-one. {onlineCount} colleague{onlineCount === 1 ? " is" : "s are"} online now.</p>
          </div>
        )}
      </div>
    </div>
  );
}
