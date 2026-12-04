// Fields the enterprise chooses when creating a waybill. Everything derivable
// from these choices is shown read-only in the auto-filled panel.
import React from 'react';
import {Form, InputNumber, Radio, Select} from 'antd';
import {MEDIA, TANK_KINDS, WAYBILL_TYPES} from '../../domain/catalog.mjs';
import {ROUTES, startsAtPark} from '../../domain/geo.mjs';
import {CONSIGNEES, SHIPPERS} from '../../data/names.mjs';
import {CodeBadge} from '../../components/CodeBadge.jsx';

const required = label => [{required: true, message: `请选择${label}`}];
const PARK_ROUTES = ROUTES.filter(startsAtPark);

const personLabel = p => (
  <span className="option-with-badge">
    {p.name} <CodeBadge code={p.code} />
    {p.status === '停止上岗' && <span className="option-note">停止上岗</span>}
  </span>
);

export function WaybillFields({state, vehicles, drivers, escorts, escortMode, type}) {
  const tankOf = v => state.tanks.find(t => t.id === v.tankId);
  return (
    <>
      <h5 className="form-group-title">货物与收发货方</h5>
      <div className="form-grid">
        <Form.Item label="托运人" name="shipper" rules={required('托运人')}>
          <Select options={SHIPPERS.map(value => ({value}))} />
        </Form.Item>
        <Form.Item label="收货人" name="consignee" rules={required('收货人')}>
          <Select options={CONSIGNEES.map(c => ({value: c.name, label: `${c.name}（${c.district}）`}))} />
        </Form.Item>
        <Form.Item label="危险货物" name="mediumId" rules={required('危险货物')}>
          <Select options={MEDIA.map(m => ({value: m.id, label: `${m.name} · ${m.un} · ${m.cls}`}))} />
        </Form.Item>
        <Form.Item label="数量 / 吨" name="quantity" rules={[{required: true, message: '请输入数量'}]}>
          <InputNumber min={1} max={40} className="full-control" />
        </Form.Item>
      </div>
      <h5 className="form-group-title">车辆与人员</h5>
      <div className="form-grid">
        <Form.Item label="牵引车" name="vehicleId" rules={required('牵引车')}>
          <Select
            showSearch
            optionFilterProp="search"
            options={vehicles.map(v => ({
              value: v.id,
              search: v.plate,
              label: (
                <span className="option-with-badge">
                  {v.plate} <CodeBadge code={v.code} />
                  <span className="option-note">{TANK_KINDS[tankOf(v)?.kind]?.name}</span>
                </span>
              ),
            }))}
          />
        </Form.Item>
        <Form.Item label="驾驶员" name="driverId" rules={required('驾驶员')}>
          <Select options={drivers.map(p => ({value: p.id, label: personLabel(p)}))} />
        </Form.Item>
        <Form.Item label="押运方式" name="escortMode" rules={required('押运方式')}>
          <Radio.Group
            options={[
              {value: '电子押运', label: '电子押运（试点）'},
              {value: '随车押运员', label: '随车押运员'},
            ]}
          />
        </Form.Item>
        {escortMode === '随车押运员' && (
          <Form.Item label="押运员" name="escortId" rules={required('押运员')}>
            <Select options={escorts.map(p => ({value: p.id, label: personLabel(p)}))} />
          </Form.Item>
        )}
      </div>
      <h5 className="form-group-title">装卸与线路</h5>
      <div className="form-grid">
        <Form.Item label="报备路线" name="routeId" rules={required('报备路线')}>
          <Select options={PARK_ROUTES.map(r => ({value: r.id, label: r.name}))} />
        </Form.Item>
        <Form.Item label="运单类型" name="type" rules={required('运单类型')}>
          <Select options={WAYBILL_TYPES.map(value => ({value}))} />
        </Form.Item>
        {type === '一装多卸' && (
          <Form.Item
            label="其余卸货点"
            name="moreConsignees"
            extra="按选择顺序依次卸货，数量平均分配"
            rules={[{required: true, message: '请选择其余卸货点'}]}
          >
            <Select
              mode="multiple"
              maxCount={3}
              options={CONSIGNEES.map(c => ({value: c.name, label: `${c.name}（${c.district}）`}))}
            />
          </Form.Item>
        )}
      </div>
    </>
  );
}
