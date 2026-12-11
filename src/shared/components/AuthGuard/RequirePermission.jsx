import React from "react";
import { Navigate } from "react-router-dom";
import { ShieldAlert, Loader2 } from "lucide-react";
import { useAccess } from "../../context/AccessContext";

export function AccessLoader() {
  return (
    <div className="flex items-center justify-center py-24 text-slate-500">
      <Loader2 className="w-6 h-6 animate-spin mr-2" /> Loading…
    </div>
  );
}

// Route guard: <RequirePermission module="projects"><ProjectsPage/></RequirePermission>
export default function RequirePermission({ module, action = "view", children }) {
  const { loading, can, error } = useAccess();
  if (loading) return <AccessLoader />;
  if (error) return <div className="p-6 text-red-600">{error}</div>;
  if (!module || can(module, action)) return children;
  return (
    <div className="flex flex-col items-center justify-center py-24 text-center">
      <ShieldAlert className="w-12 h-12 text-slate-400 mb-3" />
      <h2 className="text-lg font-semibold text-slate-900">You don't have access to this page</h2>
      <p className="text-sm text-slate-500 mt-1">Ask your Super Admin to enable it for your role.</p>
    </div>
  );
}

// Sends the user to their role's home page
export function HomeRedirect() {
  const { loading, homePath } = useAccess();
  if (loading) return <AccessLoader />;
  return <Navigate to={homePath || "/dashboard/my-profile"} replace />;
}
