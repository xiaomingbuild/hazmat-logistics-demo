// Planned business domains: positioning, function list and phase; no interaction,
// so nobody mistakes them for delivered features.
import React from 'react';
import {Alert, Button} from 'antd';
import {navigate} from '../../shell/router.js';
import {PageHeading} from '../../components/PageHeading.jsx';
import {PhaseBadge} from '../../components/PhaseBadge.jsx';
import {PLANNED} from '../../data/platform.mjs';

export function PlannedPage({page}) {
  const p = PLANNED[page.key];
  const phase = p.functions.every(f => f.phase === '远期') ? '远期' : '规划中';
  return (
    <>
      <PageHeading title={p.title} subtitle={p.domain} extra={<PhaseBadge phase={phase} />} />
      <Alert
        className="inline-error"
        type="info"
        showIcon
        title="规划中：本页只展示定位与功能规划，一期不建设"
        description="复用同一套数据底座与能力中台（主数据、规则、预警、信用、工单、AI），后续按业务成熟度逐步启用，不重建系统。"
      />
      <section className="surface">
        <h5>定位</h5>
        <p>{p.position}</p>
        <h5>主要功能</h5>
        <ul className="planned-list">
          {p.functions.map(f => (
            <li key={f.name}>
              <span>{f.name}</span>
              <PhaseBadge phase={f.phase} />
            </li>
          ))}
        </ul>
      </section>
      <Button onClick={() => navigate('panorama')}>返回平台全景</Button>
    </>
  );
}
