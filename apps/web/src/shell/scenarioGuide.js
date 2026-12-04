// Presenter steps for the three scenarios: who does what, and where.
export const SCENARIO_GUIDE = {
  A: {
    title: '剧本 A · 红码驾驶员试图装车',
    point: '三道关卡互为备份：签发闸门、园区门禁、作业票，任意一道被绕过，后面还能拦住。',
    steps: [
      {text: '触发：为驾驶员杨某斌注入超速 + 疲劳记录，码色由黄变红', role: 'R2', page: 'credit', id: 'D002'},
      {text: '企业用杨某斌建运单并签发 → 闸门第 7 项标红，签发失败', role: 'R7', page: 'waybills', id: 'new'},
      {text: '杨某斌已有旧运单的车辆 示C·模0103 到园区扫码 → 禁止入园装货', role: 'R6', page: 'park'},
      {text: '装卸作业中为 示C·模0103 生成作业票 → 无有效运单，无法生成', role: 'R6', page: 'park'},
      {text: '司机手机切换为杨某斌：完成 3 天线上培训 → 申请恢复', role: 'R8', page: 'driver', phone: 'D002'},
      {text: '交通局在信用页「申诉与恢复审核」通过 → 码色恢复', role: 'R2', page: 'credit'},
      {text: '企业再用杨某斌建运单 → 签发成功，回边闭环完成', role: 'R7', page: 'waybills', id: 'new'},
    ],
  },
  B: {
    title: '剧本 B · 在途疲劳驾驶三级处置',
    point: '一级系统语音 → 二级坐席呼叫 → 三级通知企业、推送监管、联动应急；处置归档后记分并扣企业指标。',
    steps: [
      {
        text: '触发：李某涛（示C·模0106）DSM 报疲劳 → 一级预警，司机手机收到语音提醒',
        role: 'R8',
        page: 'driver',
        phone: 'D003',
      },
      {text: '未改善升级为二级：坐席在预警详情中「呼叫司机」并记录结果', role: 'R3', page: 'alerts', alarmOf: 'B'},
      {text: '仍未改善升级为三级：工单通知企业安全员并推送监管', role: 'R3', page: 'alerts', alarmOf: 'B'},
      {text: '企业提交处置结果 → 中心复核通过 → 驾驶员记分、企业指标扣分', role: 'R7', page: 'alerts', alarmOf: 'B'},
    ],
  },
  C: {
    title: '剧本 C · 介质不匹配源头拦截',
    point: '签发后被更换的罐体（只适装汽油、柴油）到园区，三方比对罐体列标红，开始装车被物理切断（模拟）。',
    steps: [
      {text: '触发：示C·模0105 甲醇运单已签发并入园，罐体已被更换', role: 'R6', page: 'park'},
      {text: '装卸作业：生成作业票 → 五必查确认 → 执行介质三方比对 → 罐体列标红', role: 'R6', page: 'park'},
      {text: '查看推送的介质不匹配预警与整改工单；运单已作废', role: 'R3', page: 'alerts', alarmOf: 'C'},
      {text: '企业信用：一票否决类指标出现待审查', role: 'R2', page: 'credit', id: 'E02'},
    ],
  },
};
