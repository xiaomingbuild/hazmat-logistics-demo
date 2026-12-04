// Alert level: each level has its own icon shape and wording (提示 / 干预 / 联动),
// so the level reads correctly without colour.
import React from 'react';
import {AlertOutlined, InfoCircleOutlined, WarningOutlined} from '@ant-design/icons';
import {LEVELS} from '../domain/alerts.mjs';

const ICONS = {info: InfoCircleOutlined, warning: WarningOutlined, alert: AlertOutlined};

export function LevelBadge({level}) {
  const def = LEVELS[level];
  if (!def) return '—';
  const Icon = ICONS[def.icon];
  return (
    <span className={`level-badge level-${level}`}>
      <Icon aria-hidden="true" />
      {def.name} · {def.label}
    </span>
  );
}
