// apps/web/src/lib/queries.js
'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { del, get, patch, post } from './api';

export const keys = {
  workspaces: ['workspaces'],
  workspace: (ws) => ['workspace', ws],
  members: (ws) => ['members', ws],
  invites: (ws) => ['invites', ws],
  projects: (ws) => ['projects', ws],
  project: (ws, p) => ['project', ws, p],
  tasks: (ws, p) => ['tasks', ws, p],
  task: (ws, t) => ['task', ws, t],
  myTasks: (ws) => ['my-tasks', ws],
  comments: (ws, t) => ['comments', ws, t],
  activity: (ws, t) => ['activity', ws, t],
  notifications: (ws) => ['notifications', ws],
  search: (ws, q) => ['search', ws, q],
};

const onError = (err) => toast.error(err.message);

// ---------------------------------------------------------------- workspaces & members

export const LAST_WORKSPACE_KEY = 'qs:lastWorkspace';

export function useWorkspaces({ enabled = true } = {}) {
  return useQuery({
    queryKey: keys.workspaces,
    queryFn: () => get('/workspaces').then((d) => d.workspaces),
    enabled,
  });
}

export function useWorkspace(ws) {
  return useQuery({
    queryKey: keys.workspace(ws),
    queryFn: () => get(`/workspaces/${ws}`).then((d) => d.workspace),
    enabled: Boolean(ws),
  });
}

export function useCreateWorkspace() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => post('/workspaces', body).then((d) => d.workspace),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.workspaces }),
    onError,
  });
}

export function useMembers(ws) {
  return useQuery({
    queryKey: keys.members(ws),
    queryFn: () => get(`/workspaces/${ws}/members`).then((d) => d.members),
    enabled: Boolean(ws),
  });
}

export function useInvites(ws, enabled = true) {
  return useQuery({
    queryKey: keys.invites(ws),
    queryFn: () => get(`/workspaces/${ws}/invites`).then((d) => d.invites),
    enabled: Boolean(ws) && enabled,
  });
}

export function useInvite(ws) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => post(`/workspaces/${ws}/invites`, body).then((d) => d.invite),
    onSuccess: (invite) => {
      toast.success(`Invite sent to ${invite.email}`);
      qc.invalidateQueries({ queryKey: keys.invites(ws) });
    },
    onError,
  });
}

export function useRevokeInvite(ws) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => del(`/workspaces/${ws}/invites/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.invites(ws) }),
    onError,
  });
}

export function useUpdateMemberRole(ws) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, role }) => patch(`/workspaces/${ws}/members/${userId}`, { role }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.members(ws) }),
    onError,
  });
}

export function useRemoveMember(ws) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId) => del(`/workspaces/${ws}/members/${userId}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.members(ws) }),
    onError,
  });
}

// ---------------------------------------------------------------- projects

export function useProjects(ws) {
  return useQuery({
    queryKey: keys.projects(ws),
    queryFn: () => get(`/workspaces/${ws}/projects`).then((d) => d.projects),
    enabled: Boolean(ws),
  });
}

export function useProject(ws, projectId) {
  return useQuery({
    queryKey: keys.project(ws, projectId),
    queryFn: () => get(`/workspaces/${ws}/projects/${projectId}`).then((d) => d.project),
    enabled: Boolean(ws && projectId),
  });
}

export function useCreateProject(ws) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => post(`/workspaces/${ws}/projects`, body).then((d) => d.project),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.projects(ws) }),
    onError,
  });
}

// ---------------------------------------------------------------- tasks

export function useTasks(ws, projectId) {
  return useQuery({
    queryKey: keys.tasks(ws, projectId),
    queryFn: () => get(`/workspaces/${ws}/projects/${projectId}/tasks`).then((d) => d.tasks),
    enabled: Boolean(ws && projectId),
  });
}

export function useTask(ws, taskId) {
  return useQuery({
    queryKey: keys.task(ws, taskId),
    queryFn: () => get(`/workspaces/${ws}/tasks/${taskId}`).then((d) => d.task),
    enabled: Boolean(ws && taskId),
  });
}

/** Workspace search for the ⌘K palette. Keeps the previous results on screen while typing. */
export function useSearch(ws, q) {
  return useQuery({
    queryKey: keys.search(ws, q),
    queryFn: () => get(`/workspaces/${ws}/search?q=${encodeURIComponent(q)}&limit=8`),
    enabled: Boolean(ws && q),
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}

export function useMyTasks(ws) {
  return useQuery({
    queryKey: keys.myTasks(ws),
    queryFn: () => get(`/workspaces/${ws}/my-tasks`).then((d) => d.tasks),
    enabled: Boolean(ws),
  });
}

function invalidateTaskViews(qc, ws, projectId) {
  qc.invalidateQueries({ queryKey: keys.tasks(ws, projectId) });
  qc.invalidateQueries({ queryKey: keys.projects(ws) });
  qc.invalidateQueries({ queryKey: keys.project(ws, projectId) });
  qc.invalidateQueries({ queryKey: keys.myTasks(ws) });
}

export function useCreateTask(ws, projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      post(`/workspaces/${ws}/projects/${projectId}/tasks`, body).then((d) => d.task),
    onSuccess: (task) => {
      invalidateTaskViews(qc, ws, projectId);
      if (task.parent) qc.invalidateQueries({ queryKey: keys.task(ws, task.parent) });
    },
    onError,
  });
}

/** Fields the board, list and calendar can show changed before the server answers. */
const OPTIMISTIC_FIELDS = ['title', 'status', 'priority', 'dueDate', 'labels'];

export function useUpdateTask(ws, projectId) {
  const qc = useQueryClient();
  const listKey = keys.tasks(ws, projectId);
  return useMutation({
    mutationFn: ({ id, ...body }) =>
      patch(`/workspaces/${ws}/tasks/${id}`, body).then((d) => d.task),
    // Show the change at once (e.g. a task dragged to another day in the calendar).
    onMutate: async ({ id, ...body }) => {
      const fields = Object.fromEntries(
        Object.entries(body).filter(([k]) => OPTIMISTIC_FIELDS.includes(k)),
      );
      if (!Object.keys(fields).length) return {};
      await qc.cancelQueries({ queryKey: listKey });
      const previous = qc.getQueryData(listKey);
      qc.setQueryData(listKey, (old) => old?.map((t) => (t.id === id ? { ...t, ...fields } : t)));
      return { previous };
    },
    onSuccess: (task) => {
      invalidateTaskViews(qc, ws, projectId);
      qc.invalidateQueries({ queryKey: keys.task(ws, task.id) });
      if (task.parent) qc.invalidateQueries({ queryKey: keys.task(ws, task.parent) });
    },
    onError: (err, _vars, context) => {
      if (context?.previous) qc.setQueryData(listKey, context.previous);
      onError(err);
    },
  });
}

export function useDeleteTask(ws, projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => del(`/workspaces/${ws}/tasks/${id}`),
    onSuccess: () => invalidateTaskViews(qc, ws, projectId),
    onError,
  });
}

/**
 * Drag and drop. The board already shows the new position (optimistic),
 * so on error we just refetch the real order.
 */
export function useMoveTask(ws, projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status, afterId, beforeId }) =>
      post(`/workspaces/${ws}/tasks/${id}/move`, { status, afterId, beforeId }).then((d) => d.task),
    onSuccess: (task) => {
      qc.setQueryData(keys.tasks(ws, projectId), (old) =>
        old?.map((t) => (t.id === task.id ? { ...t, ...task } : t)),
      );
      qc.invalidateQueries({ queryKey: keys.projects(ws) });
      qc.invalidateQueries({ queryKey: keys.myTasks(ws) });
    },
    onError: (err) => {
      onError(err);
      qc.invalidateQueries({ queryKey: keys.tasks(ws, projectId) });
    },
  });
}

// ---------------------------------------------------------------- comments & activity

export function useComments(ws, taskId) {
  return useQuery({
    queryKey: keys.comments(ws, taskId),
    queryFn: () => get(`/workspaces/${ws}/tasks/${taskId}/comments`).then((d) => d.comments),
    enabled: Boolean(ws && taskId),
  });
}

export function useActivity(ws, taskId) {
  return useQuery({
    queryKey: keys.activity(ws, taskId),
    queryFn: () => get(`/workspaces/${ws}/tasks/${taskId}/activity`).then((d) => d.activity),
    enabled: Boolean(ws && taskId),
  });
}

function invalidateComments(qc, ws, taskId) {
  qc.invalidateQueries({ queryKey: keys.comments(ws, taskId) });
  qc.invalidateQueries({ queryKey: ['tasks', ws] }); // comment counts on cards
}

export function useAddComment(ws, taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      post(`/workspaces/${ws}/tasks/${taskId}/comments`, { body }).then((d) => d.comment),
    onSuccess: (comment) => {
      qc.setQueryData(keys.comments(ws, taskId), (old) => (old ? [...old, comment] : [comment]));
      invalidateComments(qc, ws, taskId);
    },
    onError,
  });
}

export function useEditComment(ws, taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }) =>
      patch(`/workspaces/${ws}/comments/${id}`, { body }).then((d) => d.comment),
    onSuccess: () => invalidateComments(qc, ws, taskId),
    onError,
  });
}

export function useDeleteComment(ws, taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => del(`/workspaces/${ws}/comments/${id}`),
    onSuccess: () => invalidateComments(qc, ws, taskId),
    onError,
  });
}

// ---------------------------------------------------------------- inbox

export function useNotifications(ws) {
  return useQuery({
    queryKey: keys.notifications(ws),
    queryFn: () => get(`/me/notifications?workspaceId=${ws}&limit=50`),
    enabled: Boolean(ws),
  });
}

export function useMarkRead(ws) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => post('/me/notifications/read', { ...body, workspaceId: ws }),
    onMutate: ({ ids, all }) => {
      const now = new Date().toISOString();
      qc.setQueryData(keys.notifications(ws), (old) => {
        if (!old) return old;
        const hit = (n) => all || ids?.includes(n.id);
        const notifications = old.notifications.map((n) =>
          hit(n) && !n.readAt ? { ...n, readAt: now } : n,
        );
        return {
          ...old,
          notifications,
          unreadCount: notifications.filter((n) => !n.readAt).length,
        };
      });
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.notifications(ws) }),
  });
}
