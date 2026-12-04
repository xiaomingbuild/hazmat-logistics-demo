// Electronic fence management: list on the left, map on the right. Drawing a
// new fence turns map clicks into polygon points.
import React, {useState} from 'react';
import {Button} from 'antd';
import {PlusOutlined} from '@ant-design/icons';
import {useAction} from '../../../shell/useAction.js';
import {useViewState} from '../../../view-state.jsx';
import {SchematicMap} from '../../../components/map/SchematicMap.jsx';
import {FenceLayer} from '../../../components/map/FenceLayer.jsx';
import {useMapVehicles} from '../../../components/map/useMapVehicles.js';
import {FenceList} from './FenceList.jsx';
import {FenceEditor} from './FenceEditor.jsx';
import {FenceVehicles} from './FenceVehicles.jsx';
import {addFence, fencesOf, removeFence, toggleFence, vehiclesInFence} from '../../../domain/fences.mjs';

const BLANK = {name: '', kind: '限速区', window: '全天'};

export function FenceTab({state, operable}) {
  const run = useAction();
  const fences = fencesOf(state);
  const [selectedId, setSelectedId] = useViewState('monitor:fence', fences[0]?.id);
  const [draft, setDraft] = useState(null);
  const [values, setValues] = useState(BLANK);
  const selected = fences.find(f => f.id === selectedId) || fences[0];
  const inside = Object.fromEntries(fences.map(f => [f.id, vehiclesInFence(state, f)]));
  const counts = Object.fromEntries(fences.map(f => [f.id, inside[f.id].length]));
  const points = useMapVehicles(state, {vehicles: selected ? inside[selected.id] : []});
  const save = () => {
    const r = run(s => addFence(s, {...values, points: draft}), `新建围栏 ${values.name}`, '围栏已保存并启用');
    if (!r.ok) return;
    setSelectedId(r.result.id);
    setDraft(null);
    setValues(BLANK);
  };
  return (
    <div className="monitor-layout">
      <aside className="surface monitor-side fence-side">
        {draft ? (
          <FenceEditor
            draft={draft}
            values={values}
            onChange={setValues}
            onUndo={() => setDraft(d => d.slice(0, -1))}
            onCancel={() => setDraft(null)}
            onSave={save}
          />
        ) : (
          <>
            <Button type="primary" icon={<PlusOutlined />} disabled={!operable} onClick={() => setDraft([])}>
              新建围栏
            </Button>
            <FenceList
              fences={fences}
              counts={counts}
              selectedId={selected?.id}
              onSelect={setSelectedId}
              operable={operable}
              onToggle={f => run(s => toggleFence(s, f.id), `${f.enabled ? '停用' : '启用'}围栏 ${f.name}`)}
              onRemove={f => run(s => removeFence(s, f.id), `删除围栏 ${f.name}`, '围栏已删除')}
            />
            {selected && <FenceVehicles fence={selected} vehicles={inside[selected.id]} operable={operable} />}
          </>
        )}
      </aside>
      <section className="surface monitor-map">
        <SchematicMap
          vehicles={draft ? [] : points}
          label="电子围栏示意地图"
          onMapClick={draft ? p => setDraft(d => [...d, p]) : undefined}
        >
          <FenceLayer fences={fences} selectedId={selected?.id} draft={draft || []} />
        </SchematicMap>
        <p className="save-state">
          围栏只用于监控提醒；签发闸门的报备路线校验固定按内置禁行区执行。地图为示意，点位为画布坐标。
        </p>
      </section>
    </div>
  );
}
