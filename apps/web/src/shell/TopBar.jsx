// Top bar: breadcrumb, function search, demo-data mark, role switch and tools.
import React from 'react';
import {Breadcrumb, Button, Layout, Space, Tooltip} from 'antd';
import {MenuOutlined, MoreOutlined, SearchOutlined} from '@ant-design/icons';
import {GROUPS} from '../domain/pages.mjs';
import {RoleSwitcher} from './RoleSwitcher.jsx';

export function TopBar({page, crumb, roleId, onRoleChange, onSearch, onTools, onMenu}) {
  const group = page && GROUPS.find(g => g.key === page.group);
  const items = [{title: '示例市智慧物流'}];
  if (group) items.push({title: group.name});
  if (page) items.push({title: crumb ? <a href={`#/${page.key}`}>{page.title}</a> : page.title});
  if (crumb) items.push({title: crumb === 'new' ? '新建' : crumb});
  return (
    <Layout.Header className="topbar">
      <Space className="topbar-location">
        <Button className="mobile-menu" aria-label="打开导航" icon={<MenuOutlined />} onClick={onMenu} />
        <Breadcrumb items={items} />
      </Space>
      <Space className="topbar-actions">
        <Tooltip title="查找功能入口">
          <Button type="text" aria-label="功能搜索" icon={<SearchOutlined />} onClick={onSearch}>
            <span className="function-search-label">功能搜索</span>
          </Button>
        </Tooltip>
        <span className="demo-data-mark">演示数据</span>
        <RoleSwitcher roleId={roleId} onChange={onRoleChange} />
        <Tooltip title="演示工具">
          <Button type="text" icon={<MoreOutlined />} aria-label="演示工具" onClick={onTools} />
        </Tooltip>
      </Space>
    </Layout.Header>
  );
}
