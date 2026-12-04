// Demo tools section: trigger the three scenarios and jump to each step's page
// with the right role.
import React from 'react';
import {Button, Collapse, Space, Tag, Typography} from 'antd';
import {useStore} from './StoreProvider.jsx';
import {useAction} from './useAction.js';
import {SCENARIO_GUIDE} from './scenarioGuide.js';
import {B_STAGES, escalateB, scenarioStatus, triggerA, triggerB, triggerC} from '../domain/scenarios.mjs';
import {roleById} from '../domain/roles.mjs';

const {Text} = Typography;

function statusTag(key, st) {
  if (key === 'A') {
    if (st.A.finished) return '已闭环';
    return st.A.triggered ? `已触发 · 杨某斌${st.A.code}码` : '未触发';
  }
  if (key === 'B') return st.B.triggered ? B_STAGES[st.B.stage] : '未触发';
  if (st.C.voided) return '已拦截，运单作废';
  return st.C.triggered ? '已入园，待比对' : '未触发';
}

// Steps that open a scenario's own alert resolve the id from the current state.
function stepTarget(state, step) {
  if (step.alarmOf === 'B') return {...step, id: state.scenarios.B?.alarmId};
  if (step.alarmOf === 'C') {
    const alarm = state.alarms.find(a => a.type === '介质不匹配' && a.waybillId === state.scenarios.C?.waybillId);
    return {...step, id: alarm?.id};
  }
  return step;
}

function Steps({steps, onGo}) {
  return (
    <ol className="scenario-steps">
      {steps.map(step => (
        <li key={step.text}>
          <span>{step.text}</span>
          <Button size="small" type="link" onClick={() => onGo(step)}>
            {roleById(step.role).persona} · 去办理
          </Button>
        </li>
      ))}
    </ol>
  );
}

export function DemoScenarios({onGo}) {
  const {state} = useStore();
  const run = useAction();
  const st = scenarioStatus(state);
  const triggers = {
    A: () => run(triggerA, '触发剧本 A', '杨某斌码色已变为红码'),
    B: () => run(triggerB, '触发剧本 B', '已产生一级疲劳预警并语音提醒'),
    C: () => run(triggerC, '触发剧本 C', '示C·模0105 已入园，罐体已被更换'),
  };
  const items = Object.entries(SCENARIO_GUIDE).map(([key, g]) => ({
    key,
    label: (
      <Space>
        {g.title}
        <Tag>{statusTag(key, st)}</Tag>
      </Space>
    ),
    children: (
      <div className="section-stack">
        <Text type="secondary">{g.point}</Text>
        <Space wrap>
          <Button type="primary" onClick={triggers[key]} disabled={st[key].triggered}>
            触发
          </Button>
          {key === 'B' && (
            <Button
              disabled={!st.B.triggered || st.B.stage >= 2}
              onClick={() => run(escalateB, '剧本 B 升级', '未改善，预警已升级')}
            >
              未改善，升级下一级
            </Button>
          )}
        </Space>
        <Steps steps={g.steps} onGo={step => onGo(stepTarget(state, step))} />
      </div>
    ),
  }));
  return (
    <div className="demo-section">
      <h5>事件剧本</h5>
      <Collapse items={items} size="small" />
    </div>
  );
}
