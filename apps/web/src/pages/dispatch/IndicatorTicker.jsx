// A ticker of today's key indicators under the top bar; the list is drawn twice
// so the scroll loops without a gap. It stops when the pointer is over it.
import React from 'react';

function Items({items, hidden}) {
  return (
    <ul className="dsp-ticker-row" aria-hidden={hidden || undefined}>
      {items.map(i => (
        <li key={i.label}>
          <span>{i.label}</span>
          <strong>{i.value}</strong>
          <small>{i.unit}</small>
        </li>
      ))}
    </ul>
  );
}

export function IndicatorTicker({items}) {
  return (
    <div className="dsp-ticker" aria-label="今日关键指标">
      <div className="dsp-ticker-track">
        <Items items={items} />
        <Items items={items} hidden />
      </div>
    </div>
  );
}
