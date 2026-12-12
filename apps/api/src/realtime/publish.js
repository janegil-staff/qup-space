// apps/api/src/realtime/publish.js
// Helpers controllers use to broadcast changes. The client that made the change sends
// its socket id in `X-Socket-Id` and doesn't get its own event back.
import { emitToProject, emitToWorkspace } from './socket.js';

const origin = (req) => req.get('x-socket-id') || undefined;

export function publishTask(req, event, task) {
  const projectId = String(task.project?._id ?? task.project);
  emitToProject(projectId, event, { task }, origin(req));
  emitToWorkspace(String(req.workspace._id), 'tasks:changed', { projectId }, origin(req));
}

export function publishTaskDeleted(req, task) {
  const projectId = String(task.project);
  emitToProject(
    projectId,
    'task:deleted',
    { id: task.id, parent: task.parent ? String(task.parent) : null },
    origin(req),
  );
  emitToWorkspace(String(req.workspace._id), 'tasks:changed', { projectId }, origin(req));
}

export function publishWorkspace(req, event, payload = {}) {
  emitToWorkspace(String(req.workspace._id), event, payload, origin(req));
}
