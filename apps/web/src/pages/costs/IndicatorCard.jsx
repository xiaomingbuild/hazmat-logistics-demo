// One indicator card: definition, source, baseline, current value and change,
// the benchmark city, the calculation and a drill-down entry.
import React from 'react';
import {Button, Collapse} from 'antd';
import {ArrowDownOutlined, ArrowUpOutlined} from '@ant-design/icons';
import {PhaseBadge} from '../../components/PhaseBadge.jsx';
import {BasisTag, BenchmarkNote} from '../../components/BasisTag.jsx';

export function changeLabel(ind) {
  if (ind.pendingBaseline) return '基线采集中';
  if (ind.changeText) return ind.changeText;
  if (ind.change === null) return '—';
  const n = Math.abs(Math.round(ind.change * 10) / 10);
  return ind.change < 0 ? `较基线下降 ${n}%` : `较基线上升 ${n}%`;
}

function Change({ind}) {
  const label = changeLabel(ind);
  if (ind.pendingBaseline) return <span className="kpi-change is-pending">{label}</span>;
  const Icon = ind.change !== null && ind.change < 0 ? ArrowDownOutlined : ArrowUpOutlined;
  return (
    <span className={`kpi-change ${ind.better ? 'is-better' : 'is-worse'}`}>
      {ind.change !== null && <Icon aria-hidden="true" />}
      {label}
    </span>
  );
}

export function IndicatorCard({ind, onDrill}) {
  const value = ind.current === null ? '—' : ind.current;
  return (
    <article className={`surface kpi-card${ind.pendingBaseline ? ' is-pending' : ''}`}>
      <header className="kpi-head">
        <h5>{ind.title}</h5>
        <PhaseBadge phase={ind.phase} />
      </header>
      <div className="kpi-value">
        <strong>{value}</strong>
        <span>{ind.unit}</span>
      </div>
      <Change ind={ind} />
      <dl className="kpi-facts">
        <dt>口径</dt>
        <dd>{ind.definition}</dd>
        <dt>数据来源</dt>
        <dd>{ind.source}</dd>
        <dt>基线</dt>
        <dd>
          {ind.baseline === null ? '基线采集中' : `${ind.baseline} ${ind.unit}`}
          <BasisTag source={ind.baselineNote} label="基线说明" />
        </dd>
      </dl>
      {ind.peer ? (
        <BenchmarkNote text={ind.peer.text} source={ind.peer.source} />
      ) : (
        <span className="benchmark-note">对标城市：暂无可直接对比的口径</span>
      )}
      <Collapse
        size="small"
        ghost
        items={[
          {
            key: 'p',
            label: '计算过程',
            children: (
              <ol className="kpi-process">
                {ind.process.map(p => (
                  <li key={p}>{p}</li>
                ))}
              </ol>
            ),
          },
        ]}
      />
      {ind.drillType && (
        <Button type="link" className="kpi-drill" onClick={() => onDrill(ind)}>
          下钻明细
        </Button>
      )}
    </article>
  );
}
