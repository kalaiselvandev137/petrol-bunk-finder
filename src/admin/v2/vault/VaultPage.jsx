import React from "react";
import { KeyRound, ScrollText } from "lucide-react";
import { Link } from "react-router-dom";
import { PageHeader } from "../common/ui";
import { useAccess } from "../../../shared/context/AccessContext";
import VaultBoard from "./VaultBoard";

// v2.14 — company Credentials Vault (replaces the credentials spreadsheet)
export default function VaultPage() {
  const { can } = useAccess();
  return (
    <div className="space-y-5">
      <PageHeader
        icon={KeyRound}
        title="Credentials Vault"
        subtitle="Company logins in one locked place — encrypted, shared only with the people who need them, and every open is logged."
        actions={can("vault_logs", "view") && <Link to="/dashboard/vault/logs" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium bg-white text-slate-700 border border-slate-300/80 hover:bg-slate-50"><ScrollText className="w-4 h-4" />Access log</Link>}
      />
      <VaultBoard />
    </div>
  );
}
