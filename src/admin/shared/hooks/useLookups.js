import { useCallback, useEffect, useState } from "react";
import { lookupApi } from "../../../shared/services/apiv2/api";

// Shared cache: every dropdown on the page gets the same options, and a
// quick-added option shows up everywhere instantly.
const cache = {}; // category -> options[]
const metaCache = {}; // category -> category meta
const listeners = new Set();
const inflight = {};

const notify = () => listeners.forEach((fn) => fn());

export const loadLookups = async (cats, force = false) => {
  const need = cats.filter((c) => force || !cache[c]);
  if (!need.length) return;
  const key = need.sort().join(",");
  if (!inflight[key]) {
    inflight[key] = lookupApi
      .options(need)
      .then((res) => {
        need.forEach((c) => (cache[c] = res.options?.[c] || []));
        Object.assign(metaCache, res.categories || {});
        notify();
      })
      .finally(() => delete inflight[key]);
  }
  return inflight[key];
};

export const invalidateLookups = async (cats) => loadLookups([].concat(cats), true);

export default function useLookups(categories = []) {
  const cats = [].concat(categories).filter(Boolean);
  const catKey = cats.join(",");
  const [, setTick] = useState(0);
  const [loading, setLoading] = useState(cats.some((c) => !cache[c]));

  useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    listeners.add(fn);
    setLoading(true);
    loadLookups(catKey.split(",").filter(Boolean)).catch(() => {}).finally(() => setLoading(false));
    return () => listeners.delete(fn);
  }, [catKey]);

  const options = Object.fromEntries(cats.map((c) => [c, cache[c] || []]));
  const find = useCallback((cat, value) => (cache[cat] || []).find((o) => o.Value === value), []);
  const labelOf = (cat, value) => find(cat, value)?.Label || value || "—";
  const colorOf = (cat, value) => find(cat, value)?.Color || "#94a3b8";

  return { options, meta: metaCache, loading, labelOf, colorOf, find, reload: () => invalidateLookups(cats) };
}
