// Horizontal bars with the value in text; each row can open its records.
// Rows without a value show their reason instead of a zero bar.
import React from 'react';

export function BarList({rows, unit, onOpen, label}) {
  const max = Math.max(0, ...rows.map(r => Number(r.value) || 0)) || 1;
  return (
    <ul className="bar-list" aria-label={label}>
      {rows.map(r => {
        const width = r.value === null ? 0 : (Number(r.value) / max) * 100;
        const content = (
          <>
            <span className="bar-list-label">{r.label}</span>
            <span className="bar-list-track" aria-hidden="true">
              <span style={{width: `${width}%`}} />
            </span>
            <span className="bar-list-value">
              {r.value === null ? '无记录' : `${r.value} ${r.unit || unit || ''}`}
              {r.note && <small>{r.note}</small>}
            </span>
          </>
        );
        return (
          <li key={r.label}>
            {onOpen ? (
              <button
                type="button"
                className="bar-list-row"
                onClick={() => onOpen(r)}
                aria-label={`查看${r.label}明细`}
              >
                {content}
              </button>
            ) : (
              <div className="bar-list-row">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
