// A dashboard stat tile: label, big figure with unit, a change line that always
// says the change in words (the arrow and tone only reinforce it), and an
// optional trend or note underneath. Clickable when it opens details.
import React from 'react';
import {ArrowDownOutlined, ArrowUpOutlined} from '@ant-design/icons';

function Delta({delta}) {
  if (!delta) return null;
  const Icon = delta.dir === 'down' ? ArrowDownOutlined : delta.dir === 'up' ? ArrowUpOutlined : null;
  return (
    <span className={`stat-delta is-${delta.tone || 'neutral'}`}>
      {Icon && <Icon aria-hidden="true" />}
      {delta.text}
    </span>
  );
}

export function StatTile({label, value, unit, delta, badge, tone, children, onClick}) {
  const body = (
    <>
      <span className="stat-head">
        <span className="stat-label">{label}</span>
        {badge}
      </span>
      <span className="stat-value">
        <strong>{value}</strong>
        {unit && <small>{unit}</small>}
      </span>
      <Delta delta={delta} />
      {children && <span className="stat-extra">{children}</span>}
    </>
  );
  const className = `stat-tile${tone ? ` is-${tone}` : ''}`;
  if (!onClick) return <div className={className}>{body}</div>;
  return (
    <button type="button" className={`${className} is-link`} onClick={onClick}>
      {body}
    </button>
  );
}
