// Copied from the chem-bio-erp prototype design-system/theme.jsx, then evolved independently.
// tokens.json is the single theme source; this file hands it to Ant Design.
import React from 'react';
import {ConfigProvider, App, Tag} from 'antd';
import zhCN from 'antd/locale/zh_CN';
import {
  AuditOutlined,
  CalendarOutlined,
  CarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  DisconnectOutlined,
  EditOutlined,
  FileSearchOutlined,
  FolderOutlined,
  InboxOutlined,
  InfoCircleOutlined,
  LinkOutlined,
  LockOutlined,
  QuestionCircleOutlined,
  RollbackOutlined,
  SafetyCertificateOutlined,
  SendOutlined,
  StopOutlined,
  SyncOutlined,
  ToolOutlined,
  WarningOutlined,
} from '@ant-design/icons';
import tokens from './tokens.json';
import './tokens.css';

const Icons = {
  AuditOutlined,
  CalendarOutlined,
  CarOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  CloseCircleOutlined,
  DisconnectOutlined,
  EditOutlined,
  FileSearchOutlined,
  FolderOutlined,
  InboxOutlined,
  InfoCircleOutlined,
  LinkOutlined,
  LockOutlined,
  QuestionCircleOutlined,
  RollbackOutlined,
  SafetyCertificateOutlined,
  SendOutlined,
  StopOutlined,
  SyncOutlined,
  ToolOutlined,
  WarningOutlined,
};

export {tokens};

function SelectChevron() {
  return (
    <svg className="hz-select-chevron" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Theme({children, compact = false}) {
  const theme = {token: tokens.token, cssVar: {key: 'hz-theme'}, components: tokens.components};
  return (
    <ConfigProvider
      button={{autoInsertSpace: false}}
      select={{suffixIcon: <SelectChevron />}}
      locale={zhCN}
      componentSize={compact ? 'small' : 'middle'}
      theme={theme}
    >
      <App message={{maxCount: 1, duration: 2}}>{children}</App>
    </ConfigProvider>
  );
}

// An empty value is shown as a dash rather than a blank tag carrying only an icon.
export function Status({value}) {
  if (value === undefined || value === null || value === '' || value === '—') return '—';
  const s = tokens.states[value] || {color: 'default', icon: 'InfoCircleOutlined'};
  const Icon = Icons[s.icon];
  return (
    <Tag color={s.color} icon={Icon ? <Icon /> : null}>
      {value}
    </Tag>
  );
}
