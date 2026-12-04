// Violation rates over the last 30 days (7-day average) against their baselines:
// the line under the baseline is the reduction the year-end account reports.
import React from 'react';
import {LineChart} from '../../components/charts/LineChart.jsx';

export function CostTrends({items}) {
  return (
    <section className="surface dash-card">
      <h3 className="dash-card-title">违章率走势对比基线</h3>
      <p className="dash-card-note">近 30 天，7 日滑动平均；虚线为上线前基线，线在基线下方即为降幅。</p>
      <div className="dash-two">
        {items.map(({ind, points}) => (
          <figure key={ind.key} className="dash-trend">
            <figcaption>
              {ind.title.replace('降幅', '')}
              <strong>
                {ind.current} <small>{ind.unit}</small>
              </strong>
            </figcaption>
            <LineChart
              points={points}
              unit={ind.unit}
              label={`${ind.title}走势`}
              labelEvery={7}
              thresholds={[{value: ind.baseline, label: `基线 ${ind.baseline}`, className: 'is-warn'}]}
            />
          </figure>
        ))}
      </div>
    </section>
  );
}
