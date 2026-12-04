// Phone home: my pass code, the red-code stop notice with training entry, and
// today's waybill.
import React from 'react';
import {Button} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {CodeBlock} from '../../components/CodeBadge.jsx';
import {measuresFor} from '../../domain/credit.mjs';
import {formatTime} from '../../domain/time.mjs';

export function PhoneHome({driver, wb, onTab}) {
  const red = driver.code === '红';
  return (
    <div className="phone-page">
      <CodeBlock
        code={driver.code}
        title={`${driver.name} · 驾驶员通行码`}
        subtitle={measuresFor('driver', driver.code)[0]}
      />
      {red && (
        <div className="phone-alert" role="alert">
          <strong>已停止上岗，请完成 3 天线上培训</strong>
          <span>培训完成后提交恢复申请，经审核通过后恢复上岗。</span>
          <Button type="primary" danger block onClick={() => onTab('training')}>
            进入线上培训
          </Button>
        </div>
      )}
      <h6 className="phone-title">今日运单</h6>
      {wb ? (
        <button type="button" className="phone-card" onClick={() => onTab('waybill')}>
          <span className="phone-card-head">
            {wb.no} <Status value={wb.status} />
          </span>
          <span>
            {wb.mediumName} {wb.quantity} 吨 · {wb.plate}
          </span>
          <span>
            {wb.loadPlace} → {wb.consignee}
          </span>
          <small>预约入园 {wb.appointment ? formatTime(wb.appointment.time) : '—'}</small>
        </button>
      ) : (
        <p className="phone-empty">暂无运单。企业签发后会推送到这里。</p>
      )}
    </div>
  );
}
