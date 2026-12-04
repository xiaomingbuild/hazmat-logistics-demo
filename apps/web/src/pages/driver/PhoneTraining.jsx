// Red-code recovery on the phone: 3 days of online training, then apply.
import React from 'react';
import {Button, Progress} from 'antd';
import {Status} from '../../../design-system/theme.jsx';
import {useAction} from '../../shell/useAction.js';
import {advanceTraining, applyRecovery, startTraining, TRAINING_DAYS} from '../../domain/credit.mjs';

export function PhoneTraining({state, driver}) {
  const run = useAction();
  const recovery = state.credit.recoveries.find(r => r.driverId === driver.id);
  if (driver.code !== '红') {
    return (
      <div className="phone-page">
        <p className="phone-empty">当前为{driver.code}码，无需恢复培训。</p>
        {recovery && <Status value={recovery.status} />}
      </div>
    );
  }
  const t = driver.training;
  const done = t?.daysDone || 0;
  const pending = recovery?.status === '待审核';
  return (
    <div className="phone-page">
      <h6 className="phone-title">线上安全培训（{TRAINING_DAYS} 天）</h6>
      <Progress percent={Math.round((done / TRAINING_DAYS) * 100)} format={() => `${done} / ${TRAINING_DAYS} 天`} />
      <p className="phone-empty">
        课程：危险货物道路运输法规、疲劳与超速危害、典型事故案例、应急处置。演示中每点一次计一天。
      </p>
      {!t && (
        <Button
          type="primary"
          block
          onClick={() => run(s => startTraining(s, driver.id), '开始恢复培训', '已开始培训')}
        >
          开始培训
        </Button>
      )}
      {t && done < TRAINING_DAYS && (
        <Button
          type="primary"
          block
          onClick={() => run(s => advanceTraining(s, driver.id), '完成一天培训', '今日学习已完成')}
        >
          完成今日学习（模拟）
        </Button>
      )}
      {t && done >= TRAINING_DAYS && !pending && (
        <Button
          type="primary"
          block
          onClick={() => run(s => applyRecovery(s, driver.id), '提交码色恢复申请', '恢复申请已提交，等待交通局审核')}
        >
          申请恢复上岗
        </Button>
      )}
      {pending && (
        <p>
          恢复申请 <Status value="待审核" />
          ，审核通过后恢复上岗。
        </p>
      )}
    </div>
  );
}
