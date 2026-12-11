import React, { useEffect, useMemo, useState } from "react";
import { Contact, Search, Mail, Phone, LayoutGrid, List, MessageCircle } from "lucide-react";
import toast from "react-hot-toast";
import { orgApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { PageHeader, Panel, Spinner, Empty, Chip, Avatar, Modal, inputCls, fullName, fmtDate } from "../common/ui";

const waLink = (n) => { const d = String(n || "").replace(/\D/g, ""); return d ? `https://wa.me/${d.length === 10 ? `91${d}` : d}` : null; };
const years = (d) => { if (!d) return null; const m = Math.floor((Date.now() - new Date(d)) / (30.44 * 864e5)); return m < 1 ? "Joined this month" : m < 12 ? `${m} month${m > 1 ? "s" : ""} with the company` : `${Math.floor(m / 12)} yr${m >= 24 ? "s" : ""}${m % 12 ? ` ${m % 12} mo` : ""} with the company`; };

export default function DirectoryPage() {
  const [people, setPeople] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [layout, setLayout] = useState("grid");
  const [sel, setSel] = useState(null);

  useEffect(() => {
    Promise.all([orgApi.people(), orgApi.departments()])
      .then(([p, d]) => { setPeople(p.people || []); setDepartments(d.departments || []); })
      .catch((e) => toast.error(errMsg(e))).finally(() => setLoading(false));
  }, []);

  const byId = useMemo(() => Object.fromEntries(people.map((p) => [p._id, p])), [people]);
  const list = useMemo(() => people.filter((p) => (!dept || p.Department?._id === dept)
    && (!q || `${fullName(p)} ${p.Designation || ""} ${p.Email || ""} ${p.Mobilenumber || ""} ${p.Team?.Name || ""}`.toLowerCase().includes(q.toLowerCase()))), [people, q, dept]);

  const Actions = ({ p }) => (
    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      {p.Mobilenumber && <a href={`tel:${p.Mobilenumber}`} title="Call" className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"><Phone className="w-3.5 h-3.5" /></a>}
      {waLink(p.Mobilenumber) && <a href={waLink(p.Mobilenumber)} target="_blank" rel="noreferrer" title="WhatsApp" className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"><MessageCircle className="w-3.5 h-3.5" /></a>}
      {p.Email && <a href={`mailto:${p.Email}`} title="Email" className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"><Mail className="w-3.5 h-3.5" /></a>}
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader icon={Contact} title="People Directory" subtitle={`${people.length} colleagues across ${departments.length} departments`}
        actions={<div className="flex rounded-lg border border-slate-300/80 overflow-hidden bg-white">
          {[["grid", LayoutGrid], ["list", List]].map(([k, Comp]) => { const I = Comp; return <button key={k} onClick={() => setLayout(k)} className={`px-2.5 py-2 ${layout === k ? "bg-indigo-50 text-indigo-700" : "text-slate-500 hover:bg-slate-50"}`} aria-label={k}><I className="w-4 h-4" /></button>; })}
        </div>} />

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[220px] max-w-md"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, designation, team or number" className={`${inputCls} pl-9`} /></div>
        <select value={dept} onChange={(e) => setDept(e.target.value)} className={`${inputCls} !w-auto`}><option value="">All departments</option>{departments.map((d) => <option key={d._id} value={d._id}>{d.Name}</option>)}</select>
      </div>

      {loading ? <Spinner /> : !list.length ? <Panel><Empty icon={Contact} title="No one matches" text="Try a different name or department." /></Panel> : layout === "grid" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          {list.map((p) => (
            <div key={p._id} onClick={() => setSel(p)} className="bg-white border border-slate-200/80 rounded-xl p-4 hover:border-indigo-400 cursor-pointer transition-colors">
              <div className="flex items-center gap-3">
                <Avatar person={p} size={44} />
                <div className="min-w-0"><p className="font-semibold text-slate-900 truncate">{fullName(p)}</p><p className="text-sm text-slate-500 truncate">{p.Designation || p.RoleName || "—"}</p></div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-3 min-h-[24px]">{p.Department && <Chip color={p.Department.Color || "#64748b"}>{p.Department.Name}</Chip>}{p.Team && <span className="text-xs text-slate-500 self-center">{p.Team.Name}</span>}</div>
              <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100"><span className="text-xs text-slate-500 truncate pr-2">{p.Mobilenumber || p.Email || ""}</span><Actions p={p} /></div>
            </div>
          ))}
        </div>
      ) : (
        <Panel bodyClass="p-0"><div className="overflow-x-auto"><table className="w-full text-sm">
          <thead><tr className="text-left text-slate-500 border-b border-slate-100"><th className="px-4 py-2.5 font-medium">Name</th><th className="px-3 py-2.5 font-medium">Designation</th><th className="px-3 py-2.5 font-medium">Department</th><th className="px-3 py-2.5 font-medium">Contact</th><th className="px-3 py-2.5" /></tr></thead>
          <tbody>{list.map((p) => (
            <tr key={p._id} onClick={() => setSel(p)} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 cursor-pointer">
              <td className="px-4 py-2"><span className="inline-flex items-center gap-2.5"><Avatar person={p} size={28} /><span className="font-medium text-slate-900">{fullName(p)}</span></span></td>
              <td className="px-3 py-2 text-slate-600">{p.Designation || p.RoleName || "—"}</td>
              <td className="px-3 py-2">{p.Department ? <Chip color={p.Department.Color || "#64748b"}>{p.Department.Name}</Chip> : "—"}</td>
              <td className="px-3 py-2 text-slate-600">{p.Mobilenumber || p.Email || "—"}</td>
              <td className="px-3 py-2 text-right"><Actions p={p} /></td>
            </tr>))}</tbody></table></div></Panel>
      )}

      <Modal open={!!sel} onClose={() => setSel(null)} title="" width="max-w-md">
        {sel && (
          <div className="space-y-4">
            <div className="flex items-center gap-4"><Avatar person={sel} size={64} />
              <div><p className="text-lg font-semibold text-slate-900">{fullName(sel)}</p><p className="text-sm text-slate-500">{sel.Designation || sel.RoleName}</p>{sel.Department && <div className="mt-1.5"><Chip color={sel.Department.Color || "#64748b"}>{sel.Department.Name}</Chip></div>}</div></div>
            <dl className="text-sm grid grid-cols-[110px_1fr] gap-y-2.5">
              <dt className="text-slate-500">Mobile</dt><dd className="text-slate-800">{sel.Mobilenumber || "—"}</dd>
              <dt className="text-slate-500">Email</dt><dd className="text-slate-800 break-all">{sel.Email || "—"}</dd>
              <dt className="text-slate-500">Team</dt><dd className="text-slate-800">{sel.Team?.Name || "—"}</dd>
              <dt className="text-slate-500">Role</dt><dd className="text-slate-800">{sel.RoleName || "—"}</dd>
              <dt className="text-slate-500">Reports to</dt><dd className="text-slate-800">{sel.Reports_To && byId[sel.Reports_To] ? fullName(byId[sel.Reports_To]) : "—"}</dd>
              <dt className="text-slate-500">Joined</dt><dd className="text-slate-800">{sel.Joining_Date ? `${fmtDate(sel.Joining_Date)} · ${years(sel.Joining_Date)}` : "—"}</dd>
            </dl>
            <Actions p={sel} />
          </div>
        )}
      </Modal>
    </div>
  );
}
