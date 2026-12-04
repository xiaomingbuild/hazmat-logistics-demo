// "档案自动带出": live preview of the fields filled from the archives.
import React from 'react';
import {Descriptions, Typography} from 'antd';
import {autoFields} from '../../domain/waybill.mjs';
import {mediumById, mediumName} from '../../domain/catalog.mjs';

const {Text} = Typography;

export function AutoFieldsPanel({state, values}) {
  const auto = autoFields(state, values);
  const tank = state.tanks.find(t => t.id === auto.tankId);
  const medium = mediumById(values.mediumId);
  const fits = tank && values.mediumId ? tank.media.includes(values.mediumId) : null;
  const items = [
    {key: 'carrier', label: '承运企业', children: auto.carrier || '—'},
    {key: 'trailer', label: '挂车', children: auto.trailerPlate || '—'},
    {key: 'tank', label: '罐体编号', children: auto.tankNo || '—'},
    {
      key: 'media',
      label: '罐体适装介质',
      children: tank ? (
        <>
          {tank.media.map(mediumName).join('、')}
          {fits === false && <Text type="danger">（不含所选介质，签发时将被拦截）</Text>}
        </>
      ) : (
        '—'
      ),
    },
    {key: 'un', label: 'UN 编号 / 类别', children: medium ? `${medium.un} · ${medium.cls}` : '—'},
    {key: 'pack', label: '包装方式', children: auto.packaging},
    {key: 'escort', label: '电子押运备案号', children: auto.eEscortNo || '—'},
    {key: 'load', label: '装货地', children: auto.loadPlace},
    {key: 'route', label: '报备路线', children: auto.routeName || '—'},
    {key: 'emergency', label: '应急处置措施', children: medium?.emergency || '—'},
  ];
  return (
    <aside className="surface auto-fields">
      <h5>档案自动带出</h5>
      <Text type="secondary">能自动采集的不让人填：以下字段由车辆、人员、介质档案带出，驾驶员端只做确认。</Text>
      <Descriptions column={1} size="small" items={items} className="auto-fields-list" />
    </aside>
  );
}
