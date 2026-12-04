// Supervision notices (督办通知): yesterday's key problems per vehicle, sent to
// counties and enterprises in one click, and the daily feedback files with how
// each county and enterprise handled them.
import React, {useState} from 'react';
import {Modal, Table} from 'antd';
import {Status, tokens} from '../../../../design-system/theme.jsx';
import {useAction} from '../../../shell/useAction.js';
import {Panel} from '../ScreenPanels.jsx';
import {dispatchSpotChecks, feedbackFiles, fileSummary, spotChecks} from '../../../domain/supervision.mjs';
import {formatTime} from '../../../domain/time.mjs';

const VIEWS = {district: '区县处置情况', enterprise: '企业处置情况', vehicle: '车辆详情'};

function FileDetail({state, history, open, onClose}) {
  if (!open) return null;
  const {file, by} = open;
  const rows = by === 'vehicle' ? spotChecks(state, history, file.date) : fileSummary(state, history, file.date, by);
  const columns =
    by === 'vehicle'
      ? [
          {title: '车牌号', dataIndex: 'plate'},
          {title: '公司名称', dataIndex: 'company'},
          {title: '行政区域', dataIndex: 'district'},
          {title: '抽查事项', dataIndex: 'issue'},
          {title: '处置', dataIndex: 'closed', render: c => <Status value={c ? '已处置' : '处置中'} />},
        ]
      : [
          {title: by === 'district' ? '县区' : '企业', dataIndex: 'name'},
          {title: '问题数', dataIndex: 'total'},
          {title: '已处置', dataIndex: 'closed'},
          {title: '处置率', dataIndex: 'rate', render: r => `${r}%`},
        ];
  return (
    <Modal
      title={`${file.name} · ${VIEWS[by]}`}
      open
      onCancel={onClose}
      footer={null}
      width={tokens.overlay.comparison}
    >
      <Table
        rowKey={r => r.id || r.name}
        size="small"
        dataSource={rows}
        columns={columns}
        pagination={{defaultPageSize: 8}}
      />
    </Modal>
  );
}

export function SuperviseView({state, history}) {
  const run = useAction();
  const [detail, setDetail] = useState(null);
  const items = spotChecks(state, history);
  const sent = items.length > 0 && items[0].status === '已下发';
  const columns = [
    {title: '车牌号', dataIndex: 'plate'},
    {title: '公司名称', dataIndex: 'company'},
    {title: '行政区域', dataIndex: 'district'},
    {title: '抽查时间', dataIndex: 'checkTime', render: formatTime},
    {title: '抽查事项', dataIndex: 'issue'},
    {title: '下发状态', dataIndex: 'status', render: s => <Status value={s} />},
    {title: '下发时间', dataIndex: 'sentAt', render: t => (t ? formatTime(t) : '—')},
  ];
  const fileColumns = [
    {title: '序号', render: (_, __, i) => i + 1},
    {title: '文件名称', dataIndex: 'name'},
    {title: '下发时间', dataIndex: 'sentAt', render: formatTime},
    {
      title: '操作',
      render: (_, f) => (
        <span className="wall-ops">
          {Object.entries(VIEWS).map(([by, label]) => (
            <button key={by} type="button" onClick={() => setDetail({file: f, by})}>
              {label}
            </button>
          ))}
        </span>
      ),
    },
  ];
  const dispatch = () =>
    run(
      s => dispatchSpotChecks(s, history),
      '一键下发重点问题',
      n => `已下发 ${n} 条重点问题至区县与企业`,
    );
  return (
    <div className="wall-supervise">
      <Panel title={`重点问题抽查 · 昨日（共 ${items.length} 车）`} className="wall-supervise-top">
        <div className="wall-toolbar">
          <span>抽查结果按车辆汇总，下发后由属地区县和企业反馈处置情况。</span>
          <button type="button" className="wall-button" disabled={sent} onClick={dispatch}>
            {sent ? '今日已下发' : '一键下发'}
          </button>
        </div>
        <Table
          rowKey="id"
          size="small"
          dataSource={items}
          columns={columns}
          pagination={{defaultPageSize: 5}}
          className="wall-antd"
        />
      </Panel>
      <Panel title="重点问题反馈" className="wall-supervise-files">
        <Table
          rowKey="date"
          size="small"
          dataSource={feedbackFiles(state, history)}
          columns={fileColumns}
          pagination={{defaultPageSize: 4}}
          className="wall-antd"
        />
      </Panel>
      <FileDetail state={state} history={history} open={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
