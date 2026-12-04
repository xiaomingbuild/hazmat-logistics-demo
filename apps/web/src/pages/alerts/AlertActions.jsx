// Actions on one case, by state and role: escalate or close an alert, record the
// escort seat's call, dispatch, report handling, review.
import React, {useState} from 'react';
import {Button, Input, Select, Space, Typography} from 'antd';
import {useStore} from '../../shell/StoreProvider.jsx';
import {useAction} from '../../shell/useAction.js';
import {closeAlarm, dispatchOrder, escalate, submitOrder} from '../../domain/alerts.mjs';
import {reviewAndSettle} from '../../domain/settlement.mjs';
import {callDriver} from '../../domain/scenarios.mjs';
import {canDispatch, canReview, canSubmit, readOnlyNote} from '../../domain/alert-scope.mjs';
import {enterpriseName} from '../../domain/lookup.mjs';

const {Text} = Typography;
const OPEN = ['待处置', '处置中'];

export function AlertActions({state, alarm, order}) {
  const {role} = useStore();
  const run = useAction();
  const [text, setText] = useState('');
  const [assignee, setAssignee] = useState(null);
  const call = state.escortCalls.find(c => c.alarmId === alarm.id && c.status === '待处置');
  const find = s => ({a: s.alarms.find(x => x.id === alarm.id), o: order && s.orders.find(x => x.id === order.id)});
  const note = readOnlyNote(role);
  if (note) return <Text type="secondary">{note}</Text>;
  // Clears the text box after a successful action and returns the toast text.
  const done = msg => () => {
    setText('');
    return msg;
  };

  const blocks = [];
  if (canDispatch(role) && OPEN.includes(alarm.status) && alarm.level < 3) {
    blocks.push(
      <Button
        key="esc"
        onClick={() => run(s => escalate(s, find(s).a, '人工研判升级', '危运管理服务中心'), '升级预警', '已升级')}
      >
        升级为{alarm.level === 1 ? '二级' : '三级'}
      </Button>,
    );
  }
  if (canDispatch(role) && alarm.status === '待处置' && !alarm.orderId) {
    blocks.push(
      <Button
        key="close"
        onClick={() => run(s => closeAlarm(s, find(s).a, '提醒后已恢复正常'), '关闭一级预警', '已处置归档')}
      >
        提醒生效，关闭预警
      </Button>,
    );
  }
  if (canDispatch(role) && call) {
    blocks.push(
      <Space.Compact key="call" className="action-compact">
        <Input aria-label="通话结果" placeholder="记录通话结果" value={text} onChange={e => setText(e.target.value)} />
        <Button
          type="primary"
          onClick={() => run(s => callDriver(s, alarm.id, text), '坐席呼叫司机', done('已记录通话结果'))}
        >
          坐席呼叫司机
        </Button>
      </Space.Compact>,
    );
  }
  if (order && canDispatch(role) && order.status === '待派单') {
    const options = [enterpriseName(state, order.enterpriseId, ''), '属地交通执法大队', '区外车辆属地协查'].filter(
      Boolean,
    );
    blocks.push(
      <Space.Compact key="dispatch" className="action-compact">
        <Select
          aria-label="处置单位"
          placeholder="处置单位"
          value={assignee}
          onChange={setAssignee}
          options={options.map(value => ({value}))}
        />
        <Button type="primary" onClick={() => run(s => dispatchOrder(s, find(s).o, assignee), '派单', '已派单')}>
          派单
        </Button>
      </Space.Compact>,
    );
  }
  if (order && canSubmit(role) && order.status === '处置中') {
    blocks.push(
      <div key="submit" className="action-block">
        <Input.TextArea
          rows={3}
          aria-label="处置情况"
          placeholder="写明处置措施与结果"
          value={text}
          onChange={e => setText(e.target.value)}
        />
        <Button
          type="primary"
          onClick={() => run(s => submitOrder(s, find(s).o, text, '运输企业'), '提交处置结果', done('已提交，待复核'))}
        >
          提交处置结果
        </Button>
      </div>,
    );
  }
  if (order && canReview(role) && order.status === '待复核') {
    blocks.push(
      <div key="review" className="action-block">
        <Input.TextArea
          rows={3}
          aria-label="复核意见"
          placeholder="复核意见（退回时必填）"
          value={text}
          onChange={e => setText(e.target.value)}
        />
        <Space>
          <Button
            type="primary"
            onClick={() =>
              run(s => reviewAndSettle(s, find(s).o, true, text), '复核通过', done('已归档，并计入信用记分'))
            }
          >
            复核通过并归档
          </Button>
          <Button
            danger
            onClick={() => run(s => reviewAndSettle(s, find(s).o, false, text), '复核退回', done('已退回处置中'))}
          >
            退回重办
          </Button>
        </Space>
      </div>,
    );
  }
  if (!blocks.length) {
    const text = alarm.status === '已归档' ? '本案已处置归档，处置记录见右侧。' : '当前角色在此阶段无需办理。';
    return <Text type="secondary">{text}</Text>;
  }
  return <div className="section-stack action-stack">{blocks}</div>;
}
