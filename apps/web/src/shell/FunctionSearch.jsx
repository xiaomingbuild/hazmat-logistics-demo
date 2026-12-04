// Function search: finds authorised pages by name, grouped by menu group.
import React, {useMemo, useRef, useState} from 'react';
import {Button, Empty, Input, Modal, Typography} from 'antd';
import {SearchOutlined} from '@ant-design/icons';
import {menuForRole} from '../domain/pages.mjs';

const {Text} = Typography;

export function FunctionSearch({open, roleId, onClose, onOpen}) {
  const [query, setQuery] = useState('');
  const input = useRef(null);
  const groups = useMemo(() => {
    const q = query.trim();
    return menuForRole(roleId)
      .map(g => ({...g, pages: g.pages.filter(p => !q || p.title.includes(q) || g.name.includes(q))}))
      .filter(g => g.pages.length);
  }, [query, roleId]);
  const total = groups.reduce((n, g) => n + g.pages.length, 0);
  const choose = key => {
    onOpen(key);
    onClose();
    setQuery('');
  };

  return (
    <Modal
      title="功能搜索"
      open={open}
      onCancel={onClose}
      footer={null}
      afterOpenChange={visible => visible && input.current?.focus()}
    >
      <Input
        ref={input}
        aria-label="功能名称"
        prefix={<SearchOutlined />}
        placeholder="输入功能名称，如运单、门禁、信用"
        allowClear
        value={query}
        onChange={e => setQuery(e.target.value)}
        onPressEnter={() => total === 1 && choose(groups[0].pages[0].key)}
      />
      <div className="function-search-results">
        {total === 0 && <Empty description="当前角色没有匹配的功能" />}
        {groups.map(g => (
          <div key={g.key} className="function-search-group">
            <Text type="secondary">{g.name}</Text>
            {g.pages.map(p => (
              <Button key={p.key} type="link" onClick={() => choose(p.key)}>
                {p.title}
              </Button>
            ))}
          </div>
        ))}
      </div>
    </Modal>
  );
}
