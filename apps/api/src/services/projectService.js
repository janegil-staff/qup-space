// apps/api/src/services/projectService.js
import { DEFAULT_STATUSES } from '@qup-space/shared';
import { Activity } from '../models/Activity.js';
import { Comment } from '../models/Comment.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';

/** "Qup Website" → "QW", "Marketing" → "MAR", "Økonomi" → "OKO" */
export function suggestKey(name) {
  const words = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/Ø/g, 'O')
    .replace(/Æ/g, 'AE')
    .split(/[^A-Z0-9]+/)
    .filter(Boolean);

  let key =
    words.length > 1
      ? words
          .map((w) => w[0])
          .join('')
          .slice(0, 4)
      : (words[0] || '').slice(0, 3);
  if (!/^[A-Z]/.test(key)) key = `P${key}`;
  if (key.length < 2) key = `${key}X`;
  return key.slice(0, 6);
}

/** First free key in the workspace: KEY, KEY2, KEY3, … */
export async function uniqueKey(workspaceId, wanted) {
  const taken = new Set(
    (await Project.find({ workspace: workspaceId, key: new RegExp(`^${wanted}\\d*$`) }, 'key')).map(
      (p) => p.key,
    ),
  );
  if (!taken.has(wanted)) return wanted;
  for (let n = 2; ; n++) {
    const candidate = `${wanted.slice(0, 6 - String(n).length)}${n}`;
    if (!taken.has(candidate)) return candidate;
  }
}

export function defaultStatuses() {
  return DEFAULT_STATUSES.map((s) => ({ ...s }));
}

/** Reserve the next task number for a project (atomic). */
export async function nextTaskNumber(projectId) {
  const project = await Project.findByIdAndUpdate(
    projectId,
    { $inc: { taskCounter: 1 } },
    { returnDocument: 'after', projection: { taskCounter: 1 } },
  );
  return project.taskCounter;
}

export async function deleteProject(project) {
  await Promise.all([
    Task.deleteMany({ project: project._id }),
    Comment.deleteMany({ project: project._id }),
    Activity.deleteMany({ project: project._id }),
  ]);
  await project.deleteOne();
}
