// Vehicle list beside the map, filtered by code colour, enterprise and state.
import React from 'react';
import {Input, Select} from 'antd';
import {CodeBadge} from '../../components/CodeBadge.jsx';
import {enterpriseName} from '../../domain/lookup.mjs';

const STATES = ['全部状态', '在途', '停车', '装卸', '离线'];
const CODES = ['全部码色', '绿', '黄', '红'];

export function filterVehicles(vehicles, f) {
  return vehicles.filter(
    v =>
      (f.code === '全部码色' || v.code === f.code) &&
      (f.state === '全部状态' || v.state === f.state) &&
      (f.enterprise === '全部企业' || v.enterpriseId === f.enterprise) &&
      (!f.keyword || v.plate.includes(f.keyword.trim())),
  );
}

export function VehicleFilters({state, filters, onChange, enterprises}) {
  const set = key => value => onChange({...filters, [key]: value});
  return (
    <div className="vehicle-filters">
      <Input.Search
        aria-label="检索车牌"
        placeholder="车牌"
        allowClear
        defaultValue={filters.keyword}
        onSearch={set('keyword')}
      />
      <Select
        aria-label="码色"
        value={filters.code}
        onChange={set('code')}
        options={CODES.map(v => ({value: v, label: v === '全部码色' ? v : `${v}码`}))}
      />
      <Select
        aria-label="状态"
        value={filters.state}
        onChange={set('state')}
        options={STATES.map(value => ({value}))}
      />
      {enterprises.length > 1 && (
        <Select
          aria-label="企业"
          value={filters.enterprise}
          onChange={set('enterprise')}
          options={[{value: '全部企业'}, ...enterprises.map(e => ({value: e.id, label: enterpriseName(state, e.id)}))]}
        />
      )}
    </div>
  );
}

export function VehicleList({state, vehicles, selectedId, onSelect, alarmed}) {
  return (
    <ul className="vehicle-list" aria-label="车辆列表">
      {vehicles.slice(0, 80).map(v => (
        <li key={v.id}>
          <button type="button" className={v.id === selectedId ? 'is-selected' : ''} onClick={() => onSelect(v.id)}>
            <span className="vehicle-list-head">
              <strong>{v.plate}</strong>
              <CodeBadge code={v.code} />
            </span>
            <span className="vehicle-list-meta">
              {v.state}
              {v.state === '在途' ? ` · ${v.speed} km/h` : ''} · {enterpriseName(state, v.enterpriseId, '部级下发')}
              {alarmed.has(v.id) && <em className="vehicle-list-alarm"> · 有未处置报警</em>}
            </span>
          </button>
        </li>
      ))}
      {vehicles.length > 80 && <li className="save-state">另有 {vehicles.length - 80} 辆，请用筛选缩小范围</li>}
      {!vehicles.length && <li className="save-state">没有符合条件的车辆</li>}
    </ul>
  );
}
