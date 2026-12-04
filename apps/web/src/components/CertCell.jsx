// A certificate expiry date with its state (有效 / 即将到期 / 已过期).
import React from 'react';
import {Status} from '../../design-system/theme.jsx';
import {certState} from '../domain/time.mjs';

export function CertCell({expires, now}) {
  if (!expires) return '—';
  const state = certState(expires, now);
  return (
    <span className="cert-cell">
      <span>{expires}</span>
      {state !== '有效' && <Status value={state} />}
    </span>
  );
}
