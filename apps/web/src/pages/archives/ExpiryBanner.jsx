// Top of the archives: certificates expiring within 30 days and already expired,
// with one click to create reminder tasks for the enterprises.
import React from 'react';
import {Button} from 'antd';
import {BellOutlined} from '@ant-design/icons';
import {useAction} from '../../shell/useAction.js';
import {createReminders} from '../../domain/archives.mjs';

export function ExpiryBanner({items, reminders}) {
  const run = useAction();
  const soon = items.filter(i => i.state === '即将到期');
  const expired = items.filter(i => i.state === '已过期');
  const remind = () =>
    run(
      s => createReminders(s, items),
      '生成证照到期提醒',
      n => (n ? `已生成 ${n} 条提醒任务，推送至企业安全员` : '提醒任务均已生成'),
    );
  return (
    <div className="work-strip" role="group" aria-label="证照到期概况">
      <div className="work-strip-item">
        <span>30 天内到期</span>
        <strong>{soon.length}</strong>
      </div>
      <div className="work-strip-item">
        <span>已过期（签发时拦截）</span>
        <strong>{expired.length}</strong>
      </div>
      <div className="work-strip-item">
        <span>已推送提醒</span>
        <strong>{reminders}</strong>
      </div>
      <div className="work-strip-action">
        <Button type="primary" icon={<BellOutlined />} onClick={remind} disabled={!soon.length}>
          一键生成提醒任务
        </Button>
        <span className="save-state">到期前 30 天提醒企业；过期证照在运单签发时直接拦截</span>
      </div>
    </div>
  );
}
