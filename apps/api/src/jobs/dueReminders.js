// apps/api/src/jobs/dueReminders.js
// Once a day, push "due today" reminders to the assignees of open tasks due today (UTC date).
import { env } from '../config/env.js';
import { Task } from '../models/Task.js';
import { notifyUsers } from '../services/push/notify.js';

const startOfUtcDay = (d) =>
  new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));

/** One push per user: the task itself if there's one, a summary if there are several. */
export function groupReminders(tasks) {
  const byUser = new Map();
  for (const task of tasks) {
    for (const userId of task.assignees.map(String)) {
      if (!byUser.has(userId)) byUser.set(userId, []);
      byUser.get(userId).push(task);
    }
  }
  return [...byUser].map(([userId, list]) => {
    if (list.length === 1) {
      const [t] = list;
      return {
        userId,
        title: 'Due today',
        body: `${t.key}: ${t.title}`,
        data: {
          type: 'task',
          taskId: String(t._id),
          projectId: String(t.project),
          workspaceId: String(t.workspace),
        },
      };
    }
    return {
      userId,
      title: `${list.length} tasks due today`,
      body:
        list
          .slice(0, 3)
          .map((t) => t.title)
          .join(' · ') + (list.length > 3 ? ' …' : ''),
      data: { type: 'today', workspaceId: String(list[0].workspace) },
    };
  });
}

/**
 * Send today's reminders (if it's past the reminder hour and they haven't gone out yet).
 * Returns the number of tasks handled.
 */
export async function runDueReminders(now = new Date()) {
  if (now.getUTCHours() < env.DUE_REMINDER_HOUR_UTC) return 0;
  const dayStart = startOfUtcDay(now);
  const dayEnd = new Date(dayStart.getTime() + 86_400_000);

  const tasks = await Task.find({
    dueDate: { $gte: dayStart, $lt: dayEnd },
    completedAt: null,
    'assignees.0': { $exists: true },
    $or: [{ dueReminderAt: null }, { dueReminderAt: { $lt: dayStart } }],
  }).select('key title workspace project assignees');
  if (!tasks.length) return 0;

  // Mark first, so a crash or a second instance doesn't send twice.
  await Task.updateMany(
    { _id: { $in: tasks.map((t) => t._id) } },
    { $set: { dueReminderAt: now } },
  );

  for (const r of groupReminders(tasks)) {
    await notifyUsers(
      [r.userId],
      { title: r.title, body: r.body, data: r.data },
      { setting: 'dueToday' },
    );
  }
  return tasks.length;
}

/** Check every 15 minutes. Returns a function that stops the job. */
export function startDueReminderJob(intervalMs = 15 * 60_000) {
  const tick = () =>
    runDueReminders().catch((err) => console.error('Due reminders failed:', err.message));
  const timer = setInterval(tick, intervalMs);
  timer.unref();
  tick();
  return () => clearInterval(timer);
}
