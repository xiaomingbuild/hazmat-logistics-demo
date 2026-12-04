// Issuance gate result: the twelve checks with basis and fixes, plus notices.
import React from 'react';
import {Alert} from 'antd';
import {CheckList} from '../../components/CheckList.jsx';
import {formatTime} from '../../domain/time.mjs';

export function GateResult({gate}) {
  if (!gate) return null;
  const failed = gate.items.filter(i => !i.pass);
  const summary = gate.passed ? (
    <Alert
      type="success"
      showIcon
      title="签发成功：12 项准入校验全部通过"
      description={`已自动向启明开发区发起入园预约 · ${formatTime(gate.time)}`}
    />
  ) : (
    <Alert
      type="error"
      showIcon
      title={`签发失败：${failed.length} 项未通过`}
      description={failed.map(i => i.name).join('；') + '。按下方整改要求处理后可修改并重新提交。'}
    />
  );
  return (
    <div className="gate-result">
      {summary}
      {gate.notices?.length > 0 && (
        <Alert type="warning" showIcon title="提醒（不阻断签发）" description={gate.notices.join('；')} />
      )}
      <CheckList items={gate.items} numbered label="签发闸门校验项" />
    </div>
  );
}
