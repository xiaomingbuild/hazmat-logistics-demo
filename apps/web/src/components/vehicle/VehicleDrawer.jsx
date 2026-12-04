// Single-vehicle view: video, vehicle and driver files, current waybill with
// emergency measures, and the last 24 hours of alerts.
import React, {useState} from 'react';
import {Button, Descriptions, Drawer, Empty, Space, Table, Tabs} from 'antd';
import {HistoryOutlined} from '@ant-design/icons';
import {Status, tokens} from '../../../design-system/theme.jsx';
import {CodeBadge} from '../CodeBadge.jsx';
import {navigate} from '../../shell/router.js';
import {LevelBadge} from '../LevelBadge.jsx';
import {CertCell} from '../CertCell.jsx';
import {VideoGrid} from './VideoGrid.jsx';
import {TrackReplay} from './TrackReplay.jsx';
import {mediumById, mediumName} from '../../domain/catalog.mjs';
import {enterpriseName, personById, tankById} from '../../domain/lookup.mjs';
import {addMinutes, formatTime} from '../../domain/time.mjs';

const ACTIVE = ['已签发', '装货中', '在途'];

function vehicleItems(state, v) {
  const tank = tankById(state, v.tankId);
  return [
    {key: 'ent', label: '所属企业', children: enterpriseName(state, v.enterpriseId, v.extEnterprise)},
    {key: 'trailer', label: '挂车', children: v.trailerPlate},
    {key: 'driving', label: '行驶证', children: <CertCell expires={v.licenses.driving.expires} now={state.now} />},
    {
      key: 'transport',
      label: '道路运输证',
      children: <CertCell expires={v.licenses.transport.expires} now={state.now} />,
    },
    {key: 'tank', label: '罐体', children: tank ? `${tank.no} · 适装 ${tank.media.map(mediumName).join('、')}` : '—'},
    {
      key: 'terminal',
      label: '定位终端 / 视频',
      children: `${v.terminal.online ? '在线' : '离线'} / ${v.video.online ? '在线' : '离线'}`,
    },
    {key: 'speed', label: '当前速度', children: v.state === '在途' ? `${v.speed} km/h` : v.state},
  ];
}

function driverItems(state, d) {
  return [
    {key: 'name', label: '姓名', children: d.name},
    {
      key: 'code',
      label: '码色 / 记分',
      children: (
        <span className="nowrap">
          <CodeBadge code={d.code} /> {d.score} 分
        </span>
      ),
    },
    {key: 'cert', label: '从业资格证', children: <CertCell expires={d.cert.expires} now={state.now} />},
    {key: 'hours', label: '培训学时', children: `${d.trainingHours} 学时`},
    {
      key: 'driving',
      label: '连续驾驶',
      children: `${Math.floor(d.continuousDrivingMin / 60)} 小时 ${d.continuousDrivingMin % 60} 分`,
    },
    {key: 'phone', label: '联系电话', children: d.phone},
  ];
}

function WaybillPane({wb}) {
  if (!wb) return <Empty description="当前无在途运单" image={Empty.PRESENTED_IMAGE_SIMPLE} />;
  const items = [
    {key: 'no', label: '运单号', children: wb.no},
    {key: 'status', label: '状态', children: <Status value={wb.status} />},
    {key: 'from', label: '起运地', children: wb.loadPlace},
    {key: 'to', label: '目的地', children: `${wb.consignee}（${wb.unloadPlace}）`},
    {key: 'medium', label: '介质 / UN 编号', children: `${wb.mediumName} · ${wb.un} · ${wb.cls}`},
    {key: 'emergency', label: '应急处置措施', children: mediumById(wb.mediumId)?.emergency},
  ];
  return <Descriptions column={1} size="small" items={items} />;
}

export function VehicleDrawer({state, vehicleId, onClose}) {
  const [replay, setReplay] = useState(false);
  const v = state.vehicles.find(x => x.id === vehicleId);
  if (!v) return null;
  const wb = state.waybills.find(w => w.vehicleId === v.id && ACTIVE.includes(w.status));
  const driver = personById(state, wb?.driverId || state.waybills.find(w => w.vehicleId === v.id)?.driverId);
  const since = addMinutes(state.now, -24 * 60);
  const alarms = state.alarms.filter(a => a.vehicleId === v.id && a.time >= since);
  const columns = [
    {title: '时间', dataIndex: 'time', render: formatTime},
    {title: '类型', dataIndex: 'type'},
    {title: '等级', dataIndex: 'level', render: l => <LevelBadge level={l} />},
    {title: '状态', dataIndex: 'status', render: s => <Status value={s} />},
  ];
  const tabs = [
    {key: 'wb', label: '当前运单', children: <WaybillPane wb={wb} />},
    {
      key: 'vehicle',
      label: '一车一档',
      children: <Descriptions column={1} size="small" items={vehicleItems(state, v)} />,
    },
    {
      key: 'driver',
      label: '一人一档',
      children: driver ? (
        <Descriptions column={1} size="small" items={driverItems(state, driver)} />
      ) : (
        <Empty description="未关联驾驶员" />
      ),
    },
    {
      key: 'alarms',
      label: `近 24 小时报警 ${alarms.length}`,
      children: (
        <Table
          rowKey="id"
          size="small"
          dataSource={alarms}
          columns={columns}
          pagination={false}
          locale={{emptyText: '无报警'}}
        />
      ),
    },
  ];
  const title = (
    <Space>
      {v.plate}
      <CodeBadge code={v.code} />
      <Status value={v.terminal.online ? '在线' : '离线'} />
    </Space>
  );
  return (
    <Drawer
      title={title}
      open
      onClose={onClose}
      size={tokens.overlay.document}
      extra={
        <Space>
          <Button onClick={() => navigate('profile', v.id)}>车辆画像</Button>
          <Button icon={<HistoryOutlined />} onClick={() => setReplay(true)} disabled={!v.routeId}>
            轨迹查询
          </Button>
        </Space>
      }
    >
      <VideoGrid online={v.video.online} />
      <Tabs items={tabs} />
      <TrackReplay state={state} vehicle={v} open={replay} onClose={() => setReplay(false)} />
    </Drawer>
  );
}
