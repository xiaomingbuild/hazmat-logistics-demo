// Shareable data catalogue: 18 entries (5 unconditional, 13 conditional) and the
// mounting rate, one of the phase-1 acceptance figures.
import React from 'react';
import {Alert, Button, Progress, Table} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {useStore} from '../../shell/StoreProvider.jsx';
import {useAction} from '../../shell/useAction.js';
import {PageHeading} from '../../components/PageHeading.jsx';
import {CATALOG} from '../../data/catalog-entries.mjs';

const mountedOf = (state, entry) => state.catalogMounted?.[entry.id] ?? entry.mounted;

export function CatalogPage({page}) {
  const {state} = useStore();
  const run = useAction();
  const mounted = CATALOG.filter(e => mountedOf(state, e)).length;
  const rate = Math.round((mounted / CATALOG.length) * 100);
  const mount = entry =>
    run(
      s => {
        s.catalogMounted = {...(s.catalogMounted || {}), [entry.id]: true};
      },
      `挂接数据目录 ${entry.name}`,
      `已挂接：${entry.name}（模拟接口联调完成）`,
    );
  const columns = [
    {title: '编号', dataIndex: 'id'},
    {title: '资源名称', dataIndex: 'name'},
    {title: '主要数据项', dataIndex: 'items'},
    {title: '共享类型', dataIndex: 'type'},
    {title: '更新频率', dataIndex: 'freq'},
    {title: '责任部门', dataIndex: 'dept'},
    {title: '挂接状态', render: (_, e) => <Status value={mountedOf(state, e) ? '已挂接' : '未挂接'} />},
    {
      title: '操作',
      render: (_, e) =>
        mountedOf(state, e) ? (
          '—'
        ) : (
          <Button type="link" className="cell-link" onClick={() => mount(e)}>
            挂接
          </Button>
        ),
    },
  ];
  return (
    <>
      <PageHeading title={page.title} subtitle="可共享目录 18 个：无条件共享 5 个、有条件共享 13 个" />
      <Alert className="inline-error" type="info" showIcon title="目录条目为示意，具体 18 项清单待相关部门提供后替换" />
      <div className="work-strip" role="group" aria-label="挂接概况">
        <div className="work-strip-item">
          <span>目录总数</span>
          <strong>{CATALOG.length}</strong>
        </div>
        <div className="work-strip-item">
          <span>已挂接</span>
          <strong>{mounted}</strong>
        </div>
        <div className="work-strip-action catalog-rate">
          <span>挂接率（一期验收口径之一）</span>
          <Progress percent={rate} />
        </div>
      </div>
      <section className="surface">
        <Table
          rowKey="id"
          size="middle"
          dataSource={CATALOG}
          columns={columns}
          pagination={false}
          scroll={{x: 'max-content'}}
        />
      </section>
    </>
  );
}
