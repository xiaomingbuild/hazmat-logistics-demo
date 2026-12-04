// Loading control: start loading (only after both checks pass), then loaded →
// arm returned → key released → exit. Seven interlocks are a phase-2 simulation.
import React from 'react';
import {Button, Space, Tooltip} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {useAction} from '../../shell/useAction.js';
import {PhaseBadge} from '../../components/PhaseBadge.jsx';
import {exitPark, finishStep, INTERLOCKS, startLoading} from '../../domain/park-loading.mjs';

const STEPS = [
  ['loadedAt', '装车完成'],
  ['armReturnedAt', '鹤管归位'],
  ['keyReleasedAt', '钥匙释放'],
];

export function Interlocks({ticket}) {
  return (
    <div className="interlocks">
      <div className="section-title">
        <h5>七连锁状态</h5>
        <PhaseBadge phase="二期" note="需现场硬件改造" />
      </div>
      <ul className="interlock-list" aria-label="七连锁（模拟状态）">
        {INTERLOCKS.map(name => (
          <li key={name} className={`interlock interlock-${ticket.interlocks[name] === '正常' ? 'on' : 'idle'}`}>
            <span className="interlock-light" aria-hidden="true" />
            {name}
            <small>{ticket.interlocks[name]}</small>
          </li>
        ))}
      </ul>
    </div>
  );
}

const BEFORE_LOADING = ['待核验', '核验通过', '核验不通过'];

function StartButton({ticket, operable, reason}) {
  const run = useAction();
  const blocked = ticket.status !== '核验通过';
  const button = (
    <Button
      type="primary"
      disabled={!operable || blocked}
      onClick={() => run(s => startLoading(s, ticket.id), `开始装车 ${ticket.plate}`, '开始装车，运单转「装货中」')}
    >
      开始装车
    </Button>
  );
  if (!blocked) return button;
  return (
    <Tooltip title={reason}>
      <span>{button}</span>
    </Tooltip>
  );
}

export function LoadingControls({ticket, operable}) {
  const run = useAction();
  const blocked = ticket.status !== '核验通过';
  const reason = ticket.status === '核验不通过' ? ticket.closedReason : '五必查确认且介质三方比对一致后才能开始装车';
  const loading = ticket.status === '装车中';
  return (
    <div className="loading-controls">
      <Space wrap>
        {BEFORE_LOADING.includes(ticket.status) && <StartButton ticket={ticket} operable={operable} reason={reason} />}
        {STEPS.map(([key, label]) => (
          <Button
            key={key}
            disabled={!operable || !loading || Boolean(ticket.steps[key])}
            onClick={() => run(s => finishStep(s, ticket.id, key), `${label} ${ticket.plate}`, `${label}（模拟）`)}
          >
            {label}
            {ticket.steps[key] ? ' ✓' : ''}
          </Button>
        ))}
        <Button
          type="primary"
          disabled={!operable || !ticket.steps.keyReleasedAt || ticket.status === '已完成'}
          onClick={() => run(s => exitPark(s, ticket.id), `出场 ${ticket.plate}`, '车辆出场，运单转「在途」')}
        >
          出场
        </Button>
        <Status value={ticket.status} />
      </Space>
      {blocked && ticket.status !== '已完成' && <div className="save-state">{reason}</div>}
    </div>
  );
}
