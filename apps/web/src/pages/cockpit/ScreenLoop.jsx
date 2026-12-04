// The closed loop on the big screen: the mainline waybill moving through its ten
// steps, and the feedback edge — how often a credit code stopped the next waybill.
import React from 'react';
import {CheckOutlined, RetweetOutlined} from '@ant-design/icons';

function stepClass(i, current) {
  if (i < current) return 'is-done';
  return i === current ? 'is-current' : '';
}

export function ScreenLoop({loop}) {
  const {feedback} = loop;
  const label = loop.waybillNo ? `${loop.plate} · 甲醇 · ${loop.waybillNo}` : `${loop.plate} · 待建单`;
  return (
    <section className="screen-loop" aria-label="闭环追踪">
      <div className="screen-loop-head">
        <span className="screen-loop-title">
          闭环追踪 <small>{label}</small>
        </span>
        <div className="screen-loop-feedback" aria-label="回边：码色作用于下一单">
          <span>
            <strong>{feedback.issuanceBlocked}</strong>红码拦截签发
          </span>
          <span>
            <strong>{feedback.gateBlocked}</strong>禁止入园装货
          </span>
          <span>
            <strong>{feedback.stoppedDrivers}</strong>停止上岗驾驶员
          </span>
        </div>
      </div>
      <div className="screen-loop-track">
        <ol>
          {loop.steps.map((name, i) => (
            <li key={name} className={stepClass(i, loop.step)}>
              <span className="screen-loop-dot" aria-hidden="true">
                {i < loop.step ? <CheckOutlined /> : i + 1}
              </span>
              <span>{name}</span>
            </li>
          ))}
        </ol>
        <span className="screen-loop-back" aria-hidden="true">
          <RetweetOutlined /> 评价回到准入
        </span>
      </div>
    </section>
  );
}
