import axios from "axios";
import apiendpoint from "../apiendpoint/apiendpoint";
import { gettoken, removetoken } from "../Token/token";

// v2.0 API client — base URL + token added automatically
const http = axios.create();

http.interceptors.request.use((cfg) => {
  cfg.baseURL = `${apiendpoint()}/v2`;
  cfg.headers = cfg.headers || {};
  cfg.headers.Authorization = `Bearer ${gettoken()}`;
  return cfg;
});

http.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401) {
      removetoken();
      if (window.location.pathname !== "/") window.location.href = "/";
    }
    return Promise.reject(err);
  }
);

// Friendly error text for toasts
export const errMsg = (e, fallback = "Something went wrong") =>
  e?.response?.data?.message || e?.message || fallback;

export const fileUrl = (p) => (!p ? "" : /^https?:/.test(p) ? p : `${apiendpoint()}/${p}`);

export default http;
