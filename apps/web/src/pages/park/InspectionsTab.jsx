// Inspection records (B02): every check is logged automatically and can be
// exported as CSV for the park's own filing.
import React from 'react';
import {Button, Table} from 'antd';
import {DownloadOutlined} from '@ant-design/icons';
import {Status} from '../../../design-system/theme.jsx';
import {BasisTag} from '../../components/BasisTag.jsx';
import {formatTime} from '../../domain/time.mjs';
import {saveCsv} from '../../shell/download.js';
import {toCsv} from '../../domain/report-export.mjs';

const RESULT = {通过: '通过', 一致: '通过', 不通过: '不通过', 不一致: '不通过'};

function exportCsv(rows) {
  const header = ['时间', '作业票', '运单', '车牌', '查验项', '结果', '说明', '查验人'];
  const lines = rows.map(r => [r.time, r.ticketId, r.waybillId, r.plate, r.kind, r.result, r.detail, r.inspector]);
  saveCsv('启明开发区-查验记录.csv', toCsv(header, lines));
}

export function InspectionsTab({state}) {
  const rows = state.inspections;
  const columns = [
    {title: '时间', dataIndex: 'time', render: formatTime},
    {title: '作业票', dataIndex: 'ticketId'},
    {title: '车牌', dataIndex: 'plate'},
    {title: '查验项', dataIndex: 'kind'},
    {title: '结果', dataIndex: 'result', render: v => <Status value={RESULT[v] || v} />},
    {title: '说明', dataIndex: 'detail'},
    {title: '查验人', dataIndex: 'inspector'},
  ];
  return (
    <div className="section-stack">
      <div className="section-title">
        <span>
          查验过程自动留痕，不需另行填写纸质记录
          <BasisTag source="对标城市办法相关条款：未执行查验记录制度的，罚款 1 万元以上 3 万元以下（示例市待写入）" />
        </span>
        <Button icon={<DownloadOutlined />} disabled={!rows.length} onClick={() => exportCsv(rows)}>
          导出查验记录
        </Button>
      </div>
      <Table
        rowKey="id"
        size="small"
        dataSource={rows}
        columns={columns}
        scroll={{x: 'max-content'}}
        locale={{emptyText: '今日暂无查验记录'}}
      />
    </div>
  );
}
