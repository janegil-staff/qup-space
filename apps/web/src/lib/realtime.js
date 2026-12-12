// apps/web/src/lib/realtime.js
'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { keys } from './queries';
import { getSocket } from './socket';

const RealtimeContext = createContext({ status: 'offline' });

/**
 * Connects to the API's Socket.IO server for one workspace and keeps the
 * TanStack Query cache in sync with changes made by other people.
 */
export function RealtimeProvider({ workspaceId, children }) {
  const qc = useQueryClient();
  const router = useRouter();
  const [status, setStatus] = useState('connecting');
  const connectedOnce = useRef(false);

  useEffect(() => {
    const socket = getSocket();

    const join = () => socket.emit('workspace:join', { workspaceId });

    const onConnect = () => {
      setStatus('live');
      join();
      // After a reconnect we may have missed events: refetch what's on screen.
      if (connectedOnce.current) qc.invalidateQueries();
      connectedOnce.current = true;
    };
    const onDisconnect = () => setStatus('offline');

    const listKey = (task) => keys.tasks(workspaceId, String(task.project));
    const touchTask = (task) => {
      qc.invalidateQueries({ queryKey: keys.task(workspaceId, task.id) });
      qc.invalidateQueries({ queryKey: keys.activity(workspaceId, task.id) });
      if (task.parent) {
        qc.invalidateQueries({ queryKey: keys.task(workspaceId, String(task.parent)) });
        qc.invalidateQueries({ queryKey: listKey(task) }); // subtask counts
      }
    };

    const handlers = {
      'task:created': ({ task }) => {
        if (!task.parent) {
          qc.setQueryData(listKey(task), (old) =>
            old && !old.some((t) => t.id === task.id) ? [...old, task] : old,
          );
        }
        touchTask(task);
      },
      'task:updated': ({ task }) => {
        if (!task.parent) {
          qc.setQueryData(listKey(task), (old) =>
            old?.map((t) => (t.id === task.id ? { ...t, ...task } : t)),
          );
        }
        touchTask(task);
      },
      'task:deleted': ({ id, parent }) => {
        qc.setQueriesData({ queryKey: ['tasks', workspaceId] }, (old) =>
          old?.filter((t) => t.id !== id),
        );
        qc.removeQueries({ queryKey: keys.task(workspaceId, id) });
        if (parent) qc.invalidateQueries({ queryKey: keys.task(workspaceId, parent) });
      },
      'tasks:changed': () => {
        qc.invalidateQueries({ queryKey: keys.projects(workspaceId) });
        qc.invalidateQueries({ queryKey: ['project', workspaceId] });
        qc.invalidateQueries({ queryKey: keys.myTasks(workspaceId) });
      },
      'project:created': () => qc.invalidateQueries({ queryKey: keys.projects(workspaceId) }),
      'project:updated': ({ project }) => {
        qc.invalidateQueries({ queryKey: keys.projects(workspaceId) });
        qc.invalidateQueries({ queryKey: keys.project(workspaceId, project.id) });
      },
      'project:deleted': ({ id }) => {
        qc.invalidateQueries({ queryKey: keys.projects(workspaceId) });
        qc.removeQueries({ queryKey: keys.project(workspaceId, id) });
      },
      'members:changed': () => {
        qc.invalidateQueries({ queryKey: keys.members(workspaceId) });
        qc.invalidateQueries({ queryKey: keys.invites(workspaceId) });
        qc.invalidateQueries({ queryKey: keys.workspace(workspaceId) });
      },
      'workspace:updated': () => {
        qc.invalidateQueries({ queryKey: keys.workspace(workspaceId) });
        qc.invalidateQueries({ queryKey: keys.workspaces });
      },
      'comment:created': ({ taskId }) => {
        qc.invalidateQueries({ queryKey: keys.comments(workspaceId, taskId) });
        qc.invalidateQueries({ queryKey: ['tasks', workspaceId] });
      },
      'comment:updated': ({ taskId }) =>
        qc.invalidateQueries({ queryKey: keys.comments(workspaceId, taskId) }),
      'comment:deleted': ({ taskId }) => {
        qc.invalidateQueries({ queryKey: keys.comments(workspaceId, taskId) });
        qc.invalidateQueries({ queryKey: ['tasks', workspaceId] });
      },
      'notification:new': ({ notification }) => {
        qc.invalidateQueries({ queryKey: keys.notifications(String(notification.workspace)) });
        if (String(notification.workspace) !== workspaceId) return;
        toast(notification.title, {
          description: notification.body,
          action: notification.data?.projectId
            ? {
                label: 'Open',
                onClick: () =>
                  router.push(
                    `/w/${workspaceId}/projects/${notification.data.projectId}?task=${notification.data.taskId}`,
                  ),
              }
            : undefined,
        });
      },
      'workspace:deleted': () => leave('This workspace was deleted.'),
      'workspace:removed': (payload) =>
        payload.workspaceId === workspaceId && leave('You were removed from this workspace.'),
    };

    function leave(message) {
      toast.info(message);
      qc.invalidateQueries({ queryKey: keys.workspaces });
      router.replace('/app');
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    Object.entries(handlers).forEach(([event, fn]) => socket.on(event, fn));

    if (socket.connected) onConnect();
    else socket.connect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      Object.entries(handlers).forEach(([event, fn]) => socket.off(event, fn));
    };
  }, [workspaceId, qc, router]);

  return <RealtimeContext.Provider value={{ status }}>{children}</RealtimeContext.Provider>;
}

export function useRealtimeStatus() {
  return useContext(RealtimeContext).status;
}

/** Joins a project's room while mounted and returns who else is viewing it. */
export function useProjectPresence(projectId) {
  const [users, setUsers] = useState([]);

  useEffect(() => {
    if (!projectId) return;
    const socket = getSocket();
    const join = () =>
      socket.emit('project:join', { projectId }, (res) => res?.ok && setUsers(res.users));
    const onPresence = (payload) => payload.projectId === projectId && setUsers(payload.users);

    socket.on('connect', join);
    socket.on('presence', onPresence);
    if (socket.connected) join();

    return () => {
      socket.emit('project:leave', { projectId });
      socket.off('connect', join);
      socket.off('presence', onPresence);
      setUsers([]);
    };
  }, [projectId]);

  return users;
}
