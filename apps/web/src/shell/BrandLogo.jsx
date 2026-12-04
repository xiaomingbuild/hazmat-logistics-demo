// Brand block of the dark sidebar: a small mark (the river's bend with a
// route running through three stops) and the platform name. Colours come from
// the tokens through CSS classes.
import React, {useId} from 'react';

export function BrandLogo() {
  // The nav is drawn twice (sider and mobile drawer): each copy needs its own gradient ids.
  const id = useId();
  const fill = `${id}-fill`,
    shine = `${id}-shine`;
  return (
    <div className="brand">
      <svg className="brand-logo" viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <linearGradient id={fill} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" className="brand-logo-stop-a" />
            <stop offset="1" className="brand-logo-stop-b" />
          </linearGradient>
          <linearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="brand-logo-shine-a" />
            <stop offset="0.5" className="brand-logo-shine-b" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill={`url(#${fill})`} />
        <rect width="32" height="32" rx="8" fill={`url(#${shine})`} />
        {/* The river bend, and the route that follows it. */}
        <path className="brand-logo-river" d="M5 22 C 11 22, 11 10, 17 10 S 23 22, 27 14" />
        <path className="brand-logo-route" d="M5 22 C 11 22, 11 10, 17 10 S 23 22, 27 14" />
        <circle className="brand-logo-stop" cx="5" cy="22" r="2" />
        <circle className="brand-logo-hub" cx="17" cy="10" r="2.6" />
        <circle className="brand-logo-stop" cx="27" cy="14" r="2" />
      </svg>
      <div className="brand-text">
        <strong>示例市智慧物流平台</strong>
        <small>危货协同监管</small>
      </div>
    </div>
  );
}
