// Credit codes of drivers and vehicles, and enterprises by monthly risk, as
// stacked bars with every count in words. Green / yellow / red here mean the
// credit code only; the risk bar uses the neutral categorical colours.
import React from 'react';

const CODES = [
  ['绿', 'green'],
  ['黄', 'yellow'],
  ['红', 'red'],
];
const RISKS = [
  ['低', 'c5'],
  ['中', 'c2'],
  ['高', 'c4'],
];

function Stack({title, counts, parts, unit, suffix}) {
  const total = parts.reduce((s, [k]) => s + counts[k], 0) || 1;
  return (
    <div className="dsp-stack">
      <span className="dsp-stack-head">
        {title}
        <small>
          共 {total} {unit}
        </small>
      </span>
      <span className="dsp-stack-bar" aria-hidden="true">
        {parts.map(([k, cls]) => (
          <span key={k} className={`is-${cls}`} style={{width: `${(counts[k] / total) * 100}%`}} />
        ))}
      </span>
      <span className="dsp-stack-legend">
        {parts.map(([k, cls]) => (
          <span key={k}>
            <i className={`is-${cls}`} aria-hidden="true" />
            {k}
            {suffix} {counts[k]}
          </span>
        ))}
      </span>
    </div>
  );
}

export function CodeRiskBars({panels, onOpen}) {
  return (
    <section className="dsp-panel dsp-codes">
      <h2>
        信用码与企业风险
        <button type="button" className="dsp-link" onClick={() => onOpen('credit')}>
          查看信用码
        </button>
      </h2>
      <Stack title="驾驶员信用码" counts={panels.drivers} parts={CODES} unit="人" suffix="码" />
      <Stack title="车辆信用码" counts={panels.vehicles} parts={CODES} unit="辆" suffix="码" />
      <Stack title="企业月度风险" counts={panels.risk} parts={RISKS} unit="家" suffix="风险" />
    </section>
  );
}
