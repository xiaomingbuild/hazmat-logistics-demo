// Gallery sections. Each section shows one family of components with demo data.
import React, {useState} from 'react';
import {Alert, App, Button, Drawer, Form, Input, InputNumber, Segmented, Select, Space, Table, Timeline} from 'antd';
import {Empty, Skeleton, Typography} from 'antd';
import {Status, tokens} from '../../design-system/theme.jsx';
import {CodeBadge, CodeBlock} from '../components/CodeBadge.jsx';
import {LevelBadge} from '../components/LevelBadge.jsx';
import {PhaseBadge, PHASE_NAMES} from '../components/PhaseBadge.jsx';
import {BasisTag, BenchmarkNote} from '../components/BasisTag.jsx';
import {SchematicMap} from '../components/map/SchematicMap.jsx';

const {Title} = Typography;

export function StatusSection() {
  return (
    <>
      <Title level={3}>01 / 业务状态</Title>
      <p>运单、作业票、门禁、预警、工单、证照等状态：图标 + 文字 + 语义色，定义来自 tokens.json。</p>
      <div className="status-wall">
        {Object.keys(tokens.states).map(v => (
          <Status key={v} value={v} />
        ))}
      </div>
    </>
  );
}

export function CodeSection() {
  return (
    <>
      <Title level={3}>02 / 信用码色、预警等级与分期徽标</Title>
      <Alert
        type="warning"
        showIcon
        title="绿 / 黄 / 红只表示信用码色"
        description="其他状态不得借用码色；预警等级用独立图标与文字（提示 / 干预 / 联动），不只靠颜色区分。"
      />
      <Space wrap className="gallery-row">
        <CodeBadge code="绿" />
        <CodeBadge code="黄" />
        <CodeBadge code="红" />
        <CodeBadge code="红" size="large" label="驾驶员红码" />
      </Space>
      <Space wrap className="gallery-row" align="start">
        <CodeBlock code="绿" title="驾驶员通行码" subtitle="可正常上岗" />
        <CodeBlock code="黄" title="驾驶员通行码" subtitle="限制承接高风险运输" />
        <CodeBlock code="红" title="驾驶员通行码" subtitle="已停止上岗，请完成 3 天线上培训" />
      </Space>
      <Space wrap className="gallery-row">
        <LevelBadge level={1} />
        <LevelBadge level={2} />
        <LevelBadge level={3} />
      </Space>
      <Space wrap className="gallery-row">
        {PHASE_NAMES.map(p => (
          <PhaseBadge key={p} phase={p} />
        ))}
        <PhaseBadge phase="二期" note="需现场硬件改造" />
      </Space>
      <p className="gallery-row">
        查验记录须电子留痕
        <BasisTag source="对标城市办法相关条款：未执行查验记录罚 1 万—3 万元" />
      </p>
      <BenchmarkNote text="超速 ↓约 45%" source="对标专题；时点与口径见原文，另有其他口径" />
    </>
  );
}

export function MapSection() {
  const vehicles = [
    {id: 'a', plate: '示C·模0101', code: '绿', x: 643, y: 390, showLabel: true},
    {id: 'b', plate: '示C·模0102', code: '黄', x: 371, y: 437},
    {id: 'c', plate: '示C·模0103', code: '红', x: 763, y: 537, alarm: true},
    {id: 'd', plate: '示C·模0104', code: '绿', x: 751, y: 283, selected: true, showLabel: true},
  ];
  return (
    <>
      <Title level={3}>03 / 自绘示意地图</Title>
      <p>区县轮廓、主要道路、启明开发区、示例市区、事故多发路段与禁行区；不联网、不用真实底图。</p>
      <div className="gallery-maps">
        <SchematicMap vehicles={vehicles} routeIds={['R-E-S']} showResources />
        <div className="gallery-dark">
          <SchematicMap vehicles={vehicles} dark legend={false} />
        </div>
      </div>
    </>
  );
}

export function ListSection() {
  const {message} = App.useApp();
  const [scene, setScene] = useState('正常');
  const [drawer, setDrawer] = useState(false);
  const rows = [
    {id: 'YD202610220001', plate: '示C·模0101', medium: '甲醇', status: '已签发', code: '绿'},
    {id: 'YD202610220002', plate: '示C·模0102', medium: '汽油', status: '签发失败', code: '红'},
  ];
  const columns = [
    {title: '运单号', dataIndex: 'id'},
    {title: '牵引车', dataIndex: 'plate'},
    {title: '介质', dataIndex: 'medium'},
    {title: '驾驶员码色', dataIndex: 'code', render: v => <CodeBadge code={v} />},
    {title: '状态', dataIndex: 'status', render: v => <Status value={v} />},
    {
      title: '操作',
      render: () => (
        <Button type="link" onClick={() => setDrawer(true)}>
          查看
        </Button>
      ),
    },
  ];
  const body = {
    加载: <Skeleton active />,
    空状态: <Empty description="暂无运单。新建运单后在此查看。" />,
    错误: <Alert type="error" showIcon title="模拟读取失败，输入已保留" />,
  }[scene];
  return (
    <>
      <Title level={3}>04 / 列表、筛选与反馈</Title>
      <div className="filter-bar">
        <Input.Search
          aria-label="检索"
          placeholder="运单号 / 车牌"
          onSearch={v => message.info(v ? '筛选：' + v : '已清除')}
        />
        <Select
          aria-label="状态筛选"
          defaultValue="全部"
          options={['全部', '已签发', '在途'].map(value => ({value}))}
        />
        <Segmented options={['正常', '空状态', '加载', '错误']} value={scene} onChange={setScene} />
      </div>
      <div className="surface">
        {body || <Table rowKey="id" size="middle" dataSource={rows} columns={columns} pagination={false} />}
      </div>
      <Drawer title="运单摘要" open={drawer} onClose={() => setDrawer(false)}>
        <Timeline items={[{content: '企业建单'}, {content: '签发闸门 12 项通过'}, {content: '向园区发起预约'}]} />
      </Drawer>
    </>
  );
}

export function FormSection() {
  const {message} = App.useApp();
  return (
    <>
      <Title level={3}>05 / 表单</Title>
      <Form layout="vertical" className="gallery-form" onFinish={() => message.success('校验通过（演示）')}>
        <Form.Item label="危险货物" name="medium" rules={[{required: true, message: '请选择危险货物'}]}>
          <Select options={[{value: 'methanol', label: '甲醇 · UN1230 · 第3类'}]} />
        </Form.Item>
        <Form.Item label="数量 / 吨" name="qty" rules={[{required: true, message: '请输入数量'}]}>
          <InputNumber min={0.1} className="full-control" />
        </Form.Item>
        <Form.Item label="申诉理由">
          <Input.TextArea rows={3} placeholder="写明事实与依据" />
        </Form.Item>
        <Button type="primary" htmlType="submit">
          校验并保存
        </Button>
      </Form>
    </>
  );
}
