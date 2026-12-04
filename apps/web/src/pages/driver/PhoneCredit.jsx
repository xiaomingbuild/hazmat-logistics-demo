// Phone credit: score, where each point came from, and appeals.
import React, {useState} from 'react';
import {Button, Input, Modal} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {useAction} from '../../shell/useAction.js';
import {CodeBadge} from '../../components/CodeBadge.jsx';
import {submitAppeal, THRESHOLDS} from '../../domain/credit.mjs';
import {formatTime} from '../../domain/time.mjs';

export function PhoneCredit({state, driver}) {
  const run = useAction();
  const [appealing, setAppealing] = useState(null);
  const [reason, setReason] = useState('');
  const entries = state.credit.ledger.filter(l => l.kind === 'driver' && l.subjectId === driver.id).slice(0, 12);
  const appealOf = id => state.credit.appeals.find(a => a.ledgerId === id);
  const send = () => {
    const r = run(s => submitAppeal(s, appealing.id, reason), '驾驶员提交申诉', '申诉已提交，等待审核');
    if (r.ok) {
      setAppealing(null);
      setReason('');
    }
  };
  return (
    <div className="phone-page">
      <div className="phone-score">
        <CodeBadge code={driver.code} size="large" />
        <span>
          当前记分 <strong>{driver.score}</strong> 分
        </span>
        <small>
          满 {THRESHOLDS.driver.yellow} 分黄码，满 {THRESHOLDS.driver.red} 分红码；连续合规可加分
        </small>
      </div>
      <h6 className="phone-title">记分明细</h6>
      <ul className="phone-ledger">
        {entries.map(l => (
          <li key={l.id}>
            <span className="phone-ledger-head">
              <strong>{l.delta > 0 ? `+${l.delta}` : l.delta}</strong> {l.reason}
            </span>
            <small>
              {formatTime(l.time)} · 来源 {l.sourceType} {l.sourceId || ''}
            </small>
            {l.delta > 0 &&
              (appealOf(l.id) ? (
                <Status value={appealOf(l.id).status} />
              ) : (
                <Button size="small" onClick={() => setAppealing(l)}>
                  申诉
                </Button>
              ))}
          </li>
        ))}
        {!entries.length && <li className="phone-empty">暂无记分记录</li>}
      </ul>
      <Modal title="提交申诉" open={Boolean(appealing)} onCancel={() => setAppealing(null)} onOk={send} okText="提交">
        <p>{appealing?.reason}</p>
        <Input.TextArea
          rows={3}
          aria-label="申诉理由"
          placeholder="写明事实与证据"
          value={reason}
          onChange={e => setReason(e.target.value)}
        />
      </Modal>
    </div>
  );
}
