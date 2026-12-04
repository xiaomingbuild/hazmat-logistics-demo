// Sidebar (dark): brand plus the menu the current role is authorised for.
import React from 'react';
import {Menu} from 'antd';
import {
  AppstoreOutlined,
  AuditOutlined,
  CarOutlined,
  DashboardOutlined,
  InboxOutlined,
  LockOutlined,
  MobileOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import {menuForRole} from '../domain/pages.mjs';
import {BrandLogo} from './BrandLogo.jsx';
import {gated} from '../public-edition.mjs';

// Gated pages (public edition) carry a small lock (完整版提供).
const label = p =>
  gated[p.key] ? (
    <span>
      {p.title}
      <span className="menu-full-tag" title="完整版提供" aria-label="完整版提供">
        <LockOutlined />
      </span>
    </span>
  ) : (
    p.title
  );

// Group keys are prefixed so they never collide with page keys in the menu.
const GROUP_ICONS = {
  overview: <DashboardOutlined />,
  before: <AuditOutlined />,
  loading: <InboxOutlined />,
  transit: <CarOutlined />,
  evaluate: <SafetyCertificateOutlined />,
  joint: <TeamOutlined />,
  settings: <SettingOutlined />,
  driver: <MobileOutlined />,
  planned: <AppstoreOutlined />,
};

export function SideNav({roleId, activePage, onOpen}) {
  const groups = menuForRole(roleId);
  const items = groups.map(g => ({
    key: `group:${g.key}`,
    icon: GROUP_ICONS[g.key],
    label: g.name,
    children: g.pages.map(p => ({key: p.key, label: label(p)})),
  }));
  const openKeys = groups.filter(g => g.key !== 'planned').map(g => `group:${g.key}`);
  return (
    <>
      <BrandLogo />
      <Menu
        className="side-menu"
        theme="dark"
        key={roleId}
        mode="inline"
        items={items}
        selectedKeys={[activePage]}
        defaultOpenKeys={openKeys}
        onClick={({key}) => onOpen(key)}
      />
    </>
  );
}
