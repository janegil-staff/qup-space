// apps/mobile/src/lib/queries.js
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';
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
  blocks: ['blocks'],
};

const onError = (err) => Alert.alert('Something went wrong', err.message);

export function useNotificationSettings() {
  return useQuery({
    queryKey: ['notification-settings'],
    queryFn: () => get('/me/notification-settings').then((d) => d.settings),
  });
}

/** Flips a setting immediately, then saves it. */
export function useUpdateNotificationSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => patch('/me/notification-settings', body).then((d) => d.settings),
    onMutate: (body) => qc.setQueryData(['notification-settings'], (old) => ({ ...old, ...body })),
    onSuccess: (settings) => qc.setQueryData(['notification-settings'], settings),
    onError: (err) => {
      onError(err);
      qc.invalidateQueries({ queryKey: ['notification-settings'] });
    },
  });
}

export function useWorkspaces() {
  return useQuery({
    queryKey: keys.workspaces,
    queryFn: () => get('/workspaces').then((d) => d.workspaces),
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

export function useInvite(ws) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) => post(`/workspaces/${ws}/invites`, body).then((d) => d.invite),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.invites(ws) }),
  });
}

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
  });
}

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

/** Workspace search. Keeps the previous results on screen while typing. */
export function useSearch(ws, q) {
  return useQuery({
    queryKey: keys.search(ws, q),
    queryFn: () => get(`/workspaces/${ws}/search?q=${encodeURIComponent(q)}&limit=12`),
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

function invalidateTaskViews(qc, ws, projectId, task) {
  qc.invalidateQueries({ queryKey: keys.tasks(ws, projectId) });
  qc.invalidateQueries({ queryKey: keys.projects(ws) });
  qc.invalidateQueries({ queryKey: keys.project(ws, projectId) });
  qc.invalidateQueries({ queryKey: keys.myTasks(ws) });
  if (task?.id) qc.invalidateQueries({ queryKey: keys.task(ws, task.id) });
  if (task?.parent) qc.invalidateQueries({ queryKey: keys.task(ws, String(task.parent)) });
}

export function useCreateTask(ws, projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      post(`/workspaces/${ws}/projects/${projectId}/tasks`, body).then((d) => d.task),
    onSuccess: (task) => invalidateTaskViews(qc, ws, projectId, task),
    onError,
  });
}

/** Updates the cached task immediately, then saves. */
export function useUpdateTask(ws, projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }) =>
      patch(`/workspaces/${ws}/tasks/${id}`, body).then((d) => d.task),
    onMutate: ({ id, ...body }) => {
      qc.setQueryData(keys.task(ws, id), (old) => (old ? { ...old, ...body } : old));
    },
    onSuccess: (task) => invalidateTaskViews(qc, ws, projectId, task),
    onError: (err, vars) => {
      onError(err);
      qc.invalidateQueries({ queryKey: keys.task(ws, vars.id) });
    },
  });
}

export function useMoveTask(ws, projectId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }) =>
      post(`/workspaces/${ws}/tasks/${id}/move`, { status }).then((d) => d.task),
    onMutate: ({ id, status }) => {
      qc.setQueryData(keys.tasks(ws, projectId), (old) =>
        old?.map((t) => (t.id === id ? { ...t, status, order: Number.MAX_SAFE_INTEGER } : t)),
      );
    },
    onSuccess: (task) => invalidateTaskViews(qc, ws, projectId, task),
    onError: (err) => {
      onError(err);
      qc.invalidateQueries({ queryKey: keys.tasks(ws, projectId) });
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

// ---------------------------------------------------------------- comments, activity, inbox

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

export function useAddComment(ws, taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body) =>
      post(`/workspaces/${ws}/tasks/${taskId}/comments`, { body }).then((d) => d.comment),
    onSuccess: (comment) => {
      qc.setQueryData(keys.comments(ws, taskId), (old) => (old ? [...old, comment] : [comment]));
      qc.invalidateQueries({ queryKey: ['tasks', ws] });
    },
    onError,
  });
}

export function useEditComment(ws, taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }) => patch(`/workspaces/${ws}/comments/${id}`, { body }),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.comments(ws, taskId) }),
    onError,
  });
}

export function useDeleteComment(ws, taskId) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id) => del(`/workspaces/${ws}/comments/${id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.comments(ws, taskId) });
      qc.invalidateQueries({ queryKey: ['tasks', ws] });
    },
    onError,
  });
}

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
        const notifications = old.notifications.map((n) =>
          (all || ids?.includes(n.id)) && !n.readAt ? { ...n, readAt: now } : n,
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

// ---------------------------------------------------------------- reporting and blocking

export function useBlocks() {
  return useQuery({
    queryKey: keys.blocks,
    queryFn: () => get('/me/blocks').then((d) => d.blocks),
  });
}

export function useBlockUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId) => post('/me/blocks', { userId }).then((d) => d.block),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.blocks });
      qc.invalidateQueries({ queryKey: ['comments'] });
    },
    onError,
  });
}

export function useUnblockUser() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (userId) => del(`/me/blocks/${userId}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.blocks });
      qc.invalidateQueries({ queryKey: ['comments'] });
    },
    onError,
  });
}

export function useReport(ws) {
  return useMutation({
    mutationFn: (body) => post(`/workspaces/${ws}/reports`, body).then((d) => d.report),
    onError,
  });
}
