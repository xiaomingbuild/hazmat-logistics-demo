// The ten-step chain of one waybill, with the step it has reached highlighted.
// The last step points back to the first: the evaluation feeds the next issuance.
import React from 'react';
import {Steps} from 'antd';
import {CHAIN, chainIndex} from '../../domain/waybill.mjs';

export function ChainSteps({wb}) {
  const reached = chainIndex(wb);
  const failed = wb.status === '签发失败' || wb.status === '已作废';
  return (
    <section className="surface chain-steps">
      <h5>运输链路</h5>
      <Steps
        size="small"
        current={reached}
        status={failed ? 'error' : 'process'}
        items={CHAIN.map((title, i) => ({
          title,
          content: i === CHAIN.length - 1 ? '评价结果回到下一单准入' : undefined,
        }))}
      />
    </section>
  );
}
