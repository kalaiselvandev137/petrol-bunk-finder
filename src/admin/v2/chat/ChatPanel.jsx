import React, { useCallback, useEffect, useRef, useState } from "react";
import { Send, Paperclip, Trash2, Pencil, Loader2, X, Reply, SmilePlus, Check, CheckCheck, FileText, Hash, ArrowLeft, Phone, Video } from "lucide-react";
import { post as rpost } from "../../../shared/services/apiv2/rest";
import { orgApi } from "../../../shared/services/apiv2/api";
import toast from "react-hot-toast";
import { chatApi } from "../../../shared/services/apiv2/api";
import { errMsg, fileUrl } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { useSocket } from "../../../shared/context/SocketContext";
import { Avatar } from "../common/ui";

const FALLBACK_POLL_MS = 10000; // only while the live socket is disconnected
const EMOJIS = ["👍", "❤️", "😂", "🎉", "🙏", "👀"];
const isImg = (a) => /\.(png|jpe?g|gif|webp)$/i.test(a);
const fileName = (a) => a.split("/").pop().replace(/^\d+_/, "");
const time = (d) => new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });

const dayLabel = (d) => {
  const x = new Date(d), today = new Date(), y = new Date();
  y.setDate(today.getDate() - 1);
  if (x.toDateString() === today.toDateString()) return "Today";
  if (x.toDateString() === y.toDateString()) return "Yesterday";
  return x.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
};

export const lastSeenText = (online, iso) => {
  if (online) return "Online";
  if (!iso) return "Offline";
  const mins = Math.floor((Date.now() - new Date(iso)) / 60000);
  if (mins < 1) return "Last seen just now";
  if (mins < 60) return `Last seen ${mins} min ago`;
  if (mins < 1440) return `Last seen ${Math.floor(mins / 60)} h ago`;
  return `Last seen ${new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
};

/**
 * Live chat for any channel.
 *  channel: "general" | "team:<id>" | "project:<id>" | "dm:<a>_<b>"
 *  peer:    the other person in a DM (online status + read ticks)
 */
export default function ChatPanel({ channel, title, subtitle, peer, icon, color, height = "65vh", onActivity, onBack }) {
  const { user, can } = useAccess();
  const me = String(user?.id || user?._id || "");
  const { socket, connected, online, lastSeen } = useSocket();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [editing, setEditing] = useState(null);
  const [replyTo, setReplyTo] = useState(null);
  const [picker, setPicker] = useState(null);
  const [typing, setTyping] = useState(null);
  const scrollRef = useRef(null);
  const fileRef = useRef(null);
  const inputRef = useRef(null);
  const lastAt = useRef(null);
  const lastTypingSent = useRef(0);
  const [people, setPeople] = useState(null);
  const [mention, setMention] = useState(null); // text after @
  const call = async (video) => { try { const r = await rpost("/calls", { channel, video }); window.open(r.link, "_blank"); } catch (e) { toast.error(errMsg(e)); } };
  const onType = (v) => {
    setText(v);
    const m = v.match(/@([A-Za-z]*)$/);
    if (m) { setMention(m[1].toLowerCase()); if (!people) orgApi.people().then((r) => setPeople(r.people)).catch(() => setPeople([])); } else setMention(null);
  };
  const pickMention = (p) => { setText((t) => t.replace(/@([A-Za-z]*)$/, `@${p.First_Name} `)); setMention(null); inputRef.current?.focus(); };
  const isDm = channel?.startsWith("dm:");
  const peerId = peer?._id ? String(peer._id) : isDm ? channel.slice(3).split("_").find((x) => x !== me) : null;

  const scrollDown = () => requestAnimationFrame(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; });

  // first load
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setMessages([]);
    setReplyTo(null);
    setEditing(null);
    lastAt.current = null;
    chatApi.messages({ channel })
      .then((res) => {
        if (!alive) return;
        const list = res.messages || [];
        setMessages(list);
        setHasMore(list.length >= 50);
        lastAt.current = list.length ? list[list.length - 1].createdAt : new Date(0).toISOString();
        scrollDown();
        onActivity?.();
      })
      .catch((e) => toast.error(errMsg(e)))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line
  }, [channel]);

  const poll = useCallback(async () => {
    if (!lastAt.current || document.hidden) return;
    try {
      const res = await chatApi.messages({ channel, after: lastAt.current });
      const fresh = res.messages || [];
      if (fresh.length) {
        lastAt.current = fresh[fresh.length - 1].createdAt;
        setMessages((m) => { const ids = new Set(m.map((x) => x._id)); return [...m, ...fresh.filter((x) => !ids.has(x._id))]; });
        scrollDown();
      }
    } catch { /* ignore */ }
  }, [channel]);

  // live events
  useEffect(() => {
    if (!socket) return;
    socket.emit("chat:join", channel);
    let typingTimer;
    const onNew = (msg) => {
      if (msg.Channel !== channel) return;
      lastAt.current = msg.createdAt;
      setMessages((m) => (m.some((x) => x._id === msg._id) ? m : [...m, msg]));
      setTyping(null);
      const el = scrollRef.current;
      if (msg.Sender?.id === me || (el && el.scrollHeight - el.scrollTop - el.clientHeight < 200)) scrollDown();
      if (msg.Sender?.id !== me && !document.hidden) chatApi.read(channel).catch(() => {});
      onActivity?.();
    };
    const onEdit = (msg) => msg.Channel === channel && setMessages((m) => m.map((x) => (x._id === msg._id ? msg : x)));
    const onDelete = (msg) => msg.Channel === channel && setMessages((m) => m.filter((x) => x._id !== msg._id));
    const onTyping = (t) => {
      if (t.channel !== channel || t.id === me) return;
      setTyping(t.Name);
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => setTyping(null), 3000);
    };
    const onRead = (r) => {
      if (r.channel !== channel || r.userId === me) return;
      setMessages((m) => m.map((x) => (x.ReadBy?.includes(r.userId) ? x : { ...x, ReadBy: [...(x.ReadBy || []), r.userId] })));
    };
    socket.on("chat:new", onNew);
    socket.on("chat:edit", onEdit);
    socket.on("chat:delete", onDelete);
    socket.on("chat:typing", onTyping);
    socket.on("chat:read", onRead);
    return () => {
      clearTimeout(typingTimer);
      socket.off("chat:new", onNew);
      socket.off("chat:edit", onEdit);
      socket.off("chat:delete", onDelete);
      socket.off("chat:typing", onTyping);
      socket.off("chat:read", onRead);
    };
    // eslint-disable-next-line
  }, [socket, channel, me]);

  useEffect(() => {
    if (connected) return;
    const i = setInterval(poll, FALLBACK_POLL_MS);
    return () => clearInterval(i);
  }, [poll, connected]);

  const loadOlder = async () => {
    if (!messages.length) return;
    const el = scrollRef.current;
    const before = el?.scrollHeight || 0;
    const res = await chatApi.messages({ channel, before: messages[0].createdAt });
    const older = res.messages || [];
    setHasMore(older.length >= 50);
    setMessages((m) => [...older, ...m]);
    requestAnimationFrame(() => { if (el) el.scrollTop = el.scrollHeight - before; });
  };

  const sendTyping = () => {
    if (!socket || Date.now() - lastTypingSent.current < 2000) return;
    lastTypingSent.current = Date.now();
    socket.emit("chat:typing", { channel });
  };

  const send = async () => {
    if (!text.trim() && !files.length) return;
    setSending(true);
    try {
      if (editing) {
        const res = await chatApi.edit(editing._id, text.trim());
        setMessages((m) => m.map((x) => (x._id === editing._id ? res.chat : x)));
        setEditing(null);
      } else {
        const res = await chatApi.sendReply(channel, text.trim(), files, replyTo?._id);
        setMessages((m) => (m.some((x) => x._id === res.chat._id) ? m : [...m, res.chat]));
        lastAt.current = res.chat.createdAt;
        scrollDown();
      }
      setText("");
      setFiles([]);
      setReplyTo(null);
      inputRef.current?.focus();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSending(false);
    }
  };

  const react = async (msg, emoji) => {
    setPicker(null);
    try {
      const res = await chatApi.react(msg._id, emoji);
      setMessages((m) => m.map((x) => (x._id === msg._id ? res.chat : x)));
    } catch (e) { toast.error(errMsg(e)); }
  };

  const remove = async (msg) => {
    if (!window.confirm("Delete this message?")) return;
    try {
      await chatApi.remove(msg._id);
      setMessages((m) => m.filter((x) => x._id !== msg._id));
    } catch (e) { toast.error(errMsg(e)); }
  };

  const canSend = can("team_chat", "create");
  const peerOnline = !!peerId && online.has(peerId);
  const status = isDm ? (typing ? "typing…" : lastSeenText(peerOnline, lastSeen?.[peerId] || peer?.lastSeen)) : typing ? `${typing} is typing…` : subtitle;
  let lastMineIdx = -1;
  messages.forEach((m, i) => { if (m.Sender?.id === me) lastMineIdx = i; });

  return (
    <div className="flex flex-col bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden" style={{ height }}>
      {title && (
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-100">
          {onBack && <button onClick={onBack} className="lg:hidden p-1.5 -ml-1 rounded-lg hover:bg-slate-100"><ArrowLeft className="w-4 h-4" /></button>}
          {isDm ? (
            <span className="relative">
              <Avatar person={peer || { First_Name: title }} size={40} />
              <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white ${peerOnline ? "bg-emerald-500" : "bg-slate-300"}`} />
            </span>
          ) : (
            <span className="w-10 h-10 rounded-xl flex items-center justify-center text-white" style={{ background: color || "#4f46e5" }}>{icon || <Hash className="w-5 h-5" />}</span>
          )}
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate">{title}</p>
            {status && <p className={`text-xs truncate ${typing ? "text-indigo-600" : isDm && peerOnline ? "text-emerald-600" : "text-slate-500"}`}>{status}</p>}
          </div>
          <div className="ml-auto flex items-center gap-1">
            {!connected && <span className="text-xs text-amber-600 mr-2">Reconnecting…</span>}
            {can("team_chat", "create") && <>
              <button onClick={() => call(false)} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-indigo-600" title="Voice call"><Phone className="w-4 h-4" /></button>
              <button onClick={() => call(true)} className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 hover:text-indigo-600" title="Video call"><Video className="w-4 h-4" /></button>
            </>}
          </div>
        </div>
      )}

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 bg-slate-50/50" onClick={() => setPicker(null)}>
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div>
        ) : (
          <>
            {hasMore && messages.length > 0 && <div className="text-center mb-2"><button onClick={loadOlder} className="text-xs font-medium text-indigo-600 hover:underline">Load older messages</button></div>}
            {!messages.length && (
              <div className="h-full flex flex-col items-center justify-center text-center py-10">
                <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-2xl">👋</div>
                <p className="mt-3 font-medium text-slate-800">No messages yet</p>
                <p className="text-sm text-slate-500">Say hello to start the conversation.</p>
              </div>
            )}
            {messages.map((m, i) => {
              const mine = m.Sender?.id === me;
              const prev = messages[i - 1];
              const newDay = !prev || new Date(prev.createdAt).toDateString() !== new Date(m.createdAt).toDateString();
              const grouped = prev && !newDay && prev.Sender?.id === m.Sender?.id && new Date(m.createdAt) - new Date(prev.createdAt) < 5 * 60000;
              const seen = isDm ? (m.ReadBy || []).includes(peerId) : (m.ReadBy || []).length > 1;
              return (
                <React.Fragment key={m._id}>
                  {newDay && <div className="flex justify-center my-4"><span className="text-[11px] font-medium px-3 py-1 rounded-full bg-white ring-1 ring-slate-200 text-slate-500">{dayLabel(m.createdAt)}</span></div>}
                  <div className={`group flex gap-2 ${mine ? "flex-row-reverse" : ""} ${grouped ? "mt-0.5" : "mt-3"}`}>
                    {!isDm && <div className="w-8 shrink-0">{!grouped && !mine && <Avatar person={{ First_Name: m.Sender?.Name }} size={32} />}</div>}
                    <div className={`max-w-[80%] sm:max-w-[65%] flex flex-col ${mine ? "items-end" : "items-start"}`}>
                      {!grouped && !mine && !isDm && <p className="text-xs font-semibold text-slate-600 mb-0.5 ml-1">{m.Sender?.Name}</p>}
                      <div className="relative">
                        <div className={`px-3.5 py-2 text-sm whitespace-pre-wrap break-words ${mine ? "bg-indigo-600 text-white rounded-2xl rounded-br-md shadow-sm shadow-indigo-600/20" : "bg-white text-slate-800 ring-1 ring-slate-200/80 rounded-2xl rounded-bl-md"}`}>
                          {m.ReplyTo?.id && (
                            <div className={`mb-1.5 px-2.5 py-1.5 rounded-lg border-l-2 text-xs ${mine ? "bg-white/15 border-white/60 text-indigo-50" : "bg-slate-50 border-indigo-400 text-slate-600"}`}>
                              <p className="font-semibold">{m.ReplyTo.Name}</p>
                              <p className="line-clamp-2">{m.ReplyTo.Body}</p>
                            </div>
                          )}
                          {m.Body}
                          {(m.Attachments || []).map((a) => isImg(a) ? (
                            <a key={a} href={fileUrl(a)} target="_blank" rel="noreferrer"><img src={fileUrl(a)} alt="" className="mt-1.5 max-h-56 rounded-xl" /></a>
                          ) : (
                            <a key={a} href={fileUrl(a)} target="_blank" rel="noreferrer" className={`mt-1.5 flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs ${mine ? "bg-white/15" : "bg-slate-50"}`}><FileText className="w-4 h-4" /><span className="truncate">{fileName(a)}</span></a>
                          ))}
                          <span className={`inline-flex items-center gap-1 ml-2 align-bottom text-[10px] ${mine ? "text-indigo-200" : "text-slate-400"}`}>
                            {m.Edited && "edited · "}{time(m.createdAt)}
                            {mine && (seen ? <CheckCheck className="w-3.5 h-3.5 text-sky-300" /> : <Check className="w-3.5 h-3.5" />)}
                          </span>
                        </div>
                        <div className={`absolute top-1/2 -translate-y-1/2 ${mine ? "right-full mr-1" : "left-full ml-1"} hidden group-hover:flex items-center gap-0.5 bg-white rounded-full shadow ring-1 ring-slate-200 px-1 py-0.5`}>
                          <button onClick={(e) => { e.stopPropagation(); setPicker(picker === m._id ? null : m._id); }} className="p-1 rounded-full hover:bg-slate-100 text-slate-500" title="React"><SmilePlus className="w-3.5 h-3.5" /></button>
                          {canSend && <button onClick={() => { setReplyTo(m); inputRef.current?.focus(); }} className="p-1 rounded-full hover:bg-slate-100 text-slate-500" title="Reply"><Reply className="w-3.5 h-3.5" /></button>}
                          {mine && <button onClick={() => { setEditing(m); setText(m.Body); inputRef.current?.focus(); }} className="p-1 rounded-full hover:bg-slate-100 text-slate-500" title="Edit"><Pencil className="w-3.5 h-3.5" /></button>}
                          {mine && <button onClick={() => remove(m)} className="p-1 rounded-full hover:bg-rose-50 text-rose-500" title="Delete"><Trash2 className="w-3.5 h-3.5" /></button>}
                        </div>
                        {picker === m._id && (
                          <div className={`absolute z-10 -top-11 ${mine ? "right-0" : "left-0"} flex gap-1 bg-white rounded-full shadow-lg ring-1 ring-slate-200 px-2 py-1`} onClick={(e) => e.stopPropagation()}>
                            {EMOJIS.map((em) => <button key={em} onClick={() => react(m, em)} className="text-lg hover:scale-125 transition-transform">{em}</button>)}
                          </div>
                        )}
                      </div>
                      {(m.Reactions || []).length > 0 && (
                        <div className="flex gap-1 mt-1">
                          {m.Reactions.map((r) => (
                            <button key={r.Emoji} onClick={() => react(m, r.Emoji)} className={`px-1.5 py-0.5 rounded-full text-xs ring-1 ${r.By.includes(me) ? "bg-indigo-50 ring-indigo-200" : "bg-white ring-slate-200"}`}>{r.Emoji} {r.By.length}</button>
                          ))}
                        </div>
                      )}
                      {mine && i === lastMineIdx && isDm && seen && <p className="text-[10px] text-slate-400 mt-0.5 mr-1">Seen</p>}
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
            {typing && (
              <div className="flex items-center gap-2 mt-3 text-xs text-slate-500">
                <span className="flex gap-0.5 px-3 py-2 rounded-2xl bg-white ring-1 ring-slate-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:300ms]" />
                </span>
                {!isDm && <span>{typing}</span>}
              </div>
            )}
          </>
        )}
      </div>

      {canSend ? (
        <div className="border-t border-slate-100 p-3 bg-white">
          {(editing || replyTo || files.length > 0) && (
            <div className="flex items-center gap-2 mb-2 px-3 py-2 rounded-xl bg-slate-50 text-xs">
              <div className="flex-1 min-w-0">
                {editing && <p className="font-medium text-slate-700">Editing message</p>}
                {replyTo && <><p className="font-semibold text-indigo-600">Replying to {replyTo.Sender?.Name}</p><p className="text-slate-500 truncate">{replyTo.Body || "attachment"}</p></>}
                {files.length > 0 && <p className="text-slate-600 truncate">📎 {[...files].map((f) => f.name).join(", ")}</p>}
              </div>
              <button onClick={() => { if (editing) setText(""); setEditing(null); setReplyTo(null); setFiles([]); }} className="p-1 rounded-full hover:bg-slate-200"><X className="w-3.5 h-3.5" /></button>
            </div>
          )}
          {mention !== null && people?.length > 0 && (
            <div className="mb-2 max-h-44 overflow-y-auto rounded-xl ring-1 ring-slate-200 bg-white shadow-lg">
              {people.filter((p) => `${p.First_Name} ${p.Last_Name || ""}`.toLowerCase().startsWith(mention) || (p.First_Name || "").toLowerCase().includes(mention)).slice(0, 6).map((p) => (
                <button key={p._id} onMouseDown={(e) => { e.preventDefault(); pickMention(p); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50 text-left">
                  <Avatar person={p} size={24} /><span className="font-medium">{p.First_Name} {p.Last_Name}</span><span className="text-xs text-slate-400 truncate">{p.Designation}</span>
                </button>
              ))}
            </div>
          )}
          <div className="flex items-end gap-2">
            <input ref={fileRef} type="file" multiple hidden onChange={(e) => setFiles([...e.target.files])} />
            {!editing && <button onClick={() => fileRef.current?.click()} className="p-2.5 rounded-xl text-slate-500 hover:bg-slate-100" title="Attach"><Paperclip className="w-5 h-5" /></button>}
            <textarea
              ref={inputRef}
              rows={1}
              value={text}
              onChange={(e) => { onType(e.target.value); sendTyping(); }}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } if (e.key === "Escape") { setReplyTo(null); setEditing(null); } }}
              placeholder="Write a message… (@ to mention)"
              className="flex-1 resize-none max-h-32 px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-sm outline-none focus:bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10"
            />
            <button onClick={send} disabled={sending || (!text.trim() && !files.length)} className="p-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-40 shadow-sm shadow-indigo-600/30" title="Send">
              {sending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
        </div>
      ) : (
        <p className="text-center text-xs text-slate-500 py-3 border-t border-slate-100">You can read this chat but not post.</p>
      )}
    </div>
  );
}
