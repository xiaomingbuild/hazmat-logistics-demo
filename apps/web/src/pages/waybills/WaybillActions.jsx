// Waybill actions by status and role: issue (with the gate panel), correct,
// submit a draft, change vehicle or driver, void with a reason, archive after unloading.
import React, {useState} from 'react';
import {Button, Input, Modal, Space, Tooltip} from 'antd';
import {tokens} from '../../../design-system/theme.jsx';
import {useStore} from '../../shell/StoreProvider.jsx';
import {useAction} from '../../shell/useAction.js';
import {navigate} from '../../shell/router.js';
import {GateResult} from './GateResult.jsx';
import {ChangeDialog} from './WaybillChange.jsx';
import {issue} from '../../domain/gate.mjs';
import {transition, voidWaybill} from '../../domain/waybill.mjs';
import {archiveWaybill} from '../../domain/evaluation.mjs';
import {canArchiveWaybill, canCreateWaybill} from '../../domain/scope.mjs';
import {waybillById} from '../../domain/lookup.mjs';
import {canChange, changeWaybill} from '../../domain/waybill-change.mjs';

const VOIDABLE = ['草稿', '待签发', '签发失败', '已签发'];

function VoidDialog({open, onCancel, onConfirm}) {
  const [reason, setReason] = useState('');
  return (
    <Modal
      title="作废运单"
      open={open}
      onCancel={onCancel}
      onOk={() => onConfirm(reason)}
      okText="确认作废"
      okButtonProps={{danger: true}}
    >
      <Input.TextArea
        rows={3}
        aria-label="作废原因"
        placeholder="写明作废原因"
        value={reason}
        onChange={e => setReason(e.target.value)}
      />
    </Modal>
  );
}

export function WaybillActions({wb}) {
  const {role} = useStore();
  const run = useAction();
  const [gateOpen, setGateOpen] = useState(false);
  const [voidOpen, setVoidOpen] = useState(false);
  const [changeOpen, setChangeOpen] = useState(false);
  const owner = canCreateWaybill(role);
  const act = (fn, label, success) => run(s => fn(s, waybillById(s, wb.id)), label, success);

  const buttons = [];
  if (owner && wb.status === '待签发') {
    const onIssue = () => {
      const r = act(issue, `签发运单 ${wb.no}`);
      if (r.ok) setGateOpen(true);
    };
    buttons.push(
      <Button key="issue" type="primary" onClick={onIssue}>
        签发
      </Button>,
    );
  }
  if (owner && wb.status === '草稿') {
    buttons.push(
      <Button
        key="submit"
        type="primary"
        onClick={() => act((s, w) => transition(s, w, '待签发', '提交签发'), '提交签发', '已提交，待签发')}
      >
        提交签发
      </Button>,
    );
  }
  if (owner && ['草稿', '待签发', '签发失败'].includes(wb.status)) {
    buttons.push(
      <Button key="edit" onClick={() => navigate('waybills', wb.id, {edit: 1})}>
        {wb.status === '签发失败' ? '修改后重新提交' : '修改'}
      </Button>,
    );
  }
  if (owner && canChange(wb)) {
    buttons.push(
      <Button key="change" onClick={() => setChangeOpen(true)}>
        变更改派
      </Button>,
    );
  }
  if (owner && VOIDABLE.includes(wb.status)) {
    buttons.push(
      <Button key="void" danger onClick={() => setVoidOpen(true)}>
        作废
      </Button>,
    );
  }
  if (wb.status === '已卸货') {
    buttons.push(
      canArchiveWaybill(role) ? (
        <Button
          key="archive"
          type="primary"
          onClick={() => act(archiveWaybill, `归档运单 ${wb.no}`, r => `已归档：${r.note}`)}
        >
          归档并评价
        </Button>
      ) : (
        <Tooltip key="archive" title="由运输企业或危运管理服务中心归档">
          <Button disabled>归档并评价</Button>
        </Tooltip>
      ),
    );
  }
  if (wb.gate)
    buttons.push(
      <Button key="gate" onClick={() => setGateOpen(true)}>
        查看签发校验
      </Button>,
    );

  return (
    <>
      <Space wrap>{buttons}</Space>
      <Modal
        title={`签发闸门 · ${wb.no}`}
        open={gateOpen}
        onCancel={() => setGateOpen(false)}
        footer={<Button onClick={() => setGateOpen(false)}>关闭</Button>}
        width={tokens.overlay.comparison}
        className="business-operation-modal"
      >
        <GateResult gate={wb.gate} />
      </Modal>
      {changeOpen && (
        <ChangeDialog
          wb={wb}
          open
          onCancel={() => setChangeOpen(false)}
          onConfirm={input => {
            const r = act((s, w) => changeWaybill(s, w, input), `变更改派 ${wb.no}`, '已变更，请重新签发');
            if (r.ok) setChangeOpen(false);
          }}
        />
      )}
      <VoidDialog
        open={voidOpen}
        onCancel={() => setVoidOpen(false)}
        onConfirm={reason => {
          const r = act((s, w) => voidWaybill(s, w, reason), `作废运单 ${wb.no}`, '运单已作废');
          if (r.ok) setVoidOpen(false);
        }}
      />
    </>
  );
}
