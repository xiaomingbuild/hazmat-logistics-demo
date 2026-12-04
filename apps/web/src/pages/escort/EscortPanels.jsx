// Escort seat panels: vehicle status wall, the three monitoring classes, pending
// seat calls with the three-level time limits.
import React, {useState} from 'react';
import {Button, Empty, Input, Space} from 'antd';
import {useAction} from '../../shell/useAction.js';
import {navigate} from '../../shell/router.js';
import {CodeBadge} from '../../components/CodeBadge.jsx';
import {PhaseBadge} from '../../components/PhaseBadge.jsx';
import {callDriver} from '../../domain/scenarios.mjs';
import {personName} from '../../domain/lookup.mjs';
import {formatTime} from '../../domain/time.mjs';

const OPEN = new Set(['待处置', '处置中']);
const GROUPS = ['在途', '装卸', '停车', '异常'];

export function StatusWall({state, vehicles}) {
  const open = new Set(state.alarms.filter(a => OPEN.has(a.status)).map(a => a.vehicleId));
  const groupOf = v => (open.has(v.id) || v.state === '离线' ? '异常' : v.state);
  return (
    <div className="status-wall-grid">
      {GROUPS.map(g => {
        const list = vehicles.filter(v => groupOf(v) === g);
        return (
          <section key={g} className={`surface wall-group${g === '异常' ? ' is-alert' : ''}`}>
            <h5>
              {g} · {list.length} 辆
            </h5>
            <div className="wall-chips">
              {list.map(v => (
                <button key={v.id} type="button" className="wall-chip" onClick={() => navigate('monitor', v.id)}>
                  {v.plate} <CodeBadge code={v.code} />
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

export function MonitorClasses({state, vehicles}) {
  const ids = new Set(vehicles.map(v => v.id));
  const today = state.now.slice(0, 10);
  const moving = vehicles.filter(v => v.state === '在途');
  const speed = moving.length ? Math.round(moving.reduce((s, v) => s + v.speed, 0) / moving.length) : 0;
  const dsm = state.alarms.filter(
    a => ids.has(a.vehicleId) && a.source === '车载 DSM' && a.time.startsWith(today),
  ).length;
  return (
    <div className="monitor-classes">
      <section className="surface">
        <h5>车辆运行</h5>
        <p>
          在途 {moving.length} 辆，平均车速 {speed} km/h；报备路线、电子围栏实时比对。
        </p>
      </section>
      <section className="surface">
        <div className="section-title">
          <h5>货物状态（罐温、罐压）</h5>
          <PhaseBadge phase="二期" note="需加装传感" />
        </div>
        <p>罐体加装温度、压力传感器后接入；一期以运单介质与应急处置措施辅助坐席判断。</p>
      </section>
      <section className="surface">
        <h5>驾驶行为</h5>
        <p>今日车载 DSM 报警 {dsm} 次（疲劳、分心、接打电话等），按三级处置。</p>
      </section>
    </div>
  );
}

function CallRow({state, call}) {
  const run = useAction();
  const [result, setResult] = useState('');
  return (
    <li className="call-row">
      <span>
        {formatTime(call.createdAt)} · 驾驶员 {personName(state, call.driverId)} · 预警 {call.alarmId}
      </span>
      <Space.Compact className="action-compact">
        <Input
          aria-label="通话结果"
          placeholder="记录通话结果"
          value={result}
          onChange={e => setResult(e.target.value)}
        />
        <Button
          type="primary"
          onClick={() => run(s => callDriver(s, call.alarmId, result), '坐席呼叫司机', '已记录通话结果')}
        >
          呼叫司机
        </Button>
      </Space.Compact>
    </li>
  );
}

export function SeatQueue({state}) {
  const pending = state.escortCalls.filter(c => c.status === '待处置');
  return (
    <section className="surface">
      <h5>坐席待处置</h5>
      <ol className="level-limits">
        <li>一级：系统即时语音提醒驾驶员</li>
        <li>二级：3 分钟内未改善，坐席呼叫司机并记录通话结果</li>
        <li>三级：仍未改善，10 分钟内通知企业安全员、推送监管、联动应急</li>
      </ol>
      {pending.length ? (
        <ul className="call-list">
          {pending.map(c => (
            <CallRow key={c.id} state={state} call={c} />
          ))}
        </ul>
      ) : (
        <Empty description="暂无待处置的坐席呼叫" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      )}
    </section>
  );
}
