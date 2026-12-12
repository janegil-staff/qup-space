// apps/mobile/src/lib/realtime.js
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { keys } from './queries';
import { getSocket } from './socket';

const RealtimeContext = createContext({ status: 'offline' });

/** Live updates for the current workspace (same events as the web app). */
export function RealtimeProvider({ workspaceId, onRemoved, children }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState('connecting');
  const connectedOnce = useRef(false);

  useEffect(() => {
    if (!workspaceId) return;
    const socket = getSocket();
    const onConnect = () => {
      setStatus('live');
      socket.emit('workspace:join', { workspaceId });
      if (connectedOnce.current) qc.invalidateQueries();
      connectedOnce.current = true;
    };
    const onDisconnect = () => setStatus('offline');
    const listKey = (task) => keys.tasks(workspaceId, String(task.project));
    const touch = (task) => {
      qc.invalidateQueries({ queryKey: keys.task(workspaceId, task.id) });
      qc.invalidateQueries({ queryKey: keys.activity(workspaceId, task.id) });
      if (task.parent) {
        qc.invalidateQueries({ queryKey: keys.task(workspaceId, String(task.parent)) });
        qc.invalidateQueries({ queryKey: listKey(task) });
      }
    };
    const handlers = {
      'task:created': ({ task }) => {
        if (!task.parent)
          qc.setQueryData(listKey(task), (old) =>
            old && !old.some((t) => t.id === task.id) ? [...old, task] : old,
          );
        touch(task);
      },
      'task:updated': ({ task }) => {
        if (!task.parent)
          qc.setQueryData(listKey(task), (old) =>
            old?.map((t) => (t.id === task.id ? { ...t, ...task } : t)),
          );
        touch(task);
      },
      'task:deleted': ({ id, parent }) => {
        qc.setQueriesData({ queryKey: ['tasks', workspaceId] }, (old) =>
          old?.filter((t) => t.id !== id),
        );
        if (parent) qc.invalidateQueries({ queryKey: keys.task(workspaceId, parent) });
      },
      'tasks:changed': () => {
        qc.invalidateQueries({ queryKey: keys.projects(workspaceId) });
        qc.invalidateQueries({ queryKey: keys.myTasks(workspaceId) });
      },
      'project:created': () => qc.invalidateQueries({ queryKey: keys.projects(workspaceId) }),
      'project:updated': ({ project }) => {
        qc.invalidateQueries({ queryKey: keys.projects(workspaceId) });
        qc.invalidateQueries({ queryKey: keys.project(workspaceId, project.id) });
      },
      'project:deleted': () => qc.invalidateQueries({ queryKey: keys.projects(workspaceId) }),
      'members:changed': () => {
        qc.invalidateQueries({ queryKey: keys.members(workspaceId) });
        qc.invalidateQueries({ queryKey: keys.workspace(workspaceId) });
      },
      'workspace:updated': () => qc.invalidateQueries({ queryKey: keys.workspaces }),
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
      'notification:new': ({ notification }) =>
        qc.invalidateQueries({ queryKey: keys.notifications(String(notification.workspace)) }),
      'workspace:deleted': () => removed('This workspace was deleted.'),
      'workspace:removed': (p) =>
        p.workspaceId === workspaceId && removed('You were removed from this workspace.'),
    };
    function removed(message) {
      Alert.alert('Workspace', message);
      qc.invalidateQueries({ queryKey: keys.workspaces });
      onRemoved?.();
    }

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    Object.entries(handlers).forEach(([e, fn]) => socket.on(e, fn));
    if (socket.connected) onConnect();
    else socket.connect();

    // Reconnect when the app comes back to the foreground.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active' && !socket.connected) socket.connect();
    });

    return () => {
      sub.remove();
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      Object.entries(handlers).forEach(([e, fn]) => socket.off(e, fn));
    };
  }, [workspaceId, qc, onRemoved]);

  return <RealtimeContext.Provider value={{ status }}>{children}</RealtimeContext.Provider>;
}

export const useRealtimeStatus = () => useContext(RealtimeContext).status;

export function useProjectPresence(projectId) {
  const [users, setUsers] = useState([]);
  useEffect(() => {
    if (!projectId) return;
    const socket = getSocket();
    const join = () =>
      socket.emit('project:join', { projectId }, (res) => res?.ok && setUsers(res.users));
    const onPresence = (p) => p.projectId === projectId && setUsers(p.users);
    socket.on('connect', join);
    socket.on('presence', onPresence);
    if (socket.connected) join();
    return () => {
      socket.emit('project:leave', { projectId });
      socket.off('connect', join);
      socket.off('presence', onPresence);
    };
  }, [projectId]);
  return users;
}
