// Holds the demo state, the current demo role and the derived 30-day history.
// Every change goes through `update`, which persists to local storage.
import React, {createContext, useCallback, useContext, useEffect, useMemo, useRef, useState} from 'react';
import {applyUpdate, loadState, resetState, saveState, STORAGE_KEY} from '../data/store.mjs';
import {buildHistory} from '../data/history.mjs';
import {roleById} from '../domain/roles.mjs';

const ROLE_KEY = 'hz-demo-role';
const StoreContext = createContext(null);

function readRole() {
  try {
    return roleById(localStorage.getItem(ROLE_KEY)).id;
  } catch {
    return 'R1';
  }
}

export function StoreProvider({children}) {
  const [state, setState] = useState(() => loadState());
  const [roleId, setRoleIdState] = useState(readRole);
  const [epoch, setEpoch] = useState(0);
  const current = useRef(state);

  const commit = useCallback(next => {
    current.current = next;
    setState(next);
    saveState(next);
  }, []);

  // Throws when the updater rejects the action; the caller shows the reason.
  const update = useCallback(
    (updater, label) => {
      const {state: next, result} = applyUpdate(current.current, updater, label);
      commit(next);
      return result;
    },
    [commit],
  );

  const reset = useCallback(() => {
    const fresh = resetState();
    current.current = fresh;
    setState(fresh);
    setEpoch(e => e + 1);
  }, []);

  const setRole = useCallback(id => {
    setRoleIdState(id);
    try {
      localStorage.setItem(ROLE_KEY, id);
    } catch {
      // Role memory is a convenience; the demo works without it.
    }
  }, []);

  // Another window of the demo changed the state: follow it.
  useEffect(() => {
    const onStorage = event => {
      if (event.key !== STORAGE_KEY) return;
      const next = loadState();
      current.current = next;
      setState(next);
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // History depends on master data only; rebuild it after a reset.
  const history = useMemo(() => buildHistory(current.current), [epoch]);
  const role = roleById(roleId);
  const value = useMemo(
    () => ({state, update, reset, role, setRole, history}),
    [state, update, reset, role, setRole, history],
  );
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const value = useContext(StoreContext);
  if (!value) throw new Error('useStore must be used inside StoreProvider');
  return value;
}
