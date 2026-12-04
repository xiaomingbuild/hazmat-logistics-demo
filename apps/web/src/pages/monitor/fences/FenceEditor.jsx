// New fence: click points on the map, then name it and choose kind and window.
import React from 'react';
import {Button, Form, Input, Select, Space} from 'antd';
import {FENCE_KINDS, FENCE_WINDOWS} from '../../../domain/fences.mjs';

export function FenceEditor({draft, values, onChange, onUndo, onCancel, onSave}) {
  const set = key => value => onChange({...values, [key]: value});
  return (
    <div className="fence-editor">
      <h5>新建电子围栏</h5>
      <p className="save-state">在右侧地图上依次点击围成区域（至少 3 个点），已点 {draft.length} 个。</p>
      <Form layout="vertical">
        <Form.Item label="围栏名称">
          <Input
            aria-label="围栏名称"
            placeholder="例如：南区城区限速区"
            value={values.name}
            onChange={e => set('name')(e.target.value)}
          />
        </Form.Item>
        <Form.Item label="类型">
          <Select
            aria-label="围栏类型"
            value={values.kind}
            onChange={set('kind')}
            options={Object.entries(FENCE_KINDS).map(([value, rule]) => ({value, label: `${value} · ${rule}`}))}
          />
        </Form.Item>
        <Form.Item label="生效时段">
          <Select
            aria-label="生效时段"
            value={values.window}
            onChange={set('window')}
            options={FENCE_WINDOWS.map(value => ({value}))}
          />
        </Form.Item>
      </Form>
      <Space wrap>
        <Button disabled={!draft.length} onClick={onUndo}>
          撤销上一点
        </Button>
        <Button onClick={onCancel}>取消</Button>
        <Button type="primary" onClick={onSave}>
          保存围栏
        </Button>
      </Space>
    </div>
  );
}
