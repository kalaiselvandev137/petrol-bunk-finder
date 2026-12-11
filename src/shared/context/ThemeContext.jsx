import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import http from "../services/apiv2/http";
import { isLoggedIn } from "../services/Token/token";

// ─────────────────────────────────────────────────────────────
// v2.4 Appearance: light / dark / system, brand colour, font,
// text size, corner style and sidebar style.
// Saved in this browser instantly and synced to the user's account.
// ─────────────────────────────────────────────────────────────
export const THEME_DEFAULTS = { mode: "light", brand: "#0b6477", font: "IBM Plex Sans", size: "md", radius: "md", sidebar: "light", lang: "en" };

export const BRAND_PRESETS = [
  ["Petrol", "#0b6477"], ["Indigo", "#4f46e5"], ["Blue", "#2563eb"], ["Sky", "#0284c7"], ["Teal", "#0d9488"], ["Emerald", "#059669"],
  ["Violet", "#7c3aed"], ["Fuchsia", "#c026d3"], ["Rose", "#e11d48"], ["Orange", "#ea580c"], ["Slate", "#334155"],
];

export const FONTS = {
  "IBM Plex Sans": { css: '"IBM Plex Sans", ui-sans-serif, system-ui, sans-serif', google: "IBM+Plex+Sans:wght@300;400;500;600;700" },
  Poppins: { css: '"Poppins", ui-sans-serif, system-ui, sans-serif', google: "Poppins:wght@300;400;500;600;700" },
  Inter: { css: '"Inter", ui-sans-serif, system-ui, sans-serif', google: "Inter:wght@300;400;500;600;700" },
  "Plus Jakarta Sans": { css: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif', google: "Plus+Jakarta+Sans:wght@300;400;500;600;700" },
  "DM Sans": { css: '"DM Sans", ui-sans-serif, system-ui, sans-serif', google: "DM+Sans:wght@300;400;500;600;700" },
  Manrope: { css: '"Manrope", ui-sans-serif, system-ui, sans-serif', google: "Manrope:wght@300;400;500;600;700" },
  Nunito: { css: '"Nunito", ui-sans-serif, system-ui, sans-serif', google: "Nunito:wght@300;400;500;600;700" },
  Roboto: { css: '"Roboto", ui-sans-serif, system-ui, sans-serif', google: "Roboto:wght@300;400;500;700" },
  System: { css: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif', google: null },
};
export const SIZES = { sm: "15px", md: "16px", lg: "17px" };
export const RADII = {
  sharp: { lg: "0.125rem", xl: "0.25rem", "2xl": "0.25rem", "3xl": "0.5rem" },
  md: { lg: "0.375rem", xl: "0.5rem", "2xl": "0.625rem", "3xl": "1rem" },
  round: { lg: "0.75rem", xl: "1rem", "2xl": "1.375rem", "3xl": "2rem" },
};

const KEY = "pm.theme";
const read = () => { try { return { ...THEME_DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") }; } catch { return { ...THEME_DEFAULTS }; } };
const systemDark = () => window.matchMedia?.("(prefers-color-scheme: dark)").matches;

export function applyTheme(p, animate = false) {
  const root = document.documentElement;
  const resolved = p.mode === "system" ? (systemDark() ? "dark" : "light") : p.mode;
  if (animate) {
    root.classList.add("theme-transition");
    setTimeout(() => root.classList.remove("theme-transition"), 350);
  }
  root.dataset.theme = resolved;
  root.lang = p.lang === "ta" ? "ta" : "en";
  root.style.setProperty("--brand", p.brand || THEME_DEFAULTS.brand);
  const font = FONTS[p.font] || FONTS["IBM Plex Sans"];
  root.style.setProperty("--app-font", font.css);
  root.style.setProperty("--app-font-size", SIZES[p.size] || SIZES.md);
  Object.entries(RADII[p.radius] || RADII.md).forEach(([k, v]) => root.style.setProperty(`--radius-${k}`, v));
  if (font.google) {
    let link = document.getElementById("app-font-link");
    if (!link) { link = document.createElement("link"); link.id = "app-font-link"; link.rel = "stylesheet"; document.head.appendChild(link); }
    const href = `https://fonts.googleapis.com/css2?family=${font.google}&display=swap`;
    if (link.href !== href) link.href = href;
  }
  return resolved;
}

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [prefs, setPrefs] = useState(read);
  const [resolved, setResolved] = useState(() => applyTheme(read()));
  const [company, setCompany] = useState(null);
  const [brand, setBrand] = useState(null); // v2.9: company name / tagline / logo shown in the sidebar
  const saveTimer = useRef(null);
  const first = useRef(true);

  useEffect(() => {
    setResolved(applyTheme(prefs, !first.current));
    first.current = false;
    localStorage.setItem(KEY, JSON.stringify(prefs));
  }, [prefs]);

  // browser tab title follows the company name
  useEffect(() => { document.title = brand?.Name || "Petromoney"; }, [brand]);

  // follow the OS when mode = system
  useEffect(() => {
    if (prefs.mode !== "system" || !window.matchMedia) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const fn = () => setResolved(applyTheme(prefs, true));
    mq.addEventListener?.("change", fn);
    return () => mq.removeEventListener?.("change", fn);
  }, [prefs]);

  // load from account (after login)
  const syncFromServer = useCallback(async () => {
    if (!isLoggedIn()) return;
    try {
      const { data } = await http.get("/me/preferences");
      setCompany(data.company || null);
      http.get("/settings/brand").then((r) => setBrand(r.data?.brand?.Name ? r.data.brand : null)).catch(() => {});
      if (data.prefs) setPrefs({ ...THEME_DEFAULTS, ...data.prefs });
      else if (data.company && !localStorage.getItem(KEY + ".touched")) setPrefs({ ...THEME_DEFAULTS, ...data.company });
    } catch { /* offline / old backend */ }
  }, []);

  const update = useCallback((patch) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      localStorage.setItem(KEY + ".touched", "1");
      clearTimeout(saveTimer.current);
      if (isLoggedIn()) saveTimer.current = setTimeout(() => http.put("/me/preferences", { prefs: next }).catch(() => {}), 600);
      return next;
    });
  }, []);

  const reset = useCallback(() => update(company ? { ...THEME_DEFAULTS, ...company } : { ...THEME_DEFAULTS }), [update, company]);
  const toggleMode = useCallback(() => update({ mode: resolved === "dark" ? "light" : "dark" }), [update, resolved]);
  const saveAsCompany = useCallback(() => http.put("/company/theme", { prefs }), [prefs]);

  const value = useMemo(() => ({ prefs, resolved, isDark: resolved === "dark", update, reset, toggleMode, syncFromServer, saveAsCompany, company, brand, setBrand }), [prefs, resolved, update, reset, toggleMode, syncFromServer, saveAsCompany, company, brand]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext) || { prefs: THEME_DEFAULTS, resolved: "light", isDark: false, update: () => {}, reset: () => {}, toggleMode: () => {}, syncFromServer: () => {} };
