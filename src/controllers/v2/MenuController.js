import Menu from '../../models/v2/MenuModel.js';
import { logActivity } from '../../services/v2/activityService.js';

export const listMenus = async (req, res) => {
  const menus = await Menu.find().sort({ Order: 1 }).lean();
  res.send({ menus });
};

export const createMenu = async (req, res) => {
  try {
    if (!req.body.Label || !req.body.Path) return res.status(400).send({ message: 'Label and path are required' });
    const last = await Menu.findOne().sort({ Order: -1 }).lean();
    const menu = await Menu.create({ Order: (last?.Order || 0) + 10, ...req.body });
    logActivity(req, { Module: 'menus', Action: 'created', Entity: 'Menu', EntityId: menu._id, Message: `Added menu ${menu.Label}` });
    res.send({ message: 'Menu added', menu });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to add menu' });
  }
};

export const updateMenu = async (req, res) => {
  try {
    const menu = await Menu.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
    if (!menu) return res.status(404).send({ message: 'Menu not found' });
    logActivity(req, { Module: 'menus', Action: 'updated', Entity: 'Menu', EntityId: menu._id, Message: `Updated menu ${menu.Label}` });
    res.send({ message: 'Menu updated', menu });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to update menu' });
  }
};

// body: { items: [{ _id, Order, Section }] }
export const reorderMenus = async (req, res) => {
  try {
    const ops = (req.body.items || []).map((i) => ({
      updateOne: { filter: { _id: i._id }, update: { $set: { Order: i.Order, ...(i.Section ? { Section: i.Section } : {}) } } },
    }));
    if (ops.length) await Menu.bulkWrite(ops);
    res.send({ message: 'Order saved' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to reorder' });
  }
};

export const deleteMenu = async (req, res) => {
  try {
    const menu = await Menu.findByIdAndDelete(req.params.id);
    if (menu) logActivity(req, { Module: 'menus', Action: 'deleted', Entity: 'Menu', EntityId: menu._id, Message: `Removed menu ${menu.Label}` });
    res.send({ message: 'Menu removed' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to remove menu' });
  }
};
