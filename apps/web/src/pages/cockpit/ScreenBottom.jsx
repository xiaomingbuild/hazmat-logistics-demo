// The four cost indicators along the bottom (same source as the dashboard).
import React from 'react';
import {navigate} from '../../shell/router.js';
import {changeLabel} from '../costs/IndicatorCard.jsx';

export function CostCards({indicators}) {
  return indicators.map(ind => (
    <button key={ind.key} type="button" className="screen-kpi" onClick={() => navigate('costs')}>
      <span>{ind.title}</span>
      <strong>
        {ind.current ?? '—'}
        <small>{ind.unit}</small>
      </strong>
      <em className={ind.better ? 'is-better' : ''}>{changeLabel(ind)}</em>
      {ind.peer && <small className="screen-benchmark">对标城市：{ind.peer.text}（非示例市数据）</small>}
    </button>
  ));
}
