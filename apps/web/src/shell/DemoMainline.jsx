// Demo tools section: the ten-step mainline with one-click advance and reset.
// Advancing performs the next step with the same rules the pages use, then opens
// that step's page as its role so the result is on screen.
import React from 'react';
import {Button, Popconfirm, Space, Steps} from 'antd';
import {useStore} from './StoreProvider.jsx';
import {useAction} from './useAction.js';
import {advanceMainline, currentStep, mainlineWaybill, STEPS} from '../domain/mainline.mjs';
import {resetMainline} from '../domain/mainline-reset.mjs';
import {roleById} from '../domain/roles.mjs';
import {MAINLINE_DRIVER, MAINLINE_VEHICLE} from '../domain/mainline-input.mjs';

// Which record to open after a step: the waybill, or the vehicle while in transit.
function targetId(step, waybillId) {
  if (step.page === 'waybills') return waybillId;
  if (step.page === 'monitor') return MAINLINE_VEHICLE;
  return undefined;
}

export function DemoMainline({onGo}) {
  const {state} = useStore();
  const run = useAction();
  const index = currentStep(state);
  const done = index >= STEPS.length;
  const advance = () => {
    const step = STEPS[index];
    const r = run(
      s => {
        advanceMainline(s);
        return mainlineWaybill(s)?.id;
      },
      `主线推进：${step.name}`,
      `已完成第 ${index + 1} 步「${step.name}」`,
    );
    if (!r.ok) return;
    onGo({
      role: step.role,
      page: step.page,
      id: targetId(step, r.result),
      phone: step.page === 'driver' ? MAINLINE_DRIVER : undefined,
    });
  };
  return (
    <div className="demo-section">
      <h5>演示主线 · 一单甲醇的十步</h5>
      <Steps
        orientation="vertical"
        size="small"
        current={index}
        items={STEPS.map((s, i) => ({
          title: `${s.name}（${roleById(s.role).persona}）`,
          content: i === index ? s.hint : undefined,
        }))}
      />
      <Space wrap>
        <Button type="primary" disabled={done || index === STEPS.length - 1} onClick={advance}>
          一键推进到下一步
        </Button>
        {index === STEPS.length - 1 && <span className="save-state">第 ⑩ 步「回边」用剧本 A 演示</span>}
        <Popconfirm
          title="重置主线？"
          description="删除主线运单及其产生的作业票、门禁、查验与评价记录，其他演示数据不变。"
          okText="重置"
          cancelText="取消"
          onConfirm={() => run(resetMainline, '重置主线', '主线已重置，可从第 ① 步重新演示')}
        >
          <Button>重置主线</Button>
        </Popconfirm>
      </Space>
    </div>
  );
}
