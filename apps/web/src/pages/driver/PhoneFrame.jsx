// A 390 × 844 phone frame with a status bar and bottom tabs.
import React from 'react';
import {FileTextOutlined, HomeOutlined, MessageOutlined, SafetyCertificateOutlined} from '@ant-design/icons';

export const PHONE_TABS = [
  {key: 'home', label: '首页', icon: HomeOutlined},
  {key: 'waybill', label: '运单', icon: FileTextOutlined},
  {key: 'credit', label: '信用', icon: SafetyCertificateOutlined},
  {key: 'voice', label: '提醒', icon: MessageOutlined},
];

export function PhoneFrame({time, tab, onTab, children}) {
  return (
    <div className="phone" role="region" aria-label="驾驶员手机端（模拟）">
      <div className="phone-status">
        <span>{time.slice(11, 16)}</span>
        <span>示例市危运 · 司机端</span>
        <span>演示</span>
      </div>
      <div className="phone-screen">{children}</div>
      <nav className="phone-tabs" aria-label="手机端导航">
        {PHONE_TABS.map(t => {
          const Icon = t.icon;
          return (
            <button key={t.key} type="button" className={t.key === tab ? 'is-active' : ''} onClick={() => onTab(t.key)}>
              <Icon aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
