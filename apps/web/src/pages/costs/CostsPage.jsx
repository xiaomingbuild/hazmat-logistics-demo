// Cost-reduction dashboard: the year-end account. A headline row of the four
// indicators with baselines (change in words, 30-day trend), violation trends
// against their baselines, the baseline countdown for the two still waiting,
// then every indicator's definition, source, calculation and drill-down.
import React, {useMemo, useState} from 'react';
import {Button} from 'antd';
import {FileTextOutlined} from '@ant-design/icons';
import {navigate} from '../../shell/router.js';
import {useStore} from '../../shell/StoreProvider.jsx';
import {PageHeading} from '../../components/PageHeading.jsx';
import {IndicatorCard} from './IndicatorCard.jsx';
import {IndicatorDrawer} from './IndicatorDrawer.jsx';
import {CostHero} from './CostHero.jsx';
import {CostTrends} from './CostTrends.jsx';
import {BaselinePanel} from './BaselinePanel.jsx';
import {computeIndicators, PERIOD_DAYS} from '../../domain/indicators.mjs';
import {dailySeries, movingAverage} from '../../domain/drilldown.mjs';
import {formatTime} from '../../domain/time.mjs';

export function CostsPage({page}) {
  const {state, history} = useStore();
  const [open, setOpen] = useState(null);
  const indicators = useMemo(() => computeIndicators(state, history), [state, history]);
  const ready = indicators.filter(i => !i.pendingBaseline);
  const pending = indicators.filter(i => i.pendingBaseline);
  const drilled = indicators.find(i => i.key === open);
  const trends = useMemo(
    () => Object.fromEntries(indicators.map(i => [i.key, movingAverage(dailySeries(state, history, i))])),
    [state, history, indicators],
  );
  const rates = ready.filter(i => i.key === 'fatigue' || i.key === 'speeding');
  return (
    <>
      <PageHeading
        title={page.title}
        subtitle={`统计区间：近 ${PERIOD_DAYS} 天（含今日实时，截至 ${formatTime(state.now)}）· 演示数据`}
        extra={
          <Button icon={<FileTextOutlined />} onClick={() => navigate('reports')}>
            生成月报 / 季报
          </Button>
        }
      />
      <CostHero indicators={ready} trends={trends} onDrill={setOpen} />
      <div className="dash-row">
        <CostTrends items={rates.map(ind => ({ind, points: trends[ind.key]}))} />
        <BaselinePanel indicators={pending} now={state.now} />
      </div>
      <h5 className="kpi-group-title">指标口径、基线与计算明细</h5>
      <div className="kpi-grid">
        {[...ready, ...pending].map(ind => (
          <IndicatorCard key={ind.key} ind={ind} onDrill={i => setOpen(i.key)} />
        ))}
      </div>
      {drilled && <IndicatorDrawer state={state} history={history} ind={drilled} onClose={() => setOpen(null)} />}
    </>
  );
}
