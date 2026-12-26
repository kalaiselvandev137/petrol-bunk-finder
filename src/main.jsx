import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import "./theme.css"; // v2.4: colour theme, dark mode, fonts

// Preline
import "preline";

// v2.5 — friendly messages for the older screens' API calls
import axios from "axios";
import toast from "react-hot-toast";
import { removetoken, gettoken, isStale } from "./shared/services/Token/token";
axios.interceptors.response.use(
  (r) => r,
  (err) => {
    const st = err?.response?.status;
    if (st === 403 && err.config && !String(err.config.url || "").includes("/v2/")) {
      toast.error(err.response.data?.message || "You don't have permission for this action", { id: "perm-403" });
    }
    if (st === 401 && !String(err.config?.url || "").includes("apilogin")) {
      removetoken();
      if (window.location.pathname !== "/") window.location.href = "/";
    }
    return Promise.reject(err);
  }
);

// Auto logout at 12 AM (India time) for all roles. Checked on a timer and when the tab is reopened.
const midnightLogout = () => {
  if (gettoken() && isStale()) removetoken();
  if (!gettoken() && window.location.pathname.startsWith("/dashboard")) window.location.href = "/";
};
midnightLogout();
setInterval(midnightLogout, 15000);
document.addEventListener("visibilitychange", midnightLogout);

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
