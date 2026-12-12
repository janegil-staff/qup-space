// apps/api/src/controllers/activityController.js
import { Activity } from '../models/Activity.js';

export async function list(req, res) {
  const activity = await Activity.find({ task: req.task._id })
    .sort({ createdAt: 1, _id: 1 })
    .limit(500)
    .populate('actor', 'name avatarUrl');
  res.json({ activity });
}
