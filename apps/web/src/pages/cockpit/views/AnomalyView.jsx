// Violation analysis (异常分析): violations by enterprise over seven days, and the
// enterprises with the most suspected speeding, fatigue and distraction.
import React, {useMemo} from 'react';
import {ColumnChart} from '../../../components/charts/ColumnChart.jsx';
import {Panel} from '../ScreenPanels.jsx';
import {topSuspected, violationsByEnterprise, violationTotals} from '../../../domain/anomaly-view.mjs';

function TopList({title, rows}) {
  const max = Math.max(1, ...rows.map(r => r.count));
  return (
    <Panel title={title} className="wall-top">
      <ol className="wall-top-list">
        {rows.map(r => (
          <li key={r.id}>
            <i className={`rank rank-${r.rank}`}>{r.rank}</i>
            <span className="wall-top-name">{r.name}</span>
            <span className="wall-top-bar" aria-hidden="true">
              <span style={{width: `${(r.count / max) * 100}%`}} />
            </span>
            <b>次数：{r.count}</b>
          </li>
        ))}
      </ol>
    </Panel>
  );
}

export function AnomalyView({state, history}) {
  const data = useMemo(
    () => ({
      byEnterprise: violationsByEnterprise(state, history),
      totals: violationTotals(state, history),
      speeding: topSuspected(state, history, '超速'),
      fatigue: topSuspected(state, history, '疲劳'),
      distraction: topSuspected(state, history, '分心'),
    }),
    [state, history],
  );
  return (
    <div className="wall-anomaly">
      <Panel title="违章总览 · 近 7 天按企业（二级及以上）" className="wall-anomaly-chart">
        <div className="wall-totals">
          <span>
            违章总数：<b>{data.totals.total}</b> 条
          </span>
          <span>
            今日违章数据：<b>{data.totals.today}</b> 条
          </span>
        </div>
        <ColumnChart
          points={data.byEnterprise}
          unit="条"
          label="近 7 天各企业违章数"
          width={1700}
          height={330}
          showValues
        />
      </Panel>
      <div className="wall-top-row">
        <TopList title="疑似超速行驶 Top 5" rows={data.speeding} />
        <TopList title="疑似疲劳驾驶 Top 5" rows={data.fatigue} />
        <TopList title="疑似分心驾驶 Top 5" rows={data.distraction} />
      </div>
    </div>
  );
}
