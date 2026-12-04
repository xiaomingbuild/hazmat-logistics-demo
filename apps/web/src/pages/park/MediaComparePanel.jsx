// Three-way media comparison shown side by side; a mismatch turns the row red
// and shows the simulated physical cut-off.
import React from 'react';
import {Alert} from 'antd';
import {CheckCircleFilled, CloseCircleFilled} from '@ant-design/icons';
import {BasisTag} from '../../components/BasisTag.jsx';

export function MediaComparePanel({media}) {
  if (!media) return <p className="save-state">完成五必查确认后执行比对：运单介质 × 罐体适装介质 × 鹤位介质。</p>;
  return (
    <>
      <div className={`media-compare ${media.ok ? 'is-pass' : 'is-fail'}`} role="table" aria-label="介质三方比对">
        <div role="row" className="media-compare-row">
          {media.columns.map(c => {
            const Icon = c.ok ? CheckCircleFilled : CloseCircleFilled;
            return (
              <div role="cell" key={c.key} className={`media-cell ${c.ok ? 'is-pass' : 'is-fail'}`}>
                <span className="media-cell-title">{c.title}</span>
                <strong>{c.value}</strong>
                <span className="media-cell-result">
                  <Icon aria-hidden="true" /> {c.ok ? '一致' : '不一致'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      {!media.ok && (
        <Alert
          type="error"
          showIcon
          title="介质不一致：开始装车已物理切断（模拟）"
          description={`${media.reason}。已推送预警并生成整改工单，运单作废，须重新核对后签发。`}
        />
      )}
      <span className="save-state">
        比对依据
        <BasisTag source="对标城市办法相关条款（示例市待写入）：运单、罐体与装卸设施介质一致" />
      </span>
    </>
  );
}
