// One badge style for delivery phases across the whole site.
import React from 'react';

const PHASES = {
  已启用: 'live',
  一期: 'live',
  二期: 'next',
  试点: 'pilot',
  规划中: 'plan',
  远期: 'plan',
};

export const PHASE_NAMES = Object.keys(PHASES);

export function PhaseBadge({phase, note}) {
  const kind = PHASES[phase] || 'plan';
  return (
    <span className={`phase-badge phase-${kind}`} title={note}>
      {phase}
      {note ? ` · ${note}` : ''}
    </span>
  );
}
