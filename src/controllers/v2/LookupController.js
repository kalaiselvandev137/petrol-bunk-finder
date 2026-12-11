import { Lookup, LookupCategory } from '../../models/v2/LookupModel.js';
import { logActivity } from '../../services/v2/activityService.js';

const slug = (s = '') => s.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// ── Categories ──
export const listCategories = async (req, res) => {
  const cats = await LookupCategory.find().sort({ Module: 1, Name: 1 }).lean();
  const counts = await Lookup.aggregate([{ $group: { _id: '$Category', n: { $sum: 1 } } }]);
  const c = Object.fromEntries(counts.map((x) => [x._id, x.n]));
  res.send({ categories: cats.map((k) => ({ ...k, OptionCount: c[k.Key] || 0 })) });
};

export const createCategory = async (req, res) => {
  try {
    const Key = slug(req.body.Key || req.body.Name);
    if (!Key) return res.status(400).send({ message: 'Name is required' });
    if (await LookupCategory.exists({ Key })) return res.status(400).send({ message: 'This dropdown already exists' });
    const cat = await LookupCategory.create({ ...req.body, Key, IsSystem: false });
    logActivity(req, { Module: 'lookups', Action: 'created', Entity: 'LookupCategory', EntityId: cat._id, Message: `Created dropdown ${cat.Name}` });
    res.send({ message: 'Dropdown created', category: cat });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to create dropdown' });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { Key, IsSystem, ...rest } = req.body;
    const cat = await LookupCategory.findByIdAndUpdate(req.params.id, { $set: rest }, { new: true });
    res.send({ message: 'Dropdown updated', category: cat });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to update dropdown' });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const cat = await LookupCategory.findById(req.params.id);
    if (!cat) return res.status(404).send({ message: 'Not found' });
    if (cat.IsSystem) return res.status(400).send({ message: 'System dropdowns cannot be deleted (you can edit their options)' });
    await Lookup.deleteMany({ Category: cat.Key });
    await cat.deleteOne();
    logActivity(req, { Module: 'lookups', Action: 'deleted', Entity: 'LookupCategory', EntityId: cat._id, Message: `Deleted dropdown ${cat.Name}` });
    res.send({ message: 'Dropdown deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to delete dropdown' });
  }
};

// ── Options ──
// GET /v2/lookups/options?categories=task_status,priority&all=1
export const getOptions = async (req, res) => {
  try {
    const cats = String(req.query.categories || '').split(',').map((s) => s.trim()).filter(Boolean);
    const filter = cats.length ? { Category: { $in: cats } } : {};
    if (!req.query.all) filter.Status = 'Active';
    if (req.query.parent) filter.Parent = req.query.parent;
    const rows = await Lookup.find(filter).sort({ Order: 1, Label: 1 }).lean();
    const grouped = {};
    cats.forEach((c) => (grouped[c] = []));
    rows.forEach((r) => (grouped[r.Category] = grouped[r.Category] || []).push(r));
    const meta = await LookupCategory.find(cats.length ? { Key: { $in: cats } } : {}).select('Key Name AllowQuickAdd ParentCategory').lean();
    res.send({ options: grouped, categories: Object.fromEntries(meta.map((m) => [m.Key, m])) });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load options' });
  }
};

export const createOption = async (req, res) => {
  try {
    const { Category, Label } = req.body;
    if (!Category || !Label) return res.status(400).send({ message: 'Category and label are required' });
    const cat = await LookupCategory.findOne({ Key: Category });
    if (!cat) return res.status(404).send({ message: 'Dropdown not found' });
    if (req.quickAdd && !cat.AllowQuickAdd) return res.status(403).send({ message: 'Quick add is disabled for this dropdown' });

    const Value = (req.body.Value || '').trim() || Label.trim();
    if (await Lookup.exists({ Category, Value })) return res.status(400).send({ message: 'This option already exists' });
    const last = await Lookup.findOne({ Category }).sort({ Order: -1 }).lean();
    const option = await Lookup.create({ Order: (last?.Order || 0) + 10, ...req.body, Value });
    if (option.IsDefault) await Lookup.updateMany({ Category, _id: { $ne: option._id } }, { IsDefault: false });
    logActivity(req, { Module: 'lookups', Action: 'created', Entity: 'Lookup', EntityId: option._id, Message: `Added "${option.Label}" to ${cat.Name}` });
    res.send({ message: 'Option added', option });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to add option' });
  }
};

export const quickAddOption = (req, res) => {
  req.quickAdd = true;
  return createOption(req, res);
};

export const updateOption = async (req, res) => {
  try {
    const { Category, Value, ...rest } = req.body; // Value is the stored key — keep it stable
    const option = await Lookup.findByIdAndUpdate(req.params.id, { $set: rest }, { new: true });
    if (!option) return res.status(404).send({ message: 'Option not found' });
    if (option.IsDefault) await Lookup.updateMany({ Category: option.Category, _id: { $ne: option._id } }, { IsDefault: false });
    res.send({ message: 'Option updated', option });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to update option' });
  }
};

export const reorderOptions = async (req, res) => {
  try {
    const ops = (req.body.items || []).map((i) => ({ updateOne: { filter: { _id: i._id }, update: { $set: { Order: i.Order } } } }));
    if (ops.length) await Lookup.bulkWrite(ops);
    res.send({ message: 'Order saved' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to reorder' });
  }
};

export const deleteOption = async (req, res) => {
  try {
    const option = await Lookup.findByIdAndDelete(req.params.id);
    if (option) logActivity(req, { Module: 'lookups', Action: 'deleted', Entity: 'Lookup', EntityId: option._id, Message: `Removed "${option.Label}" from ${option.Category}` });
    res.send({ message: 'Option removed' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to remove option' });
  }
};
