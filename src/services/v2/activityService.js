import Activity from '../../models/v2/ActivityModel.js';

export const actorOf = (req) => ({
  id: String(req.user?.id || ''),
  Name: req.user?.Name || 'Unknown',
  Role: req.user?.RoleKey || req.user?.Role || '',
});

// Fire-and-forget audit trail. Never blocks or fails the main request.
export const logActivity = (req, { Module, Action, Entity, EntityId, Project, Message, Meta }) => {
  Activity.create({ Actor: actorOf(req), Module, Action, Entity, EntityId: EntityId ? String(EntityId) : undefined, Project, Message, Meta })
    .catch((e) => console.error('Activity log failed:', e.message));
};
