// apps/mobile/src/lib/workspace.js
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useWorkspaces } from './queries';
import { getItem, setItem } from './storage';

const KEY = 'qs.workspaceId';
const WorkspaceContext = createContext(null);

/** The workspace the app is showing. Remembered between launches. */
export function WorkspaceProvider({ children }) {
  const { data: workspaces, isLoading } = useWorkspaces();
  const [workspaceId, setId] = useState(null);

  useEffect(() => {
    if (!workspaces?.length) return;
    (async () => {
      const saved = await getItem(KEY);
      setId((current) => {
        const valid = (id) => id && workspaces.some((w) => w.id === id);
        if (valid(current)) return current;
        return valid(saved) ? saved : workspaces[0].id;
      });
    })();
  }, [workspaces]);

  const setWorkspaceId = useCallback((id) => {
    setId(id);
    setItem(KEY, id);
  }, []);

  const workspace = workspaces?.find((w) => w.id === workspaceId) ?? null;
  return (
    <WorkspaceContext.Provider
      value={{ workspaceId, workspace, workspaces: workspaces ?? [], setWorkspaceId, isLoading }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useCurrentWorkspace() {
  return useContext(WorkspaceContext);
}
