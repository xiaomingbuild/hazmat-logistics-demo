// Pass / fail rows for rule checks (issuance gate, park gate, five checks).
// Each row states the result in words with an icon, never colour alone.
import React from 'react';
import {CheckCircleFilled, CloseCircleFilled} from '@ant-design/icons';
import {BasisTag} from './BasisTag.jsx';

export function CheckRow({item, index}) {
  const Icon = item.pass ? CheckCircleFilled : CloseCircleFilled;
  return (
    <li className={`check-row ${item.pass ? 'is-pass' : 'is-fail'}`}>
      <Icon className="check-icon" aria-hidden="true" />
      <div className="check-body">
        <div className="check-title">
          {index !== undefined && <span className="check-index">{index + 1}</span>}
          <strong>{item.name}</strong>
          <span className="check-result">{item.pass ? '通过' : '未通过'}</span>
          {item.basis && <BasisTag source={item.basis} />}
        </div>
        {item.detail && <div className="check-detail">{item.detail}</div>}
        {!item.pass && item.fix && <div className="check-fix">整改：{item.fix}</div>}
      </div>
    </li>
  );
}

export function CheckList({items, numbered = false, label}) {
  return (
    <ul className="check-list" aria-label={label}>
      {items.map((item, i) => (
        <CheckRow key={item.code || item.key || item.name} item={item} index={numbered ? i : undefined} />
      ))}
    </ul>
  );
}
