// Create or correct a waybill. Saving submits it for issuance (待签发); a draft
// can be kept instead. A failed issuance is corrected here and resubmitted.
import React from 'react';
import {Alert, Button, Form, Space} from 'antd';
import {useStore} from '../../shell/StoreProvider.jsx';
import {useAction} from '../../shell/useAction.js';
import {navigate} from '../../shell/router.js';
import {PageHeading} from '../../components/PageHeading.jsx';
import {NotFound} from '../../shell/ErrorPages.jsx';
import {WaybillFields} from './WaybillFields.jsx';
import {AutoFieldsPanel} from './AutoFieldsPanel.jsx';
import {createWaybill, transition, updateWaybill} from '../../domain/waybill.mjs';
import {canCreateWaybill, visiblePeople, visibleVehicles} from '../../domain/scope.mjs';
import {MAINLINE_INPUT} from '../../domain/mainline.mjs';
import {CONSIGNEES} from '../../data/names.mjs';
import {waybillById} from '../../domain/lookup.mjs';
import {splitStops} from '../../domain/waybill-trip.mjs';

const FIELDS = Object.keys(MAINLINE_INPUT).concat('escortId', 'moreConsignees');
const pick = wb => Object.fromEntries(FIELDS.map(k => [k, wb[k]]));
const EDITABLE = ['草稿', '待签发', '签发失败'];

export function WaybillForm({page, waybillId}) {
  const {state, role} = useStore();
  const run = useAction();
  const [form] = Form.useForm();
  const values = Form.useWatch([], form) || {};
  const existing = waybillId && waybillById(state, waybillId);
  if (waybillId && !existing) return <NotFound what="运单" onHome={() => navigate('waybills')} />;

  const vehicles = visibleVehicles(state, role).filter(v => v.local);
  const people = visiblePeople(state, role);
  const drivers = people.filter(p => p.role === '驾驶员');
  const escorts = people.filter(p => p.role === '押运员');
  const allowed = canCreateWaybill(role) && (!existing || EDITABLE.includes(existing.status));

  const consignee = name => CONSIGNEES.find(c => c.name === name);
  // 一装多卸: the first consignee is stop 1, the others follow in the chosen order.
  const stopsFor = v => {
    if (v.type !== '一装多卸' || !v.moreConsignees?.length) return null;
    const names = [v.consignee, ...v.moreConsignees.filter(n => n !== v.consignee)];
    return splitStops(names.map(consignee).filter(Boolean), v.quantity || 0);
  };
  const withPlace = v => ({...v, unloadPlace: consignee(v.consignee)?.district || '', stops: stopsFor(v)});
  const save = submit => async () => {
    const input = withPlace(submit ? await form.validateFields() : form.getFieldsValue());
    const result = run(
      s => {
        if (!existing) return createWaybill(s, input, {submit});
        const wb = waybillById(s, existing.id);
        updateWaybill(s, wb, input);
        if (submit && wb.status === '草稿') transition(s, wb, '待签发', '保存并提交签发');
        return wb;
      },
      existing ? `修改运单 ${existing.no}` : '新建运单',
      submit ? '已保存，运单状态为「待签发」' : '草稿已保存',
    );
    if (result.ok) navigate('waybills', result.result.id);
  };

  const title = existing ? `修改运单 ${existing.no}` : '新建运单';
  return (
    <>
      <PageHeading title={title} subtitle="选择托运人、介质、车辆与驾驶员，其余字段由档案自动带出" />
      {existing?.status === '签发失败' && (
        <Alert
          className="inline-error"
          type="error"
          showIcon
          title="上次签发未通过"
          description={existing.gate?.items
            .filter(i => !i.pass)
            .map(i => `${i.name}：${i.fix}`)
            .join('；')}
        />
      )}
      {!allowed && <Alert className="inline-error" type="warning" showIcon title="当前角色或运单状态不允许修改" />}
      <div className="form-layout">
        <section className="surface form-section">
          <Form
            form={form}
            layout="vertical"
            disabled={!allowed}
            initialValues={existing ? pick(existing) : {escortMode: '电子押运', type: '一装一卸', quantity: 28}}
          >
            {!existing && (
              <Button type="link" className="template-link" onClick={() => form.setFieldsValue(MAINLINE_INPUT)}>
                套用常用运单：甲醇 · 启明开发区 → 东区
              </Button>
            )}
            <WaybillFields
              state={state}
              vehicles={vehicles}
              drivers={drivers}
              escorts={escorts}
              escortMode={values.escortMode}
              type={values.type}
            />
          </Form>
        </section>
        <AutoFieldsPanel state={state} values={values} />
      </div>
      <div className="action-bar">
        <span className="save-state">保存后在运单详情中点「签发」，系统逐项校验 12 项准入条件</span>
        <Space>
          <Button onClick={() => navigate('waybills', existing?.id)}>取消</Button>
          <Button disabled={!allowed} onClick={save(false)}>
            暂存草稿
          </Button>
          <Button type="primary" disabled={!allowed} onClick={save(true)}>
            保存并提交签发
          </Button>
        </Space>
      </div>
    </>
  );
}
