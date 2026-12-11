import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { rbacApi } from "../services/apiv2/api";

// v2.0 — holds the logged-in user's role, permissions and menu.
// Everything (sidebar, routes, buttons) reads from here instead of hardcoded roles.
const AccessContext = createContext(null);

export function AccessProvider({ children }) {
  const [state, setState] = useState({ loading: true, error: null, user: null, role: null, permissions: {}, menus: [], teams: [], isSuperAdmin: false, homePath: "/dashboard/adminhome" });

  const load = useCallback(async () => {
    try {
      const data = await rbacApi.me();
      setState({ loading: false, error: null, ...data });
    } catch (e) {
      setState((s) => ({ ...s, loading: false, error: e?.response?.data?.message || "Could not load your access" }));
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const value = useMemo(() => {
    const can = (module, action = "view") => state.isSuperAdmin || !!state.permissions?.[module]?.includes(action);
    const canAny = (module, actions = []) => actions.some((a) => can(module, a));
    const isTeamLead = (state.teams || []).some((t) => t.isLead);
    return { ...state, can, canAny, isTeamLead, refresh: load };
  }, [state, load]);

  return <AccessContext.Provider value={value}>{children}</AccessContext.Provider>;
}

export const useAccess = () => {
  const ctx = useContext(AccessContext);
  if (!ctx) throw new Error("useAccess must be used inside <AccessProvider>");
  return ctx;
};

// <Can module="projects" action="create">…</Can>
export function Can({ module, action = "view", children, fallback = null }) {
  const { can } = useAccess();
  return can(module, action) ? children : fallback;
}
