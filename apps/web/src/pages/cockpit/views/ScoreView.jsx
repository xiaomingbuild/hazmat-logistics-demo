// Efficiency evaluation (效能评价): the county assessment table and the ranking.
import React, {useMemo} from 'react';
import {Panel} from '../ScreenPanels.jsx';
import {districtScores, SCORE_ITEMS} from '../../../domain/district-score.mjs';

export function ScoreView({state, history}) {
  const scores = useMemo(() => districtScores(state, history), [state, history]);
  const best = scores[0]?.total || 100;
  return (
    <div className="wall-score">
      <Panel title="考核指标 · 各县区得分（满分 100）" className="wall-score-table">
        <table className="wall-table">
          <thead>
            <tr>
              <th>考核指标 / 县区</th>
              {scores.map(s => (
                <th key={s.district}>{s.district}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SCORE_ITEMS.map(item => (
              <tr key={item.key}>
                <td>
                  {item.name}（{item.max} 分）
                </td>
                {scores.map(s => (
                  <td key={s.district}>{s.parts[item.key].toFixed(2)}</td>
                ))}
              </tr>
            ))}
            <tr className="is-total">
              <td>总分</td>
              {scores.map(s => (
                <td key={s.district}>{s.total.toFixed(2)}</td>
              ))}
            </tr>
          </tbody>
        </table>
        <p className="wall-note">近 30 天演示数据计算；考核口径为示意，正式口径以交通局考核办法为准。</p>
      </Panel>
      <Panel title="县区得分排名" className="wall-score-rank">
        <ol className="wall-rank">
          {scores.map((s, i) => (
            <li key={s.district} className={i === scores.length - 1 ? 'is-last' : ''}>
              <span>{s.district}</span>
              <span className="wall-rank-bar" aria-hidden="true">
                <span style={{width: `${(s.total / best) * 100}%`}} />
              </span>
              <b>{s.total.toFixed(2)}</b>
            </li>
          ))}
        </ol>
      </Panel>
    </div>
  );
}
