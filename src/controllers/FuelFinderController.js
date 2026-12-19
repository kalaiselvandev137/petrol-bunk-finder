// Fuel Station Finder: active dealers (our DB) + every other fuel station (SSR pumps API).
import { Dealer } from '../models/DealerModel.js';
import * as ssr from '../services/ssrPumpsService.js';

const fail = (res, err) => {
  if (!err.status) console.error('fuel-finder error:', err);
  return res.status(err.status || 500).send({ message: err.message || 'Server error', detail: err.detail });
};

const int = (v, def, min, max) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};
const dec = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
};
const FUELS = ['petrol', 'diesel', 'cng'];
const fuelOf = (v) => (FUELS.includes(String(v || '').toLowerCase()) ? String(v).toLowerCase() : undefined);

// GET /v2/fuel-finder/dealers  -> only dealers whose Status is Active and that have a saved location
export const activeDealers = async (req, res) => {
  try {
    const rows = await Dealer.find({ Status: 'Active' }).lean();
    const dealers = rows
      .map((d) => {
        const lat = dec(d.latitude ?? d.Latitude);
        const lng = dec(d.longitude ?? d.Longitude);
        if (lat == null || lng == null || (lat === 0 && lng === 0)) return null;
        return { ...d, latitude: lat, longitude: lng };
      })
      .filter(Boolean);
    res.send({ resdata: dealers, total: rows.length, withLocation: dealers.length });
  } catch (err) {
    fail(res, err);
  }
};

// GET /v2/fuel-finder/nearby?latitude&longitude&radius(km)&company&fuel_type&limit (number | all)
export const nearby = async (req, res) => {
  try {
    const latitude = dec(req.query.latitude);
    const longitude = dec(req.query.longitude);
    if (latitude == null || longitude == null) return res.status(400).send({ message: 'latitude and longitude are required' });
    const radius = Math.min(500, Math.max(0.1, dec(req.query.radius) ?? 10)); // km, typed by the user
    const args = { latitude, longitude, radius, company: req.query.company, fuel_type: fuelOf(req.query.fuel_type) };
    // limit=all -> every station inside the radius (radius search); otherwise a capped batch (map-follow search)
    const data = String(req.query.limit).toLowerCase() === 'all'
      ? await ssr.nearbyAll(args)
      : await ssr.nearby({ ...args, limit: int(req.query.limit, 100, 1, 500) });
    res.send(data);
  } catch (err) {
    fail(res, err);
  }
};

// GET /v2/fuel-finder/search?mode=all|city|company&search&city&company&fuel_type&page&limit
export const search = async (req, res) => {
  try {
    const { mode = 'all', search: q, city, company } = req.query;
    const page = int(req.query.page, 1, 1, 100000);
    const limit = int(req.query.limit, 100, 1, 500);
    const fuel_type = fuelOf(req.query.fuel_type);
    let data;
    if (mode === 'city') {
      if (!city) return res.status(400).send({ message: 'city is required' });
      data = await ssr.byCity({ city, company, page, limit, fuel_type });
    } else if (mode === 'company') {
      if (!company) return res.status(400).send({ message: 'company is required' });
      data = await ssr.byCompany({ company, city, page, limit, fuel_type });
    } else {
      data = await ssr.list({ page, limit, search: q, company, city, fuel_type });
    }
    res.send({ ...data, page, limit });
  } catch (err) {
    fail(res, err);
  }
};

// GET /v2/fuel-finder/status -> lets the page show "API key missing" up front
export const status = async (req, res) => {
  res.send({ ssrConfigured: !!process.env.SSR_PUMPS_API_KEY });
};