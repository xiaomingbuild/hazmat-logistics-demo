// 公开版：哪些页面换成"联系获取完整版"引导页。被拦截页面的代码不在公开版里。
export const project = {repo: 'hazmat-logistics-demo', email: 'xiaomingbuilds@gmail.com'};

export const gated = {
  credit: '驾驶员、车辆、企业三级信用记分与红黄绿码，月度复核、奖惩措施和申诉处理。',
  evaluation: '县区与企业考评：五项指标自动打分、排名地图和一票否决。',
  joint: '公安、应急等部门联合监管：线索移交、联合会商、应急联动与任务派发闭环。',
  rules: '报警分级、处置时限和信用记分规则的配置、版本与生效管理。',
  reports: '按月 / 季度自动生成降本成效材料和整改闭环台账，一键导出。',
  ai: '法规条款问答、AI 能力清单与分期落地路线。',
};

export const offers = [
  {title: '在线演示', text: '远程带你走一遍完整监管链路：出车前审核、园区装货、途中监管到评价奖惩。'},
  {title: '按地区定制', text: '按你所在地区的监管办法、县区划分和部门分工调整规则与页面。'},
  {title: '私有化部署', text: '部署到你自己的环境，对接车载终端、视频平台和既有监管系统。'},
  {title: '商业授权', text: '源码以 AGPL-3.0 开源，需要闭源使用可购买商业授权。'},
];

export function mailto(name) {
  const subject = `GitHub + ${project.repo}：咨询${name ? '「' + name + '」' : '完整版'}`;
  return `mailto:${project.email}?subject=${encodeURIComponent(subject)}`;
}

export const disclaimer =
  '本项目中的原型和功能，是个人学习 AI 与行业知识时所做的模拟和练习，不代表任何真实业务。所有背景信息均来自网上公开资料，仅用于产品化练习。如与任何公司的业务有重合，纯属巧合；如有需要，请联系本人删除。';
