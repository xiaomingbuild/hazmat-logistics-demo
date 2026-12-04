// Demo tools drawer: environment notice, role, narration mode and reset; the
// mainline and scenario sections are passed in as separate components.
import React from 'react';
import {Alert, Button, Divider, Drawer, Form, Popconfirm, Select, Space, Switch, Typography} from 'antd';
import {tokens} from '../../design-system/theme.jsx';
import {roleOptions} from './RoleSwitcher.jsx';
import {formatTime} from '../domain/time.mjs';

const {Text} = Typography;

export function DemoTools({open, onClose, roleId, onRoleChange, onReset, now, narration, onNarration, children}) {
  return (
    <Drawer title="演示工具" open={open} onClose={onClose} size={tokens.overlay.standard}>
      <Alert
        type="info"
        showIcon
        title="本地演示环境"
        description="所有企业、车辆、人员与运单均为虚构的演示数据，保存在当前浏览器；北斗、视频、门禁、地磅等外部系统未接入，以模拟数据代替。"
      />
      <Divider />
      <Form layout="vertical">
        <Form.Item label="演示角色">
          <Select aria-label="演示角色" value={roleId} onChange={onRoleChange} options={roleOptions} />
        </Form.Item>
        <Form.Item label="讲解模式" extra="打开后每页右下角显示讲解要点；业务界面本身不显示文档标注。">
          <Switch aria-label="讲解模式" checked={narration} onChange={onNarration} />
        </Form.Item>
      </Form>
      <Space wrap align="center">
        <Text type="secondary">演示时钟 {formatTime(now)}</Text>
        <Popconfirm
          title="重置演示数据？"
          description="清除本机全部操作记录，恢复到初始演示数据。"
          okText="重置"
          cancelText="取消"
          onConfirm={onReset}
        >
          <Button danger>重置演示数据</Button>
        </Popconfirm>
      </Space>
      {children}
      <Divider />
      <a href="./components.html" target="_blank" rel="noreferrer">
        查看组件与规范
      </a>
    </Drawer>
  );
}
