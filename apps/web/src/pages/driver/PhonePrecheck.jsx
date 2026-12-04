// Pre-trip checklist on the phone: every item must be ticked before submitting.
import React, {useState} from 'react';
import {Button, Checkbox} from 'antd';
import {useAction} from '../../shell/useAction.js';
import {PRECHECK_ITEMS, submitPrecheck} from '../../domain/waybill-trip.mjs';

export function PhonePrecheck({wb}) {
  const run = useAction();
  const [checked, setChecked] = useState([]);
  const all = checked.length === PRECHECK_ITEMS.length;
  return (
    <div className="phone-precheck">
      <strong>出车前检查</strong>
      <Checkbox.Group
        className="phone-precheck-list"
        value={checked}
        onChange={setChecked}
        options={PRECHECK_ITEMS.map(i => ({value: i.key, label: i.name}))}
      />
      <Button
        type="primary"
        block
        size="large"
        disabled={!all}
        onClick={() =>
          run(
            s =>
              submitPrecheck(
                s,
                s.waybills.find(w => w.id === wb.id),
                checked,
              ),
            '驾驶员出车前检查',
            '出车前检查已提交',
          )
        }
      >
        {all ? '提交检查结果' : `还有 ${PRECHECK_ITEMS.length - checked.length} 项未确认`}
      </Button>
    </div>
  );
}
