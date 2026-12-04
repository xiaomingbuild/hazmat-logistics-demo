// Three-way media comparison (B03): waybill medium × arriving tank's approved
// media × loading-arm medium. Any mismatch blocks loading ("物理切断").
import {mediumName} from './catalog.mjs';

export function compareMedia({waybillMedium, tank, armMedium}) {
  const tankOk = Boolean(tank?.media.includes(waybillMedium));
  const armOk = armMedium === waybillMedium;
  const columns = [
    {key: 'waybill', title: '运单介质', value: mediumName(waybillMedium), ok: true},
    {
      key: 'tank',
      title: '罐体适装介质',
      value: tank ? `${tank.no}：${tank.media.map(mediumName).join('、')}` : '未识别罐体',
      ok: tankOk,
    },
    {key: 'arm', title: '鹤位介质', value: mediumName(armMedium), ok: armOk},
  ];
  const problems = [];
  if (!tankOk) problems.push(`到场罐体不适装「${mediumName(waybillMedium)}」`);
  if (!armOk) problems.push(`鹤位介质「${mediumName(armMedium)}」与运单不一致`);
  return {columns, ok: problems.length === 0, reason: problems.join('；')};
}
