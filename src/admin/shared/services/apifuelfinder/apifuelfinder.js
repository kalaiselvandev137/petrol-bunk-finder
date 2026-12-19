import http from "../../../../shared/services/apiv2/http";

// Fuel Station Finder API (our backend; it calls the SSR pumps API with the server-side key)
export const getFuelFinderStatus = async () => (await http.get("/fuel-finder/status")).data;

// dealers whose Status is Active and that have a saved location
export const getActiveDealers = async () => (await http.get("/fuel-finder/dealers")).data;

// stations around a point: { latitude, longitude, radius (km), company, fuel_type, limit }
export const getStationsNearby = async (params, signal) =>
  (await http.get("/fuel-finder/nearby", { params, signal })).data;

// stations by area / text: { mode: all|city|company, search, city, company, fuel_type, page, limit }
export const searchStations = async (params, signal) =>
  (await http.get("/fuel-finder/search", { params, signal })).data;

// food court site planner
export const getSites = async () => (await http.get("/fuel-finder/sites")).data;
export const saveSite = async (key, body) => (await http.put(`/fuel-finder/sites/${encodeURIComponent(key)}`, body)).data;
export const deleteSite = async (key) => (await http.delete(`/fuel-finder/sites/${encodeURIComponent(key)}`)).data;
