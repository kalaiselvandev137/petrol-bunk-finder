// Food court site planner: survey records for fuel stations / dealers
import { SiteProspect, SITE_STATUSES } from '../models/SiteProspectModel.js';

const fail = (res, err) => {
  console.error('site-prospect error:', err);
  return res.status(500).send({ message: 'Server error' });
};
const text = (v, max = 200) => String(v ?? '').trim().slice(0, max);
// '' / null clears the value; anything that is not a positive number is ignored
const amount = (v) => {
  if (v === '' || v === null) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
};

// GET /v2/fuel-finder/sites
export const listSites = async (req, res) => {
  try {
    res.send({ resdata: await SiteProspect.find().sort({ updatedAt: -1 }).lean() });
  } catch (err) {
    fail(res, err);
  }
};

// PUT /v2/fuel-finder/sites/:key  (create or update)
export const saveSite = async (req, res) => {
  try {
    const b = req.body || {};
    const key = text(req.params.key);
    const lat = Number(b.lat);
    const lng = Number(b.lng);
    if (!/^[sdg]:.+/.test(key)) return res.status(400).send({ message: 'Invalid station key' });
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return res.status(400).send({ message: 'lat and lng are required' });
    }
    if (b.status !== undefined && !SITE_STATUSES.includes(b.status)) {
      return res.status(400).send({ message: 'Unknown status' });
    }

    const set = { key, lat, lng, updatedBy: text(req.user?.Name || req.user?.Email || req.user?.id) };
    for (const f of ['name', 'vicinity', 'company', 'state', 'district', 'ownerName', 'ownerPhone']) {
      if (b[f] !== undefined) set[f] = text(b[f]);
    }
    if (b.notes !== undefined) set.notes = text(b.notes, 2000);
    if (b.status !== undefined) set.status = b.status;
    for (const f of ['isHighway', 'is24h']) if (b[f] !== undefined) set[f] = !!b[f];
    for (const f of ['areaSqft', 'parkingCars', 'expectedRent', 'foodNearby']) {
      const n = amount(b[f]);
      if (n !== undefined) set[f] = n;
    }
    if (Array.isArray(b.polygon)) {
      set.polygon = b.polygon
        .slice(0, 100)
        .map((p) => ({ lat: Number(p?.lat), lng: Number(p?.lng) }))
        .filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lng));
    }

    const doc = await SiteProspect.findOneAndUpdate(
      { key }, { $set: set }, { new: true, upsert: true, setDefaultsOnInsert: true }
    ).lean();
    res.send({ resdata: doc });
  } catch (err) {
    fail(res, err);
  }
};

// DELETE /v2/fuel-finder/sites/:key
export const deleteSite = async (req, res) => {
  try {
    await SiteProspect.deleteOne({ key: req.params.key });
    res.send({ ok: true });
  } catch (err) {
    fail(res, err);
  }
};
