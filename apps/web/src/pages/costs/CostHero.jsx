// The headline row of the cost dashboard: one big tile per indicator that can
// already be reported, with its change from the baseline in words and its daily
// trend (7-day average). A tile opens the indicator's drill-down.
import React from 'react';
import {StatTile} from '../../components/StatTile.jsx';
import {Sparkline} from '../../components/charts/Sparkline.jsx';
import {PhaseBadge} from '../../components/PhaseBadge.jsx';
import {changeLabel} from './IndicatorCard.jsx';

function deltaOf(ind) {
  const dir = ind.change === null ? null : ind.change < 0 ? 'down' : 'up';
  return {text: changeLabel(ind), dir, tone: ind.better ? 'better' : 'worse'};
}

export function CostHero({indicators, trends, onDrill}) {
  return (
    <div className="stat-row">
      {indicators.map(ind => (
        <StatTile
          key={ind.key}
          label={ind.title}
          value={ind.current === null ? '—' : ind.current}
          unit={ind.unit}
          delta={deltaOf(ind)}
          badge={<PhaseBadge phase={ind.phase} />}
          onClick={ind.drillType ? () => onDrill(ind.key) : undefined}
        >
          {trends[ind.key]?.length > 1 ? (
            <Sparkline points={trends[ind.key]} label={`${ind.title}近 30 天走势`} />
          ) : (
            <span className="stat-note">基线 {ind.baseline === null ? '采集中' : `${ind.baseline} ${ind.unit}`}</span>
          )}
        </StatTile>
      ))}
    </div>
  );
}
