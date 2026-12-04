// A name, plate or district that opens its profile. Falls back to plain text when
// the current role may not open profiles.
import React from 'react';
import {useStore} from '../shell/StoreProvider.jsx';
import {navigate} from '../shell/router.js';
import {canOpenProfile} from '../domain/scope.mjs';

export function EntityLink({id, children}) {
  const {state, role} = useStore();
  if (!id || !canOpenProfile(state, role, id)) return <>{children}</>;
  return (
    <button type="button" className="entity-link" onClick={() => navigate('profile', id)}>
      {children}
    </button>
  );
}
