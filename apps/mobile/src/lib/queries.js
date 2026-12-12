// apps/mobile/src/lib/queries.js
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
