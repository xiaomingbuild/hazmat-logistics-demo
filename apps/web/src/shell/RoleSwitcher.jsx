// "切换演示角色" in the top-right corner. Switching opens the role's home page.
import React from 'react';
import {Select} from 'antd';
import {UserSwitchOutlined} from '@ant-design/icons';
import {ROLES} from '../domain/roles.mjs';

export const roleOptions = ROLES.map(r => ({value: r.id, label: `${r.persona} · ${r.name}`}));

export function RoleSwitcher({roleId, onChange, className}) {
  return (
    <span className={className || 'role-switcher'}>
      <UserSwitchOutlined aria-hidden="true" />
      <Select
        aria-label="切换演示角色"
        value={roleId}
        onChange={onChange}
        options={roleOptions}
        popupMatchSelectWidth={false}
        variant="borderless"
      />
    </span>
  );
}
