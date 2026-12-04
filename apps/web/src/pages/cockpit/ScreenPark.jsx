// Park at a glance: entries, wait, blocks, six loading arms and the waiting area.
import React from 'react';
import {mediumName} from '../../domain/catalog.mjs';

const ARM_CLASS = {空闲: 'is-idle', 已分配: 'is-assigned', 作业中: 'is-working'};

export function ScreenPark({park, live}) {
  return (
    <section className="screen-panel screen-park">
      <h3>启明开发区 · 今日</h3>
      <div className="screen-park-row">
        <strong>
          {park.entries}
          <small>车次入园</small>
        </strong>
        <strong>
          {park.avgWait ?? '—'}
          <small>分钟平均等待</small>
        </strong>
        <strong>
          {park.blocked}
          <small>车次拦截</small>
        </strong>
      </div>
      <ul className="screen-arms" aria-label="鹤位状态">
        {live.arms.map(a => (
          <li key={a.id} className={ARM_CLASS[a.status] || ''}>
            <b>{a.id}</b>
            <span>{mediumName(a.medium)}</span>
            <small>{a.status}</small>
          </li>
        ))}
      </ul>
      <p className="screen-waiting">
        等候区 {live.waiting.length} 辆{live.waiting.length ? `：${live.waiting.slice(0, 4).join('、')}` : ''}
      </p>
    </section>
  );
}
