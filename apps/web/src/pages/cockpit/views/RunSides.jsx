// Right-hand panels of the vehicle-operation view for each stage:
// before (issuance gate, segment reminders), during (codes, live alerts),
// after (work orders, supervision).
import React from 'react';
import {Panel, AlarmStreamPanel, CodePanel, LevelPanel} from '../ScreenPanels.jsx';
import {alarmStream, codePanels} from '../../../domain/overview.mjs';
import {isOverdue} from '../../../domain/alerts.mjs';
import {sentReminders, REMINDER_TYPES} from '../../../domain/voice-reminders.mjs';
import {spotChecks} from '../../../domain/supervision.mjs';
import {formatTime} from '../../../domain/time.mjs';

function GatePanel({state}) {
  const today = state.now.slice(0, 10);
  const gated = state.waybills.filter(w => w.gate && w.gate.time.startsWith(today));
  const failed = gated.filter(w => !w.gate.passed);
  const reasons = new Map();
  for (const w of failed)
    for (const i of w.gate.items.filter(x => !x.pass)) reasons.set(i.name, (reasons.get(i.name) || 0) + 1);
  return (
    <Panel title="事前 · 今日签发闸门">
      <div className="wall-pair">
        <strong>
          {gated.length - failed.length}
          <small>单签发通过</small>
        </strong>
        <strong className="is-alert">
          {failed.length}
          <small>单签发拦截</small>
        </strong>
      </div>
      <ul className="wall-list">
        {[...reasons].map(([name, n]) => (
          <li key={name}>
            <span>{name}</span>
            <b>{n}</b>
          </li>
        ))}
        {!reasons.size && <li className="wall-empty">今日暂无拦截</li>}
      </ul>
    </Panel>
  );
}

function ReminderPanel({state}) {
  const sent = sentReminders(state);
  return (
    <Panel title={`事前 · 路段语音提醒（今日已下发 ${sent.length} 车次）`} className="wall-grow">
      <div className="wall-reminder-legend">
        {REMINDER_TYPES.map(t => (
          <span key={t.key} className={`reminder-${t.key}`}>
            <i aria-hidden="true" />
            {t.name}
          </span>
        ))}
      </div>
      <ul className="wall-list wall-scroll">
        {sent.slice(0, 9).map(r => (
          <li key={r.id}>
            <span>
              {r.plate} · {r.type}
              <small>
                {r.point} · {r.company}
              </small>
            </span>
            <b>{formatTime(r.time).slice(6)}</b>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function OrdersPanel({state}) {
  const open = state.orders.filter(o => o.status !== '已归档');
  const rows = [
    ['待派单', open.filter(o => o.status === '待派单').length],
    ['处置中', open.filter(o => o.status === '处置中').length],
    ['待复核', open.filter(o => o.status === '待复核').length],
    ['已超期', open.filter(o => isOverdue(o, state.now)).length],
  ];
  return (
    <Panel title="事后 · 工单办理">
      <div className="wall-quad">
        {rows.map(([label, n]) => (
          <strong key={label} className={label === '已超期' && n ? 'is-alert' : ''}>
            {n}
            <small>{label}</small>
          </strong>
        ))}
      </div>
    </Panel>
  );
}

function SupervisePanel({state, history, onSupervise}) {
  const items = spotChecks(state, history);
  const sent = items.length && items[0].status === '已下发';
  return (
    <Panel title="事后 · 督办">
      <p className="wall-note">
        昨日重点问题 <b>{items.length}</b> 条，{sent ? '已下发区县与企业' : '待今日下发'}。
      </p>
      <button type="button" className="wall-button" onClick={onSupervise}>
        进入督办通知
      </button>
    </Panel>
  );
}

export function RunSides({mode, state, history, onSupervise}) {
  if (mode === 'pre') {
    return (
      <>
        <GatePanel state={state} />
        <ReminderPanel state={state} />
      </>
    );
  }
  if (mode === 'post') {
    return (
      <>
        <OrdersPanel state={state} />
        <LevelPanel state={state} />
        <SupervisePanel state={state} history={history} onSupervise={onSupervise} />
      </>
    );
  }
  return (
    <>
      <CodePanel codes={codePanels(state)} />
      <AlarmStreamPanel alarms={alarmStream(state, 9)} />
    </>
  );
}
