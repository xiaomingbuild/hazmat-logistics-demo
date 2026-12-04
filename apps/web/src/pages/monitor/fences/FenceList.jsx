// Fence list: kind, time window, vehicles inside now, enable / disable, delete.
import React from 'react';
import {Button, Popconfirm} from 'antd';
import {Status} from '../../../../design-system/theme.jsx';
import {FENCE_KINDS} from '../../../domain/fences.mjs';

export function FenceList({fences, counts, selectedId, onSelect, operable, onToggle, onRemove}) {
  return (
    <ul className="fence-list" aria-label="电子围栏">
      {fences.map(f => (
        <li key={f.id} className={f.id === selectedId ? 'is-selected' : ''}>
          <button type="button" className="fence-pick" onClick={() => onSelect(f.id)}>
            <span className="fence-head">
              <strong>{f.name}</strong>
              <Status value={f.enabled ? '已启用' : '已停用'} />
            </span>
            <span className="fence-meta">
              {f.kind} · {f.window} · {FENCE_KINDS[f.kind]}
            </span>
            <span className="fence-meta">当前区域内 {counts[f.id]} 辆</span>
          </button>
          {!f.builtIn && operable && (
            <span className="fence-actions">
              <Button size="small" onClick={() => onToggle(f)}>
                {f.enabled ? '停用' : '启用'}
              </Button>
              <Popconfirm title={`删除「${f.name}」？`} okText="删除" cancelText="取消" onConfirm={() => onRemove(f)}>
                <Button size="small" danger>
                  删除
                </Button>
              </Popconfirm>
            </span>
          )}
          {f.builtIn && <span className="fence-meta">内置：签发闸门按此校验报备路线</span>}
        </li>
      ))}
    </ul>
  );
}
