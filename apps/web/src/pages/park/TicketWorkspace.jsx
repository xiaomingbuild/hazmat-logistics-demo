// One work ticket from checks to exit: five checks (pre-filled, confirmed on
// site), three-way media comparison, interlocks and loading control.
import React from 'react';
import {Button, Descriptions} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {useAction} from '../../shell/useAction.js';
import {CheckList} from '../../components/CheckList.jsx';
import {BasisTag} from '../../components/BasisTag.jsx';
import {MediaComparePanel} from './MediaComparePanel.jsx';
import {Interlocks, LoadingControls} from './LoadingControls.jsx';
import {confirmChecks, runMediaCompare} from '../../domain/park-loading.mjs';
import {waybillById} from '../../domain/lookup.mjs';
import {formatTime} from '../../domain/time.mjs';

export function TicketWorkspace({state, ticket, operable}) {
  const run = useAction();
  const wb = waybillById(state, ticket.waybillId);
  const confirmed = Object.keys(ticket.confirmed).length > 0;
  const arm = state.park.arms.find(a => a.id === ticket.armId);
  const head = [
    {key: 'wb', label: '绑定运单', children: `${wb.no} · ${wb.mediumName}`},
    {key: 'plate', label: '车辆', children: `${wb.plate} / ${wb.trailerPlate}`},
    {key: 'arm', label: '鹤位', children: `${arm.id}（${arm.loaderId === 'L1' ? '汀岚化工' : '砾垣能源'}）`},
    {key: 'time', label: '开票时间', children: formatTime(ticket.createdAt)},
  ];
  return (
    <section className="surface section-stack ticket-workspace">
      <div className="section-title">
        <h5>
          装卸作业票 {ticket.id} <Status value={ticket.status} />
        </h5>
        <span className="save-state">与电子运单绑定，无有效运单不生成</span>
      </div>
      <Descriptions column={{xs: 1, md: 2}} size="small" items={head} />

      <div className="section-title">
        <h5>
          五必查
          <BasisTag source="对标城市办法相关条款（示例市待写入）：充装装载前五项查验，不符合不得充装" />
        </h5>
        <Button
          type="primary"
          disabled={!operable || confirmed || ticket.status !== '待核验'}
          onClick={() => run(s => confirmChecks(s, ticket.id), `五必查确认 ${ticket.plate}`, '五必查已确认并留痕')}
        >
          {confirmed ? '已逐项确认' : '现场逐项确认'}
        </Button>
      </div>
      <p className="save-state">系统已按档案和现场扫码预填结果，现场人员核对后确认。</p>
      <CheckList items={ticket.checks} numbered label="五必查" />

      <div className="section-title">
        <h5>介质三方比对</h5>
        <Button
          type="primary"
          disabled={!operable || !confirmed || Boolean(ticket.media)}
          onClick={() => run(s => runMediaCompare(s, ticket.id), `介质三方比对 ${ticket.plate}`)}
        >
          执行比对
        </Button>
      </div>
      <MediaComparePanel media={ticket.media} />

      <Interlocks ticket={ticket} />
      <h5>装车控制</h5>
      <LoadingControls ticket={ticket} operable={operable} />
    </section>
  );
}
