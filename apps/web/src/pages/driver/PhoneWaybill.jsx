// Phone waybill: the driver only confirms — receive, confirm, pre-trip check,
// photo, loaded, then one unloading confirmation per stop.
import React from 'react';
import {Button, Descriptions} from 'antd';
import {CameraOutlined, CheckCircleFilled} from '@ant-design/icons';
import {useAction} from '../../shell/useAction.js';
import {DRIVER_STEPS, driverStep, nextDriverStep} from '../../domain/driver.mjs';
import {mediumById} from '../../domain/catalog.mjs';
import {formatTime} from '../../domain/time.mjs';
import {stopsOf} from '../../domain/waybill-trip.mjs';
import {PhonePrecheck} from './PhonePrecheck.jsx';

// Several stops: the driver sees which stop the next confirmation is for.
function nextStop(wb, next) {
  const stops = stopsOf(wb);
  if (next?.key !== 'unloaded' || stops.length < 2) return null;
  const n = (wb.receipts || []).length;
  return `下一卸货点：第 ${n + 1} / ${stops.length} 点 · ${stops[n].consignee}`;
}

function stepClass(key, steps, next) {
  if (steps[key]) return 'is-done';
  return key === next?.key ? 'is-next' : '';
}

export function PhoneWaybill({wb}) {
  const run = useAction();
  if (!wb) return <p className="phone-empty">暂无需要确认的运单。</p>;
  const next = nextDriverStep(wb);
  const steps = wb.driverSteps || {};
  const items = [
    {key: 'medium', label: '货物', children: `${wb.mediumName} · ${wb.un}`},
    {key: 'qty', label: '数量', children: `${wb.quantity} 吨`},
    {key: 'vehicle', label: '车辆', children: wb.plate},
    {key: 'route', label: '路线', children: wb.routeName},
    {
      key: 'to',
      label: '收货',
      children: stopsOf(wb)
        .map(x => `${x.consignee} ${x.quantity} 吨`)
        .join('；'),
    },
  ];
  return (
    <div className="phone-page">
      <h6 className="phone-title">{wb.no}</h6>
      <Descriptions column={1} size="small" items={items} />
      <div className="phone-emergency">
        <strong>应急处置</strong>
        {mediumById(wb.mediumId)?.emergency}
      </div>
      <ol className="phone-steps">
        {DRIVER_STEPS.map(s => (
          <li key={s.key} className={stepClass(s.key, steps, next)}>
            {steps[s.key] ? (
              <CheckCircleFilled aria-hidden="true" />
            ) : (
              <span className="phone-step-dot" aria-hidden="true" />
            )}
            <span>{s.label}</span>
            {steps[s.key] && <small>{formatTime(steps[s.key])}</small>}
          </li>
        ))}
      </ol>
      {next?.key === 'precheck' && <PhonePrecheck wb={wb} />}
      {nextStop(wb, next) && <p className="phone-next-stop">{nextStop(wb, next)}</p>}
      {next && next.key !== 'precheck' && (
        <Button
          type="primary"
          block
          size="large"
          icon={next.key === 'photo' ? <CameraOutlined /> : null}
          onClick={() => run(s => driverStep(s, wb.id, next.key), `驾驶员${next.label}`, `${next.label}已提交`)}
        >
          {next.label}
        </Button>
      )}
    </div>
  );
}
