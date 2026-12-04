// Waybill detail: chain progress, fields, gate result, park and ticket, live
// position while moving, related alerts and the status history.
import React from 'react';
import {Button, Space} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {Status} from '../../../design-system/theme.jsx';
import {useStore} from '../../shell/StoreProvider.jsx';
import {navigate} from '../../shell/router.js';
import {NotFound} from '../../shell/ErrorPages.jsx';
import {PageHeading} from '../../components/PageHeading.jsx';
import {ChainSteps} from './ChainSteps.jsx';
import {WaybillInfo} from './WaybillInfo.jsx';
import {WaybillActions} from './WaybillActions.jsx';
import {GateResult} from './GateResult.jsx';
import {TripRecords} from './WaybillTrip.jsx';
import {LivePosition, ParkAndTicket, RelatedAlerts, StatusHistory} from './WaybillRelations.jsx';
import {visibleWaybills} from '../../domain/scope.mjs';
import {formatTime} from '../../domain/time.mjs';

const PRE_ISSUE = ['草稿', '待签发', '签发失败', '已作废'];

export function WaybillDetail({waybillId}) {
  const {state, role} = useStore();
  const wb = visibleWaybills(state, role).find(w => w.id === waybillId);
  if (!wb) return <NotFound what="运单" onHome={() => navigate('waybills')} />;
  const moving = ['装货中', '在途'].includes(wb.status);
  const title = (
    <Space>
      <Button type="text" icon={<ArrowLeftOutlined />} aria-label="返回运单列表" onClick={() => navigate('waybills')} />
      运单 {wb.no}
    </Space>
  );
  return (
    <>
      <PageHeading title={title} extra={<WaybillActions wb={wb} />}>
        <div className="document-meta">
          <Status value={wb.status} />
          <span>
            {wb.mediumName} · {wb.plate} · {wb.carrier}
          </span>
          <span className="save-state">建单 {formatTime(wb.createdAt)}</span>
        </div>
      </PageHeading>
      <ChainSteps wb={wb} />
      <div className="detail-grid">
        <div className="detail-main">
          <WaybillInfo state={state} wb={wb} />
          {wb.gate && (
            <section className="surface">
              <h5>签发闸门校验</h5>
              <GateResult gate={wb.gate} />
            </section>
          )}
          {(wb.changes?.length || !PRE_ISSUE.includes(wb.status)) && <TripRecords wb={wb} />}
          <RelatedAlerts state={state} wb={wb} />
        </div>
        <div className="detail-side">
          {moving && <LivePosition state={state} wb={wb} />}
          <ParkAndTicket state={state} wb={wb} />
          {wb.evaluation && (
            <section className="surface">
              <h5>本单评价</h5>
              <p>{wb.evaluation.note}，已计入驾驶员、车辆与企业信用记录。</p>
            </section>
          )}
          <StatusHistory wb={wb} />
        </div>
      </div>
    </>
  );
}
