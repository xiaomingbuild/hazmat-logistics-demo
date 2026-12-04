// 公开版引导页：被拦截的页面和不存在的页面都显示这页，说明功能并给出联系方式。
import React from 'react';
import {Alert, Button, Card, List, Result, Space, Typography} from 'antd';
import {LockOutlined, MailOutlined} from '@ant-design/icons';
import {disclaimer, gated, mailto, offers, project} from '../public-edition.mjs';
import wechat from '../../../../screenshots/wechat-search.png';

const {Text, Paragraph} = Typography;

export function ContactGate({code, name}) {
  return (
    <div className="contact-gate">
      <Alert
        type="info"
        showIcon
        title="部分内容暂不公开"
        description="有些部分原型由于隐私或版权的问题不方便展示，可以通过下面的联系方式获取。"
      />
      <Result
        icon={<LockOutlined />}
        title={name ? `「${name}」在完整版中提供` : '这个页面在完整版中提供'}
        subTitle={gated[code] || '公开版只保留了部分页面，其余页面和完整业务链路请联系获取。'}
      />
      <Card title="完整版能提供">
        <List
          dataSource={offers}
          renderItem={item => (
            <List.Item>
              <List.Item.Meta title={item.title} description={item.text} />
            </List.Item>
          )}
        />
      </Card>
      <Card title="联系获取">
        <Space orientation="vertical">
          <Text type="secondary">微信公众号：扫码，或在微信里搜「硅谷小明老师」</Text>
          <img className="contact-gate-badge" src={wechat} alt="微信扫码或搜一搜：硅谷小明老师" />
          <Text type="secondary">邮箱</Text>
          <Paragraph copyable={{text: project.email}}>{project.email}</Paragraph>
          <Button type="primary" icon={<MailOutlined />} href={mailto(name)}>
            发邮件咨询
          </Button>
          <Text type="secondary">邮件或公众号留言请注明「GitHub + {project.repo}」。</Text>
        </Space>
      </Card>
      <Card title="免责说明">
        <Paragraph type="secondary">{disclaimer}</Paragraph>
      </Card>
    </div>
  );
}
