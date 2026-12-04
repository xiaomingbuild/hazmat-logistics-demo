// Component gallery for this project (components.html).
import React from 'react';
import {createRoot} from 'react-dom/client';
import {Button, Divider, Typography} from 'antd';
import {Theme} from '../../design-system/theme.jsx';
import {CodeSection, FormSection, ListSection, MapSection, StatusSection} from './Sections.jsx';
import '../style.css';

function Gallery() {
  return (
    <div className="gallery">
      <div className="eyebrow">DEMO CITY SMART LOGISTICS / DESIGN SYSTEM</div>
      <Typography.Title>闭环可见，口径清楚。</Typography.Title>
      <p>设计系统复用自 chem-bio-erp 原型，之后独立演进 · 所有示例均为演示数据</p>
      <Button type="primary" href="./index.html">
        进入演示原型
      </Button>
      <Divider />
      <StatusSection />
      <Divider />
      <CodeSection />
      <Divider />
      <MapSection />
      <Divider />
      <ListSection />
      <Divider />
      <FormSection />
    </div>
  );
}

createRoot(document.getElementById('root')).render(
  <Theme>
    <Gallery />
  </Theme>,
);
