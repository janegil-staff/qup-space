// apps/api/src/controllers/searchController.js
import { parseTaskKey } from '@qup-space/shared';
import { Membership } from '../models/Membership.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { containsPattern, rankPeople, rankProjects, rankTasks } from '../services/search.js';

/** Candidates fetched from MongoDB before ranking in memory. Plenty for small teams. */
const TASK_CANDIDATES = 200;
const OTHER_LIMIT = 5;

/**
 * GET /workspaces/:workspaceId/search?q=&limit=
 * Tasks (title, key, description), projects (name, key) and members (name, email) in one call,
 * for the ⌘K palette on web and the search screen on mobile. Guests can search everything they
 * can read.
 */
export async function search(req, res) {
  const { q, limit } = req.validatedQuery;
  const workspace = req.workspace._id;
  const pattern = containsPattern(q);
  const parsed = parseTaskKey(q);
  const exactKey = parsed ? `${parsed.key}-${parsed.number}` : null;

  const [projectDocs, taskDocs, memberships] = await Promise.all([
    Project.find({ workspace }).select('name key color statuses archivedAt').lean(),
    Task.find({
      workspace,
      $or: [
        { title: pattern },
        { key: pattern },
        { description: pattern },
        ...(exactKey ? [{ key: exactKey }] : []),
      ],
    })
      .sort({ updatedAt: -1 })
      .limit(TASK_CANDIDATES)
      .select('key title description status priority dueDate completedAt parent project updatedAt')
      .lean(),
    Membership.find({ workspace }).populate('user', 'name email avatarUrl').lean(),
  ]);

  const projectsById = new Map(projectDocs.map((p) => [p._id.toString(), p]));
  const projectJson = (p) => ({
    id: p._id.toString(),
    name: p.name,
    key: p.key,
    color: p.color,
    archived: Boolean(p.archivedAt),
  });

  const tasks = rankTasks(
    taskDocs.filter((t) => projectsById.has(t.project.toString())),
    q,
    { exactKey, limit },
  ).map((t) => {
    const project = projectsById.get(t.project.toString());
    const status = project.statuses.find((s) => s.id === t.status);
    return {
      id: t._id.toString(),
      key: t.key,
      title: t.title,
      status: status
        ? { id: status.id, name: status.name, category: status.category, color: status.color }
        : { id: t.status, name: t.status, category: 'todo', color: '#64748b' },
      priority: t.priority,
      dueDate: t.dueDate,
      completedAt: t.completedAt,
      parentId: t.parent ? t.parent.toString() : null,
      project: projectJson(project),
    };
  });

  const projects = rankProjects(projectDocs, q, OTHER_LIMIT).map(projectJson);

  const members = rankPeople(
    memberships
      .filter((m) => m.user)
      .map((m) => ({
        id: m.user._id.toString(),
        name: m.user.name,
        email: m.user.email,
        avatarUrl: m.user.avatarUrl ?? null,
        role: m.role,
      })),
    q,
    OTHER_LIMIT,
  );

  res.json({ query: q, tasks, projects, members });
}
