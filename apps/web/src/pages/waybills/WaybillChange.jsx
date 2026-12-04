// Change dialog (变更改派): pick another vehicle or driver of the same carrier
// and give a reason; the waybill goes back to "待签发" and must pass the gate again.
import React, {useState} from 'react';
import {Alert, Form, Input, Modal, Select} from 'antd';
import {useStore} from '../../shell/StoreProvider.jsx';
import {CodeBadge} from '../../components/CodeBadge.jsx';

const withCode = (label, code) => (
  <span className="option-with-badge">
    {label} <CodeBadge code={code} />
  </span>
);

export function ChangeDialog({wb, open, onCancel, onConfirm}) {
  const {state} = useStore();
  const [vehicleId, setVehicleId] = useState(wb.vehicleId);
  const [driverId, setDriverId] = useState(wb.driverId);
  const [reason, setReason] = useState('');
  const vehicles = state.vehicles.filter(v => v.enterpriseId === wb.enterpriseId);
  const drivers = state.people.filter(p => p.role === '驾驶员' && p.enterpriseId === wb.enterpriseId);
  return (
    <Modal
      title={`变更改派 · ${wb.no}`}
      open={open}
      onCancel={onCancel}
      onOk={() => onConfirm({vehicleId, driverId, reason})}
      okText="确认变更"
    >
      <Alert
        type="info"
        showIcon
        title="变更后运单回到「待签发」，须重新通过签发校验；原园区预约同时释放。"
        className="dialog-alert"
      />
      <Form layout="vertical">
        <Form.Item label="车辆">
          <Select
            aria-label="变更后的车辆"
            value={vehicleId}
            onChange={setVehicleId}
            options={vehicles.map(v => ({value: v.id, label: withCode(v.plate, v.code)}))}
          />
        </Form.Item>
        <Form.Item label="驾驶员">
          <Select
            aria-label="变更后的驾驶员"
            value={driverId}
            onChange={setDriverId}
            options={drivers.map(d => ({value: d.id, label: withCode(d.name, d.code)}))}
          />
        </Form.Item>
        <Form.Item label="变更原因">
          <Input.TextArea
            rows={2}
            aria-label="变更原因"
            placeholder="例如：原车辆临时故障、驾驶员请假"
            value={reason}
            onChange={e => setReason(e.target.value)}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
