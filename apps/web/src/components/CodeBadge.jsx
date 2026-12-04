// Credit code colour (绿 / 黄 / 红). These colours are reserved for codes only and
// always come with the code's name, so the badge never relies on colour alone.
import React from 'react';

const KIND = {绿: 'green', 黄: 'yellow', 红: 'red'};

export function CodeBadge({code, size = 'default', label}) {
  if (!KIND[code]) return '—';
  return (
    <span className={`code-badge code-${KIND[code]} code-${size}`}>
      <span className="code-dot" aria-hidden="true" />
      {label || `${code}码`}
    </span>
  );
}

// Large block used on the driver's phone and the gate result.
export function CodeBlock({code, title, subtitle}) {
  if (!KIND[code]) return null;
  return (
    <div className={`code-block code-${KIND[code]}`} role="img" aria-label={`${title || '通行码'}：${code}码`}>
      <svg viewBox="0 0 64 64" className="code-qr" aria-hidden="true">
        <rect x="4" y="4" width="20" height="20" rx="2" />
        <rect x="40" y="4" width="20" height="20" rx="2" />
        <rect x="4" y="40" width="20" height="20" rx="2" />
        <rect x="30" y="30" width="8" height="8" />
        <rect x="44" y="44" width="8" height="8" />
        <rect x="52" y="32" width="8" height="8" />
        <rect x="32" y="52" width="8" height="8" />
      </svg>
      <strong>{code}码</strong>
      {title && <span>{title}</span>}
      {subtitle && <small>{subtitle}</small>}
    </div>
  );
}
