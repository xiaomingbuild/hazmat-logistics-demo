// Drill-down: daily trend against the baseline, then by district / enterprise /
// time band, then the records behind the chosen group.
import React, {useMemo, useState} from 'react';
import {Drawer, Empty, Segmented, Table} from 'antd';
import {tokens} from '../../../design-system/theme.jsx';
import {BarList} from '../../components/charts/BarList.jsx';
import {ColumnChart} from '../../components/charts/ColumnChart.jsx';
import {dailySeries, dimensionsFor, drill} from '../../domain/drilldown.mjs';
import {enterpriseName} from '../../domain/lookup.mjs';
import {changeLabel} from './IndicatorCard.jsx';

function columnsFor(state, ind) {
  const ent = r => enterpriseName(state, r.enterpriseId, '区外车辆');
  if (ind.drillType === 'accidents') {
    return [
      {title: '编号', dataIndex: 'id'},
      {title: '日期', dataIndex: 'date'},
      {title: '区县', dataIndex: 'district'},
      {title: '经过', dataIndex: 'desc'},
      {title: '死亡', dataIndex: 'deaths'},
    ];
  }
  const common = [
    {title: '记录', dataIndex: 'id'},
    {title: '日期', dataIndex: 'date'},
    {title: '时', dataIndex: 'hour'},
    {title: '企业', render: (_, r) => ent(r)},
    {title: '区县', dataIndex: 'district'},
  ];
  if (ind.drillType === 'parkWait') return [...common, {title: '等待 / 分钟', dataIndex: 'parkWaitMin'}];
  if (ind.drillType === 'escort') return [...common, {title: '押运方式', dataIndex: 'escortMode'}];
  return [...common, {title: '类型', dataIndex: 'type'}, {title: '等级', dataIndex: 'level'}];
}

export function IndicatorDrawer({state, history, ind, onClose}) {
  const dims = dimensionsFor(ind);
  const [dim, setDim] = useState(dims[0]?.[0]);
  const [group, setGroup] = useState(null);
  const groups = useMemo(() => (dim ? drill(state, history, ind, dim) : []), [state, history, ind, dim]);
  const series = useMemo(() => dailySeries(state, history, ind), [state, history, ind]);
  const chosen = groups.find(g => g.label === group);
  return (
    <Drawer title={`${ind.title} · 下钻`} open onClose={onClose} size={tokens.overlay.full}>
      <div className="section-stack">
        <p className="save-state">
          {ind.definition}。当前 {ind.current ?? '—'} {ind.unit}，{changeLabel(ind)}。演示数据。
        </p>
        {series.length > 0 && (
          <ColumnChart
            points={series}
            unit={ind.drillType === 'escort' ? '车次' : ind.unit}
            baseline={ind.drillType === 'escort' ? null : ind.baseline}
            label={`${ind.title}逐日趋势（完整日，今日实时计入合计）`}
            labelEvery={5}
          />
        )}
        {dims.length > 1 && (
          <Segmented
            options={dims.map(([value, label]) => ({value, label}))}
            value={dim}
            onChange={v => {
              setDim(v);
              setGroup(null);
            }}
          />
        )}
        <BarList rows={groups} onOpen={g => setGroup(g.label)} label={`${ind.title}分组`} />
        {chosen ? (
          <>
            <h5>
              {chosen.label} · 明细 {chosen.records.length} 条
            </h5>
            <Table
              rowKey="id"
              size="small"
              dataSource={chosen.records}
              columns={columnsFor(state, ind)}
              pagination={{defaultPageSize: 8}}
              scroll={{x: 'max-content'}}
            />
          </>
        ) : (
          <Empty description="点击上方分组查看明细记录" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        )}
      </div>
    </Drawer>
  );
}
