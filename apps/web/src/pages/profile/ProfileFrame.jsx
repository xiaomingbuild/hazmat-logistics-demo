// Profile page frame: back button, title with tags, a figure strip and tabs.
import React from 'react';
import {Button, Space, Tabs} from 'antd';
import {ArrowLeftOutlined} from '@ant-design/icons';
import {PageHeading} from '../../components/PageHeading.jsx';
import {useViewState} from '../../view-state.jsx';

export function ProfileFrame({title, tags, subtitle, figures, tabs, storageKey}) {
  const [tab, setTab] = useViewState(`profile:${storageKey}`, tabs[0].key);
  const active = tabs.some(t => t.key === tab) ? tab : tabs[0].key;
  const heading = (
    <Space>
      <Button type="text" icon={<ArrowLeftOutlined />} aria-label="返回上一页" onClick={() => history.back()} />
      {title}
    </Space>
  );
  return (
    <>
      <PageHeading title={heading} subtitle={subtitle}>
        <div className="document-meta">{tags}</div>
      </PageHeading>
      <div className="work-strip" role="group" aria-label="画像概况">
        {figures.map(([label, value]) => (
          <div className="work-strip-item" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <section className="surface">
        <Tabs activeKey={active} onChange={setTab} items={tabs} />
      </section>
    </>
  );
}
