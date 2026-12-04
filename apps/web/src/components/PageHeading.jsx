// Page title row with optional subtitle and actions, per the shared list template.
import React from 'react';
import {Typography} from 'antd';

export function PageHeading({title, subtitle, extra, children}) {
  return (
    <div className="page-heading">
      <div>
        <Typography.Title level={2}>{title}</Typography.Title>
        {subtitle && <Typography.Text type="secondary">{subtitle}</Typography.Text>}
        {children}
      </div>
      {extra}
    </div>
  );
}
