// "依据" tag: regulations and benchmarks shown as a small tag, source on hover.
import React from 'react';
import {Tooltip} from 'antd';
import {BookOutlined} from '@ant-design/icons';

export function BasisTag({source, label = '依据'}) {
  return (
    <Tooltip title={source}>
      <span className="basis-tag" tabIndex={0} aria-label={`${label}：${source}`}>
        <BookOutlined aria-hidden="true" />
        {label}
      </span>
    </Tooltip>
  );
}

// Benchmark-city figures: always labelled as a benchmark with its source.
export function BenchmarkNote({text, source}) {
  return (
    <span className="benchmark-note">
      对标城市：{text}（对标值，非示例市数据）
      <BasisTag source={source} label="来源" />
    </span>
  );
}
