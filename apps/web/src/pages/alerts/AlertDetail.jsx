// One case: the alert, its work order, the vehicle and waybill it traces back to,
// and both histories.
import React from 'react';
import {Button, Descriptions, Space, Timeline} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {Status} from '../../../design-system/theme.jsx';
import {navigate} from '../../shell/router.js';
import {PageHeading} from '../../components/PageHeading.jsx';
import {LevelBadge} from '../../components/LevelBadge.jsx';
import {NotFound} from '../../shell/ErrorPages.jsx';
import {AlertActions} from './AlertActions.jsx';
import {isOverdue} from '../../domain/alerts.mjs';
import {enterpriseName, personName} from '../../domain/lookup.mjs';
import {formatTime} from '../../domain/time.mjs';

function History({items}) {
  const rows = items
    .slice()
    .reverse()
    .map((h, i) => ({
      key: i,
      content: (
        <>
          <strong>{formatTime(h.time)}</strong> {h.action} <span className="timeline-note">· {h.by}</span>
        </>
      ),
    }));
  return <Timeline items={rows} />;
}

export function AlertDetail({state, alarms, id}) {
  const order = state.orders.find(o => o.id === id);
  const alarm = alarms.find(a => a.id === (order ? order.alarmId : id));
  if (!alarm) return <NotFound what="预警或工单" onHome={() => navigate('alerts')} />;
  const linked = order || state.orders.find(o => o.id === alarm.orderId);
  const link = (label, page, key) =>
    key ? (
      <Button type="link" className="cell-link" onClick={() => navigate(page, key)}>
        {label}
      </Button>
    ) : (
      '—'
    );
  const items = [
    {key: 'level', label: '等级', children: <LevelBadge level={alarm.level} />},
    {key: 'type', label: '类型 / 来源', children: `${alarm.type} · ${alarm.source}`},
    {key: 'time', label: '发生时间', children: formatTime(alarm.time)},
    {key: 'desc', label: '描述', children: alarm.desc},
    {key: 'vehicle', label: '车辆', children: link(alarm.plate, 'monitor', alarm.vehicleId)},
    {key: 'driver', label: '驾驶员', children: personName(state, alarm.driverId)},
    {key: 'ent', label: '企业', children: enterpriseName(state, alarm.enterpriseId, '区外车辆')},
    {key: 'wb', label: '运单', children: link(alarm.waybillId, 'waybills', alarm.waybillId)},
    {key: 'loc', label: '位置', children: alarm.location || '—'},
  ];
  const orderItems = linked && [
    {key: 'id', label: '工单号', children: linked.id},
    {key: 'status', label: '状态', children: <Status value={linked.status} />},
    {key: 'assignee', label: '处置单位', children: linked.assignee || '待派单'},
    {
      key: 'due',
      label: '办结时限',
      children: (
        <span className="nowrap">
          {formatTime(linked.due)} {isOverdue(linked, state.now) && <Status value="已超期" />}
        </span>
      ),
    },
    {key: 'notified', label: '已通知', children: linked.notified?.join('、') || '—'},
    {key: 'result', label: '处置情况', children: linked.result || '—'},
  ];
  const title = (
    <Space>
      <Button type="text" icon={<ArrowLeftOutlined />} aria-label="返回预警列表" onClick={() => navigate('alerts')} />
      {alarm.type}预警 · {alarm.plate}
    </Space>
  );
  return (
    <>
      <PageHeading title={title}>
        <div className="document-meta">
          <LevelBadge level={alarm.level} />
          <Status value={alarm.status} />
          <span>{alarm.id}</span>
        </div>
      </PageHeading>
      <div className="detail-grid">
        <div className="detail-main">
          <section className="surface">
            <h5>预警信息</h5>
            <Descriptions column={{xs: 1, md: 2}} size="small" items={items} />
          </section>
          {orderItems && (
            <section className="surface">
              <h5>工单</h5>
              <Descriptions column={{xs: 1, md: 2}} size="small" items={orderItems} />
            </section>
          )}
          <section className="surface">
            <h5>办理</h5>
            <AlertActions state={state} alarm={alarm} order={linked} />
          </section>
        </div>
        <div className="detail-side">
          <section className="surface">
            <h5>预警记录</h5>
            <History items={alarm.history} />
          </section>
          {linked && (
            <section className="surface">
              <h5>工单记录</h5>
              <History items={linked.history} />
            </section>
          )}
        </div>
      </div>
    </>
  );
}
