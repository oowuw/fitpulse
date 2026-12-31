import { getExerciseById } from '../data/exercises';
import { BioFeedback, WorkoutSessionLog } from '../types/fitness';

export interface OverloadSuggestion {
  action: 'increase_weight' | 'increase_reps' | 'hold_form' | 'deload';
  badge: string;
  detail: string;
  suggestedWeight?: number;
  suggestedReps?: number;
}

/**
 * 借鉴 Alpha Progression & RP Hypertrophy：
 * 结合单动作最近记录的 RIR（保留次数）+ 整体生物反馈（关节舒适度/疲劳度），
 * 自动输出下一次训练的精确渐进超负荷或减载建议。
 */
export function getExerciseOverloadSuggestion(
  exerciseId: string,
  logs: WorkoutSessionLog[],
  enabled = true
): OverloadSuggestion | null {
  if (!enabled) return null;
  const ex = getExerciseById(exerciseId);
  const matching = [...logs]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .filter((l) => l.exercises.some((e) => e.exerciseId === exerciseId));

  if (matching.length === 0) return null;
  const latestLog = matching[0];
  const latestEx = latestLog.exercises.find((e) => e.exerciseId === exerciseId)!;
  const working = latestEx.sets.filter((s) => s.completed && s.tag !== 'W');
  if (working.length === 0) return null;

  const avgRir = working.reduce((sum, s) => sum + s.rir, 0) / working.length;
  const topWeight = Math.max(...working.map((s) => s.weight));
  const avgReps = Math.round(working.reduce((sum, s) => sum + s.reps, 0) / working.length);

  // 若上次出现关节不适或极度疲劳 -> 主动降载保护
  if (latestLog.bioFeedback.jointComfort === 'painful' || latestLog.bioFeedback.fatigue >= 5) {
    const saferWeight = ex.isBodyweight ? 0 : Math.max(2, Math.round((topWeight * 0.9) / 2.5) * 2.5);
    return {
      action: 'deload',
      badge: '主动减载保护',
      detail: '上次反馈关节不适或疲劳偏高，建议本次降重 10% 专注动作控制',
      suggestedWeight: saferWeight,
      suggestedReps: avgReps,
    };
  }

  // RIR >= 2.5 说明余力充足 -> 建议加重量（自重动作则加次数）
  if (avgRir >= 2.2) {
    if (ex.isBodyweight) {
      return {
        action: 'increase_reps',
        badge: '可进阶 +2 次',
        detail: `上次平均保留 ${avgRir.toFixed(1)} 次余力，本次可冲击每组 ${avgReps + 2} 次`,
        suggestedReps: avgReps + 2,
      };
    }
    const step = ex.isBarbell ? 2.5 : topWeight >= 20 ? 2 : 1;
    return {
      action: 'increase_weight',
      badge: `建议 +${step}kg`,
      detail: `上次 ${topWeight}kg 仍有余力（RIR ${avgRir.toFixed(1)}），今天可尝试 ${topWeight + step}kg`,
      suggestedWeight: topWeight + step,
      suggestedReps: avgReps,
    };
  }

  // RIR 1-2 -> 处于黄金增肌区间，建议加 1 次微进阶
  if (avgRir >= 1) {
    return {
      action: 'increase_reps',
      badge: '黄金刺激区 · +1 次',
      detail: `保持 ${topWeight > 0 ? `${topWeight}kg` : '当前负荷'}，尝试每组比上次多完成 1 次`,
      suggestedWeight: topWeight,
      suggestedReps: avgReps + 1,
    };
  }

  return {
    action: 'hold_form',
    badge: '稳固动作质量',
    detail: '上次已接近力竭，本次保持重量并确保离心 2 秒与关节稳定',
    suggestedWeight: topWeight,
    suggestedReps: avgReps,
  };
}

export interface CycleAutoregulationAdvice {
  status: 'progress' | 'maintain' | 'deload_recommended';
  title: string;
  summary: string;
  nextWeekDelta: string;
}

/** 借鉴 RP Hypertrophy：汇总近 3 次生物反馈判定是否触发减载周或加量 */
export function evaluateMesocycleFeedback(
  logs: WorkoutSessionLog[]
): CycleAutoregulationAdvice {
  const recent = [...logs]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 3);

  if (recent.length === 0) {
    return {
      status: 'maintain',
      title: '等待首次生物反馈数据',
      summary: '完成首次训练并记录泵感与关节舒适度后，引擎将自动为你微调负荷。',
      nextWeekDelta: '按当前初始计划平稳推进',
    };
  }

  const avgFatigue = recent.reduce((s, l) => s + l.bioFeedback.fatigue, 0) / recent.length;
  const avgPump = recent.reduce((s, l) => s + l.bioFeedback.pump, 0) / recent.length;
  const painCount = recent.filter((l) => l.bioFeedback.jointComfort === 'painful').length;

  if (painCount >= 1 || avgFatigue >= 4.2) {
    return {
      status: 'deload_recommended',
      title: '建议触发减载保护（Deload）',
      summary:
        painCount >= 1
          ? '近期出现关节痛感反馈，系统建议降低复合动作 15% 负荷并加大对应矫正处方频率。'
          : `近 ${recent.length} 练平均疲劳度达 ${avgFatigue.toFixed(1)}/5，建议下周减组 30% 清空累积疲劳。`,
      nextWeekDelta: '有效组数 -30% · 重点做关节活动度恢复',
    };
  }

  if (avgPump >= 3.3 && avgFatigue <= 3.3) {
    return {
      status: 'progress',
      title: '恢复极佳 · 处于黄金超负荷窗口',
      summary: `近 ${recent.length} 练平均目标肌群泵感 ${avgPump.toFixed(1)}/4，关节零不适，可稳步渐进加重。`,
      nextWeekDelta: '核心主项 +2.5kg 或 +1 有效组',
    };
  }

  return {
    status: 'maintain',
    title: '负荷匹配度良好',
    summary: '训练刺激与身体恢复基本平衡，继续按周课表打卡即可。',
    nextWeekDelta: '保持组数，优先通过 +1 次完成渐进超负荷',
  };
}

export function summarizeSingleBioFeedback(fb: BioFeedback): string {
  const jointMap: Record<BioFeedback['jointComfort'], string> = {
    great: '关节顺滑无痛',
    mild_tight: '轻微紧绷（已记入恢复提示）',
    painful: '存在痛感（下次自动降阶替换）',
  };
  return `泵感 ${fb.pump}/4 · 疲劳 ${fb.fatigue}/5 · ${jointMap[fb.jointComfort]}`;
}
