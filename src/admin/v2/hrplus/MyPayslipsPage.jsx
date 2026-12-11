import React, { useEffect, useState } from "react";
import { Receipt, Printer } from "lucide-react";
import { get, money } from "../../../shared/services/apiv2/rest";
import { PageHeader, Btn, Spinner, Empty } from "../common/ui";
import { Payslip } from "./PayrollPage";

export default function MyPayslipsPage() {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  useEffect(() => { get("/payroll/my").then((r) => { setData(r); setOpen(r.payslips[0] || null); }); }, []);
  if (!data) return <Spinner />;
  return (
    <div className="space-y-6">
      <PageHeader icon={Receipt} title="My Payslips" subtitle="Published after HR finalizes each month" actions={open && <Btn variant="light" icon={Printer} onClick={() => window.print()}>Print / PDF</Btn>} />
      {!data.payslips.length ? <div className="bg-white border border-slate-200/80 rounded-2xl"><Empty icon={Receipt} title="No payslips yet" /></div> : (
        <div className="grid grid-cols-1 lg:grid-cols-[220px_1fr] gap-6">
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-2 h-fit print:hidden">
            {data.payslips.map((p) => (
              <button key={p.Month} onClick={() => setOpen(p)} className={`w-full flex justify-between px-3 py-2.5 rounded-xl text-sm ${open?.Month === p.Month ? "bg-indigo-50 text-indigo-700 font-semibold" : "hover:bg-slate-50"}`}>
                <span>{new Date(`${p.Month}-01`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span><span>{money(p.Net)}</span>
              </button>
            ))}
          </div>
          {open && <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6"><h2 className="text-lg font-bold text-slate-900 mb-4">Payslip — {open.Month}</h2><Payslip p={open} bank={data.bank} /></div>}
        </div>
      )}
    </div>
  );
}
