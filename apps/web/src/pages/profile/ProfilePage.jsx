// Object profiles: opened from any enterprise, vehicle, person or county name.
import React from 'react';
import {useStore} from '../../shell/StoreProvider.jsx';
import {navigate} from '../../shell/router.js';
import {NotFound, Forbidden} from '../../shell/ErrorPages.jsx';
import {EnterpriseProfile} from './EnterpriseProfile.jsx';
import {VehicleProfile} from './VehicleProfile.jsx';
import {PersonProfile} from './PersonProfile.jsx';
import {DistrictProfile} from './DistrictProfile.jsx';
import {profileKind} from '../../domain/profiles.mjs';
import {canOpenProfile} from '../../domain/scope.mjs';

const VIEWS = {
  enterprise: EnterpriseProfile,
  vehicle: VehicleProfile,
  person: PersonProfile,
  district: DistrictProfile,
};

function exists(state, kind, id) {
  if (kind === 'enterprise') return state.enterprises.some(e => e.id === id);
  if (kind === 'vehicle') return state.vehicles.some(v => v.id === id);
  if (kind === 'person') return state.people.some(p => p.id === id);
  return state.districts.includes(id);
}

export function ProfilePage({route}) {
  const {state, history, role} = useStore();
  const id = route.id;
  const kind = id && profileKind(id);
  if (!id || !exists(state, kind, id)) return <NotFound what="画像对象" onHome={() => navigate(role.home)} />;
  if (!canOpenProfile(state, role, id)) return <Forbidden roleName={role.name} onHome={() => navigate(role.home)} />;
  const View = VIEWS[kind];
  return <View key={id} state={state} history={history} id={id} />;
}
