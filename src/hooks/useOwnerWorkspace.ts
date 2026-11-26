import { useEffect, useState } from 'react';
import { getOrCreateWorkspace } from '@/lib/workspace';

export type OwnerState =
  | { status: 'signedOut' }
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; token: string };

interface LoadedOwner {
  userId: string;
  state: OwnerState;
}

export function useOwnerWorkspace(userId: string | null) {
  const [loaded, setLoaded] = useState<LoadedOwner | null>(null);

  useEffect(() => {
    if (!userId) return;
    let active = true;

    getOrCreateWorkspace().then(
      (workspace) => {
        if (active) setLoaded({ userId, state: { status: 'ready', token: workspace.invite_token } });
      },
      () => {
        if (active) setLoaded({ userId, state: { status: 'error' } });
      }
    );

    return () => {
      active = false;
    };
  }, [userId]);

  const state: OwnerState = !userId
    ? { status: 'signedOut' }
    : loaded && loaded.userId === userId
      ? loaded.state
      : { status: 'loading' };

  const setToken = (token: string) => {
    if (!userId) return;
    setLoaded({ userId, state: { status: 'ready', token } });
  };

  return { state, setToken };
}

export type OwnerWorkspace = ReturnType<typeof useOwnerWorkspace>;
