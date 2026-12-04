// Waybill issuance: list, create / edit and detail views on one route.
import React from 'react';
import {WaybillList} from './WaybillList.jsx';
import {WaybillForm} from './WaybillForm.jsx';
import {WaybillDetail} from './WaybillDetail.jsx';

export function WaybillsPage({page, route}) {
  if (route.id === 'new') return <WaybillForm page={page} />;
  if (route.id && route.query.edit) return <WaybillForm page={page} waybillId={route.id} />;
  if (route.id) return <WaybillDetail page={page} waybillId={route.id} />;
  return <WaybillList page={page} />;
}
