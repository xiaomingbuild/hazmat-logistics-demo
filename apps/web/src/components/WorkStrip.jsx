// A strip of labelled figures at the top of a work view.
import React from 'react';

export function WorkStrip({cells, label}) {
  return (
    <div className="work-strip" role="group" aria-label={label}>
      {cells.map(([name, value]) => (
        <div className="work-strip-item" key={name}>
          <span>{name}</span>
          <strong>{value}</strong>
        </div>
      ))}
    </div>
  );
}
