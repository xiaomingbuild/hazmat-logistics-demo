// Waybill list with status tabs (PRD 4.2 P-04) and keyword search.
import React, {useMemo} from 'react';
import {Button, Input, Table, Tabs, Tooltip} from 'antd';
import {PlusOutlined} from '@ant-design/icons';
import {Status} from '../../../design-system/theme.jsx';
import {useStore} from '../../shell/StoreProvider.jsx';
import {navigate} from '../../shell/router.js';
import {useViewState} from '../../view-state.jsx';
import {PageHeading} from '../../components/PageHeading.jsx';
import {CodeBadge} from '../../components/CodeBadge.jsx';
import {EntityLink} from '../../components/EntityLink.jsx';
import {WAYBILL_STATUSES} from '../../domain/waybill.mjs';
import {canCreateWaybill, visibleWaybills} from '../../domain/scope.mjs';
import {personById} from '../../domain/lookup.mjs';
import {formatTime} from '../../domain/time.mjs';

export function WaybillList({page}) {
  const {state, role} = useStore();
  const [tab, setTab] = useViewState('waybills:tab', '全部');
  const [keyword, setKeyword] = useViewState('waybills:keyword', '');
  const all = visibleWaybills(state, role);
  const counts = useMemo(
    () => Object.fromEntries(WAYBILL_STATUSES.map(s => [s, all.filter(w => w.status === s).length])),
    [all],
  );
  const rows = all.filter(
    w => (tab === '全部' || w.status === tab) && (!keyword || `${w.no}${w.plate}${w.carrier}`.includes(keyword.trim())),
  );
  const tabs = [
    {key: '全部', label: `全部 ${all.length}`},
    ...WAYBILL_STATUSES.map(s => ({key: s, label: `${s} ${counts[s]}`})),
  ];
  const columns = [
    {
      title: '运单号',
      dataIndex: 'no',
      render: (no, w) => (
        <Button type="link" className="cell-link" onClick={() => navigate('waybills', w.id)}>
          {no}
        </Button>
      ),
    },
    {title: '危险货物', render: (_, w) => `${w.mediumName} · ${w.un}`},
    {title: '牵引车', dataIndex: 'plate', render: (plate, w) => <EntityLink id={w.vehicleId}>{plate}</EntityLink>},
    {
      title: '驾驶员',
      render: (_, w) => {
        const d = personById(state, w.driverId);
        return d ? (
          <span className="nowrap">
            <EntityLink id={d.id}>{d.name}</EntityLink> <CodeBadge code={d.code} />
          </span>
        ) : (
          '—'
        );
      },
    },
    {title: '承运企业', dataIndex: 'carrier', render: (c, w) => <EntityLink id={w.enterpriseId}>{c}</EntityLink>},
    {title: '卸货地', render: (_, w) => w.consignee},
    {title: '状态', dataIndex: 'status', render: v => <Status value={v} />},
    {title: '创建时间', dataIndex: 'createdAt', render: formatTime},
  ];
  const create = canCreateWaybill(role) ? (
    <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate('waybills', 'new')}>
      新建运单
    </Button>
  ) : (
    <Tooltip title="运单由运输企业建单；监管角色只查看">
      <Button type="primary" icon={<PlusOutlined />} disabled>
        新建运单
      </Button>
    </Tooltip>
  );
  return (
    <>
      <PageHeading title={page.title} subtitle="电子运单（码上行）：建单 → 签发闸门 → 园区预约" extra={create} />
      <Tabs activeKey={tab} onChange={setTab} items={tabs} />
      <div className="filter-bar">
        <Input.Search
          aria-label="检索运单"
          placeholder="运单号 / 车牌 / 承运企业"
          allowClear
          defaultValue={keyword}
          onSearch={setKeyword}
        />
      </div>
      <section className="surface">
        <Table
          rowKey="id"
          size="middle"
          dataSource={rows}
          columns={columns}
          scroll={{x: 'max-content'}}
          pagination={{defaultPageSize: 10, showSizeChanger: true}}
        />
      </section>
    </>
  );
}
