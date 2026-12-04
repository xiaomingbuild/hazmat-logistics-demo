// Floating narration card for the presenter (narration mode only). Business pages
// stay free of documentation notes; this card carries them.
import React from 'react';
import {Button} from 'antd';
import {CloseOutlined, SoundOutlined} from '@ant-design/icons';
import {NARRATION, PLANNED_NARRATION} from './narration.js';

export function NarrationPanel({page, onClose}) {
  if (!page) return null;
  const points = NARRATION[page.key] || (page.planned ? PLANNED_NARRATION : null);
  if (!points) return null;
  return (
    <aside className="narration" aria-label="讲解要点">
      <header>
        <SoundOutlined aria-hidden="true" />
        <strong>讲解要点 · {page.title}</strong>
        <Button type="text" size="small" icon={<CloseOutlined />} aria-label="关闭讲解模式" onClick={onClose} />
      </header>
      <ul>
        {points.map(p => (
          <li key={p}>{p}</li>
        ))}
      </ul>
    </aside>
  );
}
