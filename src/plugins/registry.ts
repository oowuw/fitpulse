import { PluginId, PluginState } from '../types/fitness';

export interface PluginDefinition {
  id: PluginId;
  name: string;
  inspiredBy: string;
  category: 'beginner' | 'pro' | 'rehab' | 'utility';
  shortDesc: string;
  detailDesc: string;
  beginnerRecommended: boolean;
}

export const PLUGIN_DEFINITIONS: PluginDefinition[] = [
  {
    id: 'joint_shield',
    name: '关节安全护盾 & 智能换动作',
    inspiredBy: 'Fitbod · 运动康复逻辑',
    category: 'rehab',
    shortDesc: '自动标红高风险动作并提供无痛替代',
    detailDesc: '结合你的圆肩、腰酸、膝痛等身体档案，在生成计划与实时训练中自动预警禁忌动作，一键替换为同肌群低冲击替代动作。',
    beginnerRecommended: true,
  },
  {
    id: 'mobility_coach',
    name: 'GOWOD 活动度自测 & 三段处方',
    inspiredBy: 'GOWOD',
    category: 'rehab',
    shortDesc: '6 关节活动度打分 + 5 分钟微矫正跟练',
    detailDesc: '提供 3 分钟 6 关节活动度评分（0–100%），并按练前激活 / 日常 5 分钟流 / 练后拉伸自动组装呼吸与计时跟练。',
    beginnerRecommended: true,
  },
  {
    id: 'warmup_generator',
    name: '智能热身组递增器',
    inspiredBy: 'Alpha Progression · 训记',
    category: 'beginner',
    shortDesc: '一键生成 50%/70%/85% 阶梯热身组',
    detailDesc: '按首个正式组重量自动计算科学热身组并标记为 W，且自动隔离于正式有效容量统计之外。',
    beginnerRecommended: true,
  },
  {
    id: 'superset_timer',
    name: '超级组编排 & 音效震动计时',
    inspiredBy: '训记 · Strong',
    category: 'utility',
    shortDesc: '拮抗肌超级组联动 + Web Audio 倒计时提醒',
    detailDesc: '勾选完成自动启动组间休息倒计时，支持超级组连续完成整轮后再休息，结束时播放双音阶提示音并震动提醒。',
    beginnerRecommended: true,
  },
  {
    id: 'muscle_recovery',
    name: '人体肌群恢复热力图引擎',
    inspiredBy: 'Fitbod · 训记',
    category: 'pro',
    shortDesc: '正/背面 12 肌群恢复百分比实时追踪',
    detailDesc: '依据近 96 小时有效组数与 RIR 强度动态推算各肌群新鲜度（0–100%），并支持按满血肌群一键生成加练课表。',
    beginnerRecommended: false,
  },
  {
    id: 'plate_calculator',
    name: '杠铃配重片可视化计算器',
    inspiredBy: 'Strong · Hevy',
    category: 'pro',
    shortDesc: '彩色竞技片横截面图直出每侧配重方案',
    detailDesc: '在杠铃动作中随时呼出，支持 20kg/15kg/空杆切换，精准计算每侧 25/20/15/10/5/2.5/1.25kg 挂片组合。',
    beginnerRecommended: false,
  },
  {
    id: 'autoregulation',
    name: 'RP 生物反馈自调节 & 渐进超负荷',
    inspiredBy: 'RP Hypertrophy · Alpha Progression',
    category: 'pro',
    shortDesc: '基于 RIR / 泵感 / 疲劳自动建议加重或减载',
    detailDesc: '根据最近记录余力与训后生物反馈自动计算下一次推荐重量与次数，累积疲劳偏高或关节不适时自动触发减载保护。',
    beginnerRecommended: false,
  },
  {
    id: 'data_backup',
    name: '离线 JSON 数据迁移与演示沙盒',
    inspiredBy: '本地优先架构',
    category: 'utility',
    shortDesc: '全量 JSON 备份导出、导入与演示切换',
    detailDesc: '所有训练计划、日志与体态改善曲线均存储在本地，随时可导出 JSON 备份或重置体验数据。',
    beginnerRecommended: true,
  },
];

export function getPresetPlugins(mode: 'beginner' | 'pro'): Record<PluginId, PluginState> {
  const result = {} as Record<PluginId, PluginState>;
  for (const def of PLUGIN_DEFINITIONS) {
    result[def.id] = {
      enabled: mode === 'pro' ? true : def.beginnerRecommended,
      config:
        def.id === 'plate_calculator'
          ? { barWeightKg: 20 }
          : def.id === 'superset_timer'
            ? { sound: true, vibrate: true }
            : undefined,
    };
  }
  return result;
}
