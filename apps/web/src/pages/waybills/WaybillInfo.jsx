// Waybill fields grouped for reading (PRD 4.2 P-04 field list).
import React from 'react';
import {Descriptions} from 'antd';
import {mediumById} from '../../domain/catalog.mjs';
import {personName} from '../../domain/lookup.mjs';
import {formatTime} from '../../domain/time.mjs';
import {LOADERS} from '../../data/names.mjs';

export function WaybillInfo({state, wb}) {
  const medium = mediumById(wb.mediumId);
  const escort =
    wb.escortMode === '电子押运' ? `电子押运 · ${wb.eEscortNo}` : `押运员 ${personName(state, wb.escortId)}`;
  const items = [
    {key: 'medium', label: '危险货物正式名称', children: wb.mediumName},
    {key: 'un', label: 'UN 编号 / 类别项别', children: `${wb.un} · ${wb.cls}`},
    {key: 'qty', label: '数量 / 包装', children: `${wb.quantity} 吨 · ${wb.packaging}`},
    {key: 'type', label: '运单类型', children: wb.type},
    {key: 'shipper', label: '托运人', children: wb.shipper},
    {
      key: 'loader',
      label: '装货人',
      children: `${LOADERS.find(l => l.id === wb.loaderId)?.name || '—'}（启明开发区）`,
    },
    {key: 'consignee', label: '收货人', children: `${wb.consignee}（${wb.unloadPlace}）`},
    {key: 'carrier', label: '承运企业', children: wb.carrier},
    {key: 'plates', label: '牵引车 / 挂车', children: `${wb.plate} / ${wb.trailerPlate}`},
    {key: 'tank', label: '罐体编号', children: wb.tankNo},
    {key: 'driver', label: '驾驶员', children: personName(state, wb.driverId)},
    {key: 'escort', label: '押运', children: escort},
    {key: 'load', label: '装货地点 / 时间', children: `${wb.loadPlace} · ${formatTime(wb.loadTime)}`},
    {key: 'route', label: '报备路线', children: wb.routeName},
    {key: 'emergency', label: '应急处置措施', span: 'filled', children: medium?.emergency},
  ];
  return (
    <section className="surface">
      <h5>运单信息</h5>
      <Descriptions column={{xs: 1, md: 2}} size="small" items={items} />
    </section>
  );
}
